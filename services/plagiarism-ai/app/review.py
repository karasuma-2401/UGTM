"""Page-aware coordinates for instructor review, separate from local evidence offsets."""
import re
from bisect import bisect_right
from collections import defaultdict

HEADING = re.compile(r"^(chương|chapter|phần)\s+(\d{1,3}|[ivxlcdm]+)\b", re.I)


def locate_chunks(pages, chunks):
    blocks = {}
    headings = []
    base = 0
    for page in pages:
        for block in page.blocks:
            blocks[block.block_index] = base
            match = HEADING.match(block.text.strip())
            if (match and block.section_type == "body" and len(block.text) < 180
                    and not re.search(r"\.{3}|…", block.text)):
                label = ("Phần " if match[1].lower() == "phần" else "Chương ") + match[2].upper()
                headings.append((base + block.start_char_offset, label))
        base += len(page.text) + 1
    starts = [start for start, _ in headings]
    locations = {}
    for chunk in chunks:
        if chunk.start_block_index not in blocks:
            return {}
        base = blocks[chunk.start_block_index]
        start, end = base + chunk.start_offset, base + chunk.end_offset
        i = bisect_right(starts, start) - 1
        chapter = headings[i][1] if i >= 0 else "Chưa xác định chương"
        locations[chunk.chunk_no] = (start, end, chapter)
    return locations


_ENGLISH_FUNCTION_WORDS = frozenset(
    "the and of with from for in to is are a this an that these those was were by on at "
    "as if when while after before until unless which without into each their its".split()
)


def language_hint(text):
    words = re.findall(r"[^\W\d_]+", text.casefold())
    if len(words) < 8:
        return None
    vi = sum(bool(re.search("[à-ỹ]", w)) for w in words)
    en = len(_ENGLISH_FUNCTION_WORDS.intersection(words))
    if vi >= 3 and vi / len(words) >= 0.2:
        return "vi"
    if vi == 0 and en >= 3:
        return "en"
    return None


def annotate_report(report, locations):
    for finding in report["findings"]:
        spans = finding.get("aligned_spans") or []
        for span in spans:
            languages = {language_hint(span["query_text"]), language_hint(span["source_text"])}
            if languages == {"en", "vi"}:
                span["possible_translation"] = True
        # Semantic matches may have no aligned sentences. Never invent highlight offsets.
        strong = (finding.get("dense_score") or 0) >= .78 and (finding.get("reranker_score") or 0) >= .94
        if not spans and (strong or finding.get("decision_source") == "semantic_review"):
            languages = {language_hint(finding.get(key) or "") for key in ("submission_text", "source_text")}
            if languages == {"en", "vi"}:
                finding["possible_translation"] = True
    if not locations:
        return
    from app.reports import compute_similarity_coverage

    intervals = defaultdict(list)
    matched = []
    for start, end, chapter in sorted(locations.values()):
        intervals[chapter].append({"submission_start": start, "submission_end": end})
    for finding in report["findings"]:
        start, end, chapter = locations[finding["submission_chunk_no"]]
        finding.update(review_start=start, review_end=end, chapter=chapter)
        matched.append({"submission_start": start, "submission_end": end})

    def union(rows):
        return compute_similarity_coverage(rows, max(row["submission_end"] for row in rows))[0]

    report["chapter_characters"] = {k: union(v) for k, v in intervals.items()}
    scanned = union([row for group in intervals.values() for row in group])
    count, ratio = compute_similarity_coverage(matched, scanned)
    report["summary"].update(scanned_characters=scanned, matched_characters=count,
                             similarity_coverage=ratio)
