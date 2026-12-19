"""Job Outbox Reconciler Engine (CP-05.2).

Recover missing publications after a database commit. Redis can redeliver
messages, so workers must still claim each attempt atomically.
"""

from __future__ import annotations

import logging
from typing import Any

from psycopg import Connection

from app.db import _get_connection, _is_valid_uuid

logger = logging.getLogger(__name__)


def mark_job_enqueued(job_id: str, con: Connection | None = None) -> bool:
    """Record that a job has been dispatched to the message broker."""
    if not _is_valid_uuid(job_id):
        return False
    with _get_connection(con) as c:
        cur = c.execute(
            """
            UPDATE integrity.jobs
            SET enqueued_at = now(), updated_at = now()
            WHERE id = %s::uuid
            """,
            (job_id,),
        )
        return cur.rowcount > 0


def safe_enqueue_job(
    job_id: str,
    job_type: str,
    con: Connection | None = None,
    *,
    countdown: int | None = None,
) -> bool:
    """Attempt immediate Celery enqueue, logging and falling back to reconciler on failure.

    Guarantees that a broker connection error never fails the API request (returns False),
    leaving the committed database record in 'queued' status for reconciliation.
    """
    if not _is_valid_uuid(job_id):
        return False

    try:
        from app.tasks import index_source, scan_document

        task = {"index": index_source, "scan": scan_document}[job_type]
        state = "queued" if countdown is None else "waiting_for_compute"
        with _get_connection(con) as c, c.transaction():
            pending = c.execute(
                """SELECT id FROM integrity.jobs WHERE id = %s::uuid AND job_type = %s
                   AND status = %s AND enqueued_at IS NULL FOR UPDATE SKIP LOCKED""",
                (job_id, job_type, state),
            ).fetchone()
            if not pending:
                return False
            if countdown is None:
                task.delay(job_id)
            else:
                task.apply_async(args=[job_id], countdown=countdown)
            mark_job_enqueued(job_id, con=c)
        return True
    except Exception:
        logger.warning("Dispatch failed for %s job %s; reconciler will retry", job_type, job_id)
        return False


def reconcile_pending_jobs(
    queued_timeout_seconds: int = 60,
    limit: int = 50,
    con: Connection | None = None,
) -> dict[str, Any]:
    """Retry unpublished work only. A long queue is not evidence of delivery failure."""
    reconciled: list[dict[str, Any]] = []
    failed: list[dict[str, Any]] = []

    with _get_connection(con) as c, c.transaction():
        candidates = c.execute(
            """
            SELECT id, job_type, status, attempt FROM integrity.jobs
            WHERE enqueued_at IS NULL
              AND (status = 'queued' OR (status = 'waiting_for_compute' AND retry_after <= now()))
              AND (reconciled_at IS NULL OR reconciled_at <= now() - make_interval(secs => %s))
            ORDER BY coalesce(retry_after, created_at), id
            LIMIT %s FOR UPDATE SKIP LOCKED
            """,
            (queued_timeout_seconds, limit),
        ).fetchall()
        all_candidates = [
            (row, "queued_gap" if row["status"] == "queued" else "overdue_waiting")
            for row in candidates
        ]
        if not all_candidates:
            return {
                "reconciled_count": 0,
                "failed_count": 0,
                "reconciled_jobs": [],
                "failed_jobs": [],
            }

        logger.info("Reconciler found %d candidate jobs for recovery", len(all_candidates))

        for row, reason in all_candidates:
            jid = str(row["id"])
            jtype = row["job_type"]

            try:
                # Dispatch to Celery task
                if jtype == "scan":
                    from app.tasks import scan_document

                    scan_document.apply_async(args=[jid])
                elif jtype == "index":
                    from app.tasks import index_source

                    index_source.apply_async(args=[jid])
                else:
                    logger.error("Unknown job_type %s during reconciliation for job %s", jtype, jid)
                    failed.append({"job_id": jid, "reason": reason, "error": f"Unknown job_type {jtype}"})
                    continue

                # Mark enqueued and reconciled in DB
                c.execute(
                    """
                    UPDATE integrity.jobs
                    SET enqueued_at = now(),
                        reconciled_at = now(),
                        updated_at = now()
                    WHERE id = %s::uuid
                    """,
                    (jid,),
                )
                reconciled.append({
                    "job_id": jid,
                    "job_type": jtype,
                    "reason": reason,
                    "attempt": row.get("attempt") or 1,
                })
                logger.info("Reconciled job %s (type=%s, reason=%s)", jid, jtype, reason)

            except Exception as exc:
                logger.warning("Failed to reconcile job %s: %s", jid, type(exc).__name__)
                c.execute(
                    """
                    UPDATE integrity.jobs
                    SET reconciled_at = now(),
                        updated_at = now()
                    WHERE id = %s::uuid
                    """,
                    (jid,),
                )
                failed.append({
                    "job_id": jid,
                    "job_type": jtype,
                    "reason": reason,
                    "error": type(exc).__name__,
                })

    return {
        "reconciled_count": len(reconciled),
        "failed_count": len(failed),
        "reconciled_jobs": reconciled,
        "failed_jobs": failed,
    }

