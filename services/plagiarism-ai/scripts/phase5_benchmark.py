"""Phase 5 diagnostics. Run as python -m scripts.phase5_benchmark [--worker].

Default mode never contacts the database or model. Worker mode uses SELECT only.
"""
import argparse
import csv
import json
import math
from time import perf_counter

import numpy as np

from app.alignment import align_passage_pair
from app.bibliography import Bibliography, title_hash
from app.documents import TextPage
from app.evaluator import compute_confusion_matrix
from app.evidence_gate import heuristic_review, verified
from app.review import annotate_report
from scripts.phase5_cases import TOPICS, examples


def halfvec_comparison(path):
    """Summarize a paired benchmark, never infer index recall from mixed retrieval."""
    with open(path, encoding="utf-8-sig", newline="") as source:
        rows = {row["mode"]: row for row in csv.DictReader(source)}
    before, after = rows["vector"], rows["halfvec"]
    if any(before[k] != after[k] for k in ("queries", "ef_search")):
        raise ValueError("Incompatible benchmark runs")
    return dict(
        queries=int(before["queries"]),
        recall_at_50_delta_pp=round(100 * (float(after["recall_at_50"]) - float(before["recall_at_50"])), 4),
        top1_delta=int(after["top1_matches"]) - int(before["top1_matches"]),
        index_bytes_saved=int(before["index_bytes"]) - int(after["index_bytes"]),
        median_ms=[float(r["median_ms"]) for r in (before, after)],
    )


def metrics(labels, predictions):
    if not labels or len(labels) != len(predictions):
        raise ValueError("Need aligned, nonempty labels and predictions")
    cm = compute_confusion_matrix(labels, predictions)
    tp, fp, fn, tn = (cm[k] for k in ("tp", "fp", "fn", "tn"))

    def ratio(a, b):
        return round(a / b, 4) if b else None

    return dict(**cm, precision=ratio(tp, tp + fp), recall=ratio(tp, tp + fn),
                f1=ratio(2 * tp, 2 * tp + fp + fn), fpr=ratio(fp, fp + tn))


def citations():
    result = {}
    for i, (source, *_) in enumerate(TOPICS):
        title = f"Phương pháp thực nghiệm cho bài toán số {i}"
        quoted = f'“{source}” [1]'
        for kind, text, expected in [
            ("quoted", quoted, title),
            ("wrong_source", quoted, "Một công trình nghiên cứu khác"),
            ("missing_reference", quoted.replace("[1]", "[2]"), title),
            ("missing_quotes", source + " [1]", title),
        ]:
            bib = Bibliography([TextPage(1, text), TextPage(2, f'[1] Author, "{title}", 2024.', "references")])
            spans = align_passage_pair(text, source)
            ctx = bib.finding(text, spans, title_hash(expected), source)["citation_context"]
            correct = bool(ctx["source_attributed"]) == (kind in ("quoted", "missing_quotes"))
            correct &= bool(ctx["check_quotation"]) == (kind == "missing_quotes")
            result[kind] = result.get(kind, 0) + int(correct)
    return dict(per_case=len(TOPICS), correct=result)


def report(rows, floor):
    def predict(row):
        _, _, _, spans, lex, dense, score = row[:7]
        return heuristic_review(lex, dense, score) and verified(spans, lex, dense, score, floor)

    labels = [r[2] for r in rows]
    flags = [predict(r) for r in rows]
    slices = {}
    translated = false_tags = 0
    for row, flag in zip(rows, flags, strict=True):
        kind = row[1]
        count = slices.setdefault(kind, [0, 0])
        count[0] += int(flag)
        count[1] += 1
        if kind in {"translation", "bilingual_negative"} and flag:
            finding = dict(submission_chunk_no=0, aligned_spans=[s.to_dict() for s in row[3]],
                           dense_score=row[5], reranker_score=row[6], submission_text=row[7], source_text=row[8])
            annotate_report(dict(summary={}, findings=[finding]), {0: (0, 1, "sample")})
            tagged = finding.get("possible_translation", False) or any(
                s.get("possible_translation") for s in finding["aligned_spans"])
            if tagged and kind == "translation":
                translated += 1
            elif tagged:
                false_tags += 1
    return dict(metrics=metrics(labels, flags), flagged_total=slices,
                translation_tags=translated, false_translation_tags=false_tags)


def calibrate(rows):
    calibration = [r for r in rows if r[0] == "calibration"]
    holdout = [r for r in rows if r[0] == "holdout"]
    sweep = {floor: report(calibration, floor)["metrics"] for floor in (.85, .90, .94, .97)}
    choice = max(sweep, key=lambda k: (sweep[k]["f1"], -sweep[k]["fp"], -abs(k - .94)))
    return dict(calibration=sweep, proposed=choice, current=report(holdout, .94),
                candidate=report(holdout, choice))


def check_idle(con):
    if con.execute("""SELECT EXISTS(SELECT FROM integrity.jobs
            WHERE status IN ('processing','queued','waiting_for_compute')) AS busy""").fetchone()["busy"]:
        raise RuntimeError("Worker busy, defer evaluation")


