"""Disable one verified source for retrieval, retaining its file and chunks."""

import argparse

from app.db import connect


def deactivate(corpus, key, version, expected_sha=None):
    with connect() as con:
        con.execute("SELECT pg_advisory_xact_lock(hashtext('integrity.index_capacity'))")
        row = con.execute(
            """SELECT id, file_sha256 FROM integrity.sources
               WHERE corpus_id = %s AND source_key = %s AND version = %s
                 AND is_active FOR UPDATE""",
            (corpus, key, version),
        ).fetchone()
        if not row:
            raise ValueError("No matching active source")
        if expected_sha is not None:
            if not expected_sha or expected_sha != row["file_sha256"]:
                raise ValueError("Source checksum mismatch")
            con.execute("UPDATE integrity.sources SET is_active = FALSE WHERE id = %s", (row["id"],))
        return row["file_sha256"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--corpus", required=True)
    parser.add_argument("--source-key", required=True)
    parser.add_argument("--version", type=int, required=True)
    parser.add_argument("--apply-sha256", help="Omit for dry run. Supply the verified digest to disable.")
    args = parser.parse_args()
    digest = deactivate(args.corpus, args.source_key, args.version, args.apply_sha256)
    print("Deactivated" if args.apply_sha256 else f"Dry run. Active SHA256: {digest}")
