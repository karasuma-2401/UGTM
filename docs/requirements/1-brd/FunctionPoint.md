# Function Point — Ước lượng sơ bộ

## 1. Phạm vi và phương pháp

Bảng giữ cách trình bày C1–C5 của mẫu và phân biệt giao dịch nhập, giao dịch xuất, truy vấn, dữ liệu nội bộ và dữ liệu đọc từ hệ thống ngoài. Đơn vị đếm sơ bộ là mục tiêu Use Case. Mọi giao dịch trong lần ước lượng này được giả định mức trung bình để có một phép tính kiểm tra được. Chưa có phiên đếm DET, FTR và RET được nhóm phê duyệt để xác nhận độ phức tạp từng elementary process.

Một Use Case có thể chứa nhiều elementary process. Ví dụ, quản lý phiên gồm thu hồi một phiên và thu hồi toàn bộ. Vì vậy tổng dưới đây là mức định cỡ theo mô hình hồ sơ, cần hiệu chỉnh khi dùng làm cơ sở ước lượng công sức chính thức.

| Cột mẫu | Nhóm đếm | Trọng số trung bình dùng trong bản ước lượng |
| --- | --- | ---: |
| C1 | EI — dữ liệu hoặc điều khiển nhập vào làm thay đổi trạng thái | 4 |
| C2 | EO — thông tin xuất có tổng hợp hoặc xử lý | 5 |
| C3 | EQ — tra cứu, lấy thông tin để đọc | 4 |
| C4 | ILF — nhóm dữ liệu logic do hệ thống duy trì | 10 |
| C5 | EIF — dữ liệu logic thuộc hệ thống khác chỉ được đọc | 7 |

## 2. C1, C2 và C3 theo chức năng

| ID | Function Name | Nhóm | Score | Căn cứ phân loại |
| --- | --- | --- | ---: | --- |
| UC-ID-01 | Đăng nhập | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-02 | Kích hoạt tài khoản | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-03 | Khôi phục mật khẩu | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-04 | Đăng xuất và quản lý phiên | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-05 | Cập nhật hồ sơ và đổi mật khẩu | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-06 | Quản trị danh sách tài khoản | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-07 | Nhập danh sách tài khoản XLSX | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-08 | Quản lý vai trò và quyền | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-09 | Đặt lại mật khẩu bằng quyền quản trị | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-ID-10 | Tra cứu và xuất nhật ký kiểm toán | EO | 5 | Có tổng hợp, định dạng hoặc tính toán thông tin để xuất. |
| UC-AC-01 | Lập đợt khóa luận | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AC-02 | Điều chỉnh lịch và hạn cổng xét | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AC-03 | Soạn và phát hành cấu hình điểm | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AC-04 | Mở, đóng và lưu trữ đợt | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AC-05 | Thiết lập barem chấm | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TP-01 | Đề xuất và sửa đề tài | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TP-02 | Gửi và thẩm định đề tài | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TP-03 | Công bố và tra danh mục đề tài | EQ | 4 | Đọc dữ liệu theo điều kiện và phạm vi quyền. |
| UC-TP-04 | Đăng ký đề tài và mời thành viên | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TP-05 | Xác nhận lời mời nhóm | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TP-06 | Xếp sinh viên trực tiếp và theo dõi nhóm | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-01 | Nộp và nộp lại đề cương | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-02 | Thẩm định đề cương | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-03 | Lập mốc tiến độ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-04 | Nộp sản phẩm theo mốc | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-05 | Nhận xét và yêu cầu sửa tiến độ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-06 | Nộp báo cáo giữa kỳ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-TH-07 | Thẩm định giữa kỳ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RN-01 | Lập đơn đổi tên đề tài | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RN-02 | GVHD xác nhận đổi tên | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RN-03 | Khoa xét đơn đổi tên | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RN-04 | PĐT quyết định cuối đổi tên | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-FN-01 | Nộp báo cáo cuối kỳ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-FN-02 | GVHD đánh giá và bàn giao phản biện | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-FN-03 | Phân công và thay GVPB | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-FN-04 | Soạn và chốt phiếu phản biện | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-FN-05 | Xét điều kiện bảo vệ và đọc góp ý | EQ | 4 | Đọc dữ liệu theo điều kiện và phạm vi quyền. |
| UC-FN-06 | Nộp bản sửa sau phản biện | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-FN-07 | Đọc báo cáo tương đồng | EQ | 4 | Đọc dữ liệu theo điều kiện và phạm vi quyền. |
| UC-FN-08 | Yêu cầu quét lại và khôi phục tác vụ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-01 | Lập dự thảo và lịch Hội đồng | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-02 | Bố trí thành viên Hội đồng | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-03 | Xếp nhóm và thứ tự bảo vệ | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-04 | Trình và phê duyệt Hội đồng | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-05 | Tra lịch bảo vệ | EQ | 4 | Đọc dữ liệu theo điều kiện và phạm vi quyền. |
| UC-CO-06 | Chấm bảo vệ theo barem | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-07 | Ghi biên bản và xử lý sai biệt | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-CO-08 | Khóa và mở khóa đặc biệt biên bản | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RS-01 | Nộp gói lưu chiểu | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RS-02 | Xác nhận và trả sửa gói lưu chiểu | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RS-03 | Tính và rà soát điểm tổng hợp | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RS-04 | Công bố kết quả theo đợt | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-RS-05 | Sinh viên tra điểm chính thức | EO | 5 | Có tổng hợp, định dạng hoặc tính toán thông tin để xuất. |
| UC-RS-06 | Tra cứu và xuất báo cáo kết quả | EO | 5 | Có tổng hợp, định dạng hoặc tính toán thông tin để xuất. |
| UC-SV-01 | Đọc và quản lý thông báo cá nhân | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-SV-02 | Đăng ký thiết bị nhận push | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-SV-03 | Tạo lời nhắc hạn và chuyển tin | EO | 5 | Có tổng hợp, định dạng hoặc tính toán thông tin để xuất. |
| UC-SV-04 | Tra thư viện và đọc PDF đã công bố | EQ | 4 | Đọc dữ liệu theo điều kiện và phạm vi quyền. |
| UC-SV-05 | Ghi nhận hiện diện campus | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AI-01 | Tiếp nhận quét và lập chỉ mục | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AI-02 | Theo dõi và phục hồi job AI | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |
| UC-AI-03 | Đọc kho nguồn và bằng chứng đối chiếu | EQ | 4 | Đọc dữ liệu theo điều kiện và phạm vi quyền. |
| UC-AI-04 | Đồng bộ lưu chiểu vào corpus | EI | 4 | Có thay đổi dữ liệu hoặc trạng thái xử lý. |

