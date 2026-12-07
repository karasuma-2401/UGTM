# DB Sheet

Từ điển mô tả 71 ánh xạ bảng và 767 cột từ snapshot của ứng dụng chính tại mốc source của hồ sơ. Tên vật lý, kiểu PostgreSQL, khóa và chỉ mục được giữ nguyên để tra cứu. Các trường No., Attribute Name, Data Type, Constraint, Meaning or Note tương ứng mẫu DB Sheet.

Các khóa liên bảng trong model migration và ForeignKeys liên module được giải thích trong [Database](Database.md). Thuộc tính optional cho phép NULL theo model. Giá trị mặc định thể hiện quy tắc khai báo, cần đọc cùng luồng ghi của ứng dụng. Cột xmin là metadata concurrency của PostgreSQL.

[ERD đầy đủ theo phân hệ](erd/README.md) thể hiện trực quan các thuộc tính, PK và FK của các bảng dưới đây. [Danh mục quan hệ](erd/Relationships.md) ghi bội số và DeleteBehavior.

## academic.audit_outbox_message

Entity `AuditOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `action` | character varying(100) | NOT NULL | Thuộc tính action của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `attempt_count` | integer | NOT NULL | Số lần đã thử |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `last_error` | character varying(1000) | NULL được phép | Thông tin lỗi gần nhất |
| 6 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 7 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 8 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("ProcessedAt", "NextAttemptAt") .HasDatabaseName("ix_academic_audit_outbox_pending");`

## academic.kltn_batch

Entity `KltnBatch`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `academic_year` | character varying(20) | NOT NULL | Thuộc tính academic year của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `batch_name` | character varying(100) | NOT NULL | Thuộc tính batch name của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `created_by` | uuid | NULL được phép | Người tạo |
| 6 | `end_date` | date | NOT NULL | Thuộc tính end date của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `schedule_template_version_id` | uuid | NULL được phép | Mã tham chiếu schedule template version |
| 8 | `semester` | integer | NOT NULL | Thuộc tính semester của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `start_date` | date | NOT NULL | Thuộc tính start date của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `status` | character varying(50) | NOT NULL, DEFAULT "Draft" | Trạng thái vòng đời |
| 11 | `time_zone_id` | character varying(100) | NOT NULL, DEFAULT "Asia/Ho_Chi_Minh" | Mã tham chiếu time zone |
| 12 | `updated_at` | timestamp with time zone | NULL được phép | Thời điểm cập nhật |
| 13 | `updated_by` | uuid | NULL được phép | Người cập nhật |
| 14 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("ScheduleTemplateVersionId") .HasDatabaseName("ix_kltn_batch_schedule_template_version_id");`
- `b.HasIndex("AcademicYear", "Semester") .IsUnique() .HasDatabaseName("ix_kltn_batch_academic_year_semester");`

## academic.notification_event_outbox

Entity `NotificationEventOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `event_id` | uuid | NOT NULL | Mã tham chiếu event |
| 5 | `event_type` | character varying(100) | NOT NULL | Thuộc tính event type của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 8 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 9 | `payload_version` | integer | NOT NULL, DEFAULT 1 | Thuộc tính payload version của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("EventId") .IsUnique() .HasDatabaseName("ux_academic_notification_event_outbox_event_id");`
- `b.HasIndex("NextAttemptAt") .HasDatabaseName("ix_academic_notification_event_outbox_pending") .HasFilter("processed_at IS NULL");`

## academic.schedule_template_version

Entity `ScheduleTemplateVersion`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 3 | `created_by` | uuid | NULL được phép | Người tạo |
| 4 | `name` | character varying(200) | NOT NULL | Thuộc tính name của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `published_at` | timestamp with time zone | NULL được phép | Thời điểm công bố hoặc phát hành |
| 6 | `published_by` | uuid | NULL được phép | Thuộc tính published by của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `retired_at` | timestamp with time zone | NULL được phép | Thời điểm retired |
| 8 | `status` | character varying(50) | NOT NULL | Trạng thái vòng đời |
| 9 | `template_code` | character varying(100) | NOT NULL | Thuộc tính template code của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `time_zone_id` | character varying(100) | NOT NULL | Mã tham chiếu time zone |
| 11 | `version_no` | integer | NOT NULL | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("TemplateCode") .IsUnique() .HasDatabaseName("ix_schedule_template_one_active") .HasFilter("status = 'Active'");`
- `b.HasIndex("TemplateCode", "VersionNo") .IsUnique() .HasDatabaseName("ix_schedule_template_code_version");`

## academic.score_component_config

Entity `ScoreComponentConfig`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `applicability` | character varying(50) | NOT NULL | Thuộc tính applicability của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `component_code` | character varying(100) | NOT NULL | Thuộc tính component code của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `component_name` | character varying(200) | NOT NULL | Thuộc tính component name của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `config_id` | uuid | NOT NULL | Mã tham chiếu config |
| 6 | `is_required` | boolean | NOT NULL | Cờ điều khiển is required |
| 7 | `minimum_score` | numeric(4,2) | NULL được phép | Ngưỡng điểm theo cấu hình |
| 8 | `order_index` | integer | NOT NULL | Thuộc tính order index của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `requires_approval` | boolean | NOT NULL | Thuộc tính requires approval của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `source` | character varying(50) | NOT NULL | Thuộc tính source của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `weight` | numeric(9,4) | NOT NULL | Trọng số thành phần |

Các chỉ mục của bảng

- `b.HasIndex("ConfigId", "ComponentCode") .IsUnique() .HasDatabaseName("ix_score_component_config_config_id_component_code");`
- `b.HasIndex("ConfigId", "OrderIndex") .IsUnique() .HasDatabaseName("ix_score_component_config_config_id_order_index");`

## academic.score_weight_config

Entity `ScoreWeightConfig`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 3 | `calculation_method` | character varying(50) | NOT NULL, DEFAULT "IntegerCoefficient" | Thuộc tính calculation method của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `change_reason` | character varying(1000) | NULL được phép | Lý do tạo hoặc thay đổi cấu hình |
| 5 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 6 | `created_by` | uuid | NULL được phép | Người tạo |
| 7 | `published_at` | timestamp with time zone | NULL được phép | Thời điểm công bố hoặc phát hành |
| 8 | `published_by` | uuid | NULL được phép | Thuộc tính published by của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `retired_at` | timestamp with time zone | NULL được phép | Thời điểm retired |
| 10 | `status` | character varying(50) | NOT NULL, DEFAULT "Draft" | Trạng thái vòng đời |
| 11 | `updated_at` | timestamp with time zone | NULL được phép | Thời điểm cập nhật |
| 12 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |
| 13 | `version_no` | integer | NOT NULL, DEFAULT 1 | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("BatchId", "VersionNo") .IsUnique() .HasDatabaseName("ix_score_weight_config_batch_version");`
- `b.HasIndex(new[] { "BatchId" }, "IX_ScoreWeightConfig_OneActive") .IsUnique() .HasDatabaseName("ix_score_weight_config_one_active") .HasFilter("status = 'Active'");`
- `b.HasIndex(new[] { "BatchId" }, "IX_ScoreWeightConfig_OneDraft") .IsUnique() .HasDatabaseName("ix_score_weight_config_one_draft") .HasFilter("status = 'Draft'");`

## academic.stage

Entity `Stage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 3 | `deadline_at_utc` | timestamp with time zone | NOT NULL | Thời điểm deadline |
| 4 | `end_date` | date | NOT NULL | Thuộc tính end date của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `is_overridden` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is overridden |
| 6 | `order_index` | integer | NOT NULL | Thuộc tính order index của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `stage_code` | character varying(100) | NOT NULL | Thuộc tính stage code của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `stage_name` | character varying(150) | NOT NULL | Thuộc tính stage name của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `start_date` | date | NOT NULL | Thuộc tính start date của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("BatchId", "OrderIndex") .IsUnique() .HasDatabaseName("ix_stage_batch_id_order_index");`
- `b.HasIndex("BatchId", "StageCode") .IsUnique() .HasDatabaseName("ix_stage_batch_id_stage_code");`

## academic.stage_template_definition

Entity `StageTemplateDefinition`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `deadline_adjustment_policy` | character varying(50) | NOT NULL | Thuộc tính deadline adjustment policy của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `default_deadline_local_time` | time without time zone | NOT NULL | Thuộc tính default deadline local time của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `end_offset_days` | integer | NOT NULL | Thuộc tính end offset days của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `order_index` | integer | NOT NULL | Thuộc tính order index của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `stage_code` | character varying(100) | NOT NULL | Thuộc tính stage code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `stage_name` | character varying(150) | NOT NULL | Thuộc tính stage name của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `start_offset_days` | integer | NOT NULL | Thuộc tính start offset days của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `template_version_id` | uuid | NOT NULL | Mã tham chiếu template version |

Các chỉ mục của bảng

- `b.HasIndex("TemplateVersionId", "OrderIndex") .IsUnique() .HasDatabaseName("ix_stage_template_version_order");`
- `b.HasIndex("TemplateVersionId", "StageCode") .IsUnique() .HasDatabaseName("ix_stage_template_version_code");`

## councils.advisor_evaluation

Entity `AdvisorEvaluation`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `allows_reviewer_assignment` | boolean | NULL được phép | Thuộc tính allows reviewer assignment của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `comment` | text | NULL được phép | Thuộc tính comment của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `decision_at` | timestamp with time zone | NULL được phép | Thời điểm decision |
| 5 | `decision_by` | uuid | NULL được phép | Thuộc tính decision by của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `evaluated_at` | timestamp with time zone | NOT NULL | Thời điểm evaluated |
| 7 | `evaluated_by` | uuid | NULL được phép | Thuộc tính evaluated by của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `exclusion_reason` | text | NULL được phép | Thuộc tính exclusion reason của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `final_report_id` | uuid | NULL được phép | Mã tham chiếu final report |
| 10 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 11 | `is_ignored_in_calculation` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is ignored in calculation |
| 12 | `is_legacy` | boolean | NOT NULL, DEFAULT true | Cờ nhận diện hồ sơ dữ liệu cũ |
| 13 | `rejection_reason` | text | NULL được phép | Thuộc tính rejection reason của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `report_version_no` | integer | NULL được phép | Thuộc tính report version no của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `score` | numeric(4,2) | NOT NULL | Giá trị điểm |
| 16 | `submission_checksum_sha256` | character varying(64) | NULL được phép | Thuộc tính submission checksum sha256 của bản ghi, đọc cùng vòng đời bảng. |
| 17 | `submission_file_id` | uuid | NULL được phép | Mã tham chiếu submission file |
| 18 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("DecisionBy") .HasDatabaseName("ix_advisor_evaluation_decision_by");`
- `b.HasIndex("EvaluatedBy") .HasDatabaseName("ix_advisor_evaluation_evaluated_by");`
- `b.HasIndex("FinalReportId") .HasDatabaseName("ix_advisor_evaluation_final_report_id");`
- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ix_advisor_evaluation_group_id");`
- `b.HasIndex("SubmissionFileId") .HasDatabaseName("ix_advisor_evaluation_submission_file_id");`

