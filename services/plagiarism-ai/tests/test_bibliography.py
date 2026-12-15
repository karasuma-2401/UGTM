from types import SimpleNamespace

import pymupdf
import pytest
from docx import Document

from app.bibliography import Bibliography, title_hash
from app.documents import TextPage, extract_pages

TITLE = "A long study of retrieval models"
BODY = "Theo [1], một kết quả khác (Nguyễn, 2021) và [5]."
REFS = [
    "Tài liệu tham khảo",
    '[1] A. Smith, “A long study',
    'of retrieval models”, 2020. https://doi.org/10.1000/xyz',
    "Nguyễn, A. (2021). Phương pháp phân tích dữ liệu. UIT.",
    "[3] Another citation. doi:10.1000/xyz",
]


def test_pdf_table_wrapping_and_appendix():
    pages = [TextPage(5, "IV. Danh mục tài liệu tham khảo\n1 | Smith, “A long study of retrieval models”, 2020. [2] Alex, 2023."),
             TextPage(6, "Nguyễn, A.\n(2021). Tài liệu kiểm tra danh mục. UIT.\nPhụ lục A\n[3] Ignore")]
    bib = Bibliography(pages)
    assert [r.number for r in bib.entries] == [1, 2, None]
    assert bib.entries[0].title == TITLE.lower()
    assert bib.entries[2].year == "2021"


def test_word_bibliography_field(tmp_path):
    from docx.oxml import OxmlElement
    doc = Document()
    doc.add_paragraph("Introduction")
    doc.add_paragraph("References")
    wrapper = OxmlElement("w:sdt")
    content = OxmlElement("w:sdtContent")
    paragraph = doc.add_paragraph("[1] Example 2022")
    field = OxmlElement("w:instrText")
    field.text = " BIBLIOGRAPHY "
    paragraph.add_run()._r.append(field)
    content.append(paragraph._p)
    wrapper.append(content)
    doc.element.body.insert(-1, wrapper)
    path = tmp_path / "field.docx"
    doc.save(path)
    assert Bibliography(extract_pages(path)).entries[0].number == 1


@pytest.mark.parametrize("offline", [True, False])
def test_relevance_restricted_to_attributed_sentences(offline):
    from app.bibliography import check_semantic_relevance
    from app.inference import InferenceError
    from copy import deepcopy

    bib = Bibliography([TextPage(2, "\n".join(REFS), "references")])
    span = SimpleNamespace(query_start=30, query_end=39, alignment_type="paraphrase",
                           query_text="Claim [1]", source_text="Source.")
    match = bib.finding(span.query_text, [span], title_hash(TITLE), span.source_text, 30)
    match.update(submission_start=30, aligned_spans=[vars(span)], reranker_score=0.89)
    other = deepcopy(match)
    other["citation_context"]["source_attributed"] = None
    calls = []

    def rerank(pairs, batch_size):
        calls.append(pairs)
        if offline:
            raise InferenceError("offline")
        return [0.71]

    check_semantic_relevance([match, other, deepcopy(match)], rerank)
    assert calls == [[["Claim", "Source."]]]
    assert "relevance_scores" not in other["citation_context"]
    assert match["reranker_score"] == 0.89
    assert ("Chưa thể" if offline else "0,71") in match["citation_explanation"]


def test_document_audit_and_evidence():
    bib = Bibliography([TextPage(1, BODY), TextPage(2, "\n".join(REFS), "references")])
    assert bib.audit == dict(entries=3, unused_positions=[3], duplicate_positions=[1, 3],
                             unresolved=["[5]"], unresolved_count=1)
    assert bib.entries[0].url.endswith("xyz")
    span = SimpleNamespace(query_start=100, query_end=120, alignment_type="paraphrase")
    finding = bib.finding("[1]", [span], title_hash(TITLE), "", offset=100)
    far = bib.finding("An unrelated citation here [1]", [span], title_hash(TITLE), "", offset=100)
    assert far["citation_status"] == "uncertain"
    assert far["citation_context"]["source_attributed"] is None
    assert far["citation_context"]["status"] == "uncertain"
    assert far["citation_context"]["marker_status"] == "present"
    assert finding["citation_status"] == "present"
    assert finding["citation_context"]["source_attributed"] is True
    assert bib.finding(BODY, [], title_hash(TITLE), "")["citation_status"] == "uncertain"
    assert bib.finding("[1–3]", [], None, "")["citation_context"]["reference_positions"] == [1, 3]
    assert bib.finding("(Nguyễn, 2021)", [], None, "")["citation_context"]["reference_positions"] == [2]


def test_ambiguous_or_unknown_sources():
    bib = Bibliography([TextPage(1, "[1] First\n[1] Second", "references")])
    assert bib.audit["duplicate_positions"] == [1, 2]
    assert bib.finding("[1]", [], None, "")["citation_status"] == "uncertain"
    assert Bibliography([]).finding("[9]", [], None, "")["citation_status"] == "uncertain"
    assert Bibliography([]).finding("Hình [3]", [], None, "")["citation_status"] == "absent"


def test_quotes_must_cover_exact_evidence():
    text = "This sentence has more than twelve words to demonstrate direct verbatim reuse here"
    spans = [SimpleNamespace(query_text=text, alignment_type="verbatim")]
    bib = Bibliography([])
    assert bib.finding('“Other words” ' + text, spans, None, text)["citation_context"]["check_quotation"]
    assert not bib.finding('“' + text + '”', spans, None, text)["citation_context"]["check_quotation"]


@pytest.mark.parametrize("suffix", ["pdf", "docx"])
def test_extracted_sections(tmp_path, suffix):
    path = tmp_path / f"sample.{suffix}"
    lines = ["Introduction", "A result [1].", "References", '[1] Author, "A long study of retrieval models", 2021.']
    if suffix == "pdf":
        with pymupdf.open() as doc:
            for line in lines:
                doc.new_page().insert_text((50, 120), line)
            doc.save(path)
    else:
        doc = Document()
        for line in lines:
            doc.add_paragraph(line)
        doc.save(path)
    bib = Bibliography(extract_pages(path))
    assert len(bib.entries) == 1
    assert bib.entries[0].number == 1


@pytest.mark.parametrize("apply", [False, True])
def test_backfill_checks_version_and_hash(monkeypatch, apply):
    from contextlib import nullcontext
    from unittest.mock import MagicMock
    from scripts import backfill_title_hashes as tool

    db = MagicMock()
    db.execute.return_value.fetchall.return_value = [
        dict(id=5, file_path="key", file_sha256="digest", filename="file.pdf"),
        dict(id=6, file_path=None, file_sha256=None),
    ]
    db.execute.return_value.rowcount = 1
    monkeypatch.setattr(tool, "connect", lambda: nullcontext(db))
    download = MagicMock(return_value=nullcontext("local"))
    monkeypatch.setattr(tool, "download_to_temp_file", download)
    monkeypatch.setattr(tool, "extract_document_metadata", lambda path: {"title": TITLE})
    monkeypatch.setattr(tool, "storage_snapshot", lambda *a, **kw: {"limit_bytes": 0})
    assert tool.backfill("test", apply) == {
        "missing_file_reference": 1, ("updated" if apply else "eligible"): 1,
    }
    download.assert_called_once_with("key", expected_sha256="digest", suffix=".pdf")
    assert db.execute.call_count == (2 if apply else 1)
    if apply:
        sql, params = db.execute.call_args.args
        assert "AND file_sha256 = %s AND is_active AND title_hash IS NULL" in sql
        assert params == (title_hash(TITLE), 5, "digest")
