# ERD chi tiết

Bộ hình thể hiện đầy đủ 71 bảng, 767 thuộc tính và 83 khóa ngoại được khai báo trong snapshot. Tên, kiểu và tính bắt buộc lấy trực tiếp từ model. Các bảng được chia thành các phần dưới đây để đọc thuộc tính ở kích thước rõ.

## Cách đọc

- PK là khóa chính. FK là khóa ngoại đã được khai báo. NULL là cột cho phép rỗng.
- Ký hiệu một hoặc nhiều thể hiện bội số của ràng buộc vật lý. Các điều kiện nghiệp vụ như một phân công đang hoạt động được kiểm tra thêm bằng trạng thái và chỉ mục.
- Bảng màu xám là bảng tham chiếu từ phần khác, có liên kết mở hình sở hữu bảng đó.
- [Danh mục khóa ngoại](Relationships.md) ghi cột, bội số và ON DELETE của từng quan hệ.

## Các phần của cơ sở dữ liệu ứng dụng

| Phần | Bảng đầy đủ trong hình | Xem hình | Mã nguồn |
| --- | ---: | --- | --- |
| Danh tính — tài khoản và vai trò | 5 | [SVG](identity-accounts.svg) | [PlantUML](identity-accounts.puml) |
| Danh tính — phiên, xác minh và kiểm toán | 5 | [SVG](identity-sessions.svg) | [PlantUML](identity-sessions.puml) |
| Đợt khóa luận, lịch và cấu hình điểm | 8 | [SVG](academic.svg) | [PlantUML](academic.puml) |
| Đề tài và sự kiện công bố | 2 | [SVG](topics.svg) | [PlantUML](topics.puml) |
| Nhóm, thành viên và đổi tên | 5 | [SVG](thesis-registration.svg) | [PlantUML](thesis-registration.puml) |
| Đề cương, giữa kỳ và tiến độ | 7 | [SVG](thesis-gates.svg) | [PlantUML](thesis-gates.puml) |
| Tệp, minh chứng và vòng đời upload | 4 | [SVG](thesis-files.svg) | [PlantUML](thesis-files.puml) |
| Báo cáo cuối kỳ và lượt quét tương đồng | 2 | [SVG](thesis-final-report.svg) | [PlantUML](thesis-final-report.puml) |
| Lưu chiểu, phiên bản gói và công bố công trình | 8 | [SVG](thesis-archive.svg) | [PlantUML](thesis-archive.puml) |
| Sự kiện kiểm toán và thông báo của hồ sơ | 2 | [SVG](thesis-outboxes.svg) | [PlantUML](thesis-outboxes.puml) |
| Phân công phản biện, phiếu và tiêu chí | 5 | [SVG](councils-evaluation.svg) | [PlantUML](councils-evaluation.puml) |
| Hội đồng, lịch, điểm bảo vệ và biên bản | 5 | [SVG](councils-defense.svg) | [PlantUML](councils-defense.puml) |
| Tổng hợp và phiên bản kết quả | 3 | [SVG](councils-results.svg) | [PlantUML](councils-results.puml) |
| Chống gửi lặp và sự kiện đánh giá | 6 | [SVG](councils-outboxes.svg) | [PlantUML](councils-outboxes.puml) |
| Người nhận, kênh chuyển và thiết bị | 4 | [SVG](notifications.svg) | [PlantUML](notifications.puml) |

## Tra bảng