## councils.advisor_evaluation_idempotency

Entity `AdvisorEvaluationIdempotencyRecord`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `operation` | character varying(100) | NOT NULL | Thuộc tính operation của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `request_fingerprint` | character varying(64) | NOT NULL | Thuộc tính request fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `response_payload_json` | jsonb | NOT NULL | Thuộc tính response payload json của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `response_status_code` | integer | NOT NULL | Thuộc tính response status code của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ActorId", "Operation", "IdempotencyKey") .IsUnique() .HasDatabaseName("ux_advisor_evaluation_idempotency_actor_operation_key");`

## councils.audit_outbox_message

Entity `AuditOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `action` | character varying(100) | NOT NULL | Thuộc tính action của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `attempt_count` | integer | NOT NULL | Số lần đã thử |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `last_error` | character varying(1000) | NULL được phép | Thông tin lỗi gần nhất |
| 6 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 7 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 8 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("ProcessedAt", "NextAttemptAt") .HasDatabaseName("ix_councils_audit_outbox_pending");`

## councils.council

Entity `Council`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `approved_at` | timestamp with time zone | NULL được phép | Thời điểm approved |
| 3 | `approved_by` | uuid | NULL được phép | Thuộc tính approved by của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 5 | `council_code` | character varying(50) | NOT NULL | Thuộc tính council code của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `decision_file_url` | character varying(500) | NULL được phép | Tham chiếu tệp quyết định |
| 7 | `decision_number` | character varying(100) | NULL được phép | Số quyết định |
| 8 | `defense_date` | date | NOT NULL | Thuộc tính defense date của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `is_submitted_to_academic_affairs` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is submitted to academic affairs |
| 10 | `room` | character varying(50) | NOT NULL | Thuộc tính room của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `signed_date` | date | NULL được phép | Thuộc tính signed date của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `status` | character varying(50) | NOT NULL, DEFAULT "Draft" | Trạng thái vòng đời |
| 13 | `submission_notes` | character varying(1000) | NULL được phép | Thuộc tính submission notes của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `submitted_at` | timestamp with time zone | NULL được phép | Thời điểm submitted |
| 15 | `submitted_by` | uuid | NULL được phép | Thuộc tính submitted by của bản ghi, đọc cùng vòng đời bảng. |
| 16 | `time_slot` | character varying(50) | NOT NULL | Thuộc tính time slot của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ApprovedBy") .HasDatabaseName("ix_council_approved_by");`
- `b.HasIndex("BatchId") .HasDatabaseName("ix_council_batch_id");`

## councils.council_assignment

Entity `CouncilAssignment`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `council_id` | uuid | NOT NULL | Mã tham chiếu council |
| 3 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 4 | `order_number` | integer | NOT NULL, DEFAULT 1 | Thuộc tính order number của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("CouncilId") .HasDatabaseName("ix_council_assignment_council_id");`
- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ix_council_assignment_group_id");`
- `b.HasIndex("CouncilId", "OrderNumber") .IsUnique() .HasDatabaseName("ux_council_assignment_council_order");`

## councils.council_member

Entity `CouncilMember`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `council_id` | uuid | NOT NULL | Mã tham chiếu council |
| 3 | `role_in_council` | character varying(50) | NOT NULL | Thuộc tính role in council của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `user_id` | uuid | NOT NULL | Tài khoản liên quan |
| 5 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("UserId") .HasDatabaseName("ix_council_member_user_id");`
- `b.HasIndex("CouncilId", "RoleInCouncil") .IsUnique() .HasDatabaseName("ux_council_member_leadership_role") .HasFilter("role_in_council IN ('Chairman', 'Secretary')");`
- `b.HasIndex("CouncilId", "UserId") .IsUnique() .HasDatabaseName("ix_council_member_council_id_user_id");`

## councils.council_minute

Entity `CouncilMinute`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `council_assignment_id` | uuid | NOT NULL | Mã tham chiếu council assignment |
| 3 | `general_feedback` | text | NULL được phép | Thuộc tính general feedback của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `lock_status` | character varying(50) | NOT NULL, DEFAULT "Open" | Thuộc tính lock status của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `locked_at` | timestamp with time zone | NULL được phép | Thời điểm locked |
| 6 | `locked_by` | uuid | NULL được phép | Thuộc tính locked by của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `override_reason` | text | NULL được phép | Thuộc tính override reason của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `required_revisions` | text | NULL được phép | Thuộc tính required revisions của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `unlocked_at` | timestamp with time zone | NULL được phép | Thời điểm unlocked |
| 10 | `unlocked_by` | uuid | NULL được phép | Thuộc tính unlocked by của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("CouncilAssignmentId") .IsUnique() .HasDatabaseName("ix_council_minute_council_assignment_id");`
- `b.HasIndex("LockedBy") .HasDatabaseName("ix_council_minute_locked_by");`
- `b.HasIndex("UnlockedBy") .HasDatabaseName("ix_council_minute_unlocked_by");`

## councils.council_score

Entity `CouncilScore`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `council_assignment_id` | uuid | NOT NULL | Mã tham chiếu council assignment |
| 3 | `council_member_id` | uuid | NOT NULL | Mã tham chiếu council member |
| 4 | `evaluated_at` | timestamp with time zone | NOT NULL | Thời điểm evaluated |
| 5 | `exclusion_reason` | text | NULL được phép | Thuộc tính exclusion reason của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `feedback` | text | NULL được phép | Phản hồi cho hồ sơ |
| 7 | `is_ignored_in_calculation` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is ignored in calculation |
| 8 | `score` | numeric(4,2) | NOT NULL | Giá trị điểm |
| 9 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("CouncilMemberId") .HasDatabaseName("ix_council_score_council_member_id");`
- `b.HasIndex("CouncilAssignmentId", "CouncilMemberId") .IsUnique() .HasDatabaseName("ix_council_score_council_assignment_id_council_member_id");`

## councils.evaluation_detail

Entity `EvaluationDetail`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `criteria_id` | uuid | NOT NULL | Mã tham chiếu criteria |
| 3 | `evaluation_id` | uuid | NOT NULL | Mã tham chiếu evaluation |
| 4 | `score` | numeric(4,2) | NOT NULL | Giá trị điểm |
| 5 | `student_id` | uuid | NULL được phép | Sinh viên liên quan |

Các chỉ mục của bảng

- `b.HasIndex("StudentId") .HasDatabaseName("ix_evaluation_detail_student_id");`
- `b.HasIndex("CriteriaId", "EvaluationId", "StudentId") .IsUnique() .HasDatabaseName("ix_evaluation_detail_criteria_id_evaluation_id_student_id");`
- `b.HasIndex("CriteriaId", "EvaluationId", "StudentId"), false);`

## councils.grading_criteria

Entity `GradingCriteria`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 3 | `criteria_code` | character varying(20) | NOT NULL | Thuộc tính criteria code của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `criteria_name` | character varying(250) | NOT NULL | Thuộc tính criteria name của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `elo` | character varying(100) | NULL được phép | Thuộc tính elo của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `max_score` | numeric(4,2) | NOT NULL | Điểm tối đa tiêu chí |
| 7 | `order_index` | integer | NOT NULL, DEFAULT 1 | Thuộc tính order index của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `section_code` | character varying(20) | NULL được phép | Thuộc tính section code của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `section_name` | character varying(250) | NULL được phép | Thuộc tính section name của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `section_order` | integer | NULL được phép | Thuộc tính section order của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("BatchId", "CriteriaCode") .IsUnique() .HasDatabaseName("ix_grading_criteria_batch_id_criteria_code");`

## councils.notification_event_outbox

Entity `NotificationEventOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `event_id` | uuid | NOT NULL | Mã tham chiếu event |
| 5 | `event_type` | character varying(100) | NOT NULL | Thuộc tính event type của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 8 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 9 | `payload_version` | integer | NOT NULL, DEFAULT 1 | Thuộc tính payload version của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("EventId") .IsUnique() .HasDatabaseName("ux_councils_notification_event_outbox_event_id");`
- `b.HasIndex("NextAttemptAt") .HasDatabaseName("ix_councils_notification_event_outbox_pending") .HasFilter("processed_at IS NULL");`

## councils.reviewer_assignment

Entity `ReviewerAssignment`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `advisor_evaluation_id` | uuid | NULL được phép | Mã tham chiếu advisor evaluation |
| 3 | `advisor_id_at_assignment` | uuid | NULL được phép | Thuộc tính advisor id at assignment của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `assigned_at` | timestamp with time zone | NOT NULL | Thời điểm assigned |
| 5 | `assigned_by` | uuid | NOT NULL | Thuộc tính assigned by của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `assignment_order` | integer | NOT NULL, DEFAULT 1 | Thuộc tính assignment order của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `cancellation_reason` | text | NULL được phép | Thuộc tính cancellation reason của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `cancelled_at` | timestamp with time zone | NULL được phép | Thời điểm cancelled |
| 9 | `cancelled_by` | uuid | NULL được phép | Thuộc tính cancelled by của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `final_report_id` | uuid | NULL được phép | Mã tham chiếu final report |
| 11 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 12 | `is_active` | boolean | NOT NULL, DEFAULT true | Cờ đang hoạt động |
| 13 | `is_legacy` | boolean | NOT NULL, DEFAULT true | Cờ nhận diện hồ sơ dữ liệu cũ |
| 14 | `report_version_no` | integer | NULL được phép | Thuộc tính report version no của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `reviewer_id` | uuid | NOT NULL | GVPB được phân công |
| 16 | `submission_checksum_sha256` | character varying(64) | NULL được phép | Thuộc tính submission checksum sha256 của bản ghi, đọc cùng vòng đời bảng. |
| 17 | `submission_file_id` | uuid | NULL được phép | Mã tham chiếu submission file |
| 18 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("AssignedBy") .HasDatabaseName("ix_reviewer_assignment_assigned_by");`
- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ux_reviewer_assignment_active_group") .HasFilter("is_active = true");`
- `b.HasIndex("ReviewerId") .HasDatabaseName("ix_reviewer_assignment_reviewer_id");`
- `b.HasIndex("GroupId", "AssignedAt") .HasDatabaseName("ix_reviewer_assignment_group_id_assigned_at");`

