# List Description

## Main Screen — Điều hướng

| # | Link Label | Link to | Description |
| --- | --- | --- | --- |
| 1 | Đăng nhập | `/login` | Người chưa đăng nhập. Sai thông tin, tài khoản bị khóa và kết nối lỗi có thông báo. |
| 2 | Kích hoạt | `/activate` | Người chưa đăng nhập. Token hết hạn cần yêu cầu mới. |
| 3 | Quên mật khẩu | `/forgot-password` | Người chưa đăng nhập. Tiếp nhận yêu cầu chưa chứng minh thư đã tới. |
| 4 | Xác minh OTP | `/verify-otp` | Người chưa đăng nhập. Sai mã hoặc hết hạn yêu cầu làm lại bước phù hợp. |
| 5 | Đặt mật khẩu mới | `/reset-password` | Người chưa đăng nhập. Thành công quay về đăng nhập. |
| 6 | Tổng quan | `/dashboard` | Người dùng đăng nhập. Tập công việc tùy vai trò và quyền. |
| 7 | Hồ sơ cá nhân | `/profile` | Người dùng đăng nhập. Thông tin đang sửa cần xử lý trước khi rời trang. |
| 8 | Sinh viên | `/modules/identity/students` | Quản trị viên, Phòng Đào tạo, Văn phòng Khoa. Quyền đọc và quản lý khác nhau. |
| 9 | Nhân sự | `/modules/identity/staff` | Quản trị viên, Phòng Đào tạo, Văn phòng Khoa. Tài khoản Admin được bảo vệ khi quản trị. |
| 10 | Vai trò | `/modules/identity/roles` | Quản trị viên. Vai trò hệ thống hoặc còn người dùng bị chặn ẩn. |
| 11 | Quyền của vai trò | `/modules/identity/permissions` | Quản trị viên. Thay tập quyền ảnh hưởng các phiên mang vai trò. |
| 12 | Nhật ký | `/admin/audit-logs` | Quản trị viên. Thống kê, danh sách và chi tiết tải riêng. |
| 13 | Đợt khóa luận | `/academic/periods` | Phòng Đào tạo, Quản trị viên. Lỗi thời và trùng đợt cần tải lại. |
| 14 | Danh sách trường | `/academic/roster` | Phòng Đào tạo, Quản trị viên. Chọn tệp và xem trước chưa tạo tài khoản. |
| 15 | Cấu hình điểm | `/admin/grade-config` | Phòng Đào tạo, Quản trị viên. Nháp sửa dở có thể lưu thiếu tỷ lệ, phát hành cần đủ. |
| 16 | Đề tài hướng dẫn | `/topics/advising` | GVHD, Quản trị viên. Tên đã công bố có luồng đổi tên riêng. |
| 17 | Khoa thẩm định đề tài | `/topics/review` | Văn phòng Khoa, Quản trị viên. Phản hồi riêng chưa được trả vào danh mục sinh viên. |
| 18 | Danh mục đề tài | `/topics/catalog` | Sinh viên. Lời mời Pending khác tư cách Confirmed. |
| 19 | Nộp đề cương | `/thesis/proposal` | Sinh viên, Quản trị viên. Sau duyệt cuối đổi tên xét quyền nộp lại riêng. |
| 20 | Xét đề cương | `/thesis/review/syllabus` | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên. Quyền vào trang chưa thay quyền ra quyết định. |
| 21 | Lập mốc | `/advisor/milestones` | GVHD. Nhóm phải qua đề cương và còn hoạt động. |
| 22 | Sinh viên nộp tiến độ | `/thesis/milestones` | Sinh viên, Quản trị viên. Bản trễ có dấu hiệu trễ. |
| 23 | GVHD xét tiến độ | `/advisor/milestones/:milestoneId/review` | GVHD. Xét riêng phân công của nhóm thuộc mốc. |
| 24 | Nộp giữa kỳ | `/thesis/midterm` | Sinh viên, Quản trị viên. Trạng thái đã nộp đang chờ kết luận. |
| 25 | Xét giữa kỳ | `/thesis/review/midterm` | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên. Từ chối làm nhóm dừng. |
| 26 | Lập đơn đổi tên | `/topics/rename` | Sinh viên. Ít nhất một tên thay đổi. |
| 27 | Duyệt đổi tên ba cấp | `/topics/rename/review/advisor; /topics/rename/review/faculty; /topics/rename/review/academic-affairs` | GVHD, Văn phòng Khoa, Phòng Đào tạo, Quản trị viên. Chỉ PĐT duyệt cuối cập nhật tên chính thức. |
| 28 | Nộp cuối kỳ | `/thesis/final-report` | Sinh viên, Quản trị viên. Bản đã bắt đầu chấm bị khóa theo luồng. |
| 29 | Giảng viên chấm và phản biện | `/thesis/lecturer-grading` | GVHD, GVPB. Phân biệt nhiệm vụ hướng dẫn và phản biện. |
| 30 | Phân công phản biện | `/councils/reviewer-assignments` | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên. Trang cần phân biệt thiếu quyền với lỗi tải ứng viên. |
| 31 | Hồ sơ tương đồng Hội đồng | `/councils/similarity-reports` | Thành viên Hội đồng. Quyền Hội đồng còn xét UnderEvaluation. |
| 32 | Thành phần và lịch Hội đồng | `/councils/members` | Văn phòng Khoa, Quản trị viên. Ứng viên có cờ xung đột, phải kiểm tra lại khi ghi. |
| 33 | Phê duyệt Hội đồng | `/councils/approval` | Phòng Đào tạo, Quản trị viên. Chọn tên tệp chưa chứng minh bytes đã upload. |
| 34 | Chấm bảo vệ | `/councils/grading` | Thành viên Hội đồng. GVPB kiêm ủy viên không nhập thêm điểm ủy viên. |
| 35 | Biên bản bảo vệ | `/councils/minutes` | Thư ký Hội đồng, Thành viên Hội đồng, Văn phòng Khoa, Quản trị viên. Quyền xem trang khác quyền khóa. |
| 36 | Sinh viên lưu chiểu | `/thesis/archival` | Sinh viên. Gói mới khi trả sửa cần xác nhận lại. |
| 37 | GVHD xác nhận lưu chiểu | `/advisor/archival` | GVHD. Xác nhận phải gắn đúng package. |
| 38 | Khoa nghiệm thu lưu chiểu | `/thesis/review/archival` | Văn phòng Khoa, Quản trị viên. ArchiveConfirmed đóng vòng xét. |
| 39 | Kết quả cá nhân | `/councils/results` | Sinh viên. Chưa có điểm và điểm 0 có ý nghĩa khác nhau. |
| 40 | Kết quả quản lý | `/councils/results` | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên. Một nhóm lỗi thời làm lượt công bố dừng. |
| 41 | Thư viện công khai | `/library` | Người chưa đăng nhập, Người dùng đăng nhập. Không tìm thấy là tập rỗng, lỗi tải cần phản hồi riêng. |
| 42 | Chi tiết công trình | `/library/:slug` | Người chưa đăng nhập, Người dùng đăng nhập. Không có tài liệu, cần đăng nhập và lỗi cấp URL có trạng thái riêng. |
| 43 | Trang giới thiệu | `/welcome` | Người chưa đăng nhập, Người dùng đăng nhập. Hiện diện lỗi không suy ra số lượng bằng 0. |

