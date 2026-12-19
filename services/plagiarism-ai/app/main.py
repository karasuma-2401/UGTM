import hashlib
import json
import logging
import re
import secrets
import uuid
import zipfile
from email.header import decode_header, make_header
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.db import cancel_job, connect, get_job, reclaim_stale_jobs
from app.reconciler import safe_enqueue_job
from app.storage import get_storage
from app.capacity import exceeds_budget, storage_snapshot

logger = logging.getLogger(__name__)

app = FastAPI(title="UGTM Plagiarism AI", version="0.1.0")
SAFE_KEY = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$")
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
STATIC_DIR = Path(__file__).resolve().parent / "static"

if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


def require_key(x_api_key: str | None = Header(None, alias="X-API-Key")):
    if not x_api_key or not secrets.compare_digest(x_api_key, settings.api_key):
        raise HTTPException(status_code=401, detail="Unauthorized")


def validate_metadata(corpus_id: str, document_key: str, version: int):
    if (
        not SAFE_KEY.fullmatch(corpus_id)
        or not SAFE_KEY.fullmatch(document_key)
        or version < 1
    ):
        raise HTTPException(status_code=422, detail="Invalid metadata")


async def save_upload(file: UploadFile) -> tuple[str, str, str]:
    try:
        # .NET MIME-encodes non-ASCII multipart filenames. The multipart parser
        # leaves that value encoded, so decode it before checking the extension.
        decoded_filename = str(make_header(decode_header(file.filename or "unnamed")))
    except (LookupError, UnicodeError, ValueError):
        await file.close()
        raise HTTPException(status_code=400, detail="Invalid filename encoding")
    filename = Path(decoded_filename).name[:180]
    extension = Path(filename).suffix.lower()
    if extension not in {".pdf", ".docx"}:
        raise HTTPException(status_code=415, detail="Only PDF/DOCX allowed")

    upload_dir = settings.data_dir / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    path = upload_dir / f"{uuid.uuid4().hex}{extension}"
    digest = hashlib.sha256()
    byte_count = 0
    try:
        with path.open("wb") as destination:
            while data := await file.read(1024 * 1024):
                byte_count += len(data)
                if byte_count > settings.max_upload_mb * 1024 * 1024:
                    raise HTTPException(status_code=413, detail="File too large")
                digest.update(data)
                destination.write(data)

        if byte_count == 0:
            raise HTTPException(status_code=400, detail="Empty file")

        if extension == ".pdf":
            with path.open("rb") as source:
                if not source.read(5).startswith(b"%PDF-"):
                    raise HTTPException(status_code=415, detail="Invalid PDF")
        else:
            if not zipfile.is_zipfile(path):
                raise HTTPException(status_code=415, detail="Invalid DOCX")
            with zipfile.ZipFile(path) as archive:
                if "word/document.xml" not in archive.namelist():
                    raise HTTPException(status_code=415, detail="Invalid DOCX")
                expanded_size = sum(info.file_size for info in archive.infolist())
                if expanded_size > 100 * 1024 * 1024:
                    raise HTTPException(
                        status_code=413,
                        detail="Expanded DOCX too large",
                    )

        storage = get_storage()
        object_key = f"uploads/{digest.hexdigest()[:16]}_{uuid.uuid4().hex}_{filename}"
        storage.upload_file(path, object_key)
        path.unlink(missing_ok=True)
        return object_key, digest.hexdigest(), filename
    except Exception:
        path.unlink(missing_ok=True)
        raise
    finally:
        await file.close()


def _cleanup_storage_object(object_key: str) -> None:
    """Best-effort delete of an unattached upload from the configured storage backend."""
    try:
        get_storage().delete_file(object_key)
    except Exception:
        logger.warning(
            "Failed to clean up unattached upload object %s",
            object_key,
            exc_info=True,
        )