## councils.reviewer_assignment_idempotency

Entity `ReviewerAssignmentIdempotencyRecord`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `operation` | character varying(100) | NOT NULL | Thuộc tính operation của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `request_fingerprint` | character varying(64) | NOT NULL | Thuộc tính request fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `response_payload_json` | jsonb | NOT NULL | Thuộc tính response payload json của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `response_status_code` | integer | NOT NULL | Thuộc tính response status code của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ActorId", "Operation", "IdempotencyKey") .IsUnique() .HasDatabaseName("ux_reviewer_assignment_idempotency_actor_operation_key");`

## councils.reviewer_evaluation

Entity `ReviewerEvaluation`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `assignment_id` | uuid | NOT NULL | Mã tham chiếu assignment |
| 3 | `comment` | text | NULL được phép | Thuộc tính comment của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `created_at_utc` | timestamp with time zone | NULL được phép | Thời điểm created |
| 5 | `created_by` | uuid | NULL được phép | Người tạo |
| 6 | `defense_approval` | character varying(50) | NULL được phép | Thuộc tính defense approval của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `evaluated_at` | timestamp with time zone | NOT NULL | Thời điểm evaluated |
| 8 | `evaluated_by` | uuid | NULL được phép | Thuộc tính evaluated by của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `exclusion_reason` | text | NULL được phép | Thuộc tính exclusion reason của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `is_ignored_in_calculation` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is ignored in calculation |
| 11 | `is_legacy` | boolean | NOT NULL, DEFAULT true | Cờ nhận diện hồ sơ dữ liệu cũ |
| 12 | `is_visible_to_student` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is visible to student |
| 13 | `revision_feedback` | text | NULL được phép | Thuộc tính revision feedback của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `score` | numeric(4,2) | NULL được phép | Giá trị điểm |
| 15 | `status` | character varying(50) | NULL được phép | Trạng thái vòng đời |
| 16 | `submitted_at_utc` | timestamp with time zone | NULL được phép | Thời điểm submitted |
| 17 | `submitted_by` | uuid | NULL được phép | Thuộc tính submitted by của bản ghi, đọc cùng vòng đời bảng. |
| 18 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("AssignmentId") .IsUnique() .HasDatabaseName("ix_reviewer_evaluation_assignment_id");`

## councils.reviewer_evaluation_idempotency

Entity `ReviewerEvaluationIdempotencyRecord`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `operation` | character varying(100) | NOT NULL | Thuộc tính operation của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `request_fingerprint` | character varying(64) | NOT NULL | Thuộc tính request fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `response_payload_json` | jsonb | NOT NULL | Thuộc tính response payload json của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `response_status_code` | integer | NOT NULL | Thuộc tính response status code của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ActorId", "Operation", "IdempotencyKey") .IsUnique() .HasDatabaseName("ux_reviewer_evaluation_idempotency_actor_operation_key");`

## councils.score_summary

Entity `ScoreSummary`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `active_revision_id` | uuid | NULL được phép | Mã tham chiếu active revision |
| 3 | `advisor_score` | numeric(4,2) | NULL được phép | Thuộc tính advisor score của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `calculated_at` | timestamp with time zone | NULL được phép | Thời điểm calculated |
| 5 | `calculated_by` | uuid | NULL được phép | Thuộc tính calculated by của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `calculation_config_snapshot` | jsonb | NULL được phép | Thuộc tính calculation config snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `calculation_formula` | character varying(200) | NULL được phép | Thuộc tính calculation formula của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `config_id` | uuid | NULL được phép | Mã tham chiếu config |
| 9 | `config_version_no` | integer | NULL được phép | Thuộc tính config version no của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `council_score` | numeric(4,2) | NULL được phép | Thuộc tính council score của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `final_score` | numeric(4,2) | NULL được phép | Điểm cuối đã làm tròn |
| 12 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 13 | `input_fingerprint` | character varying(64) | NULL được phép | Thuộc tính input fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `is_legacy` | boolean | NOT NULL, DEFAULT true | Cờ nhận diện hồ sơ dữ liệu cũ |
| 15 | `legacy_snapshot` | jsonb | NULL được phép | Thuộc tính legacy snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 16 | `published_at` | timestamp with time zone | NULL được phép | Thời điểm công bố hoặc phát hành |
| 17 | `published_by` | uuid | NULL được phép | Thuộc tính published by của bản ghi, đọc cùng vòng đời bảng. |
| 18 | `published_revision_id` | uuid | NULL được phép | Mã tham chiếu published revision |
| 19 | `reviewer_score` | numeric(4,2) | NULL được phép | Thuộc tính reviewer score của bản ghi, đọc cùng vòng đời bảng. |
| 20 | `status` | character varying(50) | NOT NULL, DEFAULT "Pending" | Trạng thái vòng đời |
| 21 | `total_weight` | numeric(12,4) | NULL được phép | Tổng trọng số được dùng tính |
| 22 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ix_score_summary_group_id");`
- `b.HasIndex("PublishedBy") .HasDatabaseName("ix_score_summary_published_by");`

## councils.score_summary_component

Entity `ScoreSummaryComponent`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `component_code` | character varying(100) | NOT NULL | Thuộc tính component code của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `component_name` | character varying(200) | NULL được phép | Thuộc tính component name của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `exclusion_reason` | text | NULL được phép | Thuộc tính exclusion reason của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `is_ignored_in_calculation` | boolean | NOT NULL | Cờ điều khiển is ignored in calculation |
| 6 | `revision_id` | uuid | NULL được phép | Mã tham chiếu revision |
| 7 | `score` | numeric | NOT NULL | Giá trị điểm |
| 8 | `source` | character varying(30) | NULL được phép | Thuộc tính source của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `source_key` | character varying(150) | NOT NULL | Thuộc tính source key của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `source_references` | jsonb | NULL được phép | Thuộc tính source references của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `summary_id` | uuid | NOT NULL | Mã tham chiếu summary |
| 12 | `weight` | numeric(9,4) | NOT NULL | Trọng số thành phần |

Các chỉ mục của bảng

- `b.HasIndex("RevisionId", "SummaryId") .HasDatabaseName("ix_score_summary_component_revision_id_summary_id");`
- `b.HasIndex("RevisionId", "ComponentCode", "SourceKey") .IsUnique() .HasDatabaseName("ix_score_summary_component_revision_id_component_code_source_k") .HasFilter("revision_id IS NOT NULL");`
- `b.HasIndex("SummaryId", "ComponentCode", "SourceKey") .IsUnique() .HasDatabaseName("ix_score_summary_component_summary_id_component_code_source_key") .HasFilter("revision_id IS NULL");`

## councils.score_summary_idempotency

Entity `ScoreSummaryIdempotency`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `fingerprint` | character varying(64) | NOT NULL | Thuộc tính fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `operation` | character varying(64) | NOT NULL | Thuộc tính operation của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `response_payload` | jsonb | NOT NULL | Thuộc tính response payload của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `response_status` | integer | NOT NULL | Thuộc tính response status của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ActorId", "Operation", "IdempotencyKey") .IsUnique() .HasDatabaseName("ix_score_summary_idempotency_actor_id_operation_idempotency_key");`

## councils.score_summary_revision

Entity `ScoreSummaryRevision`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 3 | `calculated_at_utc` | timestamp with time zone | NOT NULL | Thời điểm calculated |
| 4 | `calculated_by` | uuid | NOT NULL | Thuộc tính calculated by của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `calculation_formula` | text | NOT NULL | Thuộc tính calculation formula của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `config_id` | uuid | NOT NULL | Mã tham chiếu config |
| 7 | `config_snapshot` | jsonb | NOT NULL | Thuộc tính config snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `config_version_no` | integer | NOT NULL | Thuộc tính config version no của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `final_score` | numeric(4,2) | NOT NULL | Điểm cuối đã làm tròn |
| 10 | `final_score_raw` | numeric | NOT NULL | Thuộc tính final score raw của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 12 | `input_fingerprint` | character varying(64) | NOT NULL | Thuộc tính input fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `precision` | integer | NOT NULL | Thuộc tính precision của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `revision_no` | integer | NOT NULL | Thuộc tính revision no của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `rounding_mode` | character varying(30) | NOT NULL | Thuộc tính rounding mode của bản ghi, đọc cùng vòng đời bảng. |
| 16 | `source_snapshot` | jsonb | NOT NULL | Bản chụp dữ liệu nguồn dùng giải thích revision |
| 17 | `summary_id` | uuid | NOT NULL | Mã tham chiếu summary |
| 18 | `total_weight` | numeric(12,4) | NOT NULL | Tổng trọng số được dùng tính |

Các chỉ mục của bảng

- `b.HasIndex("SummaryId", "RevisionNo") .IsUnique() .HasDatabaseName("ix_score_summary_revision_summary_id_revision_no");`

## identity.audit_log

