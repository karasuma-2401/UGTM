# Presentation — UGTM

## Slide 1 — Đề tài và phạm vi

**Nội dung trình chiếu.** Hệ thống quản lý khóa luận tốt nghiệp UGTM. Môn Kỹ thuật phân tích yêu cầu. Mốc khảo sát ngày 08/12/2026, nhóm đã chốt codebase và đang kiểm thử production.

**Trình bày.** Một khóa luận đi qua nhiều người và phiên bản. Hệ thống giúp xác định ai cần làm gì, hồ sơ nào đang được xét và kết quả nào đã có hiệu lực. Nguyễn Đăng Khánh — 24520790, Nguyễn Chí Nguyên — 24521186, Lê Minh Thắng — 24521603, Huỳnh Gia Thịnh — 24521680.

## Slide 2 — Vấn đề nghiệp vụ

**Nội dung trình chiếu.** Bàn giao hồ sơ, thẩm quyền, thời hạn và phiên bản.

**Trình bày.** Nộp thành công mới chứng minh tệp đã được tiếp nhận. Muốn đi tiếp còn cần quyết định trên đúng bản. Đổi tên, phản biện và lưu chiểu là các ví dụ dễ phát sinh sai khác nếu thiếu ngữ cảnh.

## Slide 3 — Các bên liên quan

**Nội dung trình chiếu.** Sinh viên, GVHD, GVPB, Khoa, PĐT, Hội đồng, Admin và độc giả.

**Trình bày.** Một giảng viên có thể hướng dẫn nhóm A và phản biện nhóm B. Quyền được hiểu theo phân công trên từng nhóm. Thư ký còn có trách nhiệm ghi và khóa biên bản.

## Slide 4 — Use Case Overview

![Use Case tổng quan](../2-diagrams/use-case/TongQuan.svg)

**Trình bày.** Đi theo chuỗi mục tiêu từ chuẩn bị đợt tới công bố. Khi cần xem chi tiết một tác nhân, mở sơ đồ riêng trong mục Diagrams. Bộ hồ sơ có 64 Use Case với luồng, ngoại lệ và quy tắc.

## Slide 5 — Nhóm và tư cách thành viên

**Nội dung trình chiếu.** Đề tài đã công bố → đăng ký → lời mời → Confirmed.

**Trình bày.** Người gửi đăng ký được xác nhận ngay theo luồng. Người được mời còn chờ. Chuẩn bị hai tài khoản để minh họa vì sao người Pending nhìn thấy nhóm nhưng chưa nộp hồ sơ thay nhóm.

## Slide 6 — Các cổng xét và tiến độ

**Nội dung trình chiếu.** Đề cương, mốc công việc, giữa kỳ và điều kiện cuối kỳ.

**Trình bày.** Phân biệt yêu cầu sửa với quyết định dừng. Hạn nộp đầu, hạn phản hồi và hạn đóng được cấu hình riêng. Trạng thái InProgress cần đọc cùng bằng chứng giữa kỳ khi xét nộp cuối kỳ.

## Slide 7 — Đổi tên ba cấp

**Nội dung trình chiếu.** GVHD xác nhận → Khoa duyệt → PĐT xử lý cuối.

**Trình bày.** Sau bước Khoa, tên trong đơn vẫn đang đề nghị. PĐT duyệt cuối mới thay tên đề tài và mở quyền nộp lại đề cương. Ví dụ này chứng minh mối liên hệ giữa quyết định, dữ liệu và quyền tiếp theo.

## Slide 8 — Cuối kỳ và phản biện

**Nội dung trình chiếu.** Báo cáo có phiên bản, phiếu GVHD, phân công GVPB và phiếu phản biện.

**Trình bày.** Người phản biện phải biết bản nào được giao. Lưu nháp chưa là kết luận cuối. Ngưỡng bảo vệ lấy từ cấu hình, thiếu cấu hình thì hệ thống cần trả nguyên nhân để xử lý.

## Slide 9 — Tương đồng và bằng chứng

**Nội dung trình chiếu.** Biên nhận sinh viên, báo cáo thẩm định, job scan và corpus.

**Trình bày.** Chờ xử lý khác hoàn tất. Độ phủ ký tự khác điểm reranker. Dùng một báo cáo để minh họa vị trí nguồn khớp và ngữ cảnh, sau đó giải thích người có thẩm quyền quyết định học thuật.

## Slide 10 — Hội đồng và xung đột

**Nội dung trình chiếu.** Thành phần, phòng, ca, nhóm, thứ tự và quyết định thành lập.

**Trình bày.** GVHD không ngồi xét nhóm mình. GVPB có thể là ủy viên nhưng không giữ ghế Chủ tịch hoặc Thư ký cho nhóm đó. Một dự thảo lúc lập hợp lệ vẫn phải được kiểm tra lại khi phê duyệt.

## Slide 11 — Barem và sai biệt

**Nội dung trình chiếu.** Điểm từng tiêu chí → điểm phiếu → cảnh báo và kết luận biên bản.

**Trình bày.** Cho hai điểm 7,50 và 9,50 để thấy cảnh báo ở đúng chênh 2,00. Cảnh báo không tự loại điểm. Nếu kết luận loại thành phần thì phép tính bỏ cả đóng góp và trọng số.

## Slide 12 — Một phép tính giải thích được

**Nội dung trình chiếu.** Hai thành phần cùng trọng số. Thành phần 1 cả nhóm 8. Thành phần 2 A được 9, B được 7.

**Trình bày.** A thấy 8,50 và B thấy 7,50 khi có chi tiết cá nhân tương ứng. Với điểm nhóm, hệ thống tính theo các thành phần được công nhận và cấu hình của đợt. Barem và trọng số được giải thích bằng hai đơn vị riêng.

## Slide 13 — Lưu chiểu và công bố

**Nội dung trình chiếu.** Package → GVHD → Khoa → revision điểm → phát hành.

**Trình bày.** Dùng đúng package để xét. Một nhóm stale làm cả lượt phát hành dừng. PDF thư viện chỉ được cấp nếu ấn phẩm và bằng chứng của package khớp.

## Slide 14 — Dữ liệu và chất lượng

**Nội dung trình chiếu.** Sáu schema ứng dụng, kho integrity, phiên bản, khóa và nhật ký.

**Trình bày.** Đọc một dòng DB Sheet để minh họa từ trường giao diện tới dữ liệu cần quản lý. Dùng kịch bản hai người thao tác hoặc một job gián đoạn để giải thích vì sao dữ liệu cần nhất quán.

## Slide 15 — Kiểm chứng và câu hỏi

**Nội dung trình chiếu.** Use Case có điều kiện chấp nhận. Nhóm bổ sung release, ngày chạy và kết quả production thực tế.

**Trình bày.** Chọn một luồng thuận và một nhánh bị chặn để trình diễn. Mở Q&A cho các xác nhận về biểu mẫu, dữ liệu và bản triển khai. Kết quả đã chạy phải gắn bằng chứng của lần kiểm thử đó.
