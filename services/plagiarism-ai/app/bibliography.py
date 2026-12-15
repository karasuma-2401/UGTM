"""Document-level reference resolution. Never change similarity or suppress evidence."""
from __future__ import annotations

import hashlib
import logging
import re
import unicodedata
from collections import defaultdict
from dataclasses import dataclass

from app.citation import RX_QUOTATION, detect_citation_context, extract_citation_markers

NUMBER = re.compile(r"^\s*(?:\[\s*(\d{1,4})\s*\]|(\d{1,3})(?:[.)]\s+|\s*\|))\s*(?:\|\s*)?")
APA = re.compile(r"^([^\d()[\]]{2,180}?)\s*\(((?:19|20)\d{2}[a-z]?)\)\.?\s*")
YEAR = re.compile(r"\b(?:19|20)\d{2}[a-z]?\b")
DOI = re.compile(r"\b10\.\d{4,9}/[^\s<>]+", re.I)
URL = re.compile(r"https?://[^\s<>]+", re.I)
HEADING = re.compile(r"(?:(?:chương\s+)?(?:\d+|[ivxl]+)[.:\s–-]+)?(?:danh (?:mục|sách) )?(?:tài liệu tham khảo|tham khảo|references|bibliography|works cited)\s*:?", re.I)


def normalize(value):
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", value).casefold()))


def title_hash(value):
    title = normalize(value or "")
    if len(title.split()) >= 5:
        return hashlib.sha256(title.encode()).hexdigest()
    return None


@dataclass(frozen=True)
class Reference:
    number: int | None
    authors: str
    year: str
    title: str
    doi: str
    url: str


def parse_entry(text):
    number = NUMBER.match(text)
    text = NUMBER.sub("", text)
    apa = APA.match(text)
    quoted = re.search(r'["“]([^"”]+)["”]', text)
    year = YEAR.search(text)
    doi = DOI.search(text)
    url = URL.search(text)
    if apa:
        authors, title = apa[1], text[apa.end():].split(". ")[0]
    elif quoted:
        authors, title = text[:quoted.start()], quoted[1]
    else:
        authors, _, title = text.partition(". ")
    return Reference(
        int(number[1] or number[2]) if number else None,
        normalize(authors), year[0] if year else "", normalize(title),
        doi[0].rstrip(".,").casefold() if doi else "",
        url[0].rstrip(".,") if url else "",
    )


def join_year_lines(lines):
    # PDF text blocks sometimes concatenate entries or split a year onto a new line.
    pending = ""
    for raw in lines:
        line = raw.strip()
        if pending:
            if re.match(r"^\((?:19|20)\d{2}[a-z]?\)", line) and APA.match(pending + " " + line):
                line = pending + " " + line
            else:
                yield pending
        pending = line
    if pending:
        yield pending


def read_entries(lines):
    parts = []
    for line in join_year_lines(lines):
        if not line or HEADING.fullmatch(line):
            continue
        if NUMBER.match(line) or APA.match(line) or URL.match(line) and not parts:
            if parts:
                yield parse_entry(" ".join(parts))
            parts = [line]
        elif parts:
            parts.append(line)
    if parts:
        yield parse_entry(" ".join(parts))


def check_semantic_relevance(findings, rerank):
    """Score only aligned claims with an identified internal reference.

    Relevance does not imply entailment. Never substitute a retrieved document
    for an unknown reference or change the original similarity scores.
    """
    from app.inference import InferenceError

    pairs = {}
    for finding in findings:
        context = finding["citation_context"]
        if context["source_attributed"] is not True:
            continue
        offset = finding["submission_start"]
        for span in finding["aligned_spans"] or []:
            if not any(
                marker["marker_type"] != "generic"
                and marker["start_char"] + offset <= span["query_end"] + 2
                and marker["end_char"] + offset >= span["query_start"] - 2
                for marker in context["markers"]
            ):
                continue
            claim = re.sub(r"\[[\d,–— -]+\]", "", span["query_text"]).strip()
            source = span["source_text"].strip()
            if claim and source:
                pairs.setdefault((claim, source), []).append(finding)

    if not pairs:
        return
    try:
        scores = rerank([list(pair) for pair in pairs], batch_size=64)
    except InferenceError as exc:
        logging.getLogger(__name__).warning("Citation scoring unavailable (%s)", exc.error_code)
        scores = [None] * len(pairs)

    for group, score in zip(pairs.values(), scores, strict=True):
        for finding in group:
            finding["citation_context"].setdefault("relevance_scores", []).append(
                round(float(score), 4) if score is not None else None
            )
    for finding in findings:
        context = finding["citation_context"]
        values = context.get("relevance_scores")
        if not values:
            continue
        if None in values:
            note = "Chưa thể tính mức liên quan ngữ nghĩa."
        else:
            low, high = min(values), max(values)
            display = (f"{low:.2f}" if low == high else f"{low:.2f}–{high:.2f}").replace(".", ",")
            note = (f"Điểm liên quan giữa câu trích dẫn và câu nguồn là {display} trên thang 0–1. "
                    "Hãy đọc nguồn để xác nhận nhận định.")
        finding["citation_explanation"] += " " + note
        context["attribution_details"] = finding["citation_explanation"]