Entity `AuditLog`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | bigint | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `action` | character varying(100) | NOT NULL | Thuộc tính action của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `actor_session_id` | uuid | NULL được phép | Mã tham chiếu actor session |
| 4 | `actor_user_id` | uuid | NULL được phép | Mã tham chiếu actor user |
| 5 | `integration_event_id` | uuid | NULL được phép | Mã sự kiện liên module hỗ trợ chống ghi lặp |
| 6 | `metadata_json` | jsonb | NULL được phép | Thuộc tính metadata json của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `outcome` | character varying(50) | NOT NULL | Thuộc tính outcome của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `reason_code` | character varying(100) | NULL được phép | Thuộc tính reason code của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `request_id` | character varying(100) | NOT NULL | Mã yêu cầu HTTP để đối chiếu |
| 10 | `target_id` | character varying(100) | NOT NULL | Mã tham chiếu target |
| 11 | `target_type` | character varying(100) | NOT NULL | Thuộc tính target type của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `timestamp` | timestamp with time zone | NOT NULL | Thuộc tính timestamp của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ActorSessionId") .HasDatabaseName("ix_audit_log_actor_session_id");`
- `b.HasIndex("ActorUserId") .HasDatabaseName("ix_audit_log_actor_user_id");`
- `b.HasIndex("IntegrationEventId") .IsUnique() .HasDatabaseName("ux_audit_log_integration_event_id") .HasFilter("integration_event_id IS NOT NULL");`
- `b.HasIndex("RequestId") .HasDatabaseName("ix_audit_log_request_id");`
- `b.HasIndex("Timestamp") .HasDatabaseName("ix_audit_log_timestamp");`

## identity.authentication_session

Entity `AuthenticationSession`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `absolute_expires_at` | timestamp with time zone | NOT NULL | Thời điểm absolute expires |
| 3 | `authenticated_at` | timestamp with time zone | NOT NULL | Thời điểm authenticated |
| 4 | `concurrency_stamp` | uuid | NOT NULL | Thuộc tính concurrency stamp của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 6 | `idle_expires_at` | timestamp with time zone | NOT NULL | Thời điểm idle expires |
| 7 | `ip_address_hash` | character varying(128) | NULL được phép | Thuộc tính ip address hash của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `last_seen_at` | timestamp with time zone | NOT NULL | Thời điểm last seen |
| 9 | `revocation_reason` | character varying(50) | NULL được phép | Thuộc tính revocation reason của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `revoked_at` | timestamp with time zone | NULL được phép | Thời điểm revoked |
| 11 | `security_stamp_snapshot` | uuid | NOT NULL | Thuộc tính security stamp snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `user_agent_summary` | character varying(300) | NULL được phép | Thuộc tính user agent summary của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `user_id` | uuid | NOT NULL | Tài khoản liên quan |

Các chỉ mục của bảng

- `b.HasIndex("UserId", "RevokedAt", "AbsoluteExpiresAt") .HasDatabaseName("ix_authentication_session_user_id_revoked_at_absolute_expires_");`

## identity.outbox_message

Entity `IdentityOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL | Số lần đã thử |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `last_error` | character varying(1000) | NULL được phép | Thông tin lỗi gần nhất |
| 5 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 6 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |
| 7 | `protected_payload` | text | NOT NULL | Thuộc tính protected payload của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `protection_purpose` | character varying(200) | NOT NULL | Thuộc tính protection purpose của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `schema_version` | integer | NOT NULL | Thuộc tính schema version của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `type` | character varying(100) | NOT NULL | Thuộc tính type của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ProcessedAt", "NextAttemptAt") .HasDatabaseName("ix_outbox_message_processed_at_next_attempt_at");`

## identity.one_time_challenge

Entity `OneTimeChallenge`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL | Số lần đã thử |
| 3 | `consumed_at` | timestamp with time zone | NULL được phép | Thời điểm consumed |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `destination_snapshot` | character varying(150) | NOT NULL | Thuộc tính destination snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `expires_at` | timestamp with time zone | NOT NULL | Thời điểm expires |
| 7 | `invalidated_at` | timestamp with time zone | NULL được phép | Thời điểm invalidated |
| 8 | `last_sent_at` | timestamp with time zone | NULL được phép | Thời điểm last sent |
| 9 | `max_attempts` | integer | NOT NULL | Thuộc tính max attempts của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `purpose` | character varying(50) | NOT NULL | Thuộc tính purpose của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `secret_hash` | bytea | NOT NULL | Thuộc tính secret hash của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `selector` | character varying(64) | NOT NULL | Thuộc tính selector của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `send_count` | integer | NOT NULL | Thuộc tính send count của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `user_id` | uuid | NOT NULL | Tài khoản liên quan |

Các chỉ mục của bảng

- `b.HasIndex("Selector") .IsUnique() .HasDatabaseName("ix_one_time_challenge_selector");`
- `b.HasIndex("UserId", "Purpose", "ExpiresAt") .HasDatabaseName("ix_one_time_challenge_user_id_purpose_expires_at");`

## identity.permission

Entity `Permission`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | integer | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `module` | character varying(50) | NULL được phép | Thuộc tính module của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `permission_code` | character varying(100) | NOT NULL | Thuộc tính permission code của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `permission_name` | character varying(150) | NULL được phép | Thuộc tính permission name của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("PermissionCode") .IsUnique() .HasDatabaseName("ix_permission_permission_code");`

## identity.refresh_token

Entity `RefreshToken`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `consumed_at` | timestamp with time zone | NULL được phép | Thời điểm consumed |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `expires_at` | timestamp with time zone | NOT NULL | Thời điểm expires |
| 5 | `replaced_by_token_id` | uuid | NULL được phép | Mã tham chiếu replaced by token |
| 6 | `revocation_reason` | character varying(50) | NULL được phép | Thuộc tính revocation reason của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `revoked_at` | timestamp with time zone | NULL được phép | Thời điểm revoked |
| 8 | `selector` | character varying(64) | NOT NULL | Thuộc tính selector của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `session_id` | uuid | NOT NULL | Mã tham chiếu session |
| 10 | `validator_hash` | bytea | NOT NULL | Thuộc tính validator hash của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ReplacedByTokenId") .HasDatabaseName("ix_refresh_token_replaced_by_token_id");`
- `b.HasIndex("Selector") .IsUnique() .HasDatabaseName("ix_refresh_token_selector");`
- `b.HasIndex("SessionId") .HasDatabaseName("ix_refresh_token_session_id");`

## identity.role

Entity `Role`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | integer | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `description` | character varying(255) | NULL được phép | Thuộc tính description của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `is_hidden` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is hidden |
| 4 | `role_name` | character varying(50) | NOT NULL | Thuộc tính role name của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("RoleName") .IsUnique() .HasDatabaseName("ix_role_role_name");`

## identity.role_permission

Entity `RolePermission`. Khóa chính theo thuộc tính EF `"RoleId", "PermissionId"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `role_id` | integer | PRIMARY KEY, NOT NULL | Vai trò liên quan |
| 2 | `permission_id` | integer | PRIMARY KEY, NOT NULL | Quyền liên quan |
| 3 | `assigned_at` | timestamp with time zone | NOT NULL | Thời điểm assigned |

Các chỉ mục của bảng

- `b.HasIndex("PermissionId") .HasDatabaseName("ix_role_permission_permission_id");`

## identity.user

Entity `User`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `access_failed_count` | integer | NOT NULL, DEFAULT 0 | Thuộc tính access failed count của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `activated_at` | timestamp with time zone | NULL được phép | Thời điểm activated |
| 4 | `concurrency_stamp` | uuid | NOT NULL | Thuộc tính concurrency stamp của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 6 | `email` | character varying(150) | NOT NULL | Địa chỉ email |
| 7 | `email_verified_at` | timestamp with time zone | NULL được phép | Thời điểm email verified |
| 8 | `full_name` | character varying(150) | NOT NULL | Họ tên |
| 9 | `last_login_at` | timestamp with time zone | NULL được phép | Thời điểm last login |
| 10 | `lockout_end_at` | timestamp with time zone | NULL được phép | Thời điểm lockout end |
| 11 | `must_change_password` | boolean | NOT NULL, DEFAULT false | Thuộc tính must change password của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `normalized_email` | character varying(150) | NOT NULL | Email chuẩn hóa phục vụ kiểm tra trùng |
| 13 | `password_changed_at` | timestamp with time zone | NULL được phép | Thời điểm password changed |
| 14 | `password_hash` | text | NULL được phép | Bản băm mật khẩu |
| 15 | `phone_number` | character varying(20) | NULL được phép | Thuộc tính phone number của bản ghi, đọc cùng vòng đời bảng. |
| 16 | `security_stamp` | uuid | NOT NULL | Dấu bảo mật dùng xác minh tính hợp lệ phiên |
| 17 | `status` | character varying(50) | NOT NULL | Trạng thái vòng đời |
| 18 | `updated_at` | timestamp with time zone | NULL được phép | Thời điểm cập nhật |
| 19 | `user_code` | character varying(20) | NULL được phép | Mã sinh viên hoặc nhân sự |

Các chỉ mục của bảng

- `b.HasIndex("NormalizedEmail") .IsUnique() .HasDatabaseName("ux_user_normalized_email");`
- `b.HasIndex("UserCode") .IsUnique() .HasDatabaseName("ux_user_user_code");`

## identity.user_role