def _cleanup_unattached_upload(object_key: str) -> None:
    # Wait for the original transaction to finish before checking its outcome.
    # A dropped COMMIT acknowledgement does not establish that the insert rolled back.
    try:
        with connect() as con:
            con.execute("SET LOCAL lock_timeout = '5s'")
            con.execute(
                "SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))",
                (object_key,),
            )
            referenced = con.execute(
                "SELECT 1 FROM integrity.jobs WHERE file_path = %s LIMIT 1",
                (object_key,),
            ).fetchone()
            if referenced is None:
                _cleanup_storage_object(object_key)
    except Exception:
        logger.warning(
            "Retained upload %s because its database reference could not be verified",
            object_key,
            exc_info=True,
        )


def insert_job(
    job_type: str,
    corpus_id: str,
    document_key: str,
    version: int,
    filename: str,
    path: str,
    sha: str,
    group_id: uuid.UUID | None = None,
):
    family = f"ugtm-group-{group_id}" if group_id and group_id.int else None
    job_id = str(uuid.uuid4())
    with connect() as con:
        con.execute(
            "SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))",
            (path,),
        )
        created = con.execute(
            """
            INSERT INTO integrity.jobs
              (id, job_type, corpus_id, document_key, version,
               filename, file_path, file_sha256, document_family)
            VALUES (%s::uuid, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (job_type, corpus_id, document_key, version)
            DO NOTHING RETURNING id
            """,
            (
                job_id,
                job_type,
                corpus_id,
                document_key,
                version,
                filename,
                path,
                sha,
                family,
            ),
        ).fetchone()
        if created:
            # Roll back only a new upload; idempotent lookups must still work at capacity.
            if job_type == "index" and exceeds_budget(storage_snapshot(con)):
                raise HTTPException(status_code=507, detail="DATABASE_CAPACITY_LIMIT")
            return job_id, True

        existing = con.execute(
            """
            SELECT id, file_sha256, document_family FROM integrity.jobs
            WHERE job_type = %s AND corpus_id = %s AND document_key = %s
              AND version = %s
            """,
            (job_type, corpus_id, document_key, version),
        ).fetchone()
        if family and existing.get("document_family") not in (None, family):
            raise HTTPException(status_code=409, detail="Document group does not match")
        if existing["file_sha256"] != sha:
            raise HTTPException(
                status_code=409,
                detail="Version already exists with different content",
            )
        return str(existing["id"]), False


@app.get("/api/v1/operations/storage", dependencies=[Depends(require_key)])
def database_storage():
    with connect() as con:
        return storage_snapshot(con, details=True)


@app.get("/healthz")
def healthz():
    return {"status": "ok"}


@app.get("/", response_class=HTMLResponse)
def index_page():
    if FRONTEND_DIST.exists():
        index_file = FRONTEND_DIST / "index.html"
        if index_file.exists():
            return HTMLResponse(content=index_file.read_text(encoding="utf-8"))
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return HTMLResponse(content=index_file.read_text(encoding="utf-8"))
    return HTMLResponse("<h1>UGTM Plagiarism AI is running.</h1><p>Static index.html not found.</p>")


@app.get("/api/v1/client-config")
def client_config():
    """Cung cấp cấu hình cho Web Dashboard khi chạy nội bộ (không lộ secret)."""
    return {
        "default_corpus": "uit_thesis",
        "embedding_model": settings.embedding_model,
        "reranker_model": settings.reranker_model,
        "classifier_enabled": settings.classifier_enabled,
        "max_upload_mb": settings.max_upload_mb,
        "inference_mode": settings.inference_mode,
        "storage_backend": settings.effective_storage_backend,
        "remote_gpu_enabled": bool(settings.remote_gpu_url),
    }


