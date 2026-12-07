# Feature List

## 1. Quy ước

Bảng giữ các trường ID, Internal ID, Main-function Name, Sub-function Name, Deployment Environment và Actors của mẫu. ID là số thứ tự danh mục. Internal ID dùng định danh ổn định trong hồ sơ. Môi trường giao diện chính là Web. Các Use Case AI sử dụng kênh dịch vụ nội bộ hoặc giao diện vận hành.

## 2. Danh sách chức năng

| ID | Internal ID | Main-function Name | Sub-function Name | Web | Kênh dịch vụ | Actors |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | UC-ID-01 | Tài khoản và phân quyền | Đăng nhập | Có | — | Người chưa đăng nhập |
| 2 | UC-ID-02 | Tài khoản và phân quyền | Kích hoạt tài khoản | Có | — | Người chưa đăng nhập |
| 3 | UC-ID-03 | Tài khoản và phân quyền | Khôi phục mật khẩu | Có | — | Người chưa đăng nhập |
| 4 | UC-ID-04 | Tài khoản và phân quyền | Đăng xuất và quản lý phiên | Có | — | Người dùng đăng nhập |
| 5 | UC-ID-05 | Tài khoản và phân quyền | Cập nhật hồ sơ và đổi mật khẩu | Có | — | Người dùng đăng nhập |
| 6 | UC-ID-06 | Tài khoản và phân quyền | Quản trị danh sách tài khoản | Có | — | Quản trị viên, Phòng Đào tạo, Văn phòng Khoa |
| 7 | UC-ID-07 | Tài khoản và phân quyền | Nhập danh sách tài khoản XLSX | Có | — | Quản trị viên, Phòng Đào tạo |
| 8 | UC-ID-08 | Tài khoản và phân quyền | Quản lý vai trò và quyền | Có | — | Quản trị viên |
| 9 | UC-ID-09 | Tài khoản và phân quyền | Đặt lại mật khẩu bằng quyền quản trị | Có | — | Quản trị viên |
| 10 | UC-ID-10 | Tài khoản và phân quyền | Tra cứu và xuất nhật ký kiểm toán | Có | — | Quản trị viên |
| 11 | UC-AC-01 | Đợt khóa luận và cấu hình | Lập đợt khóa luận | Có | — | Phòng Đào tạo, Quản trị viên |
| 12 | UC-AC-02 | Đợt khóa luận và cấu hình | Điều chỉnh lịch và hạn cổng xét | Có | — | Phòng Đào tạo, Quản trị viên |
| 13 | UC-AC-03 | Đợt khóa luận và cấu hình | Soạn và phát hành cấu hình điểm | Có | — | Phòng Đào tạo, Quản trị viên |
| 14 | UC-AC-04 | Đợt khóa luận và cấu hình | Mở, đóng và lưu trữ đợt | Có | — | Phòng Đào tạo, Quản trị viên |
| 15 | UC-AC-05 | Đợt khóa luận và cấu hình | Thiết lập barem chấm | Có | — | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| 16 | UC-TP-01 | Đề tài và nhóm | Đề xuất và sửa đề tài | Có | — | GVHD, Quản trị viên |
| 17 | UC-TP-02 | Đề tài và nhóm | Gửi và thẩm định đề tài | Có | — | GVHD, Văn phòng Khoa, Quản trị viên |
| 18 | UC-TP-03 | Đề tài và nhóm | Công bố và tra danh mục đề tài | Có | — | Văn phòng Khoa, Sinh viên, GVHD, Quản trị viên |
| 19 | UC-TP-04 | Đề tài và nhóm | Đăng ký đề tài và mời thành viên | Có | — | Sinh viên |
| 20 | UC-TP-05 | Đề tài và nhóm | Xác nhận lời mời nhóm | Có | — | Sinh viên |
| 21 | UC-TP-06 | Đề tài và nhóm | Xếp sinh viên trực tiếp và theo dõi nhóm | Có | — | GVHD, Quản trị viên |
| 22 | UC-TH-01 | Đề cương, tiến độ và giữa kỳ | Nộp và nộp lại đề cương | Có | — | Sinh viên |
| 23 | UC-TH-02 | Đề cương, tiến độ và giữa kỳ | Thẩm định đề cương | Có | — | Văn phòng Khoa, Quản trị viên |
| 24 | UC-TH-03 | Đề cương, tiến độ và giữa kỳ | Lập mốc tiến độ | Có | — | GVHD |
| 25 | UC-TH-04 | Đề cương, tiến độ và giữa kỳ | Nộp sản phẩm theo mốc | Có | — | Sinh viên |
| 26 | UC-TH-05 | Đề cương, tiến độ và giữa kỳ | Nhận xét và yêu cầu sửa tiến độ | Có | — | GVHD |
| 27 | UC-TH-06 | Đề cương, tiến độ và giữa kỳ | Nộp báo cáo giữa kỳ | Có | — | Sinh viên |
| 28 | UC-TH-07 | Đề cương, tiến độ và giữa kỳ | Thẩm định giữa kỳ | Có | — | Văn phòng Khoa, Quản trị viên |
| 29 | UC-RN-01 | Đổi tên đề tài | Lập đơn đổi tên đề tài | Có | — | Sinh viên |
| 30 | UC-RN-02 | Đổi tên đề tài | GVHD xác nhận đổi tên | Có | — | GVHD |
| 31 | UC-RN-03 | Đổi tên đề tài | Khoa xét đơn đổi tên | Có | — | Văn phòng Khoa, Quản trị viên |
| 32 | UC-RN-04 | Đổi tên đề tài | PĐT quyết định cuối đổi tên | Có | — | Phòng Đào tạo, Quản trị viên |
| 33 | UC-FN-01 | Cuối kỳ, phản biện và tương đồng | Nộp báo cáo cuối kỳ | Có | — | Sinh viên |
| 34 | UC-FN-02 | Cuối kỳ, phản biện và tương đồng | GVHD đánh giá và bàn giao phản biện | Có | — | GVHD |
| 35 | UC-FN-03 | Cuối kỳ, phản biện và tương đồng | Phân công và thay GVPB | Có | — | Văn phòng Khoa, Quản trị viên |
| 36 | UC-FN-04 | Cuối kỳ, phản biện và tương đồng | Soạn và chốt phiếu phản biện | Có | — | GVPB |
| 37 | UC-FN-05 | Cuối kỳ, phản biện và tương đồng | Xét điều kiện bảo vệ và đọc góp ý | Có | — | Văn phòng Khoa, Sinh viên, Quản trị viên |
| 38 | UC-FN-06 | Cuối kỳ, phản biện và tương đồng | Nộp bản sửa sau phản biện | Có | — | Sinh viên |
| 39 | UC-FN-07 | Cuối kỳ, phản biện và tương đồng | Đọc báo cáo tương đồng | Có | — | GVHD, GVPB, Thành viên Hội đồng, Văn phòng Khoa, Sinh viên, Quản trị viên |
| 40 | UC-FN-08 | Cuối kỳ, phản biện và tương đồng | Yêu cầu quét lại và khôi phục tác vụ | Có | — | GVHD, Quản trị viên, Văn phòng Khoa |
| 41 | UC-CO-01 | Hội đồng và bảo vệ | Lập dự thảo và lịch Hội đồng | Có | — | Văn phòng Khoa, Quản trị viên |
| 42 | UC-CO-02 | Hội đồng và bảo vệ | Bố trí thành viên Hội đồng | Có | — | Văn phòng Khoa, Quản trị viên |
| 43 | UC-CO-03 | Hội đồng và bảo vệ | Xếp nhóm và thứ tự bảo vệ | Có | — | Văn phòng Khoa, Quản trị viên |
| 44 | UC-CO-04 | Hội đồng và bảo vệ | Trình và phê duyệt Hội đồng | Có | — | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| 45 | UC-CO-05 | Hội đồng và bảo vệ | Tra lịch bảo vệ | Có | — | Sinh viên, GVHD, GVPB, Thành viên Hội đồng, Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| 46 | UC-CO-06 | Hội đồng và bảo vệ | Chấm bảo vệ theo barem | Có | — | Thành viên Hội đồng |
| 47 | UC-CO-07 | Hội đồng và bảo vệ | Ghi biên bản và xử lý sai biệt | Có | — | Thư ký Hội đồng, Quản trị viên |
| 48 | UC-CO-08 | Hội đồng và bảo vệ | Khóa và mở khóa đặc biệt biên bản | Có | — | Thư ký Hội đồng, Văn phòng Khoa, Quản trị viên |
| 49 | UC-RS-01 | Lưu chiểu và kết quả | Nộp gói lưu chiểu | Có | — | Sinh viên |
| 50 | UC-RS-02 | Lưu chiểu và kết quả | Xác nhận và trả sửa gói lưu chiểu | Có | — | GVHD, Văn phòng Khoa, Quản trị viên |
| 51 | UC-RS-03 | Lưu chiểu và kết quả | Tính và rà soát điểm tổng hợp | Có | — | Văn phòng Khoa, Quản trị viên |
| 52 | UC-RS-04 | Lưu chiểu và kết quả | Công bố kết quả theo đợt | Có | — | Văn phòng Khoa, Quản trị viên |
| 53 | UC-RS-05 | Lưu chiểu và kết quả | Sinh viên tra điểm chính thức | Có | — | Sinh viên |
| 54 | UC-RS-06 | Lưu chiểu và kết quả | Tra cứu và xuất báo cáo kết quả | Có | — | Phòng Đào tạo, Văn phòng Khoa, Quản trị viên |
| 55 | UC-SV-01 | Thông báo, thư viện và dịch vụ AI | Đọc và quản lý thông báo cá nhân | Có | — | Người dùng đăng nhập |
| 56 | UC-SV-02 | Thông báo, thư viện và dịch vụ AI | Đăng ký thiết bị nhận push | Có | — | Người dùng đăng nhập |
| 57 | UC-SV-03 | Thông báo, thư viện và dịch vụ AI | Tạo lời nhắc hạn và chuyển tin | Hiển thị tin cho người nhận | Tác vụ nền | Thời gian kích hoạt lịch chạy, người vận hành cấu hình |
| 58 | UC-SV-04 | Thông báo, thư viện và dịch vụ AI | Tra thư viện và đọc PDF đã công bố | Có | — | Người chưa đăng nhập, Người dùng đăng nhập |
| 59 | UC-SV-05 | Thông báo, thư viện và dịch vụ AI | Ghi nhận hiện diện campus | Có | — | Người chưa đăng nhập, Người dùng đăng nhập |
| 60 | UC-AI-01 | Thông báo, thư viện và dịch vụ AI | Tiếp nhận quét và lập chỉ mục | — | Có | Nhân sự vận hành AI |
| 61 | UC-AI-02 | Thông báo, thư viện và dịch vụ AI | Theo dõi và phục hồi job AI | — | Có | Nhân sự vận hành AI |
| 62 | UC-AI-03 | Thông báo, thư viện và dịch vụ AI | Đọc kho nguồn và bằng chứng đối chiếu | — | Có | Nhân sự vận hành AI |
| 63 | UC-AI-04 | Thông báo, thư viện và dịch vụ AI | Đồng bộ lưu chiểu vào corpus | Có | Có | Văn phòng Khoa, Quản trị viên |

| 64 | UC-ID-11 | Tài khoản và phân quyền | Quản trị phiên người dùng | — | API quản trị | Quản trị viên hoặc người có identity.sessions.revoke |

## 3. Phân biệt tác nhân và vai trò kỹ thuật

GVHD và GVPB được phân biệt bằng phân công. Chủ tịch, Thư ký và ủy viên được phân biệt trong thành phần Hội đồng. Vai trò hệ thống gồm Student, Lecturer, Faculty, AcademicAffairs, CouncilMember và Admin. Người có quyền vào trang vẫn phải thỏa điều kiện trên hồ sơ cụ thể.

## 4. Nhu cầu xuyên chức năng

Quyết định xét cần gắn phiên bản và người thực hiện. Khi người dùng đọc dữ liệu cũ, máy chủ tiếp tục kiểm tra điều kiện lúc ghi. Các hàng đợi quét và chuyển tin có trạng thái riêng để phản ánh trường hợp hồ sơ đã lưu nhưng công việc nền còn chờ.