Entity `UserRole`. Khóa chính theo thuộc tính EF `"UserId", "RoleId"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `user_id` | uuid | PRIMARY KEY, NOT NULL | Tài khoản liên quan |
| 2 | `role_id` | integer | PRIMARY KEY, NOT NULL | Vai trò liên quan |
| 3 | `assigned_at` | timestamp with time zone | NOT NULL | Thời điểm assigned |

Các chỉ mục của bảng

- `b.HasIndex("RoleId") .HasDatabaseName("ix_user_role_role_id");`

## notifications.device_registration

Entity `DeviceRegistration`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 3 | `installation_id` | character varying(128) | NOT NULL | Mã tham chiếu installation |
| 4 | `last_seen_at` | timestamp with time zone | NOT NULL | Thời điểm last seen |
| 5 | `platform` | character varying(30) | NOT NULL, DEFAULT "web" | Thuộc tính platform của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `revoked_at` | timestamp with time zone | NULL được phép | Thời điểm revoked |
| 7 | `token` | text | NOT NULL | Thuộc tính token của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `token_hash` | character varying(64) | NOT NULL | Thuộc tính token hash của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `user_agent` | character varying(256) | NULL được phép | Thuộc tính user agent của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `user_id` | uuid | NOT NULL | Tài khoản liên quan |

Các chỉ mục của bảng

- `b.HasIndex("TokenHash") .IsUnique() .HasDatabaseName("ux_device_registration_token_hash");`
- `b.HasIndex("UserId") .HasDatabaseName("ix_device_registration_active_user") .HasFilter("revoked_at IS NULL");`
- `b.HasIndex("UserId", "InstallationId") .HasDatabaseName("ix_device_registration_user_installation");`

## notifications.notification

Entity `Notification`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `academic_batch_id` | uuid | NULL được phép | Mã tham chiếu academic batch |
| 3 | `action_path` | character varying(500) | NULL được phép | Thuộc tính action path của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `content` | text | NOT NULL | Thuộc tính content của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 6 | `deduplication_key` | character varying(200) | NULL được phép | Thuộc tính deduplication key của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `expires_at` | timestamp with time zone | NULL được phép | Thời điểm expires |
| 8 | `is_read` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is read |
| 9 | `notification_type` | character varying(100) | NOT NULL | Thuộc tính notification type của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `priority` | character varying(20) | NOT NULL, DEFAULT "Normal" | Thuộc tính priority của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `read_at` | timestamp with time zone | NULL được phép | Thời điểm read |
| 12 | `recipient_id` | uuid | NOT NULL | Mã tham chiếu recipient |
| 13 | `resource_id` | uuid | NULL được phép | Mã tham chiếu resource |
| 14 | `resource_type` | character varying(64) | NULL được phép | Thuộc tính resource type của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `source_event_id` | uuid | NULL được phép | Mã tham chiếu source event |
| 16 | `source_module` | character varying(64) | NOT NULL, DEFAULT "Notifications" | Thuộc tính source module của bản ghi, đọc cùng vòng đời bảng. |
| 17 | `title` | character varying(200) | NOT NULL | Thuộc tính title của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("AcademicBatchId") .HasDatabaseName("ix_notification_academic_batch_id");`
- `b.HasIndex("RecipientId") .HasDatabaseName("ix_notification_recipient_id");`
- `b.HasIndex("RecipientId", "CreatedAt") .IsDescending(false, true) .HasDatabaseName("ix_notification_recipient_unread") .HasFilter("is_read = false");`
- `b.HasIndex("RecipientId", "DeduplicationKey") .IsUnique() .HasDatabaseName("ux_notification_recipient_deduplication_key") .HasFilter("deduplication_key IS NOT NULL");`
- `b.HasIndex("RecipientId", "CreatedAt", "Id") .IsDescending(false, true, true) .HasDatabaseName("ix_notification_recipient_created_id");`

## notifications.notification_delivery

Entity `NotificationDelivery`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `channel` | character varying(20) | NOT NULL | Thuộc tính channel của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `destination` | character varying(256) | NOT NULL | Thuộc tính destination của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `last_error_message` | text | NULL được phép | Thuộc tính last error message của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 9 | `notification_id` | uuid | NOT NULL | Mã tham chiếu notification |
| 10 | `payload_json` | jsonb | NULL được phép | Dữ liệu sự kiện theo cấu trúc JSON |
| 11 | `sent_at` | timestamp with time zone | NULL được phép | Thời điểm sent |
| 12 | `status` | character varying(30) | NOT NULL, DEFAULT "Pending" | Trạng thái vòng đời |

Các chỉ mục của bảng

- `b.HasIndex("NextAttemptAt") .HasDatabaseName("ix_notification_delivery_pending") .HasFilter("status IN ('Pending', 'RetryScheduled')");`
- `b.HasIndex("NotificationId", "Channel", "Destination") .IsUnique() .HasDatabaseName("ux_notification_delivery_unique_target");`

## notifications.notification_preference

Entity `NotificationPreference`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `category` | character varying(64) | NOT NULL | Thuộc tính category của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `channel` | character varying(20) | NOT NULL | Thuộc tính channel của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `is_enabled` | boolean | NOT NULL | Cờ điều khiển is enabled |
| 5 | `updated_at` | timestamp with time zone | NOT NULL | Thời điểm cập nhật |
| 6 | `user_id` | uuid | NOT NULL | Tài khoản liên quan |

Các chỉ mục của bảng

- `b.HasIndex("UserId", "Category", "Channel") .IsUnique() .HasDatabaseName("ux_notification_preference_user_category_channel");`

## thesis.audit_outbox_message

Entity `AuditOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `action` | character varying(100) | NOT NULL | Thuộc tính action của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `attempt_count` | integer | NOT NULL | Số lần đã thử |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `last_error` | character varying(1000) | NULL được phép | Thông tin lỗi gần nhất |
| 6 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 7 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 8 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("ProcessedAt", "NextAttemptAt") .HasDatabaseName("ix_thesis_audit_outbox_pending");`

## thesis.final_report

Entity `FinalReport`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `current_version_no` | integer | NOT NULL, DEFAULT 1 | Phiên bản hiện hành |
| 3 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 4 | `status` | character varying(50) | NOT NULL, DEFAULT "Submitted" | Trạng thái vòng đời |
| 5 | `submitted_at` | timestamp with time zone | NOT NULL | Thời điểm submitted |
| 6 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |
| 7 | `version_type` | character varying(50) | NOT NULL | Thuộc tính version type của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("GroupId", "VersionType") .IsUnique() .HasDatabaseName("ux_final_report_group_id_version_type");`

## thesis.final_report_plagiarism_scan

Entity `FinalReportPlagiarismScan`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `cited_findings_count` | integer | NULL được phép | Thuộc tính cited findings count của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `completed_at` | timestamp with time zone | NULL được phép | Thời điểm completed |
| 5 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 6 | `error_code` | character varying(128) | NULL được phép | Thuộc tính error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `error_message` | character varying(2000) | NULL được phép | Thuộc tính error message của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `final_report_id` | uuid | NOT NULL | Mã tham chiếu final report |
| 9 | `job_id` | uuid | NULL được phép | Mã tham chiếu job |
| 10 | `last_polled_at` | timestamp with time zone | NULL được phép | Thời điểm last polled |
| 11 | `matched_characters` | integer | NULL được phép | Thuộc tính matched characters của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `max_reranker_score` | double precision | NULL được phép | Thuộc tính max reranker score của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `next_check_after_utc` | timestamp with time zone | NULL được phép | Thuộc tính next check after utc của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `raw_report_json` | jsonb | NULL được phép | Thuộc tính raw report json của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `scanned_characters` | integer | NULL được phép | Thuộc tính scanned characters của bản ghi, đọc cùng vòng đời bảng. |
| 16 | `scanned_chunks` | integer | NULL được phép | Thuộc tính scanned chunks của bản ghi, đọc cùng vòng đời bảng. |
| 17 | `similarity_coverage` | double precision | NULL được phép | Thuộc tính similarity coverage của bản ghi, đọc cùng vòng đời bảng. |
| 18 | `status` | character varying(50) | NOT NULL, DEFAULT "PendingSubmission" | Trạng thái vòng đời |
| 19 | `submission_file_id` | uuid | NOT NULL | Mã tham chiếu submission file |
| 20 | `suspected_findings_count` | integer | NULL được phép | Thuộc tính suspected findings count của bản ghi, đọc cùng vòng đời bảng. |
| 21 | `uncited_findings_count` | integer | NULL được phép | Thuộc tính uncited findings count của bản ghi, đọc cùng vòng đời bảng. |
| 22 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |
| 23 | `version_no` | integer | NOT NULL | Số phiên bản |
| 24 | `worker_partition` | character varying(100) | NULL được phép | Thuộc tính worker partition của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("JobId") .HasDatabaseName("ix_final_report_plagiarism_scan_job_id");`
- `b.HasIndex("Status") .HasDatabaseName("ix_final_report_plagiarism_scan_status");`
- `b.HasIndex("SubmissionFileId") .HasDatabaseName("ix_final_report_plagiarism_scan_submission_file_id");`
- `b.HasIndex("WorkerPartition") .HasDatabaseName("ix_final_report_plagiarism_scan_worker_partition");`
- `b.HasIndex("FinalReportId", "VersionNo") .IsUnique() .HasDatabaseName("ux_final_report_plagiarism_scan_report_id_version_no");`

## thesis.final_submission

Entity `FinalSubmission`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `abstract_en` | text | NULL được phép | Tóm tắt tiếng Anh |
| 3 | `abstract_vi` | text | NULL được phép | Tóm tắt tiếng Việt |
| 4 | `advisor_confirmed_at` | timestamp with time zone | NULL được phép | Thời điểm advisor confirmed |
| 5 | `advisor_confirmed_by` | uuid | NULL được phép | Thuộc tính advisor confirmed by của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `archived_confirmed_at` | timestamp with time zone | NULL được phép | Thời điểm archived confirmed |
| 7 | `archived_confirmed_by` | uuid | NULL được phép | Thuộc tính archived confirmed by của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `current_package_id` | uuid | NULL được phép | Mã tham chiếu current package |
| 9 | `current_version_no` | integer | NOT NULL, DEFAULT 1 | Phiên bản hiện hành |
| 10 | `faculty_feedback` | text | NULL được phép | Thuộc tính faculty feedback của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 12 | `is_legacy` | boolean | NOT NULL, DEFAULT true | Cờ nhận diện hồ sơ dữ liệu cũ |
| 13 | `keywords_en` | character varying(1000) | NULL được phép | Từ khóa tiếng Anh |
| 14 | `keywords_vi` | character varying(1000) | NULL được phép | Từ khóa tiếng Việt |
| 15 | `legacy_snapshot` | jsonb | NULL được phép | Thuộc tính legacy snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 16 | `status` | character varying(50) | NOT NULL, DEFAULT "NotSubmitted" | Trạng thái vòng đời |
| 17 | `submitted_at_utc` | timestamp with time zone | NULL được phép | Thời điểm submitted |
| 18 | `submitted_by` | uuid | NULL được phép | Thuộc tính submitted by của bản ghi, đọc cùng vòng đời bảng. |
| 19 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("AdvisorConfirmedBy") .HasDatabaseName("ix_final_submission_advisor_confirmed_by");`
- `b.HasIndex("ArchivedConfirmedBy") .HasDatabaseName("ix_final_submission_archived_confirmed_by");`
- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ix_final_submission_group_id");`

## thesis.final_submission_corpus_index

