from __future__ import annotations

import json
import uuid
from pathlib import Path
from unittest.mock import patch

import pytest
import redis

from app.celery_app import celery_app
from app.config import settings
from app.db import connect, get_job
from app.main import insert_job


def test_archive_admission_and_group_exclusion(monkeypatch):
    from app import tasks
    from app.documents import Chunk
    from app.search import retrieve_batch
    from app.main import retry_job
    from fastapi import HTTPException
    from scripts.deactivate_source import deactivate

    corpus = f"archive_{uuid.uuid4().hex}"
    key = f"final-submission-{uuid.uuid4()}"
    group = uuid.uuid4()
    text = "A unique archival document for testing similarity retrieval."
    vector = [0.01] * 1024
    monkeypatch.setattr(tasks, "parse_job", lambda job: [Chunk(0, 1, 0, len(text), text)])

    def submit(source, version, digest, owner=group):
        job, created = insert_job("index", corpus, source, version, "test.pdf",
                                  "/tmp/test.pdf", digest * 64, owner)
        assert created
        tasks.index_source(job)
        return get_job(job)

    try:
        with patch("app.models.encode_texts", return_value=[vector]) as encode:
            result = submit(key, 3, "a")
            assert result["status"] == "completed"
            family = f"ugtm-group-{group}"
            assert result["document_family"] == family
            assert retrieve_batch([text], [vector], corpus, exclude_document_family=family) == [[]]
            assert retrieve_batch([text], [vector], corpus, exclude_document_family="other")[0]
            duplicate = submit("other", 1, "a")
            assert duplicate["error_code"] == "CORPUS_DUPLICATE_FILE"
            stale = submit(key, 2, "b")
            assert stale["error_code"] == "CORPUS_VERSION_SUPERSEDED"
            assert submit(key, 4, "c", uuid.uuid4())["error_code"] == "CORPUS_GROUP_CONFLICT"
            assert encode.call_count == 1

            def concurrent_index(*args, **kwargs):
                with connect() as con:
                    con.execute(
                        """INSERT INTO integrity.sources
                           (corpus_id, source_key, version, filename, file_sha256, is_active)
                           VALUES (%s, 'winner', 1, 'winner.pdf', %s, TRUE)""", (corpus, "d" * 64)
                    )
                return [vector]

            encode.side_effect = concurrent_index
            assert submit("late", 1, "d")["error_code"] == "CORPUS_DUPLICATE_FILE"
            assert deactivate(corpus, key, 3) == "a" * 64
            with pytest.raises(ValueError, match="checksum"):
                deactivate(corpus, key, 3, "b" * 64)
            deactivate(corpus, key, 3, "a" * 64)
            assert retrieve_batch([text], [vector], corpus) == [[]]
            with patch("app.main.safe_enqueue_job") as enqueue:
                for blocked in (result, stale):
                    with pytest.raises(HTTPException) as error:
                        retry_job(blocked["id"])
                    assert error.value.status_code == 409
                retry_job(duplicate["id"])
                retry_job(duplicate["id"])
                enqueue.assert_called_once_with(str(duplicate["id"]), "index")
            encode.side_effect = None
            tasks.index_source(str(duplicate["id"]))
            assert get_job(str(duplicate["id"]))["status"] == "completed"
    finally:
        with connect() as con:
            con.execute("DELETE FROM integrity.sources WHERE corpus_id = %s", (corpus,))
            con.execute("DELETE FROM integrity.jobs WHERE corpus_id = %s", (corpus,))