@app.get("/api/v1/jobs", dependencies=[Depends(require_key)])
def list_jobs(limit: int = 50, job_type: str | None = None):
    with connect() as con:
        if job_type:
            rows = con.execute(
                """
                SELECT id, job_type, corpus_id, document_key, version,
                       filename, status, error_code, created_at, updated_at
                FROM integrity.jobs
                WHERE job_type = %s
                ORDER BY created_at DESC LIMIT %s
                """,
                (job_type, limit),
            ).fetchall()
        else:
            rows = con.execute(
                """
                SELECT id, job_type, corpus_id, document_key, version,
                       filename, status, error_code, created_at, updated_at
                FROM integrity.jobs
                ORDER BY created_at DESC LIMIT %s
                """,
                (limit,),
            ).fetchall()
        return [
            {
                "job_id": str(r["id"]),
                "job_type": r["job_type"],
                "corpus_id": r["corpus_id"],
                "document_key": r["document_key"],
                "version": r["version"],
                "filename": r["filename"],
                "status": r["status"],
                "error_code": r["error_code"],
                "created_at": r["created_at"].isoformat() if r["created_at"] else None,
                "updated_at": r["updated_at"].isoformat() if r["updated_at"] else None,
            }
            for r in rows
        ]


@app.get("/api/v1/corpus/documents", dependencies=[Depends(require_key)])
def list_sources(corpus_id: str = "uit_thesis"):
    with connect() as con:
        rows = con.execute(
            """
            SELECT s.id, s.corpus_id, s.source_key, s.version, s.filename,
                   s.is_active, s.indexed_at,
                   COUNT(c.id) AS chunk_count
            FROM integrity.sources s
            LEFT JOIN integrity.chunks c ON c.source_id = s.id
            WHERE s.corpus_id = %s
            GROUP BY s.id, s.corpus_id, s.source_key, s.version, s.filename,
                     s.is_active, s.indexed_at
            ORDER BY s.indexed_at DESC NULLS LAST
            """,
            (corpus_id,),
        ).fetchall()
        return [
            {
                "id": r["id"],
                "corpus_id": r["corpus_id"],
                "source_key": r["source_key"],
                "version": r["version"],
                "filename": r["filename"],
                "is_active": r["is_active"],
                "chunk_count": r["chunk_count"],
                "indexed_at": r["indexed_at"].isoformat() if r["indexed_at"] else None,
            }
            for r in rows
        ]


@app.post(
    "/api/v1/corpus/documents",
    status_code=202,
    dependencies=[Depends(require_key)],
)
async def add_source(
    corpus_id: str = Form(...),
    source_id: str = Form(...),
    version: int = Form(1),
    file: UploadFile = File(...),
    group_id: uuid.UUID | None = Form(None),
):
    validate_metadata(corpus_id, source_id, version)
    path, sha, filename = await save_upload(file)
    try:
        job_id, created = insert_job(
            "index",
            corpus_id,
            source_id,
            version,
            filename,
            path,
            sha,
            group_id,
        )
    except Exception:
        _cleanup_unattached_upload(path)
        raise

    if created:
        safe_enqueue_job(job_id, "index")
    else:
        _cleanup_storage_object(path)
    return {"job_id": job_id, "status": "queued" if created else "existing"}


@app.post(
    "/api/v1/scans",
    status_code=202,
    dependencies=[Depends(require_key)],
)
async def start_scan(
    corpus_id: str = Form(...),
    submission_id: str = Form(...),
    version: int = Form(1),
    file: UploadFile = File(...),
    group_id: uuid.UUID | None = Form(None),
):
    validate_metadata(corpus_id, submission_id, version)
    path, sha, filename = await save_upload(file)
    try:
        job_id, created = insert_job(
            "scan",
            corpus_id,
            submission_id,
            version,
            filename,
            path,
            sha,
            group_id,
        )
    except Exception:
        _cleanup_unattached_upload(path)
        raise

    if created:
        safe_enqueue_job(job_id, "scan")
    else:
        _cleanup_storage_object(path)
    return {"job_id": job_id, "status": "queued" if created else "existing"}


