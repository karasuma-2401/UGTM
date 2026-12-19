"""Run as python -m scripts.backfill_title_hashes --corpus uit_thesis [--apply]."""
import argparse
from collections import Counter
from pathlib import Path

from app.bibliography import title_hash
from app.capacity import exceeds_budget, storage_snapshot
from app.db import connect
from app.documents import extract_document_metadata
from app.storage import StorageError, download_to_temp_file


def backfill(corpus, apply=False):
    counts = Counter()
    with connect() as con:
        rows = con.execute("""
            SELECT s.id, s.file_sha256, j.file_path, j.filename
            FROM integrity.sources s
            LEFT JOIN integrity.jobs j ON j.corpus_id = s.corpus_id
              AND j.document_key = s.source_key AND j.version = s.version
              AND j.job_type = 'index' AND j.status = 'completed'
              AND j.file_sha256 = s.file_sha256
            WHERE s.is_active AND s.corpus_id = %s AND s.title_hash IS NULL
        """, (corpus,)).fetchall()
    for row in rows:
        if not row["file_path"] or not row["file_sha256"]:
            counts["missing_file_reference"] += 1
            continue
        if "://" in row["file_path"] and not row["file_path"].startswith("s3://"):
            counts["unsupported_reference"] += 1
            continue
        try:
            with download_to_temp_file(
                row["file_path"], expected_sha256=row["file_sha256"],
                suffix=Path(row["filename"]).suffix,
            ) as path:
                digest = title_hash(extract_document_metadata(path)["title"])
        except (StorageError, ValueError, OSError, RuntimeError) as exc:
            counts[type(exc).__name__] += 1
            continue
        if not digest:
            counts["unknown_title"] += 1
            continue
        if not apply:
            counts["eligible"] += 1
            continue
        with connect() as con:
            if exceeds_budget(storage_snapshot(con)):
                raise RuntimeError("DATABASE_CAPACITY_LIMIT")
            result = con.execute("""
                UPDATE integrity.sources SET title_hash = %s
                WHERE id = %s AND file_sha256 = %s AND is_active AND title_hash IS NULL
            """, (digest, row["id"], row["file_sha256"]))
            counts["updated" if result.rowcount else "changed_since_read"] += 1
    return dict(counts)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--corpus", required=True)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    print(backfill(args.corpus, args.apply))
