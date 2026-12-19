from unittest.mock import MagicMock

import pytest

from app.evidence_gate import heuristic_review, verified
from app.review import annotate_report
from scripts.phase5_benchmark import calibrate, check_idle, citations, halfvec_comparison, metrics
from scripts.phase5_cases import examples
from scripts.audit_source_ranking import summarize
from scripts.phase51_cases import SAMPLES
from scripts.phase51_challenge import challenge


def test_topics_and_labels_are_independent():
    rows = list(examples())
    texts = [{text for split, _, q, s, _ in rows if split == name for text in [q, s]}
             for name in ("calibration", "holdout")]
    assert texts[0].isdisjoint(texts[1])
    assert len(rows) == 60
    assert all(q != s for _, kind, q, s, _ in rows if kind != "copy")


def test_production_boundaries():
    assert heuristic_review(.65, 0, 0)
    assert not heuristic_review(.64, .67, 1)
    assert heuristic_review(.1, .68, .67)
    assert verified([object()], 0, 0, 0)
    assert verified([], .25, .75, .90)
    assert not verified([], .24, .78, .9399)
    assert verified([], 0, .78, .94)


def test_threshold_uses_only_calibration_and_ties_keep_default():
    def row(split, label, score):
        return (split, "paraphrase", label, [], 0, .8, score)

    rows = [row("calibration", 1, .95), row("calibration", 0, .2),
            row("holdout", 1, .91), row("holdout", 0, .2)]
    assert calibrate(rows)["proposed"] == .94
    rows[0] = row("calibration", 1, .91)
    assert calibrate(rows)["proposed"] == .90


def test_citations_and_false_alarms():
    assert citations()["correct"] == dict(quoted=12, missing_quotes=12, wrong_source=12, missing_reference=12)
    assert metrics([0, 0, 1], [True, False, True])["fpr"] == .5
    assert metrics([1], [False])["precision"] is None
    with pytest.raises(ValueError):
        metrics([1], [])


def test_busy_worker_blocks_model_calls():
    con = MagicMock()
    con.execute.return_value.fetchone.return_value = {"busy": True}
    with pytest.raises(RuntimeError, match="busy"):
        check_idle(con)


def test_literal_match_is_not_proof_of_unique_source():
    samples = [dict(source_key="b", content="a repeated passage", page_number=24, chunk_no=33)]
    hits = [[dict(source_key=k, source_text="a repeated passage") for k in ("a", "b")]]
    result = summarize(samples, hits)
    assert result["top1"] == 0
    assert result["literal_first"] == result["top5"] == 1
    assert result["misses"] == [[1, 2, 2, 0]]
    with pytest.raises(ValueError):
        summarize(samples, [])


def test_reviewed_sources_are_disjoint_and_have_bilingual_controls():
    assert len({row[0] for row in SAMPLES}) == len(SAMPLES) == 8
    for _, page, _, rewrite, translation, negative in SAMPLES:
        assert page > 15
        assert len({rewrite, translation, negative}) == 3


def test_challenge_is_independent_and_has_controls():
    rows = list(challenge())
    assert len(rows) == 24 and sum(row[-1] for row in rows) == 16
    original = {text for _, _, q, s, _ in examples() for text in (q, s)}
    assert not original.intersection(text for _, _, q, s, _ in rows for text in (q, s))
    assert all(split == "external" for split, *_ in rows)


def test_language_hint_uses_distinct_evidence():
    from app.review import language_hint
    assert language_hint("The service logs errors if the task waits for input.") == "en"
    assert language_hint("the the the the the the the the") is None
    assert language_hint("Hệ thống lưu lỗi nếu tác vụ chờ dữ liệu.") == "vi"


def test_external_only_sends_only_selected_pairs_and_counts_false_tags():
    from scripts.phase5_benchmark import score_pairs
    from contextlib import nullcontext

    con = MagicMock()
    con.execute.return_value.fetchone.return_value = {"busy": False}
    con.execute.return_value.fetchall.return_value = [{"score": 0.0}]
    query = "The service logs errors if the task waits for input."
    reference = "Việc phân tích thời tiết đòi hỏi nhiều trạm quan sát."
    encode = MagicMock(return_value=[[1., 0.], [1., 0.]])
    rerank = MagicMock(return_value=[.99])
    case = ("external", "bilingual_negative", query, reference, 0)
    result = score_pairs(lambda: nullcontext(con), encode, rerank, [case], external_only=True)
    encode.assert_called_once_with([query, reference], batch_size=16)
    rerank.assert_called_once_with([[query, reference]], batch_size=16)
    assert result["external"]["false_translation_tags"] == 1
    assert "calibration" not in result


def test_exact_priority_precedes_cutoff_and_preserves_exclusions(monkeypatch):
    from app import search

    con = MagicMock()
    con.__enter__.return_value = con
    con.execute.return_value.fetchall.return_value = []
    monkeypatch.setattr(search, "connect", lambda: con)
    options = dict(exclude_source_keys=["own"], exclude_document_family="family", fused_k=3)
    search.retrieve("body", [1.0] * 1024, "test", con=con, **options)
    search.retrieve_batch(["body"], [[1.0] * 1024], "test", **options)
    single, batch = [call.args for call in con.execute.call_args_list if len(call.args) == 2]
    for sql, params in (single, batch):
        assert sql.count("%s") == len(params)
        assert params.count(["own"]) == params.count("family") == 2
        assert params[-1] == 3
    assert "ORDER BY (c.content = %s) DESC, f.rrf_score DESC, c.id" in single[0]
    assert "ORDER BY (c.content = q.q_text) DESC, f.rrf_score DESC, c.id" in batch[0]
    assert "ORDER BY f.q_idx, f.candidate_rank" in batch[0]


def test_translation_without_sentence_alignment():
    english = "This is a short description of the evaluation method."
    vi = "Đây là một mô tả ngắn về phương pháp đánh giá."
    row = dict(submission_text=english, source_text=vi, dense_score=.8, reranker_score=.96)
    findings = [row, dict(row, source_text=english), dict(row, dense_score=.6), dict(row, reranker_score=.9)]
    annotate_report({"findings": findings}, {})
    assert [bool(f.get("possible_translation")) for f in findings] == [True, False, False, False]
    assert "aligned_spans" not in row


def test_halfvec_comparison_requires_paired_settings(tmp_path):
    path = tmp_path / "index.csv"
    path.write_text("mode,queries,ef_search,recall_at_50,top1_matches,index_bytes,median_ms\n"
                    "vector,80,100,.99,80,500,14\nhalfvec,80,100,.98,80,170,4\n")
    assert halfvec_comparison(path)["recall_at_50_delta_pp"] == -1
    path.write_text(path.read_text().replace("halfvec,80", "halfvec,60"))
    with pytest.raises(ValueError):
        halfvec_comparison(path)
