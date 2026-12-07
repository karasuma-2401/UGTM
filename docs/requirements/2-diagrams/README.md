# Diagrams

Các hình sử dụng PlantUML. Mỗi hình có tệp nguồn để chỉnh sửa và bản SVG để đọc trong Markdown. Biên hệ thống gồm web UGTM, backend và dịch vụ AI. Association nối tác nhân với mục tiêu họ tham gia. Sơ đồ theo vai trò tiếp tục áp dụng các tiền điều kiện và phạm vi hồ sơ của SRS.

## Use Case Overview

![Tổng quan mục tiêu sử dụng](use-case/TongQuan.svg)

[Nguồn PlantUML tổng quan](use-case/TongQuan.puml)

## Use Case theo tác nhân

### Người chưa đăng nhập

![Use Case của Người chưa đăng nhập](use-case/Guest.svg)

[Mã PlantUML](use-case/Guest.puml)

### Người dùng đăng nhập

![Use Case của Người dùng đăng nhập](use-case/User.svg)

[Mã PlantUML](use-case/User.puml)

### Sinh viên

![Use Case của Sinh viên](use-case/Student.svg)

[Mã PlantUML](use-case/Student.puml)

### GVHD

![Use Case của GVHD](use-case/Advisor.svg)

[Mã PlantUML](use-case/Advisor.puml)

### GVPB

![Use Case của GVPB](use-case/Reviewer.svg)

[Mã PlantUML](use-case/Reviewer.puml)

### Văn phòng Khoa

![Use Case của Văn phòng Khoa](use-case/Faculty.svg)

[Mã PlantUML](use-case/Faculty.puml)

### Phòng Đào tạo

![Use Case của Phòng Đào tạo](use-case/Academic.svg)

[Mã PlantUML](use-case/Academic.puml)

### Thành viên Hội đồng

![Use Case của Thành viên Hội đồng](use-case/Council.svg)

[Mã PlantUML](use-case/Council.puml)

### Thư ký Hội đồng

![Use Case của Thư ký Hội đồng](use-case/Secretary.svg)

[Mã PlantUML](use-case/Secretary.puml)

### Quản trị viên

![Use Case của Quản trị viên](use-case/Admin.svg)

[Mã PlantUML](use-case/Admin.puml)

### Nhân sự vận hành AI

![Use Case của Nhân sự vận hành AI](use-case/Operator.svg)

[Mã PlantUML](use-case/Operator.puml)

## Sequence Flow và Activities Flow

Mỗi Use Case có một sơ đồ tuần tự và một sơ đồ hoạt động. Các sơ đồ thể hiện tương tác nghiệp vụ ở mức giao diện và hệ thống. Người đọc đối chiếu chi tiết về định dạng, quyền và phiên bản trong Business Rules của Use Case.

| Phân hệ | Đặc tả và sơ đồ từng Use Case |
| --- | --- |
| Tài khoản và phân quyền | [Mở đặc tả](../10-srs/01-danh-tinh.md) |
| Đợt khóa luận và cấu hình | [Mở đặc tả](../10-srs/02-dot-va-cau-hinh.md) |
| Đề tài và nhóm | [Mở đặc tả](../10-srs/03-de-tai-va-nhom.md) |
| Đề cương, tiến độ và giữa kỳ | [Mở đặc tả](../10-srs/04-ho-so-va-tien-do.md) |
| Đổi tên đề tài | [Mở đặc tả](../10-srs/05-doi-ten.md) |
| Cuối kỳ, phản biện và tương đồng | [Mở đặc tả](../10-srs/06-phan-bien-va-tuong-dong.md) |
| Hội đồng và bảo vệ | [Mở đặc tả](../10-srs/07-hoi-dong.md) |
| Lưu chiểu và kết quả | [Mở đặc tả](../10-srs/08-luu-chieu-ket-qua.md) |
| Thông báo, thư viện và dịch vụ AI | [Mở đặc tả](../10-srs/09-thong-bao-thu-vien-ai.md) |

Các điều kiện kết hợp đã được mô tả bằng tiền điều kiện và bảng quy tắc. Khi một chức năng có nhiều người tham gia như phê duyệt Hội đồng, phần mô tả chỉ rõ người lập và người quyết định. Các nhánh chưa đủ điều kiện luôn trở về kết quả để tác nhân xử lý trước lần gửi tiếp theo.

## Tác vụ tự động theo lịch

![Nhắc hạn](use-case/Timer.svg)

[Nguồn PlantUML](use-case/Timer.puml)
