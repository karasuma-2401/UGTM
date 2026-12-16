"""Paired, known-source evaluation. Only aggregate scores and case numbers leave the evaluator."""
import argparse
import json
from collections import Counter
from time import perf_counter
from types import SimpleNamespace

from app.evidence_gate import default_prefilter, heuristic_review, reverse_checks, verified
from app.review import annotate_report
from scripts.phase5_benchmark import check_idle, measure_pairs, metrics, readonly


def decision(row, candidate):
    _, _, _, spans, lexical, dense, score, query, source = row
    if not default_prefilter(lexical, dense):
        return "prefilter"
    initial = heuristic_review(lexical, dense, score)
    if initial and verified(spans, lexical, dense, score):
        return "heuristic"
    if candidate:
        return "semantic_review"
    return "evidence" if initial else "initial"


def evaluate(rows, confirmations):
    misses, kinds, alarms = {}, {}, []
    labels, flags = [], []
    tags = Counter()
    for number, row in enumerate(rows, 1):
        _, kind, label, spans, _, dense, score, query, source = row
        stage = decision(row, number - 1 in confirmations)
        flag = stage in ("heuristic", "semantic_review")
        labels.append(label)
        flags.append(flag)
        counts = kinds.setdefault(kind, [0, 0])
        counts[0] += int(flag)
        counts[1] += 1
        if not flag:
            if label:
                misses[number] = stage
            continue
        if not label:
            alarms.append(number)
        finding = dict(submission_text=query, source_text=source, dense_score=round(dense, 4),
                       reranker_score=round(score, 4), decision_source=stage,
                       aligned_spans=[s.to_dict() for s in spans])
        annotate_report({"findings": [finding]}, {})
        if finding.get("possible_translation") or any(s.get("possible_translation") for s in finding["aligned_spans"]):
            tags[kind] += 1
    return dict(metrics=metrics(labels, flags), flagged_total=kinds, tags=dict(tags),
                missed=misses, false_alarms=alarms)


def compare(rows, rerank):
    # Each labeled pair is an independent query, without source competition.
    candidates = [(SimpleNamespace(text=r[7], chunk_no=i),
                   dict(source_text=r[8], lexical_score=r[4], dense_score=r[5]))
                  for i, r in enumerate(rows)]
    checks = reverse_checks(candidates, [r[6] for r in rows], rerank)
    return {"baseline": evaluate(rows, {}), "candidate": evaluate(rows, checks)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--suite", choices=["independent", "challenge", "pdf", "validation"], required=True)
    parser.add_argument("--reviewed-pdfs")
    parser.add_argument("--allow-reviewed-excerpts", action="store_true")
    args = parser.parse_args()
    if args.suite == "pdf":
        if not (args.reviewed_pdfs and args.allow_reviewed_excerpts):
            parser.error("PDF inference requires approved excerpts and --reviewed-pdfs")
        from scripts.phase51_cases import local_examples
        cases = list(local_examples(args.reviewed_pdfs))
    elif args.suite == "validation":
        from scripts.phase52_validation import validation
        cases = list(validation())
    elif args.suite == "challenge":
        from scripts.phase51_challenge import challenge
        cases = list(challenge())
    else:
        from scripts.phase52_cases import independent
        cases = list(independent())
    from app.config import settings
    from app.models import encode_texts, rerank_pairs

    if settings.classifier_enabled:
        parser.error("This comparison targets the default heuristic profile")
    rows, timing = measure_pairs(readonly, encode_texts, rerank_pairs, cases)

    def reverse(pairs, batch_size):
        with readonly() as con:
            check_idle(con)
        timing["reverse_pairs"] = len(pairs)
        start = perf_counter()
        scores = rerank_pairs(pairs, batch_size=batch_size)
        timing["reverse_s"] = round(perf_counter() - start, 3)
        return scores

    print(json.dumps(dict(suite=args.suite, timing=timing, **compare(rows, reverse)), ensure_ascii=False))


if __name__ == "__main__":
    main()
