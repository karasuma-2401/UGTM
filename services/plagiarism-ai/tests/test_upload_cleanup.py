import uuid
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app


class FakeStorage:
    def __init__(self):
        self.uploaded: list[str] = []
        self.deleted: list[str] = []

    def upload_file(self, local_path, object_key: str):
        self.uploaded.append(object_key)
        return object_key

    def delete_file(self, object_key: str) -> None:
        self.deleted.append(object_key)


def _pdf_files():
    return {"file": ("report.pdf", b"%PDF-1.4\n%test-payload\n", "application/pdf")}


def _cleanup_connection(monkeypatch, referenced=None):
    connection = MagicMock()
    connection.execute.return_value.fetchone.return_value = referenced
    manager = MagicMock()
    manager.__enter__.return_value = connection
    monkeypatch.setattr("app.main.connect", lambda: manager)
    return connection


def test_start_scan_deletes_uploaded_object_on_db_failure(monkeypatch):
    _cleanup_connection(monkeypatch)
    storage = FakeStorage()
    monkeypatch.setattr("app.main.get_storage", lambda: storage)

    def failing_insert(*args, **kwargs):
        raise RuntimeError("Database connection dropped")

    monkeypatch.setattr("app.main.insert_job", failing_insert)

    client = TestClient(app, raise_server_exceptions=False)
    response = client.post(
        "/api/v1/scans",
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", "submission_id": "sub-db-fail", "version": "1"},
        files=_pdf_files(),
    )

    assert response.status_code == 500
    assert len(storage.uploaded) == 1
    assert storage.deleted == storage.uploaded


def test_add_source_deletes_uploaded_object_on_409_hash_conflict(monkeypatch):
    _cleanup_connection(monkeypatch)
    storage = FakeStorage()
    monkeypatch.setattr("app.main.get_storage", lambda: storage)

    def conflict_insert(*args, **kwargs):
        raise HTTPException(status_code=409, detail="Document version already exists with different content")

    monkeypatch.setattr("app.main.insert_job", conflict_insert)

    client = TestClient(app)
    response = client.post(
        "/api/v1/corpus/documents",
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", "source_id": "src-409", "version": "1"},
        files=_pdf_files(),
    )

    assert response.status_code == 409
    assert len(storage.uploaded) == 1
    assert storage.deleted == storage.uploaded


def test_idempotent_duplicate_deletes_new_unique_object_without_touching_existing_job_object(monkeypatch):
    storage = FakeStorage()
    existing_job_id = str(uuid.uuid4())
    existing_object_key = "uploads/original_sha_existing_report.pdf"
    storage.uploaded.append(existing_object_key)

    monkeypatch.setattr("app.main.get_storage", lambda: storage)
    monkeypatch.setattr(
        "app.main.insert_job",
        lambda *args, **kwargs: (existing_job_id, False),
    )
    enqueue = MagicMock()
    monkeypatch.setattr("app.main.safe_enqueue_job", enqueue)

    client = TestClient(app)
    response = client.post(
        "/api/v1/scans",
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", "submission_id": "sub-dup", "version": "1"},
        files=_pdf_files(),
    )

    assert response.status_code == 202
    assert response.json() == {"job_id": existing_job_id, "status": "existing"}
    assert len(storage.uploaded) == 2
    newly_uploaded_key = storage.uploaded[1]
    assert newly_uploaded_key != existing_object_key
    assert storage.deleted == [newly_uploaded_key]
    assert existing_object_key not in storage.deleted
    enqueue.assert_not_called()


@pytest.mark.parametrize("endpoint,key", [
    ("/api/v1/scans", "submission_id"),
    ("/api/v1/corpus/documents", "source_id"),
])
def test_lost_commit_acknowledgement_preserves_referenced_upload(monkeypatch, endpoint, key):
    storage = FakeStorage()
    monkeypatch.setattr("app.main.get_storage", lambda: storage)
    connection = _cleanup_connection(monkeypatch, referenced={"exists": 1})

    def lost_acknowledgement(*args):
        raise ConnectionError("Commit acknowledgement lost")

    monkeypatch.setattr("app.main.insert_job", lost_acknowledgement)
    response = TestClient(app, raise_server_exceptions=False).post(
        endpoint,
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", key: "committed", "version": "1"},
        files=_pdf_files(),
    )
    assert response.status_code == 500
    assert len(storage.uploaded) == 1
    assert storage.deleted == []
    assert "pg_advisory_xact_lock" in connection.execute.call_args_list[1].args[0]


def test_cleanup_retains_upload_when_database_is_unavailable(monkeypatch):
    from app.main import _cleanup_unattached_upload

    storage = FakeStorage()
    monkeypatch.setattr("app.main.get_storage", lambda: storage)
    monkeypatch.setattr("app.main.connect", MagicMock(side_effect=ConnectionError("DB unavailable")))
    _cleanup_unattached_upload("uploads/uncertain.pdf")
    assert storage.deleted == []


def test_add_source_idempotent_duplicate_deletes_new_unique_object(monkeypatch):
    storage = FakeStorage()
    existing_job_id = str(uuid.uuid4())
    existing_object_key = "uploads/original_source_object.pdf"
    storage.uploaded.append(existing_object_key)

    monkeypatch.setattr("app.main.get_storage", lambda: storage)
    monkeypatch.setattr(
        "app.main.insert_job",
        lambda *args, **kwargs: (existing_job_id, False),
    )
    enqueue = MagicMock()
    monkeypatch.setattr("app.main.safe_enqueue_job", enqueue)

    client = TestClient(app)
    response = client.post(
        "/api/v1/corpus/documents",
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", "source_id": "src-dup", "version": "1"},
        files=_pdf_files(),
    )

    assert response.status_code == 202
    assert response.json() == {"job_id": existing_job_id, "status": "existing"}
    newly_uploaded_key = storage.uploaded[1]
    assert newly_uploaded_key != existing_object_key
    assert storage.deleted == [newly_uploaded_key]
    assert existing_object_key not in storage.deleted
    enqueue.assert_not_called()