def test_insert_job_persists_in_neon():
    """Verify insert_job immediately commits a queued record into Neon before enqueue."""
    unique_doc = f"queue_test_doc_{uuid.uuid4().hex[:8]}"
    test_sha = "a" * 64
    job_id, created = insert_job(
        job_type="scan",
        corpus_id="queue_test_corpus",
        document_key=unique_doc,
        version=1,
        filename="test_file.docx",
        path="/tmp/test_file.docx",
        sha=test_sha,
    )

    try:
        assert created is True
        assert job_id is not None

        # Verify job is committed in Neon
        persisted = get_job(job_id)
        assert persisted is not None
        assert persisted["job_type"] == "scan"
        assert persisted["status"] == "queued"
        assert persisted["file_sha256"] == test_sha
        assert persisted["error_code"] is None
    finally:
        with connect() as con:
            con.execute("DELETE FROM integrity.jobs WHERE id = %s::uuid;", (job_id,))


def test_enqueue_task_publishes_to_redis_broker():
    """Verify celery task message enters the Redis queue without Celery backend storage."""
    from redis.backoff import ExponentialBackoff
    from redis.retry import Retry

    retry_policy = Retry(ExponentialBackoff(cap=5, base=1), 3)
    r = redis.from_url(
        settings.redis_url,
        retry=retry_policy,
        retry_on_timeout=True,
        socket_connect_timeout=15,
        socket_timeout=15,
        socket_keepalive=True,
    )
    initial_len = r.llen("celery")

    fake_job_id = str(uuid.uuid4())
    # Publish task to Redis
    result = celery_app.send_task("app.tasks.scan_document", args=[fake_job_id])
    assert result.id is not None

    new_len = r.llen("celery")
    assert new_len >= initial_len + 1

    # Look for our published task message in the queue
    found_payload = None
    messages = r.lrange("celery", 0, -1)
    for raw in messages:
        try:
            item = json.loads(raw.decode("utf-8"))
            if item.get("headers", {}).get("id") == result.id:
                found_payload = item
                r.lrem("celery", 1, raw)
                break
        except Exception:
            continue

    assert found_payload is not None, f"Published task {result.id} not found in Redis queue"
    headers = found_payload.get("headers", {})

    # In modern Celery, task name is in headers or body
    assert headers.get("task") == "app.tasks.scan_document" or found_payload.get("task") == "app.tasks.scan_document"
    args = headers.get("argsrepr") or str(found_payload.get("body", ""))
    assert fake_job_id in args


def test_api_restart_preserves_job_records_in_neon():
    """Verify that restarting/re-importing API never loses job state in Neon."""
    unique_doc = f"restart_test_{uuid.uuid4().hex[:8]}"
    test_sha = "b" * 64

    job_id, _ = insert_job(
        job_type="scan",
        corpus_id="restart_test_corpus",
        document_key=unique_doc,
        version=1,
        filename="test_restart.docx",
        path="/tmp/test_restart.docx",
        sha=test_sha,
    )

    try:
        # Simulate API process restart by reading directly from a fresh connection
        fresh_job = get_job(job_id)
        assert fresh_job is not None
        assert str(fresh_job["id"]) == job_id
        assert fresh_job["status"] == "queued"
        assert fresh_job["file_sha256"] == test_sha
    finally:
        with connect() as con:
            con.execute("DELETE FROM integrity.jobs WHERE id = %s::uuid;", (job_id,))


def test_idempotent_duplicate_submission_handling():
    """Verify submitting same version with same content returns existing ID without error."""
    unique_doc = f"idempotent_test_{uuid.uuid4().hex[:8]}"
    test_sha = "c" * 64

    job_id_1, created_1 = insert_job(
        job_type="scan",
        corpus_id="idempotent_corpus",
        document_key=unique_doc,
        version=1,
        filename="doc.pdf",
        path="/tmp/doc.pdf",
        sha=test_sha,
    )
    assert created_1 is True

    # Resubmit identical version and content
    job_id_2, created_2 = insert_job(
        job_type="scan",
        corpus_id="idempotent_corpus",
        document_key=unique_doc,
        version=1,
        filename="doc.pdf",
        path="/tmp/doc.pdf",
        sha=test_sha,
    )
    assert created_2 is False
    assert job_id_1 == job_id_2

    # Clean up
    with connect() as con:
        con.execute("DELETE FROM integrity.jobs WHERE id = %s::uuid;", (job_id_1,))

