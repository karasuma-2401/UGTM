"""Read-only source ranking diagnostics. Run python -m scripts.audit_source_ranking."""
import json
from time import perf_counter
from unittest.mock import patch

from app import search
from app.tasks import _is_academic_boilerplate
from scripts.phase5_benchmark import check_idle, readonly


def probes(corpus, body):
    with readonly() as con:
        check_idle(con)
        # Same first 20 sources as Phase 5, then a disjoint set of body excerpts.
        return con.execute("""
            WITH sources AS (
                SELECT id, source_key FROM integrity.sources
                WHERE corpus_id=%s AND is_active AND EXISTS (
                    SELECT FROM integrity.chunks WHERE source_id=integrity.sources.id
                    AND length(content) BETWEEN 300 AND 900 AND embedding IS NOT NULL
                ) ORDER BY md5(source_key) OFFSET %s
            )
            SELECT s.source_key, sample.content, sample.embedding::text AS vec,
                   sample.chunk_no, sample.page_number
            FROM sources s CROSS JOIN LATERAL (
                SELECT content, embedding, chunk_no, page_number FROM integrity.chunks
                WHERE source_id=s.id AND length(content) BETWEEN 300 AND 900
                  AND embedding IS NOT NULL AND (NOT %s OR (page_number>15 AND chunk_no>20))
                ORDER BY chunk_no LIMIT 1
            ) sample ORDER BY md5(s.source_key) LIMIT 20
        """, (corpus, 20 if body else 0, body)).fetchall()


def summarize(samples, groups):
    if not samples:
        raise ValueError("No probes")
    ranks, literal, misses = [], [], []
    for i, (sample, group) in enumerate(zip(samples, groups, strict=True), 1):
        rank = next((j for j, hit in enumerate(group, 1)
                     if hit["source_key"] == sample["source_key"]), None)
        ranks.append(rank)
        exact = [j for j, hit in enumerate(group, 1) if hit["source_text"] == sample["content"]]
        literal.append(1 in exact)
        if rank != 1:
            misses.append([i, rank, len(exact), int(_is_academic_boilerplate(
                sample["content"], sample["chunk_no"], sample["page_number"]))])
    return dict(n=len(samples), top1=ranks.count(1), top5=sum(r is not None and r <= 5 for r in ranks),
                literal_first=sum(literal), misses=misses)


def measure(samples, corpus, engine=search):
    with readonly() as con:
        check_idle(con)
    start = perf_counter()
    with patch.object(engine, "connect", readonly):
        groups = engine.retrieve_batch([s["content"] for s in samples],
                                       [json.loads(s["vec"]) for s in samples],
                                       corpus, fused_k=5, batch_size=5)
    return dict(**summarize(samples, groups), seconds=round(perf_counter() - start, 3))


if __name__ == "__main__":
    for body in (False, True):
        print(json.dumps(measure(probes("uit_thesis", body), "uit_thesis")))