@app.get("/api/v1/jobs/{job_id}", dependencies=[Depends(require_key)])
def job_status(job_id: uuid.UUID):
    job = get_job(str(job_id))
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return {
        "job_id": str(job["id"]),
        "type": job["job_type"],
        "status": job["status"],
        "error_code": job["error_code"],
        "attempt": job.get("attempt", 0),
        "max_attempts": job.get("max_attempts", 5),
        "retry_after": job["retry_after"].isoformat() if job.get("retry_after") else None,
        "last_heartbeat": job["last_heartbeat"].isoformat() if job.get("last_heartbeat") else None,
        "worker_id": job.get("worker_id"),
        "checkpoint": job.get("checkpoint"),
        "enqueued_at": job["enqueued_at"].isoformat() if job.get("enqueued_at") else None,
        "reconciled_at": job["reconciled_at"].isoformat() if job.get("reconciled_at") else None,
        "created_at": job["created_at"].isoformat() if job.get("created_at") else None,
        "updated_at": job["updated_at"].isoformat() if job.get("updated_at") else None,
    }


@app.post("/api/v1/jobs/{job_id}/retry", status_code=202, dependencies=[Depends(require_key)])
def retry_job(job_id: uuid.UUID):
    """Requeue a finished scan without changing its document identity."""
    with connect() as con:
        job = con.execute(
            """
            UPDATE integrity.jobs
            SET status = 'queued', report = NULL, error_code = NULL, attempt = 1,
                retry_after = NULL, checkpoint = '{}'::jsonb, worker_id = NULL,
                last_heartbeat = NULL, enqueued_at = NULL, reconciled_at = NULL,
                updated_at = now()
            WHERE id = %s::uuid AND (
                (job_type = 'scan' AND status IN ('completed', 'failed', 'cancelled'))
                OR (job_type = 'index' AND status = 'failed'
                    AND COALESCE(error_code, '') NOT IN (
                        'CORPUS_GROUP_CONFLICT', 'CORPUS_VERSION_SUPERSEDED',
                        'VERSION_CONFLICT', 'UNSUPPORTED_FILE_FORMAT'))
            )
            RETURNING id, job_type
            """, (str(job_id),)
        ).fetchone()
        if not job:
            existing = con.execute(
                "SELECT job_type, status FROM integrity.jobs WHERE id = %s::uuid", (str(job_id),)
            ).fetchone()
            if not existing:
                raise HTTPException(status_code=404, detail="Job not found")
            if existing["job_type"] not in ("scan", "index") or existing["status"] not in ("queued", "processing", "waiting_for_compute"):
                raise HTTPException(status_code=409, detail="Job cannot be retried")
            return {"job_id": str(job_id), "status": existing["status"]}
    safe_enqueue_job(str(job_id), job["job_type"])
    return {"job_id": str(job_id), "status": "queued"}


@app.post("/api/v1/jobs/{job_id}/cancel", dependencies=[Depends(require_key)])
def cancel_job_endpoint(job_id: uuid.UUID, reason: str = Query(default="USER_CANCELLED")):
    cancelled = cancel_job(str(job_id), reason=reason)
    if not cancelled:
        job = get_job(str(job_id))
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        raise HTTPException(
            status_code=409,
            detail=f"Cannot cancel job in terminal state: {job['status']}",
        )
    return {
        "job_id": str(job_id),
        "status": "cancelled",
        "reason": reason,
    }


@app.post("/api/v1/jobs/reclaim", dependencies=[Depends(require_key)])
def reclaim_stale_jobs_endpoint(
    stale_seconds: int = Query(default=180, ge=30, le=86400),
):
    reclaimed = reclaim_stale_jobs(stale_seconds=stale_seconds)
    return {
        "reclaimed_count": len(reclaimed),
        "reclaimed_jobs": reclaimed,
    }


@app.post("/api/v1/jobs/reconcile", dependencies=[Depends(require_key)])
def reconcile_jobs_endpoint(
    queued_timeout_seconds: int = Query(default=60, ge=5, le=86400),
    limit: int = Query(default=50, ge=1, le=500),
):
    from app.reconciler import reconcile_pending_jobs

    return reconcile_pending_jobs(
        queued_timeout_seconds=queued_timeout_seconds,
        limit=limit,
    )