| Bảng | Phần chứa đầy đủ thuộc tính |
| --- | --- |
| `academic.audit_outbox_message` | [Mở ERD](academic.svg) |
| `academic.kltn_batch` | [Mở ERD](academic.svg) |
| `academic.notification_event_outbox` | [Mở ERD](academic.svg) |
| `academic.schedule_template_version` | [Mở ERD](academic.svg) |
| `academic.score_component_config` | [Mở ERD](academic.svg) |
| `academic.score_weight_config` | [Mở ERD](academic.svg) |
| `academic.stage` | [Mở ERD](academic.svg) |
| `academic.stage_template_definition` | [Mở ERD](academic.svg) |
| `councils.advisor_evaluation` | [Mở ERD](councils-evaluation.svg) |
| `councils.advisor_evaluation_idempotency` | [Mở ERD](councils-outboxes.svg) |
| `councils.audit_outbox_message` | [Mở ERD](councils-outboxes.svg) |
| `councils.council` | [Mở ERD](councils-defense.svg) |
| `councils.council_assignment` | [Mở ERD](councils-defense.svg) |
| `councils.council_member` | [Mở ERD](councils-defense.svg) |
| `councils.council_minute` | [Mở ERD](councils-defense.svg) |
| `councils.council_score` | [Mở ERD](councils-defense.svg) |
| `councils.evaluation_detail` | [Mở ERD](councils-evaluation.svg) |
| `councils.grading_criteria` | [Mở ERD](councils-evaluation.svg) |
| `councils.notification_event_outbox` | [Mở ERD](councils-outboxes.svg) |
| `councils.reviewer_assignment` | [Mở ERD](councils-evaluation.svg) |
| `councils.reviewer_assignment_idempotency` | [Mở ERD](councils-outboxes.svg) |
| `councils.reviewer_evaluation` | [Mở ERD](councils-evaluation.svg) |
| `councils.reviewer_evaluation_idempotency` | [Mở ERD](councils-outboxes.svg) |
| `councils.score_summary` | [Mở ERD](councils-results.svg) |
| `councils.score_summary_component` | [Mở ERD](councils-results.svg) |
| `councils.score_summary_idempotency` | [Mở ERD](councils-outboxes.svg) |
| `councils.score_summary_revision` | [Mở ERD](councils-results.svg) |
| `identity.audit_log` | [Mở ERD](identity-sessions.svg) |
| `identity.authentication_session` | [Mở ERD](identity-sessions.svg) |
| `identity.one_time_challenge` | [Mở ERD](identity-sessions.svg) |
| `identity.outbox_message` | [Mở ERD](identity-sessions.svg) |
| `identity.permission` | [Mở ERD](identity-accounts.svg) |
| `identity.refresh_token` | [Mở ERD](identity-sessions.svg) |
| `identity.role` | [Mở ERD](identity-accounts.svg) |
| `identity.role_permission` | [Mở ERD](identity-accounts.svg) |
| `identity.user` | [Mở ERD](identity-accounts.svg) |
| `identity.user_role` | [Mở ERD](identity-accounts.svg) |
| `notifications.device_registration` | [Mở ERD](notifications.svg) |
| `notifications.notification` | [Mở ERD](notifications.svg) |
| `notifications.notification_delivery` | [Mở ERD](notifications.svg) |
| `notifications.notification_preference` | [Mở ERD](notifications.svg) |
| `thesis.audit_outbox_message` | [Mở ERD](thesis-outboxes.svg) |
| `thesis.final_report` | [Mở ERD](thesis-final-report.svg) |
| `thesis.final_report_plagiarism_scan` | [Mở ERD](thesis-final-report.svg) |
| `thesis.final_submission` | [Mở ERD](thesis-archive.svg) |
| `thesis.final_submission_corpus_index` | [Mở ERD](thesis-archive.svg) |
| `thesis.final_submission_idempotency` | [Mở ERD](thesis-archive.svg) |
| `thesis.final_submission_package` | [Mở ERD](thesis-archive.svg) |
| `thesis.final_submission_package_file` | [Mở ERD](thesis-archive.svg) |
| `thesis.final_submission_review` | [Mở ERD](thesis-archive.svg) |
| `thesis.final_submission_upload_attempt` | [Mở ERD](thesis-archive.svg) |
| `thesis.imported_thesis_publication` | [Mở ERD](thesis-archive.svg) |
| `thesis.midterm_report` | [Mở ERD](thesis-gates.svg) |
| `thesis.notification_event_outbox` | [Mở ERD](thesis-outboxes.svg) |
| `thesis.progress_milestone` | [Mở ERD](thesis-gates.svg) |
| `thesis.progress_report` | [Mở ERD](thesis-gates.svg) |
| `thesis.progress_report_version` | [Mở ERD](thesis-gates.svg) |
| `thesis.rename_request` | [Mở ERD](thesis-registration.svg) |
| `thesis.review_gate_configuration` | [Mở ERD](thesis-gates.svg) |
| `thesis.student_group` | [Mở ERD](thesis-registration.svg) |
| `thesis.student_group_member` | [Mở ERD](thesis-registration.svg) |
| `thesis.student_registration_penalty` | [Mở ERD](thesis-registration.svg) |
| `thesis.submission_attachment` | [Mở ERD](thesis-files.svg) |
| `thesis.submission_file` | [Mở ERD](thesis-files.svg) |
| `thesis.submission_product_link` | [Mở ERD](thesis-files.svg) |
| `thesis.submission_review` | [Mở ERD](thesis-gates.svg) |
| `thesis.submission_upload_attempt` | [Mở ERD](thesis-files.svg) |
| `thesis.syllabus` | [Mở ERD](thesis-gates.svg) |
| `thesis.topic_registration_email` | [Mở ERD](thesis-registration.svg) |
| `topics.notification_event_outbox` | [Mở ERD](topics.svg) |
| `topics.topic` | [Mở ERD](topics.svg) |

## Bảng kỹ thuật và dữ liệu AI

| Phần | Nội dung | Xem hình | Mã nguồn |
| --- | --- | --- | --- |
| Bảng ngoài model EF | Dấu sử dụng barem, phiên bản cache và lịch sử migration | [SVG](sql-support.svg) | [PlantUML](sql-support.puml) |
| AI integrity | Bốn bảng với 46 thuộc tính | [SVG](ai-integrity.svg) | [PlantUML](ai-integrity.puml) |

[Thuyết minh dữ liệu ứng dụng](../Database.md) · [Từ điển dữ liệu AI](../AIDatabase.md)