## List Design — Dữ liệu danh sách

| List | Column Name | Column Type | Label | Editable | Mandatory | Default Value | Description | Design Solution |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Tài khoản | Mã, họ tên, email | Text | Người dùng | Theo quyền khi mở hồ sơ | Theo dữ liệu | Theo truy vấn | Nhận diện tài khoản | Lọc sinh viên và nhân sự, phân trang |
| Đợt | Năm học, học kỳ, trạng thái | Text, enum | Đợt khóa luận | Theo trạng thái | Có | Theo đợt | Phân biệt đợt nháp, mở, đóng và lưu trữ | Chọn đợt trước khi đọc công việc |
| Đề tài | Tên, GVHD, chỉ tiêu, trạng thái | Text, number, enum | Đề tài | Theo quyền chủ sở hữu | Có | Theo danh mục | Phạm vi công bố | Phân biệt danh sách công khai cho sinh viên và danh sách nội bộ |
| Nhóm | Thành viên, xác nhận | List, enum | Nhóm | Qua luồng đăng ký | Có | Theo nhóm | Tư cách Pending và Confirmed | Hiển thị trạng thái từng người |
| Hồ sơ nộp | Loại, phiên bản, thời điểm, trạng thái | Enum, integer, datetime | Bản nộp | Qua lần nộp mới | Có | Phiên bản hiện hành | Căn cứ xét | Xem lịch sử và phản hồi |
| Phản biện | Người phản biện, bản căn cứ, trạng thái phiếu | Text, integer, enum | Phân công | Theo trạng thái | Có | Theo hồ sơ | Người chịu trách nhiệm | Kiểm tra điều kiện trước khi tạo hoặc hủy |
| Hội đồng | Ngày, ca, phòng, thành viên | Date, text, list | Lịch bảo vệ | Ở dự thảo và theo quyền | Có | Theo Hội đồng | Phát hiện xung đột | Danh sách ứng viên có cờ và kiểm tra lại khi ghi |
| Lưu chiểu | Package, phiên bản, xác nhận | UUID, integer, enum | Gói lưu chiểu | Qua nộp hoặc xét | Có | Package hiện tại | Hai bước xác nhận | Liên kết quyết định với cùng gói |
| Điểm | Thành phần, trọng số, điểm cuối, công bố | Number, enum | Kết quả | Qua luồng tính và công bố | Khi đủ nguồn | Theo revision | Giải thích phép tính | Phân biệt dự thảo, stale và chính thức |
| Nhật ký | Tác nhân, hành động, kết quả, request | Text, datetime | Sự kiện | Không | Theo sự kiện | Bộ lọc hiện hành | Đối chiếu một thao tác | Tìm theo mã yêu cầu và xuất CSV |
| Thư viện | Tiêu đề, tác giả, năm, đơn vị | Text, list | Công trình | Không | Theo ấn phẩm | Mới nhất | Metadata đã công bố | Tìm không dấu và bộ lọc |

