# Software Requirements Specification

| Thành viên | Mã sinh viên |
| --- | --- |
| Nguyễn Đăng Khánh | 24520790 |
| Nguyễn Chí Nguyên | 24521186 |
| Lê Minh Thắng | 24521603 |
| Huỳnh Gia Thịnh | 24521680 |

## Revision and Signoff Sheet

| Author | Version | Change reference | Date |
| --- | --- | --- | --- |
| Nhóm UGTM — hồ sơ biên soạn từ source đã chốt | 1.0-draft | Lập hồ sơ gốc theo mẫu giảng viên, Use Case bằng PlantUML | 08/12/2026 |

| Reviewers | Tình trạng | Phạm vi xác nhận |
| --- | --- | --- |
| Nhóm dự án | Đã có thông tin thành viên, chờ kết quả rà soát | Tính đúng với hệ thống, thông tin thành viên và bản triển khai |
| Giảng viên | Chờ nhận xét khi nộp | Bố cục và chất lượng phân tích yêu cầu |

## Table of Contents

1. Introduction
2. Functional Requirements
3. Business Rules dùng chung
4. External Interfaces
5. Non-functional Requirements
6. Data Requirements
7. Acceptance và vấn đề còn mở

## 1. Introduction

### 1.1 Purpose

Hồ sơ mô tả mục tiêu sử dụng, dữ liệu, hành vi và ràng buộc của hệ thống quản lý khóa luận UGTM. Giảng viên dùng hồ sơ để đánh giá năng lực phân tích yêu cầu. Nhóm dùng cùng hồ sơ khi giải thích các quyết định của hệ thống và kiểm tra phiên bản đã chốt.

### 1.2 Scope

Phạm vi gồm danh tính, quản lý đợt, đề tài và nhóm, hồ sơ học vụ, đổi tên, phản biện, kiểm tra tương đồng, Hội đồng, lưu chiểu, kết quả, thông báo, thư viện và vận hành tác vụ AI. Mốc source là commit `b6f6ddc98ed4ad5133bba7ce487cabcf575b3e96`. Các chức năng được trình bày theo mục tiêu người dùng và trạng thái dữ liệu.

### 1.3 Document Organization

Phần Functional Requirements được chia theo phân hệ. Mỗi Use Case có Description, Normal Flow, Alternative and Exception Flows, Sequence Flow, Activities Flow, Business Rules và Acceptance Scenarios. Mục 3–7 bổ sung các điều kiện xuyên hệ thống.

### 1.4 References

Nguồn khảo sát, đề tài mẫu, slide và sách môn học nằm trong [References](../7-customer-references/References.md). Cấu trúc tài liệu được chuyển sang Markdown và sơ đồ PlantUML. Nội dung nghiệp vụ được rút từ mã nguồn hiện hành và các xác nhận của nhóm.

### 1.5 Definitions

| Thuật ngữ | Ý nghĩa |
| --- | --- |
| Đợt | Năm học, học kỳ, lịch, cấu hình và trạng thái áp dụng cho khóa luận |
| Nhóm | Đơn vị thực hiện đề tài có các thành viên trong cùng đợt |
| Confirmed | Tư cách thành viên đã được xác nhận |
| Cổng | Điểm thẩm định đề cương hoặc giữa kỳ quyết định quyền đi tiếp |
| Milestone | Mốc công việc do GVHD đặt cho nhóm |
| Final Report | Bản báo cáo cuối kỳ hoặc bản sửa có loại và phiên bản |
| Package | Gói lưu chiểu có metadata, hai tệp và phiên bản |
| Revision | Bản tính điểm giữ cấu hình và đầu vào của lần tính |
| Stale | Kết quả dự thảo có đầu vào đã thay đổi cần rà hoặc tính lại |
| Corpus | Kho nguồn dùng để đối chiếu tương đồng |
| Job | Một lần xử lý scan hoặc index có mã để theo dõi |

## 2. Functional Requirements

### 2.1 Use Case Overview

![Tổng quan Use Case](../2-diagrams/use-case/TongQuan.svg)

[Các sơ đồ theo tác nhân và mã PlantUML](../2-diagrams/README.md)

