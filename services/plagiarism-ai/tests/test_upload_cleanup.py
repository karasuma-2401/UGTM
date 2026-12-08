import base64
import io
import uuid
import zipfile
from email.charset import BASE64, QP, Charset
from email.header import Header
from unittest.mock import MagicMock
from urllib.parse import quote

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


@pytest.mark.parametrize("endpoint,key", [
    ("/api/v1/scans", "submission_id"),
    ("/api/v1/corpus/documents", "source_id"),
])
@pytest.mark.parametrize("filename", ["Cuối kì.pdf", "Luận văn.docx"])
@pytest.mark.parametrize("encoding", [None, BASE64, QP])
def test_upload_accepts_unicode_and_dotnet_encoded_filenames(monkeypatch, endpoint, key, filename, encoding):
    storage = FakeStorage()
    monkeypatch.setattr("app.main.get_storage", lambda: storage)
    insert = MagicMock(return_value=(str(uuid.uuid4()), True))
    monkeypatch.setattr("app.main.insert_job", insert)
    monkeypatch.setattr("app.main.safe_enqueue_job", MagicMock())

    if encoding is None:
        wire_filename = filename
    else:
        charset = Charset("utf-8")
        charset.header_encoding = encoding
        wire_filename = Header(filename, charset).encode()

    payload = b"%PDF-1.4\n%test-payload\n"
    if filename.endswith(".docx"):
        output = io.BytesIO()
        with zipfile.ZipFile(output, "w") as archive:
            archive.writestr("word/document.xml", "<document/>")
        payload = output.getvalue()

    # Match .NET's multipart header on the wire. Its filename* is ignored by
    # python-multipart, leaving the MIME encoded filename as UploadFile.filename.
    fields = {"corpus_id": "default", key: "unicode-upload", "version": "1"}
    body = b"".join(
        f'--upload-test\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode()
        for name, value in fields.items()
    ) + (
        b'--upload-test\r\nContent-Disposition: form-data; name="file"; filename="'
        + wire_filename.encode("utf-8")
        + f'"; filename*=utf-8\'\'{quote(filename)}\r\nContent-Type: application/octet-stream\r\n\r\n'.encode()
        + payload
        + b"\r\n--upload-test--\r\n"
    )
    response = TestClient(app).post(
        endpoint,
        headers={"X-API-Key": settings.api_key, "Content-Type": "multipart/form-data; boundary=upload-test"},
        content=body,
    )

    assert response.status_code == 202, response.text
    assert insert.call_args.args[4] == filename
    assert storage.uploaded[0].endswith("_" + filename)


@pytest.mark.parametrize("filename,payload", [
    ("Cuối kì.pdf", b"not a PDF"),
    ("Luận văn.docx", b"not a DOCX"),
    ("Luận văn.doc", b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"),
])
def test_encoded_filename_does_not_bypass_document_validation(monkeypatch, filename, payload):
    storage = FakeStorage()
    monkeypatch.setattr("app.main.get_storage", lambda: storage)
    wire_filename = "=?utf-8?B?" + base64.b64encode(filename.encode()).decode() + "?="
    response = TestClient(app).post(
        "/api/v1/scans",
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", "submission_id": "invalid-unicode", "version": "1"},
        files={"file": (wire_filename, payload, "application/octet-stream")},
    )
    assert response.status_code == 415
    assert storage.uploaded == []


def test_upload_rejects_filename_with_unknown_encoding():
    response = TestClient(app).post(
        "/api/v1/scans",
        headers={"X-API-Key": settings.api_key},
        data={"corpus_id": "default", "submission_id": "bad-encoding", "version": "1"},
        files={"file": ("=?unknown-charset?B?cmVwb3J0LnBkZg==?=", b"%PDF-1.4", "application/pdf")},
    )
    assert response.status_code == 400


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
