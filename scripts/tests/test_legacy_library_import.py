import sys
from pathlib import Path
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from prepare_legacy_library_import import prepare, sql_for
from extract_legacy_library_metadata import (
    extract_abstract_and_keywords,
    extract_cover_fields,
    normalize_advisor_line,
    slugify_filename,
    strip_embedded_english_subtitle,
)


def source(**changes):
    row = {
        "corpus_id": "uit_thesis", "source_key": "kltn-demo", "version": 1,
        "file_sha256": "a" * 64,
        "filename": "Nghiên cứu dữ liệu — Nguyễn Văn An - Trần Thị Bình (kltn-demo.pdf)",
    }
    return {**row, **changes}


class LegacyLibraryImportTests(unittest.TestCase):
    def test_metadata_keeps_unknown_fields_empty_and_links_stable(self):
        entry = prepare([source()])["ready"][0]
        self.assertEqual(entry["title"], "Nghiên cứu dữ liệu")
        self.assertEqual(entry["authors"], ["Nguyễn Văn An", "Trần Thị Bình"])
        for field in ("academic_year", "abstract", "advisor"):
            self.assertEqual(entry[field], "")
        changed = source(filename="Tên đã sửa — Nguyễn Văn An (bai.pdf)")
        self.assertEqual(entry["slug"], prepare([changed])["ready"][0]["slug"])
        self.assertNotIn(entry["source_key"], entry["slug"])

    def test_filename_without_verified_title_and_authors_requires_review(self):
        plan = prepare([source(filename="kltn-demo.pdf")])
        self.assertEqual(len(plan["needs_review"]), 1)
        self.assertEqual(plan["ready"], [])
        with self.assertRaises(ValueError):
            sql_for(plan)

    def test_explicit_override_recovers_missing_fields(self):
        row = source(filename="kltn-demo.pdf")
        plan = prepare([row], {row["source_key"]: {"title": "Tên đã đối chiếu", "authors": ["Nguyễn Văn An"], "academic_year": "2024-2025"}})
        self.assertEqual(plan["needs_review"], [])
        self.assertEqual(plan["ready"][0]["academic_year"], "2024-2025")

    def test_student_codes_and_emails_in_author_fields_are_not_published(self):
        for author in ("Nguyễn Văn An 22520101", "an@example.test"):
            plan = prepare([source(filename=f"Tên đề tài — {author} (bai.pdf)")])
            self.assertEqual(plan["ready"], [])
            self.assertEqual(len(plan["needs_review"]), 1)

    def test_non_thesis_duplicate_versions_and_invalid_hashes_are_rejected(self):
        for bad in (source(source_key="source_doc"), source(version=0), source(file_sha256="invalid")):
            self.assertEqual(len(prepare([bad])["needs_review"]), 1)
        duplicate = prepare([source(), source(version=2)])
        self.assertEqual(len(duplicate["ready"]), 1)
        self.assertEqual(len(duplicate["needs_review"]), 1)

    def test_same_bytes_are_reported_without_double_publication(self):
        plan = prepare([source(), source(source_key="kltn-other")])
        self.assertEqual(len(plan["ready"]), 1)
        self.assertEqual(len(plan["duplicates"]), 1)

    def test_sql_like_titles_stay_json_data_and_import_checks_conflicts(self):
        title = "Nghiên cứu 'SQL'; DROP TABLE thesis.final_submission; --"
        plan = prepare([source(filename=f"{title} — Nguyễn Văn An (bai.pdf)")])
        script = sql_for(plan)
        self.assertIn("jsonb_to_recordset($library_", script)
        self.assertIn("ON CONFLICT DO NOTHING", script)
        self.assertIn("IS DISTINCT FROM", script)
        self.assertIn("CURRENT_TIMESTAMP", script)
        self.assertIn(title, script)
        self.assertNotIn("UPDATE integrity.", script)

    def test_unknown_override_keys_and_invalid_academic_years_fail_closed(self):
        with self.assertRaises(ValueError):
            prepare([source()], {"kltn-missing": {"title": "Unknown"}})
        plan = prepare([source()], {source()["source_key"]: {"academic_year": "2024-2026"}})
        self.assertEqual(len(plan["needs_review"]), 1)

    def test_document_binding_validation_and_backfill_sql_mode(self):
        row = source()
        bad_key = prepare(
            [row],
            {row["source_key"]: {"document_object_key": "private/secret.pdf", "document_file_name": "a.pdf"}},
        )
        self.assertEqual(len(bad_key["needs_review"]), 1)
        unpaired = prepare([row], {row["source_key"]: {"document_object_key": "library/legacy/uit_thesis/a.pdf"}})
        self.assertEqual(len(unpaired["needs_review"]), 1)

        good = prepare(
            [row],
            {
                row["source_key"]: {
                    "abstract": "Tóm tắt nghiên cứu đầy đủ.",
                    "advisor": "TS. Trần Minh",
                    "department": "Công nghệ Phần mềm",
                    "academic_year": "2023-2024",
                    "semester": "Học kỳ 2",
                    "document_object_key": "library/legacy/uit_thesis/kltn-demo.pdf",
                    "document_file_name": "nghien-cuu-du-lieu.pdf",
                    "document_file_size": 123456,
                    "document_page_count": 88,
                }
            },
        )
        self.assertEqual(good["needs_review"], [])
        self.assertEqual(good["ready"][0]["document_page_count"], 88)
        backfill_sql = sql_for(good, mode="backfill")
        self.assertIn("ON CONFLICT (source_corpus_id, source_key) DO UPDATE SET", backfill_sql)
        self.assertIn("WHERE thesis.imported_thesis_publication.source_file_sha256 = EXCLUDED.source_file_sha256", backfill_sql)
        self.assertIn("document_object_key = COALESCE", backfill_sql)

    def test_metadata_extractor_splits_bilingual_title_and_parses_uit_cover(self):
        cleaned = strip_embedded_english_subtitle(
            "PHÁT HIỆN PHƯƠNG TIỆN GIAO THÔNG BẰNG UAV TRONG ĐIỀU KIỆN MƯA UAV-Based Vehicle Detection Under Rain Condition"
        )
        self.assertEqual(cleaned, "PHÁT HIỆN PHƯƠNG TIỆN GIAO THÔNG BẰNG UAV TRONG ĐIỀU KIỆN MƯA")
        self.assertEqual(normalize_advisor_line("Th.S TRẦN THỊ HỒNG YẾN"), "ThS. Trần Thị Hồng Yến")
        self.assertEqual(slugify_filename(cleaned, "kltn-demo", ".pdf"), "phat-hien-phuong-tien-giao-thong-bang-uav-trong-dieu-kien-mua.pdf")

        sample_lines = [
            "ĐẠI HỌC QUỐC GIA TP. HỒ CHÍ MINH",
            "TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN",
            "KHOA CÔNG NGHỆ PHẦN MỀM",
            "HỒ ĐÌNH MẠNH",
            "LÊ THỊ BÍCH HẰNG",
            "KHÓA LUẬN TỐT NGHIỆP",
            "PHÁT TRIỂN ỨNG DỤNG TÍCH HỢP AI",
            "Developing an AI-Integrated Application for Traffic Monitoring",
            "CỬ NHÂN NGÀNH KỸ THUẬT PHẦN MỀM",
            "GIẢNG VIÊN HƯỚNG DẪN",
            "TS. NGUYỄN TẤN TRẦN MINH KHANG",
            "TP. HỒ CHÍ MINH, 06/2024",
            "TÓM TẮT KHÓA LUẬN",
            "TÊN ĐỀ TÀI: Phát triển ứng dụng tích hợp AI",
            "Khóa luận này nghiên cứu và xây dựng hệ thống giám sát giao thông thông minh ứng dụng thị giác máy tính trong điều kiện thời tiết bất lợi.",
            "Từ khóa: Thị giác máy tính, Học sâu, Giao thông thông minh",
            "CHƯƠNG 1: TỔNG QUAN",
        ]
        cover = extract_cover_fields(sample_lines)
        self.assertEqual(cover["title"], "PHÁT TRIỂN ỨNG DỤNG TÍCH HỢP AI")
        self.assertEqual(cover["authors"], ["Hồ Đình Mạnh", "Lê Thị Bích Hằng"])
        self.assertEqual(cover["advisor"], "TS. Nguyễn Tấn Trần Minh Khang")
        self.assertEqual(cover["department"], "Công nghệ Phần mềm")
        self.assertEqual(cover["academic_year"], "2023-2024")
        self.assertEqual(cover["semester"], "Học kỳ 2")
        abstract, keywords = extract_abstract_and_keywords(sample_lines)
        self.assertIn("hệ thống giám sát giao thông", abstract)
        self.assertNotIn("TÊN ĐỀ TÀI:", abstract)
        self.assertEqual(keywords, ["Thị giác máy tính", "Học sâu", "Giao thông thông minh"])


if __name__ == "__main__":
    unittest.main()