### 2.2 Use Case Description

| Phần | Số Use Case | Nội dung |
| --- | ---: | --- |
| [Tài khoản và phân quyền](01-danh-tinh.md) | 11 | Đăng nhập · Kích hoạt tài khoản · Khôi phục mật khẩu · Đăng xuất và quản lý phiên · Cập nhật hồ sơ và đổi mật khẩu · Quản trị danh sách tài khoản · Nhập danh sách tài khoản XLSX · Quản lý vai trò và quyền · Đặt lại mật khẩu bằng quyền quản trị · Tra cứu và xuất nhật ký kiểm toán · Quản trị phiên người dùng |
| [Đợt khóa luận và cấu hình](02-dot-va-cau-hinh.md) | 5 | Lập đợt khóa luận · Điều chỉnh lịch và hạn cổng xét · Soạn và phát hành cấu hình điểm · Mở, đóng và lưu trữ đợt · Thiết lập barem chấm |
| [Đề tài và nhóm](03-de-tai-va-nhom.md) | 6 | Đề xuất và sửa đề tài · Gửi và thẩm định đề tài · Công bố và tra danh mục đề tài · Đăng ký đề tài và mời thành viên · Xác nhận lời mời nhóm · Xếp sinh viên trực tiếp và theo dõi nhóm |
| [Đề cương, tiến độ và giữa kỳ](04-ho-so-va-tien-do.md) | 7 | Nộp và nộp lại đề cương · Thẩm định đề cương · Lập mốc tiến độ · Nộp sản phẩm theo mốc · Nhận xét và yêu cầu sửa tiến độ · Nộp báo cáo giữa kỳ · Thẩm định giữa kỳ |
| [Đổi tên đề tài](05-doi-ten.md) | 4 | Lập đơn đổi tên đề tài · GVHD xác nhận đổi tên · Khoa xét đơn đổi tên · PĐT quyết định cuối đổi tên |
| [Cuối kỳ, phản biện và tương đồng](06-phan-bien-va-tuong-dong.md) | 8 | Nộp báo cáo cuối kỳ · GVHD đánh giá và bàn giao phản biện · Phân công và thay GVPB · Soạn và chốt phiếu phản biện · Xét điều kiện bảo vệ và đọc góp ý · Nộp bản sửa sau phản biện · Đọc báo cáo tương đồng · Yêu cầu quét lại và khôi phục tác vụ |
| [Hội đồng và bảo vệ](07-hoi-dong.md) | 8 | Lập dự thảo và lịch Hội đồng · Bố trí thành viên Hội đồng · Xếp nhóm và thứ tự bảo vệ · Trình và phê duyệt Hội đồng · Tra lịch bảo vệ · Chấm bảo vệ theo barem · Ghi biên bản và xử lý sai biệt · Khóa và mở khóa đặc biệt biên bản |
| [Lưu chiểu và kết quả](08-luu-chieu-ket-qua.md) | 6 | Nộp gói lưu chiểu · Xác nhận và trả sửa gói lưu chiểu · Tính và rà soát điểm tổng hợp · Công bố kết quả theo đợt · Sinh viên tra điểm chính thức · Tra cứu và xuất báo cáo kết quả |
| [Thông báo, thư viện và dịch vụ AI](09-thong-bao-thu-vien-ai.md) | 9 | Đọc và quản lý thông báo cá nhân · Đăng ký thiết bị nhận push · Tạo lời nhắc hạn và chuyển tin · Tra thư viện và đọc PDF đã công bố · Ghi nhận hiện diện campus · Tiếp nhận quét và lập chỉ mục · Theo dõi và phục hồi job AI · Đọc kho nguồn và bằng chứng đối chiếu · Đồng bộ lưu chiểu vào corpus |

### 2.3 Actor và phạm vi quyền

