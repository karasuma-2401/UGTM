"""Prepare reviewed, idempotent library metadata SQL; never connect to a database.

Input is an authorized export of active AI source metadata, without vectors or document text.
Missing bibliography fields remain empty. Ambiguous names require explicit overrides.
Supports both strict initial `insert` mode and safe `backfill` mode for enriching metadata
and optional `library/legacy/...` document bindings.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import uuid

KEY = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$")
HASH = re.compile(r"^[a-f0-9]{64}$")
DOC_KEY = re.compile(r"^library/legacy/[A-Za-z0-9._/-]+$")
DISPLAY = re.compile(r"^(?P<title>.+) — (?P<authors>.+) \([^()\r\n]+\.(?:pdf|docx)\)$", re.I)
FIELDS = {
    "title",
    "abstract",
    "authors",
    "advisor",
    "department",
    "academic_year",
    "semester",
    "keywords",
    "document_object_key",
    "document_file_name",
    "document_file_size",
    "document_page_count",
}


def text(value: object, limit: int, required: bool = False) -> str:
    if not isinstance(value, str) or "\0" in value:
        raise ValueError("Invalid text field")
    normalized = re.sub(r"\s+", " ", value).strip()
    if len(normalized) > limit or (required and not normalized):
        raise ValueError("Missing or oversized text field")
    return normalized


def optional_text(value: object, limit: int) -> str | None:
    if value is None or value == "":
        return None
    return text(value, limit, required=True)


def optional_positive_int(value: object, field_name: str) -> int | None:
    if value is None or value == "":
        return None
    if type(value) is not int or value <= 0:
        raise ValueError(f"Invalid {field_name}; expected positive integer")
    return value


def string_list(value: object, limit: int, item_limit: int) -> list[str]:
    if not isinstance(value, list) or len(value) > limit:
        raise ValueError("Invalid list field")
    return list(dict.fromkeys(text(item, item_limit, required=True) for item in value))


def validate_document_fields(
    object_key: str | None,
    file_name: str | None,
    file_size: int | None,
    page_count: int | None,
) -> tuple[str | None, str | None, int | None, int | None]:
    if object_key is None and file_name is None:
        if file_size is not None or page_count is not None:
            raise ValueError("Document size/page count requires document_object_key and document_file_name")
        return None, None, None, None
    if not object_key or not file_name:
        raise ValueError("document_object_key and document_file_name must be provided together")
    if ".." in object_key or "\\" in object_key or not DOC_KEY.fullmatch(object_key):
        raise ValueError("document_object_key must stay under library/legacy/ without traversal")
    if "/" in file_name or "\\" in file_name or any(ord(ch) < 32 for ch in file_name):
        raise ValueError("document_file_name contains invalid path or control characters")
    return object_key, file_name, file_size, page_count


def prepare(sources: list[dict], overrides: dict[str, dict] | None = None) -> dict:
    if any(not isinstance(source, dict) for source in sources):
        raise ValueError("Each source export row must be an object")
    overrides = overrides or {}
    ready, review, duplicates = [], [], []
    seen_keys: set[tuple[str, str]] = set()
    seen_hashes: dict[tuple[str, str], str] = {}
    for source in sources:
        key = str(source.get("source_key", ""))
        corpus = str(source.get("corpus_id", ""))
        try:
            if not KEY.fullmatch(key) or not KEY.fullmatch(corpus) or not key.startswith("kltn-"):
                raise ValueError("Not an approved historical thesis source key")
            version = source.get("version")
            digest = source.get("file_sha256", "")
            if type(version) is not int or version < 1 or not isinstance(digest, str) or not HASH.fullmatch(digest):
                raise ValueError("Invalid source version or SHA-256")
            if (corpus, key) in seen_keys:
                raise ValueError("Duplicate source key; select exactly one active version")
            seen_keys.add((corpus, key))
            override = overrides.get(f"{corpus}:{key}", overrides.get(key, {}))
            if not isinstance(override, dict) or set(override) - FIELDS:
                raise ValueError("Unknown metadata override field")
            display = DISPLAY.fullmatch(source.get("filename", ""))
            title = override.get("title", display["title"] if display else "")
            raw_authors = display["authors"] if display else ""
            authors = override.get("authors", re.split(r"\s+[-–—&]\s+|\s*[;,]\s*", raw_authors) if raw_authors else [])
            title = text(title, 500, required=True)
            authors = string_list(authors, 10, 200)
            if not authors or any("@" in author or re.search(r"\d", author) for author in authors):
                raise ValueError("Author names need review; do not publish emails or student codes")
            academic_year = text(override.get("academic_year", ""), 20)
            if academic_year and (not re.fullmatch(r"\d{4}-\d{4}", academic_year)
                                  or int(academic_year[5:]) != int(academic_year[:4]) + 1):
                raise ValueError("Academic year needs review")

            doc_key, doc_name, doc_size, doc_pages = validate_document_fields(
                optional_text(override.get("document_object_key", source.get("document_object_key")), 500),
                optional_text(override.get("document_file_name", source.get("document_file_name")), 255),
                optional_positive_int(
                    override.get("document_file_size", source.get("document_file_size")),
                    "document_file_size",
                ),
                optional_positive_int(
                    override.get("document_page_count", source.get("document_page_count")),
                    "document_page_count",
                ),
            )

            identity = hashlib.sha256(f"{corpus}\0{key}".encode()).digest()
            entry = {
                "id": str(uuid.UUID(bytes=identity[:16])),
                "slug": "khoa-luan-cu-" + identity.hex(),
                "source_corpus_id": corpus,
                "source_key": key,
                "source_version": version,
                "source_file_sha256": digest,
                "title": title,
                "abstract": text(override.get("abstract", ""), 10000),
                "authors": authors,
                "advisor": text(override.get("advisor", ""), 200),
                "department": text(override.get("department", ""), 100),
                "academic_year": academic_year,
                "semester": text(override.get("semester", ""), 100),
                "keywords": string_list(override.get("keywords", []), 20, 100),
                "document_object_key": doc_key,
                "document_file_name": doc_name,
                "document_file_size": doc_size,
                "document_page_count": doc_pages,
            }
            hash_key = (corpus, digest)
            if hash_key in seen_hashes:
                duplicates.append({"source_key": key, "same_file_as": seen_hashes[hash_key]})
                continue
            seen_hashes[hash_key] = key
            ready.append(entry)
        except (ValueError, TypeError) as error:
            review.append({"corpus_id": corpus, "source_key": key, "reason": str(error)})
    unknown_overrides = set(overrides) - {key for _, key in seen_keys} - {f"{corpus}:{key}" for corpus, key in seen_keys}
    if unknown_overrides:
        raise ValueError("Overrides contain source keys absent from the export")
    return {"schema_version": 2, "ready": ready, "needs_review": review, "duplicates": duplicates}


def sql_for(plan: dict, mode: str = "insert") -> str:
    if mode not in {"insert", "backfill"}:
        raise ValueError("mode must be 'insert' or 'backfill'")
    if plan["needs_review"] or not plan["ready"]:
        raise ValueError("Resolve all metadata review items before generating import SQL")
    payload = json.dumps(plan["ready"], ensure_ascii=False, separators=(",", ":"))
    tag = "$library_" + hashlib.sha256(payload.encode()).hexdigest()[:16] + "$"
    while tag in payload:
        tag = tag[:-1] + "x$"
    columns = (
        "id uuid, slug text, source_corpus_id text, source_key text, source_version integer, "
        "source_file_sha256 text, title text, abstract text, authors text[], advisor text, "
        "department text, academic_year text, semester text, keywords text[], "
        "document_object_key text, document_file_name text, document_file_size bigint, document_page_count integer"
    )
    names = (
        "id, slug, source_corpus_id, source_key, source_version, source_file_sha256, "
        "title, abstract, authors, advisor, department, academic_year, semester, keywords, "
        "document_object_key, document_file_name, document_file_size, document_page_count"
    )

    if mode == "backfill":
        return f"""-- Generated metadata & document backfill SQL. Review the plan and back up the target database first.