| UC-ID-11 | Quản trị phiên người dùng | EI | 4 | Thu hồi phiên của tài khoản đích theo quyền riêng. |

## 3. C4 — Nhóm dữ liệu logic

| ID | Table Name — nhóm logic | Nội dung | Score |
| --- | --- | --- | ---: |
| ILF-01 | Danh tính và phiên | Tài khoản, vai trò, quyền, phiên và yêu cầu một lần | 10 |
| ILF-02 | Đợt và quy tắc | Lịch, mẫu lịch, cấu hình điểm và hạn cổng | 10 |
| ILF-03 | Đề tài và nhóm | Đề tài, thành viên và đăng ký | 10 |
| ILF-04 | Hồ sơ khóa luận | Đề cương, tiến độ, giữa kỳ, cuối kỳ và tệp | 10 |
| ILF-05 | Xét duyệt và đánh giá | Đơn đổi tên, phiếu, phân công, Hội đồng và biên bản | 10 |
| ILF-06 | Lưu chiểu và kết quả | Package, xác nhận, revision điểm và ấn phẩm | 10 |
| ILF-07 | Thông báo và nhật ký | Người nhận, trạng thái chuyển, thiết bị và sự kiện | 10 |
| ILF-08 | Tác vụ AI và corpus | Job, nguồn, đoạn nội dung và chỉ mục | 10 |

Nhóm logic không tương ứng một–một với bảng vật lý. Các outbox, receipt và bảng phiên bản kỹ thuật được xem trong ngữ cảnh nhóm dữ liệu mà chúng hỗ trợ.

## 4. C5 — Dữ liệu bên ngoài

Trong biên hệ thống dùng cho hồ sơ này, dịch vụ AI và corpus thuộc UGTM. SMTP và kho object cung cấp hạ tầng. Lần đếm chưa xác định một nhóm dữ liệu nghiệp vụ EIF riêng. C5 bằng 0 theo biên đã chọn.

## 5. Tổng hợp và điều kiện sử dụng

| Nhóm | Số đơn vị sơ bộ | Tổng điểm |
| --- | ---: | ---: |
| EI | 54 | 216 |
| EO | 4 | 20 |
| EQ | 6 | 24 |
| ILF | 8 | 80 |
| EIF | 0 | 0 |
| Tổng UFP sơ bộ | | 340 |

Tổng là kết quả của các giả định đã công bố. Hồ sơ chưa quy đổi sang giờ phát triển. Nếu nhóm đếm lại từng giao dịch, cần tách các thao tác tổng hợp, chốt biên dữ liệu rồi xác định DET/FTR/RET trước khi thay trọng số.