Entity `FinalSubmissionCorpusIndex`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `completed_at_utc` | timestamp with time zone | NULL được phép | Thời điểm completed |
| 4 | `corpus_id` | character varying(128) | NOT NULL | Mã tham chiếu corpus |
| 5 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 6 | `error_code` | character varying(128) | NULL được phép | Thuộc tính error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `error_message` | character varying(2000) | NULL được phép | Thuộc tính error message của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `final_submission_id` | uuid | NOT NULL | Mã tham chiếu final submission |
| 9 | `job_id` | uuid | NULL được phép | Mã tham chiếu job |
| 10 | `last_polled_at_utc` | timestamp with time zone | NULL được phép | Thời điểm last polled |
| 11 | `next_check_after_utc` | timestamp with time zone | NULL được phép | Thuộc tính next check after utc của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `package_id` | uuid | NOT NULL | Mã tham chiếu package |
| 13 | `status` | character varying(50) | NOT NULL, DEFAULT "PendingSubmission" | Trạng thái vòng đời |
| 14 | `submission_file_id` | uuid | NOT NULL | Mã tham chiếu submission file |
| 15 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |
| 16 | `version_no` | integer | NOT NULL | Số phiên bản |
| 17 | `worker_partition` | character varying(100) | NULL được phép | Thuộc tính worker partition của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("JobId") .HasDatabaseName("ix_final_submission_corpus_index_job_id");`
- `b.HasIndex("PackageId") .HasDatabaseName("ix_final_submission_corpus_index_package_id");`
- `b.HasIndex("Status") .HasDatabaseName("ix_final_submission_corpus_index_status");`
- `b.HasIndex("SubmissionFileId") .HasDatabaseName("ix_final_submission_corpus_index_submission_file_id");`
- `b.HasIndex("WorkerPartition") .HasDatabaseName("ix_final_submission_corpus_index_worker_partition");`
- `b.HasIndex("FinalSubmissionId", "VersionNo") .IsUnique() .HasDatabaseName("ux_final_submission_corpus_index_submission_id_version_no");`

## thesis.final_submission_idempotency

Entity `FinalSubmissionIdempotency`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `fingerprint` | character varying(64) | NOT NULL | Thuộc tính fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `operation` | character varying(64) | NOT NULL | Thuộc tính operation của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `response_payload` | jsonb | NOT NULL | Thuộc tính response payload của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `response_status` | integer | NOT NULL | Thuộc tính response status của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ActorId", "Operation", "IdempotencyKey") .IsUnique() .HasDatabaseName("ix_final_submission_idempotency_actor_id_operation_idempotency");`

## thesis.final_submission_package

Entity `FinalSubmissionPackage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `abstract_en` | text | NOT NULL | Tóm tắt tiếng Anh |
| 3 | `abstract_vi` | text | NOT NULL | Tóm tắt tiếng Việt |
| 4 | `keywords_en` | character varying(1000) | NOT NULL | Từ khóa tiếng Anh |
| 5 | `keywords_vi` | character varying(1000) | NOT NULL | Từ khóa tiếng Việt |
| 6 | `manifest_sha256` | character varying(64) | NOT NULL | Dấu nhận diện danh sách nội dung của package |
| 7 | `submission_id` | uuid | NOT NULL | Mã tham chiếu submission |
| 8 | `submitted_at_utc` | timestamp with time zone | NOT NULL | Thời điểm submitted |
| 9 | `submitted_by` | uuid | NOT NULL | Thuộc tính submitted by của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `version_no` | integer | NOT NULL | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("SubmissionId", "VersionNo") .IsUnique() .HasDatabaseName("ix_final_submission_package_submission_id_version_no");`

## thesis.final_submission_package_file

Entity `FinalSubmissionPackageFile`. Khóa chính theo thuộc tính EF `"PackageId", "FileRole"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `package_id` | uuid | PRIMARY KEY, NOT NULL | Mã tham chiếu package |
| 2 | `file_role` | character varying(20) | PRIMARY KEY, NULL được phép | Thuộc tính file role của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `entity_type` | character varying(50) | NOT NULL | Thuộc tính entity type của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `submission_file_id` | uuid | NOT NULL | Mã tham chiếu submission file |
| 5 | `submission_id` | uuid | NOT NULL | Mã tham chiếu submission |
| 6 | `version_no` | integer | NOT NULL | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("SubmissionFileId") .IsUnique() .HasDatabaseName("ix_final_submission_package_file_submission_file_id");`
- `b.HasIndex("PackageId", "SubmissionId", "VersionNo") .HasDatabaseName("ix_final_submission_package_file_package_id_submission_id_vers");`
- `b.HasIndex("SubmissionFileId", "EntityType", "SubmissionId", "VersionNo") .HasDatabaseName("ix_final_submission_package_file_submission_file_id_entity_typ");`

## thesis.final_submission_review

Entity `FinalSubmissionReview`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `action` | character varying(30) | NOT NULL | Thuộc tính action của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 4 | `assigned_advisor_id` | uuid | NOT NULL | Mã tham chiếu assigned advisor |
| 5 | `decided_at_utc` | timestamp with time zone | NOT NULL | Thời điểm decided |
| 6 | `defense_proof_snapshot` | jsonb | NOT NULL | Thuộc tính defense proof snapshot của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `manifest_sha256` | character varying(64) | NOT NULL | Dấu nhận diện danh sách nội dung của package |
| 9 | `package_id` | uuid | NOT NULL | Mã tham chiếu package |
| 10 | `package_version_no` | integer | NOT NULL | Thuộc tính package version no của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `previous_status` | character varying(50) | NOT NULL | Thuộc tính previous status của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `reason` | text | NULL được phép | Lý do thao tác |
| 13 | `result_status` | character varying(50) | NOT NULL | Thuộc tính result status của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `stage` | character varying(10) | NOT NULL | Thuộc tính stage của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `submission_id` | uuid | NOT NULL | Mã tham chiếu submission |

Các chỉ mục của bảng

- `b.HasIndex("PackageId", "SubmissionId", "PackageVersionNo") .HasDatabaseName("ix_final_submission_review_package_id_submission_id_package_ve");`
- `b.HasIndex("SubmissionId", "PackageVersionNo", "DecidedAtUtc", "Id") .HasDatabaseName("ix_final_submission_review_submission_id_package_version_no_de");`

## thesis.final_submission_upload_attempt

Entity `FinalSubmissionUploadAttempt`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `actor_id` | uuid | NOT NULL | Mã tham chiếu actor |
| 3 | `committed_package_id` | uuid | NULL được phép | Mã tham chiếu committed package |
| 4 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 5 | `docx_object_key` | character varying(1000) | NOT NULL | Thuộc tính docx object key của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `fingerprint` | character varying(64) | NOT NULL | Thuộc tính fingerprint của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 8 | `idempotency_key` | uuid | NOT NULL | Thuộc tính idempotency key của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `lease_expires_at_utc` | timestamp with time zone | NOT NULL | Thời điểm lease expires |
| 11 | `operation` | character varying(64) | NOT NULL | Thuộc tính operation của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `pdf_object_key` | character varying(1000) | NOT NULL | Thuộc tính pdf object key của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `retry_after_utc` | timestamp with time zone | NULL được phép | Thuộc tính retry after utc của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `retry_count` | integer | NOT NULL | Thuộc tính retry count của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `state` | character varying(20) | NOT NULL | Thuộc tính state của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("CommittedPackageId") .HasDatabaseName("ix_final_submission_upload_attempt_committed_package_id");`
- `b.HasIndex("DocxObjectKey") .IsUnique() .HasDatabaseName("ix_final_submission_upload_attempt_docx_object_key");`
- `b.HasIndex("GroupId") .HasDatabaseName("ix_final_submission_upload_attempt_group_id");`
- `b.HasIndex("PdfObjectKey") .IsUnique() .HasDatabaseName("ix_final_submission_upload_attempt_pdf_object_key");`
- `b.HasIndex("State", "RetryAfterUtc", "LeaseExpiresAtUtc") .HasDatabaseName("ix_final_submission_upload_attempt_state_retry_after_utc_lease");`

## thesis.imported_thesis_publication

Entity `ImportedThesisPublication`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `abstract` | character varying(10000) | NOT NULL | Thuộc tính abstract của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `academic_year` | character varying(20) | NOT NULL | Thuộc tính academic year của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `advisor` | character varying(200) | NOT NULL | Thuộc tính advisor của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `department` | character varying(100) | NOT NULL | Thuộc tính department của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `published_at` | timestamp with time zone | NULL được phép | Thời điểm công bố hoặc phát hành |
| 7 | `semester` | character varying(100) | NOT NULL | Thuộc tính semester của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `slug` | character varying(100) | NOT NULL | Thuộc tính slug của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `source_corpus_id` | character varying(128) | NOT NULL | Mã tham chiếu source corpus |
| 10 | `source_file_sha256` | character varying(64) | NOT NULL | Thuộc tính source file sha256 của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `source_key` | character varying(128) | NOT NULL | Thuộc tính source key của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `source_version` | integer | NOT NULL | Thuộc tính source version của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `title` | character varying(500) | NOT NULL | Thuộc tính title của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `authors` | text[] | NOT NULL | Danh sách tác giả |
| 15 | `keywords` | text[] | NOT NULL | Danh sách từ khóa |

Các chỉ mục của bảng

- `b.HasIndex("Slug") .IsUnique() .HasDatabaseName("ix_imported_thesis_publication_slug");`
- `b.HasIndex("SourceCorpusId", "SourceFileSha256") .IsUnique() .HasDatabaseName("ix_imported_thesis_publication_source_corpus_id_source_file_sh");`
- `b.HasIndex("SourceCorpusId", "SourceKey") .IsUnique() .HasDatabaseName("ix_imported_thesis_publication_source_corpus_id_source_key");`

## thesis.midterm_report

Entity `MidtermReport`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `current_version_no` | integer | NOT NULL, DEFAULT 1 | Phiên bản hiện hành |
| 3 | `faculty_feedback` | text | NULL được phép | Thuộc tính faculty feedback của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 5 | `reviewed_at` | timestamp with time zone | NULL được phép | Thời điểm reviewed |
| 6 | `reviewed_by` | uuid | NULL được phép | Thuộc tính reviewed by của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `status` | character varying(50) | NOT NULL, DEFAULT "Submitted" | Trạng thái vòng đời |

Các chỉ mục của bảng

- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ix_midterm_report_group_id");`
- `b.HasIndex("ReviewedBy") .HasDatabaseName("ix_midterm_report_reviewed_by");`