-- Requires migrations AddImportedThesisPublications and AddImportedThesisDocumentMetadata.
-- Only enriches rows matching (source_corpus_id, source_key) with identical SHA-256; never clears existing non-empty fields.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
CREATE TEMP TABLE library_import_input ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset({tag}{payload}{tag}::jsonb) AS input({columns});
LOCK TABLE thesis.imported_thesis_publication IN SHARE ROW EXCLUSIVE MODE;
DO $verify_library$
BEGIN
  IF EXISTS (
    SELECT 1 FROM library_import_input incoming
    JOIN thesis.imported_thesis_publication existing
      ON existing.source_corpus_id = incoming.source_corpus_id
     AND existing.source_key = incoming.source_key
    WHERE existing.source_file_sha256 IS DISTINCT FROM incoming.source_file_sha256
  ) THEN RAISE EXCEPTION 'Backfill SHA-256 conflicts with an existing source_key; no changes applied';
  END IF;
  IF EXISTS (
    SELECT 1 FROM library_import_input incoming
    JOIN thesis.imported_thesis_publication existing
      ON existing.source_corpus_id = incoming.source_corpus_id
     AND existing.source_file_sha256 = incoming.source_file_sha256
     AND existing.source_key IS DISTINCT FROM incoming.source_key
  ) THEN RAISE EXCEPTION 'Backfill SHA-256 already exists under a different source_key; no changes applied';
  END IF;