class Bibliography:
    def __init__(self, pages):
        lines, body = [], []
        in_references = False
        for page in pages:
            for block in page.blocks or [page]:
                if getattr(block, "block_type", "") in ("header", "footer"):
                    continue
                if block.section_type == "table_of_contents":
                    continue
                for line in getattr(block, "raw_text", block.text).splitlines():
                    line = unicodedata.normalize("NFKC", line).strip()
                    if block.section_type == "appendix" or re.match(r"^(?:phụ lục|appendix)\b", line, re.I):
                        in_references = False
                        continue
                    if HEADING.fullmatch(line) or (block.section_type == "references" and not lines):
                        in_references = True
                    if in_references:
                        lines.extend(re.split(r"(?<=[.;])\s+(?=\[\s*\d{1,4}\s*\]\s+)", line))
                    elif block.section_type == "body":
                        body.append(line)

        self.entries = list(read_entries(lines))
        self.numbers = defaultdict(list)
        self.years = defaultdict(list)
        identities = defaultdict(list)
        for i, entry in enumerate(self.entries):
            if entry.number is not None:
                self.numbers[entry.number].append(i)
            if entry.year:
                self.years[entry.year].append(i)
            identity = entry.doi or entry.url
            if not identity and len(entry.title.split()) >= 4:
                identity = (entry.title, entry.year, entry.authors)
            if identity:
                identities[identity].append(i)

        used, missing = set(), set()
        for text in body:
            for marker in extract_citation_markers(text):
                for key, matches in self.resolve(marker):
                    used.update(matches)
                    if not matches and self.entries:
                        missing.add(key)
        duplicates = {i for group in (*self.numbers.values(), *identities.values())
                      if len(group) > 1 for i in group}
        self.audit = {
            "entries": len(self.entries),
            "unused_positions": [i + 1 for i in range(len(self.entries)) if i not in used],
            "duplicate_positions": sorted(i + 1 for i in duplicates),
            "unresolved": sorted(missing)[:100],
            "unresolved_count": len(missing),
        }

    def resolve(self, marker):
        for number in marker.indices:
            yield f"[{number}]", self.numbers.get(number, [])
        if marker.author and marker.year:
            surname = normalize(marker.author).split()[0]
            year = marker.year.split(",")[0]
            yield marker.marker_text, [
                i for i in self.years.get(year, [])
                if surname in self.entries[i].authors.split()
            ]

    def finding(self, text, spans, source_title_hash, source_text, offset=0):
        ctx = detect_citation_context(text)
        # A marker elsewhere in a sliding window cannot establish attribution.
        nearby = [
            marker for marker in ctx.markers
            if not spans or any(
                marker.start_char + offset <= span.query_end + 2
                and marker.end_char + offset >= span.query_start - 2
                for span in spans
            )
        ]
        links = [pair for marker in nearby for pair in self.resolve(marker)]
        positions = {ids[0] for _, ids in links if len(ids) == 1}
        unresolved = [key for key, ids in links if not ids]
        ambiguous = any(len(ids) > 1 for _, ids in links)
        matched = any(
            source_title_hash and source_title_hash == title_hash(self.entries[i].title)
            for i in positions
        )
        ctx.source_attributed = None
        status = ctx.status
        notes = []
        if status == "absent":
            notes.append("Chưa thấy dấu trích dẫn trong đoạn đối chiếu.")
        elif ctx.markers and not nearby:
            status = "uncertain"
            notes.append("Dấu trích dẫn nằm ngoài câu tương đồng. Cần kiểm tra phạm vi trích dẫn.")
        elif status == "uncertain" or not links:
            status = "uncertain"
            notes.append("Chưa xác định được dấu trích dẫn cụ thể.")
        elif not self.entries:
            status = "uncertain"
            notes.append("Có dấu trích dẫn nhưng chưa đọc được danh mục tài liệu tham khảo.")
        else:
            if unresolved:
                status = "uncertain"
                notes.append("Chưa tìm thấy trong danh mục các trích dẫn " + ", ".join(unresolved[:5]) + ".")
            if ambiguous:
                status = "uncertain"
                notes.append("Có nhiều mục cùng khớp với dấu trích dẫn.")
            if matched and (unresolved or ambiguous):
                notes.append("Có tiêu đề khớp nhưng cần xác minh từng trích dẫn trong nhóm.")
            elif matched and not spans:
                status = "uncertain"
                notes.append("Tiêu đề khớp nhưng chưa xác định được câu tương đồng.")
            elif matched and len(positions) > 1:
                status = "uncertain"
                notes.append("Có nhiều nguồn được dẫn. Cần xác định nguồn của từng câu.")
            elif matched:
                ctx.source_attributed = True
                notes.append("Tiêu đề trong danh mục khớp với nguồn đối chiếu. Cần kiểm tra nội dung được dẫn.")
            elif positions:
                status = "uncertain"
                notes.append("Đã tìm thấy mục tham khảo nhưng chưa xác nhận được nguồn đối chiếu.")
        quotes = [normalize(m[0]) for m in RX_QUOTATION.finditer(text)]
        normalized_source = normalize(source_text)
        verbatim = []
        for span in spans:
            if span.alignment_type != "verbatim":
                continue
            passage = normalize(NUMBER.sub("", re.sub(r"\s*\[[\d,–— -]+\][.\s]*$", "", span.query_text)))
            if len(passage.split()) >= 12 and passage in normalized_source:
                verbatim.append(passage)
        ctx.is_verbatim_quote = any(v in q for v in verbatim for q in quotes)
        check_quotes = any(not any(v in q for q in quotes) for v in verbatim)
        if check_quotes:
            notes.append("Có đoạn trùng nguyên văn dài. Cần kiểm tra dấu ngoặc kép hoặc định dạng trích dẫn khối.")
        marker_status = ctx.status
        ctx.status = status
        ctx.attribution_details = " ".join(notes)
        return {
            "citation_status": status,
            "citation_explanation": ctx.attribution_details,
            "citation_context": {
                **ctx.to_dict(),
                "marker_status": marker_status,
                "reference_positions": sorted(i + 1 for i in positions),
                "check_quotation": check_quotes,
                "aligned_types": sorted({s.alignment_type for s in spans}),
            },
        }