## thesis.notification_event_outbox

Entity `NotificationEventOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `event_id` | uuid | NOT NULL | Mã tham chiếu event |
| 5 | `event_type` | character varying(100) | NOT NULL | Thuộc tính event type của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 8 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 9 | `payload_version` | integer | NOT NULL, DEFAULT 1 | Thuộc tính payload version của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("EventId") .IsUnique() .HasDatabaseName("ux_thesis_notification_event_outbox_event_id");`
- `b.HasIndex("NextAttemptAt") .HasDatabaseName("ix_thesis_notification_event_outbox_pending") .HasFilter("processed_at IS NULL");`

## thesis.progress_milestone

Entity `ProgressMilestone`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 3 | `created_by` | uuid | NOT NULL | Người tạo |
| 4 | `deadline` | timestamp with time zone | NOT NULL | Thuộc tính deadline của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `description` | text | NULL được phép | Thuộc tính description của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 7 | `title` | character varying(250) | NOT NULL | Thuộc tính title của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("CreatedBy") .HasDatabaseName("ix_progress_milestone_created_by");`
- `b.HasIndex("GroupId") .HasDatabaseName("ix_progress_milestone_group_id");`

## thesis.progress_report

Entity `ProgressReport`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `advisor_feedback` | text | NULL được phép | Thuộc tính advisor feedback của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `current_version_no` | integer | NOT NULL, DEFAULT 1 | Phiên bản hiện hành |
| 4 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 5 | `milestone_id` | uuid | NOT NULL | Mã tham chiếu milestone |
| 6 | `reviewed_at` | timestamp with time zone | NULL được phép | Thời điểm reviewed |
| 7 | `status` | character varying(50) | NOT NULL, DEFAULT "Submitted" | Trạng thái vòng đời |
| 8 | `student_note` | text | NULL được phép | Thuộc tính student note của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `submitted_at` | timestamp with time zone | NOT NULL | Thời điểm submitted |
| 10 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("GroupId") .HasDatabaseName("ix_progress_report_group_id");`
- `b.HasIndex("MilestoneId", "GroupId") .IsUnique() .HasDatabaseName("ix_progress_report_milestone_id_group_id");`

## thesis.progress_report_version

Entity `ProgressReportVersion`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `advisor_feedback` | text | NULL được phép | Thuộc tính advisor feedback của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `git_url` | character varying(2048) | NOT NULL | Thuộc tính git url của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `is_late` | boolean | NOT NULL | Cờ điều khiển is late |
| 5 | `progress_report_id` | uuid | NOT NULL | Mã tham chiếu progress report |
| 6 | `reviewed_at` | timestamp with time zone | NULL được phép | Thời điểm reviewed |
| 7 | `reviewed_by` | uuid | NULL được phép | Thuộc tính reviewed by của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `status` | character varying(50) | NOT NULL | Trạng thái vòng đời |
| 9 | `student_note` | text | NULL được phép | Thuộc tính student note của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `submitted_at` | timestamp with time zone | NOT NULL | Thời điểm submitted |
| 11 | `submitted_by` | uuid | NOT NULL | Thuộc tính submitted by của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `version_no` | integer | NOT NULL | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("ReviewedBy") .HasDatabaseName("ix_progress_report_version_reviewed_by");`
- `b.HasIndex("SubmittedBy") .HasDatabaseName("ix_progress_report_version_submitted_by");`
- `b.HasIndex("ProgressReportId", "VersionNo") .IsUnique() .HasDatabaseName("ux_progress_report_version_report_id_version_no");`

## thesis.rename_request

Entity `RenameRequest`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `aa_approved_at` | timestamp with time zone | NULL được phép | Thời điểm aa approved |
| 3 | `advisor_confirmed_at` | timestamp with time zone | NULL được phép | Thời điểm advisor confirmed |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `faculty_approved_at` | timestamp with time zone | NULL được phép | Thời điểm faculty approved |
| 6 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 7 | `new_title_en` | character varying(350) | NULL được phép | Thuộc tính new title en của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `new_title_vi` | character varying(300) | NOT NULL | Thuộc tính new title vi của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `old_title_en` | character varying(350) | NULL được phép | Thuộc tính old title en của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `old_title_vi` | character varying(300) | NOT NULL | Thuộc tính old title vi của bản ghi, đọc cùng vòng đời bảng. |
| 11 | `reason` | text | NOT NULL | Lý do thao tác |
| 12 | `rejected_at` | timestamp with time zone | NULL được phép | Thời điểm rejected |
| 13 | `rejected_by` | uuid | NULL được phép | Thuộc tính rejected by của bản ghi, đọc cùng vòng đời bảng. |
| 14 | `rejection_reason` | text | NULL được phép | Thuộc tính rejection reason của bản ghi, đọc cùng vòng đời bảng. |
| 15 | `requested_by_student_id` | uuid | NOT NULL | Mã tham chiếu requested by student |
| 16 | `status` | character varying(50) | NOT NULL, DEFAULT "Created" | Trạng thái vòng đời |
| 17 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("GroupId") .HasDatabaseName("ix_rename_request_group_id");`
- `b.HasIndex(new[] { "GroupId" }, "ux_rename_request_active_group") .IsUnique() .HasDatabaseName("ux_rename_request_active_group") .HasFilter("status IN ('Created', 'AdvisorConfirmed', 'FacultyApproved')");`

## thesis.review_gate_configuration

Entity `ReviewGateConfiguration`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `created_by` | uuid | NOT NULL | Người tạo |
| 5 | `faculty_response_deadline_utc` | timestamp with time zone | NOT NULL | Thuộc tính faculty response deadline utc của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `final_closure_deadline_utc` | timestamp with time zone | NOT NULL | Thuộc tính final closure deadline utc của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `gate_type` | character varying(50) | NOT NULL | Thuộc tính gate type của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `initial_submission_deadline_utc` | timestamp with time zone | NOT NULL | Thuộc tính initial submission deadline utc của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `updated_at_utc` | timestamp with time zone | NOT NULL | Thời điểm updated |
| 10 | `updated_by` | uuid | NOT NULL | Người cập nhật |

Các chỉ mục của bảng

- `b.HasIndex("CreatedBy") .HasDatabaseName("ix_review_gate_configuration_created_by");`
- `b.HasIndex("UpdatedBy") .HasDatabaseName("ix_review_gate_configuration_updated_by");`
- `b.HasIndex("BatchId", "GateType") .IsUnique() .HasDatabaseName("ix_review_gate_configuration_batch_gate_type");`

## thesis.student_group

Entity `StudentGroup`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `allow_syllabus_resubmission` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển allow syllabus resubmission |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `status` | character varying(50) | NOT NULL, DEFAULT "Registered" | Trạng thái vòng đời |
| 5 | `topic_id` | uuid | NOT NULL | Đề tài liên quan |
| 6 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |

Các chỉ mục của bảng

- `b.HasIndex("TopicId") .HasDatabaseName("ix_student_group_topic_id");`

## thesis.student_group_member

Entity `StudentGroupMember`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 3 | `confirmation_expires_at_utc` | timestamp with time zone | NULL được phép | Thời điểm confirmation expires |
| 4 | `confirmation_status` | character varying(50) | NOT NULL, DEFAULT "Confirmed" | Tư cách Pending hoặc Confirmed của thành viên |
| 5 | `confirmation_token_hash` | character varying(128) | NULL được phép | Thuộc tính confirmation token hash của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `confirmed_at_utc` | timestamp with time zone | NULL được phép | Thời điểm confirmed |
| 7 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 8 | `invited_by_student_id` | uuid | NULL được phép | Mã tham chiếu invited by student |
| 9 | `joined_at` | timestamp with time zone | NOT NULL | Thời điểm joined |
| 10 | `student_id` | uuid | NOT NULL | Sinh viên liên quan |

Các chỉ mục của bảng

- `b.HasIndex("BatchId") .HasDatabaseName("ix_student_group_member_batch_id");`
- `b.HasIndex("ConfirmationTokenHash") .HasDatabaseName("ix_student_group_member_confirmation_token_hash");`
- `b.HasIndex("InvitedByStudentId") .HasDatabaseName("ix_student_group_member_invited_by_student_id");`
- `b.HasIndex("ConfirmationStatus", "ConfirmationExpiresAtUtc") .HasDatabaseName("ix_student_group_member_status_expires");`
- `b.HasIndex("GroupId", "StudentId") .IsUnique() .HasDatabaseName("ix_student_group_member_group_id_student_id");`
- `b.HasIndex("StudentId", "BatchId") .IsUnique() .HasDatabaseName("ix_student_group_member_student_id_batch_id");`

## thesis.student_registration_penalty

Entity `StudentRegistrationPenalty`. Khóa chính theo thuộc tính EF `"StudentId"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `student_id` | uuid | PRIMARY KEY, NOT NULL | Sinh viên liên quan |
| 2 | `blocked_at_utc` | timestamp with time zone | NULL được phép | Thời điểm blocked |
| 3 | `is_registration_blocked` | boolean | NOT NULL, DEFAULT false | Cờ điều khiển is registration blocked |
| 4 | `last_violation_at_utc` | timestamp with time zone | NULL được phép | Thời điểm last violation |
| 5 | `xmin` | xid | NOT NULL | Phiên bản dòng PostgreSQL để phát hiện cập nhật đồng thời |
| 6 | `violation_count` | integer | NOT NULL, DEFAULT 0 | Thuộc tính violation count của bản ghi, đọc cùng vòng đời bảng. |

Khóa chính là điểm nhận diện bản ghi trong bảng.

## thesis.submission_attachment

Entity `SubmissionAttachment`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `checksum_sha256` | character varying(64) | NULL được phép | Dấu SHA-256 của nội dung |
| 3 | `content_type` | character varying(100) | NOT NULL | Loại nội dung MIME |
| 4 | `display_order` | integer | NOT NULL, DEFAULT 0 | Thuộc tính display order của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `entity_id` | uuid | NOT NULL | Mã tham chiếu entity |
| 6 | `entity_type` | character varying(50) | NOT NULL | Thuộc tính entity type của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `file_extension` | character varying(10) | NOT NULL | Thuộc tính file extension của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `file_name` | character varying(255) | NOT NULL | Tên tệp |
| 9 | `file_size` | bigint | NOT NULL | Dung lượng tệp theo byte |
| 10 | `object_key` | character varying(1000) | NOT NULL | Khóa object trong kho tệp |
| 11 | `uploaded_at` | timestamp with time zone | NOT NULL | Thời điểm uploaded |
| 12 | `uploaded_by` | uuid | NOT NULL | Thuộc tính uploaded by của bản ghi, đọc cùng vòng đời bảng. |
| 13 | `version_no` | integer | NOT NULL, DEFAULT 1 | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("UploadedBy") .HasDatabaseName("ix_submission_attachment_uploaded_by");`
- `b.HasIndex("EntityType", "EntityId", "VersionNo", "DisplayOrder") .HasDatabaseName("ix_submission_attachment_entity_version");`

