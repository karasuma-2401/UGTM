# Database

## 1. Đơn vị dữ liệu nghiệp vụ

Nhóm thực hiện một đề tài trong một đợt. Tư cách của sinh viên nằm trong thành viên nhóm. Đề cương, giữa kỳ, tiến độ và báo cáo cuối kỳ thuộc nhóm và có phiên bản. Đánh giá cần xác định người chấm, vai trò và bản căn cứ. Lưu chiểu tạo package riêng cho từng lần nộp. Điểm có revision để giải thích số đã phát hành.

## 2. Sở hữu dữ liệu

| Schema | Nội dung chính | Ràng buộc đọc liên phân hệ |
| --- | --- | --- |
| identity | Tài khoản, phiên, vai trò, quyền, yêu cầu một lần và nhật ký | Phân công trên nhóm cần được kiểm tra thêm |
| academic | Đợt, lịch, mẫu và cấu hình điểm | Dùng đúng phiên bản hiệu lực của đợt |
| topics | Đề tài, GVHD, chỉ tiêu và công bố | Tên trong đơn đề nghị chưa đổi tên chính thức |
| thesis | Nhóm, hồ sơ nộp, phản hồi, đổi tên, tệp và lưu chiểu | Loại hồ sơ, group, version và package xác định bản dùng để xét |
| councils | Phân công phản biện, Hội đồng, phiếu, biên bản và kết quả | Quyết định công nhận thành phần ảnh hưởng phép tính |
| notifications | Hộp tin, chuyển kênh và thiết bị | Gửi tin và người dùng đọc là hai trạng thái riêng |
| integrity ở database AI | Job, nguồn, đoạn và lịch sử migration | Mã job liên hệ về đúng tài liệu và phiên bản |

## 3. ERD và quan hệ giữa các bảng

Hình dưới thể hiện các bảng trong vòng đời khóa luận, từ đợt và nhóm tới phản biện, bảo vệ, lưu chiểu và điểm. Mỗi khối dùng tên bảng vật lý, schema và các khóa hoặc thuộc tính cần đọc trong luồng này. PK là khóa chính, FK là khóa ngoại, NULL là cột cho phép rỗng.

![Liên kết các bảng trong vòng đời khóa luận](Database.svg)

[Nguồn PlantUML](Database.puml)

### ERD đầy đủ theo phân hệ

Bộ [ERD chi tiết](erd/README.md) thể hiện toàn bộ 71 bảng, 767 thuộc tính và 83 khóa ngoại của model EF. Mỗi bảng có kiểu dữ liệu, khóa và tính bắt buộc của từng thuộc tính. Các bảng tham chiếu từ phần khác có liên kết mở hình chứa đầy đủ thuộc tính.

| Phân hệ | Các hình chi tiết |
| --- | --- |
| Identity | [Tài khoản và vai trò](erd/identity-accounts.svg) · [Phiên, xác minh và kiểm toán](erd/identity-sessions.svg) |
| AcademicPeriods | [Đợt, lịch và cấu hình điểm](erd/academic.svg) |
| TopicCatalog | [Đề tài](erd/topics.svg) |
| Nhóm và hồ sơ | [Đăng ký và đổi tên](erd/thesis-registration.svg) · [Đề cương, giữa kỳ, tiến độ](erd/thesis-gates.svg) |
| Tệp và cuối kỳ | [Tệp và minh chứng](erd/thesis-files.svg) · [Báo cáo và lượt quét](erd/thesis-final-report.svg) |
| Lưu chiểu | [Gói, phiên bản và công bố](erd/thesis-archive.svg) |
| Phản biện | [Phân công, phiếu và tiêu chí](erd/councils-evaluation.svg) |
| Hội đồng | [Lịch, điểm và biên bản](erd/councils-defense.svg) |
| Kết quả | [Tổng hợp và revision](erd/councils-results.svg) |
| Notifications | [Người nhận, kênh chuyển và thiết bị](erd/notifications.svg) |
| Sự kiện và chống lặp | [Hồ sơ](erd/thesis-outboxes.svg) · [Đánh giá](erd/councils-outboxes.svg) |
| Bảng SQL kỹ thuật | [Dấu dùng barem, cache và lịch sử migration](erd/sql-support.svg) |
| Dịch vụ AI | [Job, nguồn và chỉ mục integrity](erd/ai-integrity.svg) |