| Tác nhân nghiệp vụ | Căn cứ kiểm tra trong hệ thống |
| --- | --- |
| Sinh viên | Vai trò Student, tư cách thành viên và đợt của nhóm |
| GVHD | Phân công hướng dẫn của đề tài hoặc nhóm |
| GVPB | Phân công đang hoạt động gắn bản báo cáo dùng để chấm |
| Khoa | Vai trò hoặc permission theo thao tác, trạng thái hồ sơ cần xét |
| PĐT | Vai trò AcademicAffairs hoặc permission được cấp |
| Hội đồng | Thành viên của Hội đồng và nhóm được phân công bảo vệ |
| Thư ký | Ghế Thư ký của Hội đồng khi thực hiện ghi hoặc khóa |
| Admin | Vai trò quản trị, cùng những điều kiện nghiệp vụ của thao tác |
| Độc giả | Metadata công khai, tài khoản Active khi xin PDF |
| Nhân sự vận hành AI | Kênh service có API key và quyền thao tác tương ứng |

## 3. Business Rules dùng chung

### 3.1 Quy tắc theo đợt và phiên bản

Đợt được mở khi có đủ lịch bảy giai đoạn, cấu hình Active của chính đợt đó và chưa có đợt khác Open. Cấu hình Active được bảo toàn. Khi cần đổi phương pháp hoặc trọng số, lập phiên bản tiếp và phát hành theo quy tắc. Lưu cập nhật nháp có thể còn thiếu tổng tỷ lệ, trong khi tạo bản đầu và phát hành kiểm tra đủ 100%.

Ở cổng đề cương hoặc giữa kỳ, ba thời điểm tăng nghiêm ngặt theo thứ tự hạn nộp đầu, hạn phản hồi, hạn đóng. Ngày địa phương và UTC được quy đổi theo lịch đợt. Một lần đọc điều kiện để bật nút trên giao diện chưa thay cho kiểm tra tại thời điểm ghi.

### 3.2 Bảng quyết định đổi tên

| Trạng thái trước | Người quyết định | Quyết định | Trạng thái và hiệu lực |
| --- | --- | --- | --- |
| Created | GVHD được giao | Đồng ý | AdvisorConfirmed, tên đang có hiệu lực giữ nguyên |
| AdvisorConfirmed | Khoa | Đồng ý | FacultyApproved, chờ PĐT |
| FacultyApproved | PĐT | Đồng ý | Hoàn tất duyệt cuối, cập nhật tên và mở nộp lại đề cương |
| Chờ đúng cấp | Người có thẩm quyền cấp đó | Từ chối có lý do | Dừng tại cấp từ chối, lưu căn cứ |
| Chưa tới cấp | Người ở cấp sau | Cố phê duyệt | Từ chối sai trạng thái |

Tên Việt tối đa 300, tên Anh tối đa 350 ký tự sau trim. Tên Anh tùy chọn. Đổi riêng tên Anh là thay đổi hợp lệ nếu tên Việt vẫn đạt điều kiện và có lý do.

### 3.3 Barem, thành phần và trọng số

Barem quy định từng tiêu chí trong một phiếu được tối đa bao nhiêu điểm. Barem mặc định có mười tiêu chí, tổng 10. Trước khi dùng, người có quyền có thể thay thành 1–100 tiêu chí với mã duy nhất và tổng mức tối đa bằng 10. Sau khi đã có chi tiết chấm, dấu sử dụng khóa thay bộ barem.

| Mã tiêu chí mặc định | Nội dung | Điểm tối đa |
| --- | --- | ---: |
| 1.1 | Tính mới và độ phức tạp | 1,50 |
| 1.2 | Tính thực tiễn và đóng góp | 1,50 |
| 2.1 | Tìm hiểu, phân tích yêu cầu và thiết kế hệ thống | 1,00 |
| 2.2 | Hiện thực hóa, kiểm thử, vận hành và đánh giá giải pháp | 1,00 |
| 2.3 | Học hỏi, cập nhật kiến thức và công nghệ | 1,00 |
| 3.1 | Nội dung trình bày báo cáo và sản phẩm viết | 1,00 |
| 3.2 | Kỹ năng trình bày nói | 1,00 |
| 3.3 | Trả lời câu hỏi | 1,00 |
| 4.1 | Lập kế hoạch và quản lý công việc cá nhân hoặc nhóm | 0,50 |
| 4.2 | Đọc hiểu tài liệu ngoại ngữ và tư duy giải quyết vấn đề | 0,50 |