END $verify_library$;
INSERT INTO thesis.imported_thesis_publication ({names}, published_at)
SELECT {names}, CURRENT_TIMESTAMP FROM library_import_input
ON CONFLICT (source_corpus_id, source_key) DO UPDATE SET
  title = CASE WHEN length(btrim(EXCLUDED.title)) > 0 THEN EXCLUDED.title ELSE thesis.imported_thesis_publication.title END,
  abstract = CASE WHEN length(btrim(EXCLUDED.abstract)) > 0 THEN EXCLUDED.abstract ELSE thesis.imported_thesis_publication.abstract END,
  authors = CASE WHEN cardinality(EXCLUDED.authors) > 0 THEN EXCLUDED.authors ELSE thesis.imported_thesis_publication.authors END,
  advisor = CASE WHEN length(btrim(EXCLUDED.advisor)) > 0 THEN EXCLUDED.advisor ELSE thesis.imported_thesis_publication.advisor END,
  department = CASE WHEN length(btrim(EXCLUDED.department)) > 0 THEN EXCLUDED.department ELSE thesis.imported_thesis_publication.department END,
  academic_year = CASE WHEN length(btrim(EXCLUDED.academic_year)) > 0 THEN EXCLUDED.academic_year ELSE thesis.imported_thesis_publication.academic_year END,
  semester = CASE WHEN length(btrim(EXCLUDED.semester)) > 0 THEN EXCLUDED.semester ELSE thesis.imported_thesis_publication.semester END,
  keywords = CASE WHEN cardinality(EXCLUDED.keywords) > 0 THEN EXCLUDED.keywords ELSE thesis.imported_thesis_publication.keywords END,
  document_object_key = COALESCE(EXCLUDED.document_object_key, thesis.imported_thesis_publication.document_object_key),
  document_file_name = COALESCE(EXCLUDED.document_file_name, thesis.imported_thesis_publication.document_file_name),
  document_file_size = COALESCE(EXCLUDED.document_file_size, thesis.imported_thesis_publication.document_file_size),
  document_page_count = COALESCE(EXCLUDED.document_page_count, thesis.imported_thesis_publication.document_page_count)
WHERE thesis.imported_thesis_publication.source_file_sha256 = EXCLUDED.source_file_sha256;
SELECT count(*) AS backfilled_metadata_rows FROM library_import_input;
COMMIT;
"""

    comparable = names.removeprefix("id, ").split(", ")
    old = ", ".join("existing." + name for name in comparable)
    new = ", ".join("incoming." + name for name in comparable)
    return f"""-- Generated metadata import. Review the plan and back up the target database first.
-- Requires migrations AddImportedThesisPublications and AddImportedThesisDocumentMetadata. Does not modify AI sources, vectors or file grants.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
CREATE TEMP TABLE library_import_input ON COMMIT DROP AS
SELECT * FROM jsonb_to_recordset({tag}{payload}{tag}::jsonb) AS input({columns});
LOCK TABLE thesis.imported_thesis_publication IN SHARE ROW EXCLUSIVE MODE;
DO $verify_library$
BEGIN
  IF EXISTS (
    SELECT 1 FROM library_import_input incoming
    JOIN thesis.imported_thesis_publication existing
      ON (existing.source_corpus_id = incoming.source_corpus_id AND existing.source_key = incoming.source_key)
      OR (existing.source_corpus_id = incoming.source_corpus_id AND existing.source_file_sha256 = incoming.source_file_sha256)
      OR existing.slug = incoming.slug
    WHERE ({old}) IS DISTINCT FROM ({new})
  ) THEN RAISE EXCEPTION 'Imported library metadata conflicts with existing rows; no changes applied';
  END IF;
END $verify_library$;
INSERT INTO thesis.imported_thesis_publication ({names}, published_at)
SELECT {names}, CURRENT_TIMESTAMP FROM library_import_input
ON CONFLICT DO NOTHING;
SELECT count(*) AS reviewed_metadata_rows FROM library_import_input;
COMMIT;
"""


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources-json", type=Path, required=True)
    parser.add_argument("--overrides-json", type=Path)
    parser.add_argument("--plan-out", type=Path, required=True)
    parser.add_argument("--sql-out", type=Path)
    parser.add_argument("--mode", choices=("insert", "backfill"), default="insert")
    args = parser.parse_args()
    sources = json.loads(args.sources_json.read_text(encoding="utf-8-sig"))
    if not isinstance(sources, list):
        parser.error("Source export must be a JSON array")
    overrides = json.loads(args.overrides_json.read_text(encoding="utf-8-sig")) if args.overrides_json else {}
    if not isinstance(overrides, dict):
        parser.error("Metadata overrides must be a JSON object")
    plan = prepare(sources, overrides)
    args.plan_out.parent.mkdir(parents=True, exist_ok=True)
    args.plan_out.write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"ready": len(plan["ready"]), "needs_review": len(plan["needs_review"]), "duplicates": len(plan["duplicates"])}))
    if plan["needs_review"]:
        return 2
    if args.sql_out:
        args.sql_out.parent.mkdir(parents=True, exist_ok=True)
        args.sql_out.write_text(sql_for(plan, mode=args.mode), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
