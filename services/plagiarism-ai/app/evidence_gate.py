"""Shared candidate and span checks for the heuristic worker and offline evaluation."""


def default_prefilter(lexical, dense):
    return dense >= 0.65 or lexical >= 0.21 or (dense >= 0.53 and lexical >= 0.16)


def heuristic_review(lexical, dense, score):
    return lexical >= 0.65 or (dense >= 0.68 and score >= 0.67)


def verified(spans, lexical, dense, score, semantic_floor=0.94):
    return (
        bool(spans)
        or (dense >= 0.75 and score >= 0.90 and lexical >= 0.25)
        or (dense >= 0.78 and score >= semantic_floor)
    )


def needs_reverse(query, source, lexical, dense, score):
    """Only reconsider low-overlap pairs with support from both first-pass models."""
    if not (lexical < .35 and dense >= .65 and .72 <= score <= 1):
        return False
    if verified([], lexical, dense, score):
        return False
    small, large = sorted((len(query.split()), len(source.split())))
    return small >= 8 and small * 2 >= large


def confirmed(score, reverse):
    return .72 <= score <= 1 and .72 <= reverse <= 1 and max(score, reverse) >= .95


def reverse_checks(candidates, scores, rerank):
    """One best candidate per query chunk, one bounded batch per document."""
    best = {}
    for i, ((chunk, item), score) in enumerate(zip(candidates, scores, strict=True)):
        dense = float(item["dense_score"])
        if not needs_reverse(chunk.text, item["source_text"], float(item["lexical_score"]), dense, score):
            continue
        rank = (dense * score, i)
        if chunk.chunk_no not in best or rank > best[chunk.chunk_no]:
            best[chunk.chunk_no] = rank
    selected = [i for _, i in sorted(best.values(), reverse=True)[:32]]
    if not selected:
        return {}
    pairs = [[candidates[i][1]["source_text"], candidates[i][0].text] for i in selected]
    reverse = rerank(pairs, batch_size=32)
    return {i: float(value) for i, value in zip(selected, reverse, strict=True)
            if confirmed(scores[i], value)}