@app.get("/api/v1/reports/{job_id}", dependencies=[Depends(require_key)])
def report(
    job_id: uuid.UUID,
    schema: int | None = Query(default=None, description="Schema version requested (2 or 3)"),
    page: int = Query(default=1, ge=1, description="Page number for findings pagination"),
    page_size: int = Query(default=100, ge=1, le=500, description="Items per page"),
):
    job = get_job(str(job_id))
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job["status"] != "completed":
        raise HTTPException(
            status_code=409,
            detail=f"Report not ready: {job['status']}",
        )

    rep = job.get("report") or {}
    if not rep:
        return {}

    if schema == 2:
        from app.reports import convert_report_to_schema_v2
        return convert_report_to_schema_v2(rep)

    if rep.get("schema_version") in (3, "3", "3.0"):
        from app.reports import paginate_report_findings
        return paginate_report_findings(rep, page=page, page_size=page_size)

    return rep


@app.post("/api/v1/demo/quick-scan", status_code=202, dependencies=[Depends(require_key)])
async def demo_quick_scan():
    """Nộp nhanh bài mẫu nghi vấn suspect_doc.docx để quét đạo văn thử nghiệm."""
    sample_path = STATIC_DIR / "samples" / "suspect_doc.docx"
    if not sample_path.exists():
        raise HTTPException(status_code=404, detail="Sample suspect_doc.docx not found")

    upload_dir = settings.data_dir / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    target_path = upload_dir / f"{uuid.uuid4().hex}.docx"

    file_bytes = sample_path.read_bytes()
    sha = hashlib.sha256(file_bytes).hexdigest()

    storage = get_storage()
    if storage.name == "s3":
        object_key = f"uploads/samples/{sha[:16]}_suspect_doc.docx"
        storage.upload_file(sample_path, object_key)
        target_ref = object_key
    else:
        target_path.write_bytes(file_bytes)
        target_ref = str(target_path)

    submission_id = f"kltn_nop_{uuid.uuid4().hex[:6]}"
    job_id, created = insert_job(
        "scan",
        "uit_thesis",
        submission_id,
        1,
        "suspect_doc.docx",
        target_ref,
        sha,
    )
    if created:
        safe_enqueue_job(job_id, "scan")
    return {
        "job_id": job_id,
        "status": "queued",
        "submission_id": submission_id,
        "filename": "suspect_doc.docx",
    }


@app.post("/api/v1/demo/quick-index", status_code=202, dependencies=[Depends(require_key)])
async def demo_quick_index():
    """Nạp nhanh bài mẫu nguồn source_doc.docx vào kho luận văn để thử nghiệm."""
    with connect() as con:
        if exceeds_budget(storage_snapshot(con)):
            raise HTTPException(status_code=507, detail="DATABASE_CAPACITY_LIMIT")
    sample_path = STATIC_DIR / "samples" / "source_doc.docx"
    if not sample_path.exists():
        raise HTTPException(status_code=404, detail="Sample source_doc.docx not found")

    upload_dir = settings.data_dir / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    target_path = upload_dir / f"{uuid.uuid4().hex}.docx"

    file_bytes = sample_path.read_bytes()
    sha = hashlib.sha256(file_bytes).hexdigest()

    storage = get_storage()
    if storage.name == "s3":
        object_key = f"uploads/samples/{sha[:16]}_source_doc.docx"
        storage.upload_file(sample_path, object_key)
        target_ref = object_key
    else:
        target_path.write_bytes(file_bytes)
        target_ref = str(target_path)

    source_id = f"kltn_nguon_{uuid.uuid4().hex[:6]}"
    job_id, created = insert_job(
        "index",
        "uit_thesis",
        source_id,
        1,
        "source_doc.docx",
        target_ref,
        sha,
    )
    if created:
        safe_enqueue_job(job_id, "index")
    return {
        "job_id": job_id,
        "status": "queued",
        "source_id": source_id,
        "filename": "source_doc.docx",
    }
