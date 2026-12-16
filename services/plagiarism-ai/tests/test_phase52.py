from collections import Counter

from types import SimpleNamespace
from unittest.mock import Mock
from contextlib import nullcontext

import pytest

from app.evidence_gate import confirmed, needs_reverse, reverse_checks
from scripts.phase5_cases import examples
from scripts.phase51_challenge import challenge
from scripts.phase52_benchmark import compare, decision
from scripts.phase52_cases import independent
from scripts.phase52_validation import validation


def test_new_topics_have_positive_and_negative_controls():
    cases = list(independent())
    used = {text for _, _, q, s, _ in [*examples(), *challenge()] for text in (q, s)}
    assert len(cases) == 48
    assert Counter(r[1] for r in cases) == dict(
        translation=12, bilingual_negative=12, paraphrase=12, same_topic=12)
    assert not used.intersection(text for _, _, q, s, _ in cases for text in (q, s))
    assert all(label == int(kind in {"translation", "paraphrase"}) for _, kind, _, _, label in cases)
    used.update(text for _, _, q, s, _ in cases for text in (q, s))
    assert len(list(validation())) == 40
    assert not used.intersection(text for _, _, q, s, _ in validation() for text in (q, s))


def test_semantic_review_needs_balanced_substantial_passages():
    query = "This is a sufficiently long passage about the condition of the road."
    source = "Đây là đoạn mô tả tình trạng của tuyến đường này."
    assert needs_reverse(query, source, .04, .75, .98)
    assert needs_reverse(query, source, .04, .82, .91)
    assert not needs_reverse(query, source, .04, .82, .99)
    assert not needs_reverse(query, source, .04, .64, .99)
    assert not needs_reverse("Short text", source, .10, .75, .99)
    assert not needs_reverse(query * 5, source, .10, .75, .99)
    assert confirmed(.72, .95) and confirmed(.95, .72)
    assert not confirmed(.87, .72) and not confirmed(.99, float("nan"))


def test_reverse_checks_are_bounded_and_do_not_mix_up_sources():
    pairs = [(SimpleNamespace(text="query " * 10, chunk_no=i // 2),
              dict(source_text=f"source {i} " * 5, dense_score=.74, lexical_score=.12))
             for i in range(80)]
    rerank = Mock(return_value=[.99] + [.1] * 31)
    assert reverse_checks(pairs, [.8, .9] * 40, rerank) == {79: .99}
    sent = rerank.call_args.args[0]
    assert len(sent) == 32
    assert sent[0] == ["source 79 " * 5, "query " * 10]
    assert len({int(pair[0].split()[1]) // 2 for pair in sent}) == 32
    assert not reverse_checks(pairs, [.01] * 80, rerank)
    rerank.assert_called_once()


def test_diagnostic_stages_and_translation_without_offsets():
    _, _, q, s, _ = list(independent())[2]

    def pair(lex, dense, score):
        return ("external", "translation", 1, [], lex, dense, score, q, s)

    assert decision(pair(.05, .52, .99), True) == "prefilter"
    assert decision(pair(.20, .78, .50), False) == "initial"
    assert decision(pair(.05, .75, .89), False) == "evidence"
    old = pair(.05, .85, .98)
    assert decision(old, False) == decision(old, True) == "heuristic"
    new = pair(.05, .75, .98)
    result = compare([new], lambda pairs, batch_size: [.96])
    assert result["baseline"]["missed"] == {1: "evidence"}
    assert result["candidate"]["tags"] == {"translation": 1}
    assert not new[3]


@pytest.mark.parametrize("enabled,failure", [(True, False), (False, False), (True, True)])
def test_worker_optional_review(monkeypatch, enabled, failure):
    from app import tasks
    from app.documents import Chunk
    from app.inference import InferenceUnavailableError

    _, _, query, source, _ = list(independent())[2]
    chunk = Chunk(chunk_no=0, text=query, page_number=25, start_offset=0, end_offset=len(query))
    job = dict(id="fixture", document_key="test", status="queued", job_type="scan",
               corpus_id="test", version=1)
    hit = dict(source_text=source, source_key="ref", source_version=1, source_filename="ref.pdf",
               source_chunk_no=25, source_page=26, source_start=0, source_end=len(source),
               rrf_score=.01, lexical_score=.05, dense_score=.75)
    con = Mock()
    con.execute.return_value.fetchone.return_value = {"n": 1}
    monkeypatch.setattr(tasks, "connect", lambda: nullcontext(con))
    monkeypatch.setattr(tasks, "get_job", lambda _: job)
    monkeypatch.setattr(tasks, "parse_job", lambda _: [chunk])
    monkeypatch.setattr(tasks.settings, "classifier_enabled", False)
    monkeypatch.setattr(tasks.settings, "bidirectional_review_enabled", enabled)
    for name in ("record_job_checkpoint", "record_job_heartbeat", "transition_job_status", "set_status"):
        monkeypatch.setattr(tasks, name, Mock(return_value=True))
    monkeypatch.setattr("app.models.encode_texts", Mock(return_value=[[.1]]))
    monkeypatch.setattr("app.search.retrieve_batch", Mock(return_value=[[hit]]))
    scores = Mock(side_effect=[[.98], InferenceUnavailableError("offline") if failure else [.96]])
    monkeypatch.setattr("app.models.rerank_pairs", scores)
    tasks.scan_document("fixture")
    assert scores.call_count == 1 + int(enabled)
    report = con.execute.call_args.args[1][0].obj
    if enabled and not failure:
        finding, = report["findings"]
        assert finding["decision_source"] == "semantic_review"
        assert finding["possible_translation"]
        assert not finding["aligned_spans"]
        assert finding["feature_values"]["reverse_reranker_score"] == .96
    else:
        assert not report["findings"]