Trọng số quy định đóng góp của thành phần vào điểm khóa luận. Với thành phần được công nhận, điểm tổng bằng tổng tích điểm và trọng số chia tổng trọng số được công nhận. Thành phần bị loại theo kết luận Hội đồng được bỏ ở cả tử số và mẫu số. Tổng trọng số phải dương. Các điểm hợp lệ từ 0 đến 10. Kết quả làm tròn hai số thập phân, giá trị giữa được làm tròn ra xa 0.

### 3.4 Sai biệt tại buổi bảo vệ

| Tập điểm có giá trị | Chênh max–min | Cảnh báo |
| --- | ---: | --- |
| Ít hơn hai điểm | Chưa đủ so sánh | Chưa có cảnh báo sai biệt |
| 7,50 và 9,49 | 1,99 | Không |
| 7,50 và 9,50 | 2,00 | Có |
| 7,00 · 8,00 · 9,00 | 2,00 | Có |

Máy chủ làm tròn chênh lệch hai số trước khi so ngưỡng. Tập điểm được chọn theo người chấm tại buổi bảo vệ và có xử lý GVPB kiêm ủy viên. Cảnh báo yêu cầu xem xét. Việc loại điểm cần kết luận được ghi trong biên bản.

### 3.5 Điểm theo sinh viên

Một phiếu có thể ghi chi tiết chung cho nhóm hoặc theo sinh viên. Không trộn hai phạm vi trong cùng phiếu. Mỗi phạm vi được chấm phải đủ các tiêu chí. Hệ thống cộng chi tiết từng sinh viên và lấy trung bình các tổng để có điểm phiếu của nhóm.

Khi sinh viên xem kết quả đã phát hành, hệ thống dùng chi tiết cá nhân trong các phiếu nguồn cho thành phần tương ứng nếu có. Thành phần không có chi tiết của người đó dùng điểm nhóm. Ví dụ, hai thành phần cùng trọng số, thành phần thứ nhất cả nhóm 8, thành phần thứ hai A được 9 và B được 7. A xem điểm 8,50 và B xem 7,50.

### 3.6 Lưu chiểu và phát hành

Package có đúng bản PDF và DOCX, tóm tắt và từ khóa Việt, Anh. GVHD xác nhận trước, Khoa nghiệm thu sau trên cùng package và phiên bản. Trả sửa cần lý do và đặt lại xác nhận. Package ArchiveConfirmed bảo toàn nội dung theo luồng này.

Tính và công bố điểm xét bằng chứng đúng nhóm, đợt, package, tệp và biên bản khóa. Một lượt công bố nhiều nhóm phải hợp lệ toàn bộ. Một nhóm lỗi thời làm cả lượt bị từ chối. Người học chỉ đọc bản đã phát hành trong phạm vi tư cách của mình.

### 3.7 Tương đồng và giao nhận

Mỗi lượt quét liên kết bản báo cáo, số phiên bản và dấu tệp. Job chờ hoặc lỗi chưa xác định mức độ tương đồng của bài. Độ phủ ký tự, điểm reranker và tín hiệu classifier có ý nghĩa riêng. Người có thẩm quyền sử dụng bằng chứng để đưa ra nhận xét học thuật.

Thành công ghi quyết định, xếp thông báo và chuyển kênh là các thời điểm riêng. Việc chưa nhận email cần kiểm tra trạng thái giao nhận. Với job AI, cùng loại, corpus, document key, version và tệp trả định danh job cũ · nội dung tệp thay đổi với cùng định danh trả xung đột.

## 4. External Interfaces

| Giao tiếp | Dữ liệu và điều kiện |
| --- | --- |
| Trình duyệt đến UGTM | HTTPS, phiên và token theo luồng đăng nhập, quyền trên endpoint |
| UGTM đến dịch vụ AI | API key nội bộ, metadata tài liệu, tệp và định danh job |
| Kho object | Tệp theo đối tượng và phiên bản, URL tải có thời hạn |
| SMTP và push | Người nhận, nội dung sự kiện và trạng thái chuyển từng kênh |
| Tệp nhập tài khoản | XLSX theo mẫu, tối đa 5.000 dòng dữ liệu |
| Báo cáo quản lý | XLSX hoặc PDF theo bộ lọc và quyền |
| Xuất kiểm toán | CSV tối đa 100.000 sự kiện, cùng snapshot để đếm và xuất |