def measure_pairs(connect, encode, rerank, cases):
    texts = list(dict.fromkeys(t for _, _, q, s, _ in cases for t in (q, s)))
    with connect() as con:
        check_idle(con)
        lexical = con.execute("""SELECT similarity(q,s) AS score
            FROM unnest(%s::text[],%s::text[]) WITH ORDINALITY AS pairs(q,s,n) ORDER BY n""",
                              ([c[2] for c in cases], [c[3] for c in cases])).fetchall()
    start = perf_counter()
    matrix = np.asarray(encode(texts, batch_size=16), dtype=np.float64)
    norms = np.linalg.norm(matrix, axis=1, keepdims=True)
    if not np.isfinite(matrix).all() or not norms.all():
        raise ValueError("Invalid embeddings")
    vectors = dict(zip(texts, matrix / norms, strict=True))
    encoded = perf_counter()
    with connect() as con:
        check_idle(con)
    scores = rerank([[q, s] for _, _, q, s, _ in cases], batch_size=16)
    ranked = perf_counter()
    rows = []
    for (split, kind, q, s, label), item, score in zip(cases, lexical, scores, strict=True):
        if not math.isfinite(score):
            raise ValueError("Invalid reranker score")
        rows.append((split, kind, label, align_passage_pair(q, s), float(item["score"]),
                     float(vectors[q] @ vectors[s]), float(score), q, s))
    return rows, dict(texts=len(texts), encode_s=round(encoded - start, 3),
                      rerank_with_idle_check_s=round(ranked - encoded, 3))


def score_pairs(connect, encode, rerank, extra=(), *, external_only=False):
    cases = list(extra) if external_only else [*examples(), *extra]
    if not cases or (external_only and any(row[0] != "external" for row in cases)):
        raise ValueError("Expected an independent external sample")
    rows, timing = measure_pairs(connect, encode, rerank, cases)
    external = [r for r in rows if r[0] == "external"]
    base = {} if external_only else calibrate(rows)
    return dict(**base, external=report(external, .94) if external else None,
                **timing)


def readonly():
    from app.db import connect

    con = connect()
    try:
        con.execute("SET TRANSACTION READ ONLY")
        con.execute("SET LOCAL statement_timeout = '30s'")
        return con
    except Exception:
        con.close()
        raise


def retrieval(corpus):
    """Use stored vectors as probes, without exporting text or invoking a model."""
    from unittest.mock import patch
    from app import search

    with readonly() as con:
        check_idle(con)
        probes = con.execute("""
            SELECT s.source_key, sample.content, sample.embedding::text AS vec
            FROM integrity.sources s
            CROSS JOIN LATERAL (
              SELECT content, embedding FROM integrity.chunks WHERE source_id=s.id
              AND length(content) BETWEEN 300 AND 900 AND embedding IS NOT NULL
              ORDER BY chunk_no LIMIT 1
            ) sample WHERE s.is_active AND s.corpus_id=%s
            ORDER BY md5(s.source_key) LIMIT 20
        """, (corpus,)).fetchall()
    if not probes:
        raise ValueError("No active probes")
    vectors = [json.loads(p["vec"]) for p in probes]
    start = perf_counter()
    with patch.object(search, "connect", readonly):
        hits = search.retrieve_batch([p["content"] for p in probes], vectors, corpus, batch_size=5)
    elapsed = perf_counter() - start
    ranks = [next((i for i, hit in enumerate(group, 1) if hit["source_key"] == p["source_key"]), None)
             for p, group in zip(probes, hits, strict=True)]
    return dict(probes=len(probes), top1=ranks.count(1), top5=sum(r is not None and r <= 5 for r in ranks),
                batch_s=round(elapsed, 3))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--worker", action="store_true")
    parser.add_argument("--halfvec-csv")
    extra_group = parser.add_mutually_exclusive_group()
    extra_group.add_argument("--reviewed-pdfs", help="Local directory of reviewed PDFs")
    parser.add_argument("--allow-reviewed-excerpts", action="store_true",
                        help="Permit sending the selected sentences to the configured inference service")
    extra_group.add_argument("--challenge", action="store_true", help="Synthetic paraphrases and bilingual controls")
    parser.add_argument("--corpus", default="uit_thesis")
    args = parser.parse_args()
    if args.worker and args.reviewed_pdfs and not args.allow_reviewed_excerpts:
        parser.error("Use --allow-reviewed-excerpts only with permission to send these samples")
    print(json.dumps(dict(citations=citations()), sort_keys=True), flush=True)
    if args.halfvec_csv:
        print(json.dumps(dict(halfvec=halfvec_comparison(args.halfvec_csv))))
    extra = []
    if args.reviewed_pdfs:
        from scripts.phase51_cases import local_examples
        extra = list(local_examples(args.reviewed_pdfs))
    if args.challenge:
        from scripts.phase51_challenge import challenge
        extra = list(challenge())
    if extra:
        alignment = {}
        for _, kind, query, source, _ in extra:
            counts = alignment.setdefault(kind, [0, 0])
            counts[0] += int(bool(align_passage_pair(query, source)))
            counts[1] += 1
        print(json.dumps(dict(sentence_alignment_only=alignment)))
    if args.worker:
        from app.config import settings
        from app.models import encode_texts, rerank_pairs

        if settings.classifier_enabled:
            raise RuntimeError("This evaluation targets the heuristic profile only")
        if not args.reviewed_pdfs:
            print(json.dumps(dict(retrieval=retrieval(args.corpus))), flush=True)
        pairs = score_pairs(readonly, encode_texts, rerank_pairs, extra, external_only=bool(args.reviewed_pdfs))
        print(json.dumps(dict(pairs=pairs)), flush=True)


if __name__ == "__main__":
    main()
