# AI Database

Kho integrity thuộc dịch vụ AI, có schema và migration riêng. Hệ thống chính giữ hồ sơ học vụ, mã tác vụ và liên kết với phiên bản báo cáo. Worker AI dùng job, nguồn và đoạn nội dung để xử lý đối chiếu.

![ERD dịch vụ AI](erd/ai-integrity.svg)

[Nguồn PlantUML](erd/ai-integrity.puml)

## integrity.jobs

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | id | uuid | PRIMARY KEY | Mã job |
| 2 | job_type | text | index hoặc scan | Loại xử lý |
| 3 | corpus_id | text | NOT NULL | Kho đối chiếu |
| 4 | document_key | text | NOT NULL | Mã tài liệu |
| 5 | version | integer | Dương | Phiên bản tài liệu |
| 6 | filename | text | NOT NULL | Tên tệp |
| 7 | file_path | text | NOT NULL | Địa chỉ tệp cho worker |
| 8 | file_sha256 | text | NOT NULL | Dấu nội dung |
| 9 | status | text | queued mặc định, CHECK trạng thái | Vòng đời xử lý |
| 10 | report | jsonb | NULL được phép | Báo cáo kết quả |
| 11 | error_code | text | NULL được phép | Loại lỗi |
| 12 | created_at | timestamptz | now() mặc định | Thời điểm tạo |
| 13 | updated_at | timestamptz | now() mặc định | Cập nhật gần nhất |
| 14 | document_family | text | NULL được phép | Họ tài liệu hỗ trợ tự khớp |
| 15 | processing_permission | text | all mặc định | Phạm vi xử lý nguồn |
| 16 | attempt | integer | 1 mặc định | Lần thử |
| 17 | max_attempts | integer | 5 mặc định | Giới hạn thử |
| 18 | last_heartbeat | timestamptz | now() mặc định | Nhịp gần nhất |
| 19 | checkpoint | jsonb | {} mặc định | Tiến độ có thể phục hồi |
| 20 | retry_after | timestamptz | NULL được phép | Mốc thử tiếp |
| 21 | worker_id | text | NULL được phép | Worker xử lý |
| 22 | enqueued_at | timestamptz | NULL được phép | Đã chuyển hàng đợi |
| 23 | reconciled_at | timestamptz | NULL được phép | Lần đối soát |

## integrity.sources

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | id | bigserial | PRIMARY KEY | Mã nguồn |
| 2 | corpus_id | text | NOT NULL | Kho nguồn |
| 3 | source_key | text | NOT NULL | Mã tài liệu nguồn |
| 4 | version | integer | Dương | Phiên bản |
| 5 | filename | text | NOT NULL | Tên tệp |
| 6 | file_sha256 | text | NOT NULL | Dấu tệp |
| 7 | is_active | boolean | false mặc định | Phiên bản đang dùng |
| 8 | indexed_at | timestamptz | NULL được phép | Lập chỉ mục thành công |
| 9 | document_family | text | NULL được phép | Họ tài liệu |
| 10 | normalized_text_sha256 | text | NULL được phép | Dấu văn bản chuẩn hóa |
| 11 | processing_permission | text | all mặc định | Phạm vi xử lý |

## integrity.chunks

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | id | bigserial | PRIMARY KEY | Mã đoạn |
| 2 | source_id | bigint | FK nguồn, cascade | Nguồn sở hữu |
| 3 | chunk_no | integer | NOT NULL | Thứ tự đoạn |
| 4 | page_number | integer | NULL được phép | Trang khi parser xác định được |
| 5 | start_offset | integer | NOT NULL | Vị trí đầu |
| 6 | end_offset | integer | NOT NULL | Vị trí cuối |
| 7 | content | text | NOT NULL | Nội dung đoạn |
| 8 | embedding | vector(1024) | NOT NULL | Vector ngữ nghĩa |
| 9 | tsv | tsvector | Generated stored | Chỉ mục từ vựng từ content |

## integrity.schema_migrations

| No. | Attribute Name | Data Type | Constraint | Meaning or Note |
| --- | --- | --- | --- | --- |
| 1 | version | varchar(255) | PRIMARY KEY | Tên phiên bản migration |
| 2 | applied_at | timestamptz | now() mặc định | Thời điểm áp dụng |
| 3 | checksum_sha256 | varchar(64) | NOT NULL | Dấu nội dung SQL đã áp dụng |


## Ràng buộc và chỉ mục

Job có khóa duy nhất theo loại việc, corpus, document key và phiên bản. Sources có khóa duy nhất corpus–source key–version và tối đa một phiên bản active của nguồn trong corpus. Chunks có khóa duy nhất source–chunk no.

Các chỉ mục hỗ trợ polling, reclaim job treo, retry theo thời gian, tìm nguồn theo họ, tìm từ vựng và vector. Migration 005 bổ sung tsvector lưu sẵn và HNSW cho embedding. Kho jobs có các trạng thái queued, processing, waiting_for_compute, completed, failed và cancelled.

Một job được ghi rồi mới enqueue. Reconciler đối soát các trạng thái chờ để phục hồi khi ghi cơ sở dữ liệu thành công nhưng chuyển hàng đợi gián đoạn. Mỗi nguồn và báo cáo vẫn cần gắn đúng định danh phiên bản để tránh dùng nhầm bằng chứng.