## 5. Non-functional Requirements

| ID | Thuộc tính và yêu cầu | Cách kiểm tra |
| --- | --- | --- |
| NFR-01 | Quyền được kiểm tra phía máy chủ theo vai trò, phân công và hồ sơ | Gọi trực tiếp hồ sơ nhóm khác bằng tài khoản hợp lệ |
| NFR-02 | OTP, token và mật khẩu được bảo vệ trong lưu trữ và truyền | Đối chiếu một lần dùng lại, hết hạn và nhật ký không có secret |
| NFR-03 | Tệp báo cáo qua bộ kiểm tra loại và nội dung, tối đa 20 MiB | Thử đúng giới hạn, hơn một byte và nội dung không đúng đuôi |
| NFR-04 | Ảnh minh chứng tối đa 5 MiB mỗi ảnh trong luồng áp dụng | Gửi ảnh đúng giới hạn, vượt hạn và vượt số lượng |
| NFR-05 | Lưu quyết định và dữ liệu liên quan nhất quán | Cố phát hành lô có một nhóm sai phiên bản, đối chiếu cả lô |
| NFR-06 | Công việc nền có trạng thái và đường phục hồi | Mô phỏng job đã ghi nhưng chưa enqueue hoặc email lỗi lần đầu |
| NFR-07 | Link PDF thư viện hết hạn sau năm phút | Xin liên kết rồi kiểm tra hành vi trước và sau thời hạn |
| NFR-08 | Tìm thư viện hỗ trợ chuẩn hóa tiếng Việt | Tra cùng đề tài bằng từ khóa có dấu và tương ứng không dấu |
| NFR-09 | Các lần xét và thay đổi bảo mật có căn cứ kiểm toán | Tra theo mã yêu cầu, người xử lý và đối tượng |
| NFR-10 | Giao diện phản hồi tải, lỗi và thiếu dữ liệu theo ngữ cảnh | Gián đoạn một nguồn tải trong trang kết quả và đọc trạng thái còn lại |

Chính sách mật khẩu hiện hành yêu cầu 12–128 ký tự, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt. Khoảng trắng hoặc ký tự điều khiển không được tính làm ký tự đặc biệt. Khi kiểm tra kích hoạt, đổi hoặc đặt lại mật khẩu, sử dụng bộ dữ liệu ở hai biên độ dài và từng trường hợp thiếu nhóm ký tự.

Các mục tiêu về tải đồng thời, phân vị độ trễ, thời gian phục hồi và tỷ lệ sẵn sàng cần được nhóm xác định cùng điều kiện đo. Hồ sơ hiện mô tả những giới hạn và hành vi có căn cứ trong source. Các số benchmark AI thuộc đúng môi trường và bộ dữ liệu của thực nghiệm tương ứng.

## 6. Data Requirements

Đọc [mô hình dữ liệu](../5-database/Database.md), [DB Sheet](../5-database/DBSheet.md) và [kho dữ liệu AI](../5-database/AIDatabase.md). Hồ sơ nộp, đánh giá và package cần có phiên bản. Điểm chính thức cần nhận diện revision và cấu hình đã dùng. Tệp có mã kiểm tra để xác nhận đúng nội dung đã bàn giao.

## 7. Acceptance và vấn đề còn mở

Kịch bản kiểm tra gắn từng Use Case có đầu vào đủ điều kiện, luồng bị từ chối và trạng thái sau xử lý. Nhóm ghi phiên bản triển khai, tác nhân, dữ liệu chuẩn bị, kết quả thực tế và lỗi còn mở khi chạy trên môi trường thật. Ưu tiên luồng nhiều người cùng thao tác, bản cũ, sai quyền, sai hạn và lô có một phần tử sai.

Những xác nhận về biểu mẫu gốc, thông tin người duyệt, cấu hình tải và kết quả production được quản lý trong [Q&A](../9-qa/QA.md). Chỉ ghi đạt sau khi có lần chạy và bằng chứng tương ứng.