[Danh mục khóa ngoại](erd/Relationships.md) ghi bảng cha, bảng con, cột FK, bội số và DeleteBehavior cho từng quan hệ. Những giới hạn theo trạng thái như một phân công phản biện đang hoạt động được đọc cùng chỉ mục và quy tắc trong SRS.

## 4. Ràng buộc trọng yếu

| Dữ liệu | Ràng buộc | Tình huống giải thích |
| --- | --- | --- |
| Thành viên | StudentId–BatchId duy nhất, GroupId–StudentId duy nhất | Hai lượt đồng thời không tạo hai tư cách trong cùng đợt |
| Đơn đổi tên | Một đơn hoạt động trên nhóm | Các đơn lịch sử vẫn giữ được |
| Phân công phản biện | Một phân công hoạt động theo nhóm và có căn cứ phiên bản | Thay người có lịch sử và điều kiện hủy |
| Ghế Hội đồng | Một Chủ tịch và một Thư ký theo ràng buộc ghế | Không bố trí hai người vào cùng ghế bắt buộc |
| Lịch nhóm | OrderNumber duy nhất trong Hội đồng | Thứ tự bảo vệ có thể sắp lại khi còn dự thảo |
| Phiếu đánh giá | Mã tiêu chí, phạm vi sinh viên và nguồn phiếu | Tổng điểm phản ánh đúng người và tiêu chí |
| Package | Gắn tệp, version và mã kiểm tra | Xác nhận gói cũ không thay xác nhận gói mới |
| Revision kết quả | Lưu cấu hình, đầu vào và đóng góp thành phần | Đầu vào đổi trước phát hành sẽ cần rà lại |
| Job AI | Loại–corpus–document key–version duy nhất | Cùng định danh khác nội dung báo xung đột |

## 5. Các bảng tạo trực tiếp bằng SQL

| Bảng | Cột | Ràng buộc và ý nghĩa |
| --- | --- | --- |
| councils.grading_rubric_usage | batch_id uuid, used_at_utc timestamptz | batch_id là khóa chính. Trigger ghi dấu khi phát sinh chi tiết đánh giá, dùng khóa thay barem |
| public.cache_revision | singleton boolean, revision uuid, last_transaction xid8 | Một dòng theo singleton, phiên bản thay đổi cùng giao dịch hỗ trợ làm mới dữ liệu đọc |
| public.__ef_migrations_history | MigrationId, ProductVersion | Lịch sử migration do EF quản lý |

Các bảng này bổ sung cho [DB Sheet](DBSheet.md). Các trường vận hành trong kho AI được mô tả tại [AI Database](AIDatabase.md).

## 6. Tính nhất quán và dữ liệu cũ

Các thao tác nhiều thành phần dùng transaction và cơ chế khóa hoặc kiểm tra phiên bản tương ứng. Receipt hoặc khóa chống lặp được dùng theo từng API. Khi khóa cũ đi kèm nội dung khác, hệ thống phải kiểm tra lại và trả kết quả phù hợp.

Hồ sơ dữ liệu cũ có cờ hoặc thiếu bằng chứng mới cần được xử lý theo quy tắc của chức năng. Chỉ có tệp hoặc tên trạng thái chưa đủ để tạo bằng chứng lưu chiểu hay phát hành điểm. Snapshot EF mô tả model ở mốc source. Trạng thái migration của môi trường được đối chiếu trong lần triển khai và kiểm thử thực tế.