## thesis.submission_file

Entity `SubmissionFile`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `checksum_sha256` | character varying(64) | NULL được phép | Dấu SHA-256 của nội dung |
| 3 | `content_type` | character varying(100) | NOT NULL, DEFAULT "application/octet-stream" | Loại nội dung MIME |
| 4 | `entity_id` | uuid | NOT NULL | Mã tham chiếu entity |
| 5 | `entity_type` | character varying(50) | NOT NULL | Thuộc tính entity type của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `file_extension` | character varying(10) | NOT NULL | Thuộc tính file extension của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `file_name` | character varying(255) | NOT NULL | Tên tệp |
| 8 | `file_size` | bigint | NOT NULL | Dung lượng tệp theo byte |
| 9 | `object_key` | character varying(1000) | NOT NULL | Khóa object trong kho tệp |
| 10 | `uploaded_at` | timestamp with time zone | NOT NULL | Thời điểm uploaded |
| 11 | `uploaded_by` | uuid | NOT NULL | Thuộc tính uploaded by của bản ghi, đọc cùng vòng đời bảng. |
| 12 | `version_no` | integer | NOT NULL, DEFAULT 1 | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("UploadedBy") .HasDatabaseName("ix_submission_file_uploaded_by");`
- `b.HasIndex("EntityId", "VersionNo") .IsUnique() .HasDatabaseName("ux_submission_file_final_report_entity_id_version_no") .HasFilter("entity_type = 'FinalReport'");`
- `b.HasIndex("EntityType", "EntityId", "VersionNo") .HasDatabaseName("ix_submission_file_entity_type_entity_id_version_no");`

## thesis.submission_product_link

Entity `SubmissionProductLink`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `category` | character varying(32) | NOT NULL | Thuộc tính category của bản ghi, đọc cùng vòng đời bảng. |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `created_by` | uuid | NOT NULL | Người tạo |
| 5 | `display_order` | integer | NOT NULL, DEFAULT 0 | Thuộc tính display order của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `entity_id` | uuid | NOT NULL | Mã tham chiếu entity |
| 7 | `entity_type` | character varying(50) | NOT NULL | Thuộc tính entity type của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `label` | character varying(80) | NULL được phép | Thuộc tính label của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `url` | character varying(2048) | NOT NULL | Thuộc tính url của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `version_no` | integer | NOT NULL, DEFAULT 1 | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("EntityType", "EntityId", "VersionNo", "DisplayOrder") .HasDatabaseName("ix_submission_product_link_entity_version");`

## thesis.submission_review

Entity `SubmissionReview`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `decision` | character varying(50) | NOT NULL | Quyết định xét |
| 3 | `feedback` | text | NULL được phép | Phản hồi cho hồ sơ |
| 4 | `gate_type` | character varying(50) | NOT NULL | Thuộc tính gate type của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `reviewed_at_utc` | timestamp with time zone | NOT NULL | Thời điểm reviewed |
| 6 | `reviewed_by` | uuid | NOT NULL | Thuộc tính reviewed by của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `submission_id` | uuid | NOT NULL | Mã tham chiếu submission |
| 8 | `version_no` | integer | NOT NULL | Số phiên bản |

Các chỉ mục của bảng

- `b.HasIndex("ReviewedBy") .HasDatabaseName("ix_submission_review_reviewed_by");`
- `b.HasIndex("GateType", "SubmissionId", "VersionNo") .IsUnique() .HasDatabaseName("ix_submission_review_gate_submission_version");`

## thesis.syllabus

Entity `Syllabus`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `current_version_no` | integer | NOT NULL, DEFAULT 1 | Phiên bản hiện hành |
| 3 | `faculty_feedback` | text | NULL được phép | Thuộc tính faculty feedback của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `group_id` | uuid | NOT NULL | Nhóm khóa luận liên quan |
| 5 | `reviewed_at` | timestamp with time zone | NULL được phép | Thời điểm reviewed |
| 6 | `reviewed_by` | uuid | NULL được phép | Thuộc tính reviewed by của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `status` | character varying(50) | NOT NULL, DEFAULT "Submitted" | Trạng thái vòng đời |

Các chỉ mục của bảng

- `b.HasIndex("GroupId") .IsUnique() .HasDatabaseName("ix_syllabus_group_id");`
- `b.HasIndex("ReviewedBy") .HasDatabaseName("ix_syllabus_reviewed_by");`

## thesis.submission_upload_attempt

Entity `ThesisUploadAttempt`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 3 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 4 | `lease_expires_at_utc` | timestamp with time zone | NOT NULL | Thời điểm lease expires |
| 5 | `object_key` | character varying(1024) | NOT NULL | Khóa object trong kho tệp |
| 6 | `retry_after_utc` | timestamp with time zone | NULL được phép | Thuộc tính retry after utc của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `retry_count` | integer | NOT NULL | Thuộc tính retry count của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `state` | character varying(24) | NOT NULL | Thuộc tính state của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("ObjectKey") .IsUnique() .HasDatabaseName("ix_submission_upload_attempt_object_key");`
- `b.HasIndex("State", "LeaseExpiresAtUtc") .HasDatabaseName("ix_submission_upload_attempt_state_lease_expires_at_utc");`

## thesis.topic_registration_email

Entity `TopicRegistrationEmail`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL | Số lần đã thử |
| 3 | `created_at_utc` | timestamp with time zone | NOT NULL | Thời điểm created |
| 4 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 5 | `member_id` | uuid | NOT NULL | Mã tham chiếu member |
| 6 | `next_attempt_at_utc` | timestamp with time zone | NOT NULL | Thời điểm next attempt |
| 7 | `processed_at_utc` | timestamp with time zone | NULL được phép | Thời điểm processed |
| 8 | `protected_payload` | text | NOT NULL | Thuộc tính protected payload của bản ghi, đọc cùng vòng đời bảng. |
| 9 | `protection_purpose` | character varying(200) | NOT NULL | Thuộc tính protection purpose của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `type` | character varying(32) | NOT NULL | Thuộc tính type của bản ghi, đọc cùng vòng đời bảng. |

Các chỉ mục của bảng

- `b.HasIndex("MemberId", "Type", "ProcessedAtUtc") .HasDatabaseName("ix_topic_registration_email_member");`
- `b.HasIndex("ProtectionPurpose", "ProcessedAtUtc", "NextAttemptAtUtc") .HasDatabaseName("ix_topic_registration_email_dispatch");`

## topics.notification_event_outbox

Entity `NotificationEventOutboxMessage`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `attempt_count` | integer | NOT NULL, DEFAULT 0 | Số lần đã thử |
| 3 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 4 | `event_id` | uuid | NOT NULL | Mã tham chiếu event |
| 5 | `event_type` | character varying(100) | NOT NULL | Thuộc tính event type của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `last_error_code` | character varying(100) | NULL được phép | Thuộc tính last error code của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `next_attempt_at` | timestamp with time zone | NOT NULL | Lịch lần thử tiếp theo |
| 8 | `payload_json` | jsonb | NOT NULL | Dữ liệu sự kiện theo cấu trúc JSON |
| 9 | `payload_version` | integer | NOT NULL, DEFAULT 1 | Thuộc tính payload version của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `processed_at` | timestamp with time zone | NULL được phép | Thời điểm đã xử lý |

Các chỉ mục của bảng

- `b.HasIndex("EventId") .IsUnique() .HasDatabaseName("ux_topics_notification_event_outbox_event_id");`
- `b.HasIndex("NextAttemptAt") .HasDatabaseName("ix_topics_notification_event_outbox_pending") .HasFilter("processed_at IS NULL");`

## topics.topic

Entity `Topic`. Khóa chính theo thuộc tính EF `"Id"`.

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | `id` | uuid | PRIMARY KEY, NOT NULL | Định danh bản ghi |
| 2 | `advisor_id` | uuid | NOT NULL | GVHD được phân công |
| 3 | `batch_id` | uuid | NOT NULL | Đợt khóa luận liên quan |
| 4 | `created_at` | timestamp with time zone | NOT NULL | Thời điểm tạo |
| 5 | `description` | text | NULL được phép | Thuộc tính description của bản ghi, đọc cùng vòng đời bảng. |
| 6 | `requirements` | text | NULL được phép | Thuộc tính requirements của bản ghi, đọc cùng vòng đời bảng. |
| 7 | `review_note` | character varying(2000) | NULL được phép | Thuộc tính review note của bản ghi, đọc cùng vòng đời bảng. |
| 8 | `status` | character varying(50) | NOT NULL, DEFAULT "Draft" | Trạng thái vòng đời |
| 9 | `student_number` | integer | NULL được phép | Thuộc tính student number của bản ghi, đọc cùng vòng đời bảng. |
| 10 | `title_en` | character varying(350) | NULL được phép | Tên hoặc tiêu đề tiếng Anh |
| 11 | `title_vi` | character varying(300) | NOT NULL | Tên hoặc tiêu đề tiếng Việt |

Các chỉ mục của bảng

- `b.HasIndex("AdvisorId") .HasDatabaseName("ix_topic_advisor_id");`
- `b.HasIndex("BatchId") .HasDatabaseName("ix_topic_batch_id");`
