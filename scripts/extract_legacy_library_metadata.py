"""Extract structured bibliographic metadata from staged historical UIT thesis PDF/DOCX files.

Reads a corpus manifest CSV + staging directory and produces:
  - sources JSON (ready for prepare_legacy_library_import.py --sources-json)
  - overrides JSON (clean title, authors, advisor, department, academic_year, semester,
    abstract, keywords, and optional library/legacy/... document metadata)
  - quality report JSON summarizing extraction coverage and items needing manual review.

Never connects to a database or modifies source files.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import unicodedata

try:
    import pymupdf  # type: ignore
except ImportError:  # pragma: no cover
    pymupdf = None  # type: ignore

try:
    from docx import Document  # type: ignore
except ImportError:  # pragma: no cover
    Document = None  # type: ignore


_VI_VOWEL_LOWER = "aăâeêioôơuưyàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ"
_VI_ACCENTED_LOWER = "àáảãạắằẳẵặấầẩẫậèéẻẽẹếềểễệìíỉĩịòóỏõọốồổỗộớờởỡợùúủũụứừửữựỳýỷỹỵ"
_VI_VOWEL_UPPER = _VI_VOWEL_LOWER.upper()
_VI_ACCENTED_UPPER = _VI_ACCENTED_LOWER.upper()
_VI_VOWEL_ALL = _VI_VOWEL_LOWER + _VI_VOWEL_UPPER

_RX_VI_GLUED_LOWER = re.compile(
    rf"([{_VI_VOWEL_LOWER}]*[{_VI_ACCENTED_LOWER}][{_VI_VOWEL_LOWER}]*)"
    rf"(?=(?:ngh|ng|nh|ch|gh|gi|kh|ph|th|tr|qu|[bcdđghklmnpqrstvx])[{_VI_VOWEL_LOWER}]"
    rf"|[{_VI_VOWEL_UPPER}BCDĐGHKLMNPQRSTVX0-9])"
)
_RX_VI_GLUED_UPPER = re.compile(
    rf"([{_VI_VOWEL_UPPER}]*[{_VI_ACCENTED_UPPER}][{_VI_VOWEL_UPPER}]*)"
    rf"(?=(?:NGH|NG|NH|CH|GH|GI|KH|PH|TH|TR|QU|[BCDĐGHKLMNPQRSTVX])[{_VI_VOWEL_ALL}]|[0-9])"
)

DEPARTMENT_MAP: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"công\s+nghệ\s+phần\s+mềm|kỹ\s+thuật\s+phần\s+mềm", re.I), "Công nghệ Phần mềm"),
    (re.compile(r"khoa\s+học\s+và\s+kỹ\s+thuật\s+thông\s+tin", re.I), "Khoa học và Kỹ thuật Thông tin"),
    (re.compile(r"khoa\s+học\s+máy\s+tính|trí\s+tuệ\s+nhân\s+tạo", re.I), "Khoa học Máy tính"),
    (re.compile(r"hệ\s+thống\s+thông\s+tin|thương\s+mại\s+điện\s+tử", re.I), "Hệ thống Thông tin"),
    (re.compile(r"kỹ\s+thuật\s+máy\s+tính|thiết\s+kế\s+vi\s+mạch", re.I), "Kỹ thuật Máy tính"),
    (re.compile(r"mạng\s+máy\s+tính\s+và\s+truyền\s+thông|an\s+toàn\s+thông\s+tin", re.I), "Mạng máy tính và Truyền thông"),
]

STOP_HEADING_RE = re.compile(
    r"^(?:mục\s+lục|danh\s+mục\s+(?:hình|bảng|biểu|từ\s+viết\s+tắt|ký\s+hiệu)|"
    r"chương\s+(?:1|i)\b|phần\s+(?:1|i)\b|chapter\s+1\b|"
    r"lời\s+cảm\s+ơn|lời\s+cam\s+đoan|lời\s+mở\s+đầu|abstract\b|"
    r"từ\s+khóa\s*:|từ\s+khoá\s*:|keywords?\s*:|nhận\s+xét|thông\s+tin\s+hội\s+đồng)",
    re.I,
)

ABSTRACT_VI_HEADING_RE = re.compile(
    r"^(?:tóm\s+tắt(?:\s+(?:khóa|khoá)\s+luận|\s+đề\s+tài|\s+luận\s+văn|\s+nghiên\s+cứu)?)\s*:?\s*$",
    re.I,
)
ABSTRACT_EN_HEADING_RE = re.compile(r"^abstract\s*:?\s*$", re.I)
KEYWORDS_LINE_RE = re.compile(r"^(?:từ\s+khóa|từ\s+khoá|keywords?)\s*[:：]\s*(.+)$", re.I)
TOC_DOTS_RE = re.compile(r"\.{4,}|…{2,}|\.\s+\.\s+\.")

ADVISOR_STOP_RE = re.compile(
    r"^(?:tp\.?\s*hồ\s*chí\s*minh|tp\.?\s*hcm|thành\s+phố\s+hồ\s+chí\s+minh|"
    r"thông\s+tin\s+hội\s+đồng|lời\s+cảm\s+ơn|nhận\s+xét|đại\s+học|trường\s+đại\s+học|"
    r"khóa\s+luận|khoá\s+luận|cử\s+nhân|kỹ\s+sư|sinh\s+viên|ngành|mã\s+ngành|\d{4}$)",
    re.I,
)

DEGREE_LINE_RE = re.compile(
    r"^(?:cử\s+nhân|kỹ\s+sư|chuyên\s+ngành|ngành\b|mã\s+ngành|giảng\s+viên\s+hướng\s+dẫn|"
    r"cán\s+bộ\s+hướng\s+dẫn|gvhd\b|tp\.?\s*hồ\s*chí\s*minh|tp\.?\s*hcm|thành\s+phố\s+hồ\s+chí\s+minh)",
    re.I,
)

COVER_INSTITUTION_RE = re.compile(
    r"^(?:đại\s+học\s+quốc\s+gia|trường\s+đại\s+học|khoa\s+|bộ\s+môn\s+|chương\s+trình\s+|"
    r"vietnam\s+national|university\s+of|faculty\s+of|cộng\s+hòa\s+xã\s+hội|độc\s+lập)",
    re.I,
)


def repair_glued_vietnamese(value: str) -> str:
    if not value:
        return ""
    repaired = _RX_VI_GLUED_LOWER.sub(r"\1 ", value)
    repaired = _RX_VI_GLUED_UPPER.sub(r"\1 ", repaired)
    return repaired


def clean_line(value: str) -> str:
    text = unicodedata.normalize("NFKC", (value or "").replace("\x00", ""))
    text = repair_glued_vietnamese(text)
    return re.sub(r"\s+", " ", text).strip()


def has_vietnamese_diacritics(value: str) -> bool:
    return bool(re.search(r"[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]", value, re.I))


def looks_like_english_title(line: str) -> bool:
    s = line.strip()
    if len(s) < 12 or has_vietnamese_diacritics(s):
        return False
    words = re.findall(r"[A-Za-z][A-Za-z0-9'-]*", s)
    if len(words) < 3:
        return False
    # Reject lines that are just acronyms/names in all-caps without English function words
    ascii_ratio = sum(1 for ch in s if ord(ch) < 128) / max(1, len(s))
    return ascii_ratio > 0.92


def strip_embedded_english_subtitle(title: str) -> str:
    """Split trailing English subtitle when concatenated onto a Vietnamese ALL-CAPS title."""
    cleaned = clean_line(title)
    if not cleaned or not has_vietnamese_diacritics(cleaned):
        return cleaned

    # Case 1: Vietnamese ALL-CAPS followed by Mixed-Case English subtitle
    # e.g. "PHÁT HIỆN PHƯƠNG TIỆN GIAO THÔNG BẰNG UAV TRONG ĐIỀU KIỆN MƯA UAV-Based Vehicle Detection Under Rain Condition"
    tokens = cleaned.split()
    for i in range(3, len(tokens) - 2):
        tail = " ".join(tokens[i:])
        head = " ".join(tokens[:i])
        if (
            has_vietnamese_diacritics(head)
            and not has_vietnamese_diacritics(tail)
            and looks_like_english_title(tail)
            and sum(1 for t in tokens[i:] if re.search(r"[a-z]", t)) >= 2
        ):
            # Avoid cutting short technical terms like "Deep Learning" or "Machine Learning" when < 4 words
            if len(tokens) - i >= 4:
                return head.strip(" -–—:;,.")
    return cleaned.strip(" -–—:;,.")


def normalize_person_name(raw: str) -> str:
    s = clean_line(raw)
    # Remove student codes, emails, parenthetical IDs, bullet prefixes
    s = re.sub(r"\b\S+@\S+\b", "", s)
    s = re.sub(r"[\(\[]?\b\d{6,12}\b[\)\]]?", "", s)
    s = re.sub(r"^[\d\.\)\-–—•\s]+", "", s)
    s = re.sub(r"^(?:sinh\s+viên(?:\s+thực\s+hiện)?|svth|học\s+viên|tác\s+giả|họ\s+và\s+tên)\s*[:：\-–—]?\s*", "", s, flags=re.I)
    s = re.sub(r"\s*[-–—:,]+\s*$", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    if not s or re.search(r"\d|@", s):
        return ""
    words = s.split()
    if len(words) < 2 or len(words) > 7:
        return ""
    if s.isupper():
        return " ".join(w.capitalize() for w in words)
    return s


def normalize_advisor_line(raw: str) -> str:
    s = clean_line(raw)
    s = re.sub(r"^(?:giảng\s+viên\s+hướng\s+dẫn|cán\s+bộ\s+hướng\s+dẫn|gvhd|cbhd)\s*[:：\-–—]?\s*", "", s, flags=re.I)
    s = re.sub(r"^[\d\.\)\-–—•\s]+", "", s)
    s = re.sub(r"\s*[-–—:,]+\s*$", "", s)
    if not s or len(s) < 5 or re.search(r"@|\b\d{6,}\b|…|\.{4,}", s):
        return ""
    if ADVISOR_STOP_RE.search(s):
        return ""
    # Normalize common academic prefixes while keeping proper Vietnamese casing
    prefix_match = re.match(
        r"^((?:PGS\.?\s*TS\.?|GS\.?\s*TS\.?|TS\.?|Th\.?\s*S\.?|KS\.?|CN\.?|Dr\.?|Prof\.?|Tiến\s+sĩ|Thạc\s+sĩ)\s+)(.+)$",
        s,
        re.I,
    )
    if prefix_match:
        raw_prefix = re.sub(r"\s+", "", prefix_match.group(1)).rstrip(".") + "."
        canonical_prefixes = {
            "pgs.ts.": "PGS.TS.",
            "pgsts.": "PGS.TS.",
            "gs.ts.": "GS.TS.",
            "gsts.": "GS.TS.",
            "ts.": "TS.",
            "tiếnsĩ.": "TS.",
            "ths.": "ThS.",
            "th.s.": "ThS.",
            "thạcsĩ.": "ThS.",
            "ks.": "KS.",
            "cn.": "CN.",
            "dr.": "Dr.",
            "prof.": "Prof.",
        }
        prefix = canonical_prefixes.get(raw_prefix.lower(), prefix_match.group(1).strip())
        name = prefix_match.group(2).strip()
        if name.isupper():
            name = " ".join(w.capitalize() for w in name.split())
        return f"{prefix} {name}".strip()
    if s.isupper():
        return " ".join(w.capitalize() for w in s.split())
    return s


def extract_department(cover_lines: list[str]) -> str:
    joined = "\n".join(cover_lines[:45])
    for pattern, canonical in DEPARTMENT_MAP:
        if pattern.search(joined):
            return canonical
    return ""


def extract_year_and_semester(lines: list[str]) -> tuple[str, str]:
    header_blob = "\n".join(lines[:140])

    # 1. Explicit academic year: "Năm học 2023 - 2024" or "2023-2024"
    m_ay = re.search(r"(?:năm\s+học\s*[:：]?\s*)?(20[12]\d)\s*[-–—/]\s*(20[12]\d)", header_blob, re.I)
    explicit_ay = ""
    if m_ay:
        y1, y2 = int(m_ay.group(1)), int(m_ay.group(2))
        if y2 == y1 + 1:
            explicit_ay = f"{y1}-{y2}"

    # Explicit semester mention
    explicit_sem = ""
    m_sem = re.search(r"(?:học\s+kỳ|học\s+kì|hk)\s*([123]|i{1,3})\b", header_blob, re.I)
    if m_sem:
        val = m_sem.group(1).lower()
        sem_map = {"1": "Học kỳ 1", "i": "Học kỳ 1", "2": "Học kỳ 2", "ii": "Học kỳ 2", "3": "Học kỳ hè", "iii": "Học kỳ hè"}
        explicit_sem = sem_map.get(val, "")

    if explicit_ay:
        return explicit_ay, explicit_sem

    # 2. Month + Year (e.g. "Ngày 22 tháng 12 năm 2022", "Tháng 6/2024", "TP. HỒ CHÍ MINH, 06/2024")
    m_my = re.search(
        r"(?:tháng\s*(\d{1,2})\s*(?:năm|/|-)\s*(20[12]\d)|(?:tp\.?\s*hồ\s*chí\s*minh|tp\.?\s*hcm)[^\n]{0,20}\b(0?[1-9]|1[0-2])\s*/\s*(20[12]\d))",
        header_blob,
        re.I,
    )
    if m_my:
        month = int(m_my.group(1) or m_my.group(3))
        year = int(m_my.group(2) or m_my.group(4))
        if 2015 <= year <= 2026 and 1 <= month <= 12:
            if month >= 9:
                return f"{year}-{year + 1}", explicit_sem or "Học kỳ 1"
            if month <= 2:
                return f"{year - 1}-{year}", explicit_sem or "Học kỳ 1"
            return f"{year - 1}-{year}", explicit_sem or "Học kỳ 2"

    # 3. Cover year: "TP. HỒ CHÍ MINH, 2024" or "TP. HCM, năm 2023"
    m_cover_y = re.search(
        r"(?:tp\.?\s*hồ\s*chí\s*minh|tp\.?\s*hcm|thành\s+phố\s+hồ\s+chí\s+minh)[^\n]{0,25}\b(20[12]\d)\b",
        "\n".join(lines[:60]),
        re.I,
    )
    if m_cover_y:
        year = int(m_cover_y.group(1))
        if 2015 <= year <= 2026:
            return f"{year - 1}-{year}", explicit_sem

    return "", explicit_sem


def extract_cover_fields(lines: list[str]) -> dict:
    # Find indices of "KHÓA LUẬN TỐT NGHIỆP" (also tolerates occasional cover typo "TỐT NGHỆP") on cover pages
    cover = lines[:65]
    kltn_indices = [
        i for i, ln in enumerate(cover)
        if re.search(r"^(?:khóa|khoá)\s+luận\s+tốt\s+nghi?ệp\b", ln, re.I)
    ]

    title = ""
    authors: list[str] = []
    advisors: list[str] = []

    if kltn_indices:
        first_idx = kltn_indices[0]
        # Authors appear right above the first KHÓA LUẬN TỐT NGHIỆP (after KHOA / TRƯỜNG)
        author_window = cover[max(0, first_idx - 6) : first_idx]
        for ln in author_window:
            if COVER_INSTITUTION_RE.search(ln):
                continue
            parts = re.split(r"\s*[;,]\s*|\s+[-–—&]\s+(?=[A-ZÀ-Ỹ])", ln)
            for part in parts:
                name = normalize_person_name(part)
                if name and name not in authors:
                    authors.append(name)

        # Title lines appear right after KHÓA LUẬN TỐT NGHIỆP until English subtitle / degree line
        title_parts: list[str] = []
        for ln in cover[first_idx + 1 : first_idx + 10]:
            if DEGREE_LINE_RE.search(ln) or COVER_INSTITUTION_RE.search(ln):
                break
            if re.fullmatch(r"20[12]\d", ln):
                break
            if title_parts and looks_like_english_title(ln):
                break
            if re.match(r"^(?:đề\s+tài|tên\s+đề\s+tài)\s*[:：]?\s*$", ln, re.I):
                continue
            cleaned_part = re.sub(r"^(?:đề\s+tài|tên\s+đề\s+tài)\s*[:：]\s*", "", ln, flags=re.I)
            if cleaned_part:
                title_parts.append(cleaned_part)
        if title_parts:
            title = strip_embedded_english_subtitle(" ".join(title_parts))

    # Fallback 1: check second cover for authors if none found on first cover
    if not authors and len(kltn_indices) > 1:
        second_idx = kltn_indices[1]
        for ln in cover[max(0, second_idx - 6) : second_idx]:
            if COVER_INSTITUTION_RE.search(ln):
                continue
            name = normalize_person_name(ln)
            if name and name not in authors:
                authors.append(name)

    # Fallback 2: check explicit "SINH VIÊN THỰC HIỆN" block anywhere on cover
    if not authors:
        for i, ln in enumerate(cover):
            if re.search(r"^(?:sinh\s+viên\s+thực\s+hiện|học\s+viên\s+thực\s+hiện|nhóm\s+sv\s+thực\s+hiện|svth)\b", ln, re.I):
                inline_auth = re.sub(
                    r"^(?:sinh\s+viên\s+thực\s+hiện|học\s+viên\s+thực\s+hiện|nhóm\s+sv\s+thực\s+hiện|svth)\s*[:：\-–—]?\s*",
                    "",
                    ln,
                    flags=re.I,
                ).strip()
                candidates = ([inline_auth] if inline_auth else []) + cover[i + 1 : i + 6]
                for cand_ln in candidates:
                    if ADVISOR_STOP_RE.search(cand_ln) or COVER_INSTITUTION_RE.search(cand_ln):
                        break
                    if re.search(r"^(?:giảng\s+viên|cán\s+bộ|gvhd)", cand_ln, re.I):
                        break
                    name = normalize_person_name(cand_ln)
                    if name and name not in authors:
                        authors.append(name)
                    elif authors:
                        break
                if authors:
                    break

    # Advisors: look for "GIẢNG VIÊN HƯỚNG DẪN" / "CÁN BỘ HƯỚNG DẪN" / "GVHD"
    for i, ln in enumerate(cover):
        if re.search(r"(?:giảng\s+viên\s+hướng\s+dẫn|cán\s+bộ\s+hướng\s+dẫn|\bgvhd\b)", ln, re.I):
            inline_adv = re.sub(
                r"^.*?(?:giảng\s+viên\s+hướng\s+dẫn|cán\s+bộ\s+hướng\s+dẫn|\bgvhd\b)\s*[:：\-–—]?\s*",
                "",
                ln,
                flags=re.I,
            ).strip()
            if inline_adv:
                cand = normalize_advisor_line(inline_adv)
                if cand and cand not in advisors:
                    advisors.append(cand)
            for nxt in cover[i + 1 : i + 5]:
                if ADVISOR_STOP_RE.search(nxt) or COVER_INSTITUTION_RE.search(nxt):
                    break
                if re.search(r"^(?:sinh\s+viên|tác\s+giả|học\s+viên)", nxt, re.I):
                    break
                cand = normalize_advisor_line(nxt)
                if cand and cand not in advisors:
                    advisors.append(cand)
                elif advisors:
                    break
            if advisors:
                break

    department = extract_department(cover)
    academic_year, semester = extract_year_and_semester(lines)

    return {
        "title": title[:500],
        "authors": authors[:10],
        "advisor": ", ".join(advisors)[:200],
        "department": department[:100],
        "academic_year": academic_year,
        "semester": semester[:100],
    }


ABSTRACT_META_LINE_RE = re.compile(
    r"^(?:tên\s+đề\s+tài|đề\s+tài|cán\s+bộ\s+hướng\s+dẫn|giảng\s+viên\s+hướng\s+dẫn|"
    r"sinh\s+viên\s+thực\s+hiện|thời\s+gian\s+thực\s+hiện|nơi\s+thực\s+hiện|khoa\s*:|ngành\s*:)\b",
    re.I,
)


def extract_abstract_and_keywords(lines: list[str]) -> tuple[str, list[str]]:
    # Scan up to first 1400 non-empty lines (covers front-matter even after long TOC/lists of figures)
    scan_lines = lines[:1400]
    keywords: list[str] = []

    def parse_keywords(raw: str) -> list[str]:
        parts = re.split(r"[,;·•\n]+|\s+[-–—]\s+", raw)
        out: list[str] = []
        seen: set[str] = set()
        for part in parts:
            kw = clean_line(part).strip(" .;:-\"'()[]")
            if 2 <= len(kw) <= 80 and not re.search(r"\.{3,}|\d{5,}", kw):
                key = kw.casefold()
                if key not in seen:
                    seen.add(key)
                    out.append(kw)
        return out[:12]

    def collect_after(start_idx: int) -> tuple[str, list[str]]:
        collected: list[str] = []
        found_kw: list[str] = []
        total_chars = 0
        for ln in scan_lines[start_idx + 1 : start_idx + 60]:
            if TOC_DOTS_RE.search(ln):
                if collected:
                    break
                continue
            m_kw = KEYWORDS_LINE_RE.match(ln)
            if m_kw:
                found_kw.extend(parse_keywords(m_kw.group(1)))
                break
            if STOP_HEADING_RE.search(ln) and len(ln) < 90:
                if collected:
                    break
                continue
            if re.fullmatch(r"(?:trang\s+)?[ivxlcdm0-9]+", ln, re.I):
                continue
            # Skip front-matter metadata rows inside Tóm tắt header forms before prose starts
            if not collected and (len(ln) < 20 or ABSTRACT_META_LINE_RE.search(ln)):
                continue
            collected.append(ln)
            total_chars += len(ln)
            if total_chars >= 3200:
                break
        paragraphs: list[str] = []
        for ln in collected:
            if not paragraphs:
                paragraphs.append(ln)
                continue
            prev = paragraphs[-1]
            starts_new_para = (
                bool(re.search(r"[.!?:…]$", prev))
                and bool(re.match(r"^[A-ZÀ-Ỹ0-9\-–—•\"“]", ln))
                and len(prev) >= 85
            )
            if starts_new_para:
                paragraphs.append(ln)
            elif prev.endswith("-") and not prev.endswith(" -"):
                paragraphs[-1] = prev[:-1] + ln
            else:
                paragraphs[-1] = prev + " " + ln
        abstract_text = "\n\n".join(paragraphs).strip()
        if len(abstract_text) < 80:
            return "", found_kw
        return abstract_text[:4000], found_kw

    vi_abstract = ""
    en_abstract = ""
    for i, ln in enumerate(scan_lines):
        if TOC_DOTS_RE.search(ln):
            continue
        if not vi_abstract and ABSTRACT_VI_HEADING_RE.match(ln):
            vi_abstract, kw = collect_after(i)
            keywords.extend(kw)
        elif not en_abstract and ABSTRACT_EN_HEADING_RE.match(ln):
            en_abstract, kw = collect_after(i)
            if not keywords:
                keywords.extend(kw)
        else:
            m_kw = KEYWORDS_LINE_RE.match(ln)
            if m_kw and not keywords and (vi_abstract or en_abstract):
                keywords.extend(parse_keywords(m_kw.group(1)))

    # Deduplicate keywords preserving order
    dedup_kw: list[str] = []
    seen_kw: set[str] = set()
    for kw in keywords:
        k = kw.casefold()
        if k not in seen_kw:
            seen_kw.add(k)
            dedup_kw.append(kw)

    return (vi_abstract or en_abstract), dedup_kw[:12]


def read_document_lines(path: Path, max_pdf_pages: int = 35) -> tuple[list[str], int | None]:
    ext = path.suffix.lower()
    if ext == ".pdf":
        if pymupdf is None:
            raise RuntimeError("pymupdf is required to read PDF files")
        lines: list[str] = []
        with pymupdf.open(str(path)) as doc:
            page_count = len(doc)
            for page_idx in range(min(page_count, max_pdf_pages)):
                page_text = doc[page_idx].get_text("text", sort=True)
                for raw_line in page_text.splitlines():
                    cleaned = clean_line(raw_line)
                    if cleaned:
                        lines.append(cleaned)
        return lines, page_count

    if ext == ".docx":
        if Document is None:
            raise RuntimeError("python-docx is required to read DOCX files")
        doc = Document(str(path))
        lines = []
        # Include top-level paragraphs and cover-page textboxes/tables in reading order
        for p in doc.paragraphs[:1200]:
            cleaned = clean_line(p.text)
            if cleaned:
                lines.append(cleaned)
        # If cover wasn't in plain paragraphs (e.g. cover inside a border table), prepend first 4 tables
        if not any(re.search(r"^(?:khóa|khoá)\s+luận\s+tốt\s+nghi?ệp\b", ln, re.I) for ln in lines[:40]):
            table_lines: list[str] = []
            for tbl in doc.tables[:4]:
                for row in tbl.rows:
                    seen_cell: set[str] = set()
                    for cell in row.cells:
                        for raw_line in cell.text.splitlines():
                            cleaned = clean_line(raw_line)
                            if cleaned and cleaned not in seen_cell:
                                seen_cell.add(cleaned)
                                table_lines.append(cleaned)
            lines = table_lines + lines
        return lines, None

    raise ValueError(f"Unsupported file format: {path.suffix}")


def slugify_filename(title: str, source_key: str, ext: str) -> str:
    folded = unicodedata.normalize("NFKD", title or "")
    ascii_only = "".join(
        "d" if ch == "đ" else "D" if ch == "Đ" else ch
        for ch in folded
        if unicodedata.category(ch) != "Mn"
    )
    ascii_only = ascii_only.encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^A-Za-z0-9]+", "-", ascii_only).strip("-").lower()
    slug = slug[:80].rstrip("-")
    stem = slug if len(slug) >= 8 else source_key
    return f"{stem}{ext.lower()}"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def extract_from_file(
    path: Path,
    source_key: str,
    corpus_id: str,
    include_document_binding: bool = True,
) -> dict:
    lines, page_count = read_document_lines(path)
    cover = extract_cover_fields(lines)
    abstract, keywords = extract_abstract_and_keywords(lines)
    result = {
        "title": cover["title"],
        "authors": cover["authors"],
        "advisor": cover["advisor"],
        "department": cover["department"],
        "academic_year": cover["academic_year"],
        "semester": cover["semester"],
        "abstract": abstract,
        "keywords": keywords,
    }
    if include_document_binding:
        ext = path.suffix.lower()
        result["document_object_key"] = f"library/legacy/{corpus_id}/{source_key}{ext}"
        result["document_file_name"] = slugify_filename(cover["title"], source_key, ext)
        result["document_file_size"] = path.stat().st_size
        if page_count is not None and page_count > 0:
            result["document_page_count"] = page_count
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest-csv", type=Path, required=True)
    parser.add_argument("--staging-dir", type=Path, required=True)
    parser.add_argument("--sources-out", type=Path, required=True)
    parser.add_argument("--overrides-out", type=Path, required=True)
    parser.add_argument("--report-out", type=Path, required=True)
    parser.add_argument("--no-document-binding", action="store_true")
    args = parser.parse_args()

    sources_out: list[dict] = []
    overrides_out: dict[str, dict] = {}
    stats = {
        "total_ready_rows": 0,
        "processed_files": 0,
        "missing_files": 0,
        "errors": 0,
        "with_title": 0,
        "with_authors": 0,
        "with_advisor": 0,
        "with_department": 0,
        "with_academic_year": 0,
        "with_semester": 0,
        "with_abstract": 0,
        "with_keywords": 0,
        "with_document_binding": 0,
    }
    needs_manual_review: list[dict] = []

    with args.manifest_csv.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            if (row.get("status") or "").strip().lower() != "ready":
                continue
            stats["total_ready_rows"] += 1
            source_key = (row.get("source_key") or "").strip()
            corpus_id = (row.get("corpus_id") or "uit_thesis").strip()
            version = int(row.get("version") or 1)
            staged_filename = (row.get("staged_filename") or "").strip()
            expected_sha = (row.get("sha256") or "").strip().lower()
            file_path = args.staging_dir / staged_filename

            if not file_path.is_file():
                stats["missing_files"] += 1
                needs_manual_review.append({"source_key": source_key, "reason": f"Missing file: {staged_filename}"})
                continue

            actual_sha = expected_sha or sha256_file(file_path)
            try:
                extracted = extract_from_file(
                    file_path,
                    source_key=source_key,
                    corpus_id=corpus_id,
                    include_document_binding=not args.no_document_binding,
                )
            except Exception as exc:
                stats["errors"] += 1
                needs_manual_review.append({"source_key": source_key, "reason": f"Extraction error: {exc}"})
                continue

            stats["processed_files"] += 1
            if extracted["title"]:
                stats["with_title"] += 1
            if extracted["authors"]:
                stats["with_authors"] += 1
            if extracted["advisor"]:
                stats["with_advisor"] += 1
            if extracted["department"]:
                stats["with_department"] += 1
            if extracted["academic_year"]:
                stats["with_academic_year"] += 1
            if extracted["semester"]:
                stats["with_semester"] += 1
            if extracted["abstract"]:
                stats["with_abstract"] += 1
            if extracted["keywords"]:
                stats["with_keywords"] += 1
            if extracted.get("document_object_key"):
                stats["with_document_binding"] += 1

            missing_core = [
                field for field in ("title", "authors") if not extracted[field]
            ]
            if missing_core:
                needs_manual_review.append({
                    "source_key": source_key,
                    "file": staged_filename,
                    "missing": missing_core,
                    "extracted_title": extracted["title"],
                    "extracted_authors": extracted["authors"],
                })

            sources_out.append({
                "corpus_id": corpus_id,
                "source_key": source_key,
                "version": version,
                "file_sha256": actual_sha,
                "filename": staged_filename,
            })

            # Drop empty optional keys cleanly so overrides remain concise and readable
            clean_override = {
                k: v for k, v in extracted.items()
                if v not in (None, "", [])
            }
            overrides_out[source_key] = clean_override

    for out_path in (args.sources_out, args.overrides_out, args.report_out):
        out_path.parent.mkdir(parents=True, exist_ok=True)

    args.sources_out.write_text(json.dumps(sources_out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    args.overrides_out.write_text(json.dumps(overrides_out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    args.report_out.write_text(
        json.dumps({"stats": stats, "needs_manual_review": needs_manual_review}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps({"stats": stats, "needs_manual_review_count": len(needs_manual_review)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