## Các tình huống kiểm tra dữ liệu danh sách

| Giai đoạn tương ứng mẫu | Tình huống cần kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| Extracting | Đọc danh sách với tài khoản chỉ có quyền đọc | Nhìn thấy phạm vi được cấp, thao tác ghi vẫn có kiểm tra riêng |
| Pre-processing | Nhập từ khóa hoặc khoảng thời gian sai | Có phản hồi để sửa, không tự bỏ điều kiện sai |
| Transforming | Phân trang sau khi thay bộ lọc | Dữ liệu và tổng số phù hợp bộ lọc mới |
| Post-processing | Mở bản ghi từ một trang danh sách cũ | Kiểm tra lại quyền và trạng thái hiện tại ở chi tiết |

Các tên giai đoạn giữ cách tổ chức của biểu mẫu List Description. Chúng diễn tả tình huống kiểm tra của bản này. Kết quả chạy được ghi riêng theo lần kiểm thử.

## Điều hướng dịch vụ AI

| # | Link Label | Link to | Description |
| --- | --- | --- | --- |
| 1 | Khóa truy cập dịch vụ | ApiKeyModal | Frontend dịch vụ lưu khóa ở localStorage theo ugtm_api_key. Server tiếp tục kiểm tra khóa trên các API được bảo vệ. |
| 2 | Quét tài liệu | ScanTab | Chế độ quét mẫu chỉ hoạt động khi tính năng demo được cấu hình cho phép. |
| 3 | Báo cáo bằng chứng | ReportTab | Khi chưa có job trong phiên, chức năng làm mới phản hồi chưa có tác vụ để đọc. |
| 4 | Kho nguồn | CorpusTab | Lập chỉ mục trả định danh công việc để theo dõi, cần đối chiếu kết quả trước khi coi nguồn đã sẵn sàng. |
| 5 | Lịch sử công việc | HistoryTab | Báo cáo được nạp theo job đã chọn. Job đang chờ chưa có dữ liệu báo cáo hoàn tất. |
| 6 | Thông tin hệ thống AI | SystemTab | Client-config công khai trả cờ và thông tin mô hình. Việc đọc được cấu hình chưa xác nhận năng lực GPU tại lúc có job. |
