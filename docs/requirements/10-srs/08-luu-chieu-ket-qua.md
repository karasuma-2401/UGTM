# Lưu chiểu và kết quả

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-RS-01 — Nộp gói lưu chiểu

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RS-01 |
| Use Case Name | Nộp gói lưu chiểu |
| Description | Hoàn thành công việc “nộp gói lưu chiểu” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu nộp gói lưu chiểu. |
| Preconditions | Đã bảo vệ, đủ điều kiện nộp lưu chiểu và là thành viên Confirmed. |
| Input | PDF, DOCX, tóm tắt và từ khóa Việt, Anh. |
| Success Postconditions | Có package Submitted đúng phiên bản. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc tình trạng sau bảo vệ và hạn nộp. |
| 2 | Chọn hai tệp cùng thông tin song ngữ. |
| 3 | Kiểm tra bằng chứng biên bản và quyền thay gói. |
| 4 | Lưu phiên bản gói, danh sách tệp và dấu kiểm tra. |

#### Alternative and Exception Flows

- **UC-RS-01-A1.** Đã AdvisorConfirmed cản nộp đè trực tiếp.
- **UC-RS-01-A2.** Thiếu tệp hoặc metadata bắt buộc bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RS-01](../2-diagrams/sequence/UC-RS-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RS-01.puml)

### Activities Flow

![Luồng hoạt động UC-RS-01](../2-diagrams/activity/UC-RS-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RS-01.puml)

### Business Rules

- **UC-RS-01-BR1.** Tóm tắt tối đa 10.000 và từ khóa tối đa 1.000 theo bộ chuẩn hóa.
- **UC-RS-01-BR2.** Gói mới đặt lại xác nhận cũ.
- **UC-RS-01-BR3.** ArchiveConfirmed khóa thay gói.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đã bảo vệ, đủ điều kiện nộp lưu chiểu và là thành viên Confirmed. Thực hiện đủ các bước trong Normal Flow. | Có package Submitted đúng phiên bản. |
| Nhánh A1 | Đã AdvisorConfirmed cản nộp đè trực tiếp. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Thiếu tệp hoặc metadata bắt buộc bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RS-02 — Xác nhận và trả sửa gói lưu chiểu

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RS-02 |
| Use Case Name | Xác nhận và trả sửa gói lưu chiểu |
| Description | Hoàn thành công việc “xác nhận và trả sửa gói lưu chiểu” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD, Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu xác nhận và trả sửa gói lưu chiểu. |
| Preconditions | Đúng phân công hoặc quyền và đúng trạng thái gói. |
| Input | Gói, phiên bản, xác nhận GVHD hoặc Khoa, lý do trả sửa. |
| Success Postconditions | Gói AdvisorConfirmed, NeedRevision hoặc ArchiveConfirmed. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | GVHD kiểm tra bản sửa và xác nhận gói Submitted. |
| 2 | Khoa đọc đúng gói đã AdvisorConfirmed. |
| 3 | Khoa xác nhận lưu chiểu hoặc yêu cầu sửa có lý do. |
| 4 | Ghi quyết định gắn package và phiên bản. |

#### Alternative and Exception Flows

- **UC-RS-02-A1.** Khoa không xác nhận trước GVHD.
- **UC-RS-02-A2.** Gói khác hoặc phiên bản cũ không đủ bằng chứng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RS-02](../2-diagrams/sequence/UC-RS-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RS-02.puml)

### Activities Flow

![Luồng hoạt động UC-RS-02](../2-diagrams/activity/UC-RS-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RS-02.puml)

### Business Rules

- **UC-RS-02-BR1.** Trả sửa xóa các xác nhận cần thực hiện lại.
- **UC-RS-02-BR2.** Yêu cầu sửa cần lý do tối đa 1.000 ký tự theo bộ kiểm tra.
- **UC-RS-02-BR3.** Sau ArchiveConfirmed hồ sơ bất biến theo luồng xét.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đúng phân công hoặc quyền và đúng trạng thái gói. Thực hiện đủ các bước trong Normal Flow. | Gói AdvisorConfirmed, NeedRevision hoặc ArchiveConfirmed. |
| Nhánh A1 | Khoa không xác nhận trước GVHD. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Gói khác hoặc phiên bản cũ không đủ bằng chứng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RS-03 — Tính và rà soát điểm tổng hợp

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RS-03 |
| Use Case Name | Tính và rà soát điểm tổng hợp |
| Description | Hoàn thành công việc “tính và rà soát điểm tổng hợp” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu tính và rà soát điểm tổng hợp. |
| Preconditions | Có cấu hình Active, nguồn điểm và bằng chứng lưu chiểu hợp lệ. |
| Input | Nhóm, phiên bản summary và phiên bản cấu hình dự kiến. |
| Success Postconditions | Có bản kết quả dự thảo giải thích được phép tính. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc điều kiện sẵn sàng. |
| 2 | Chọn tính theo cấu hình đang hiệu lực. |
| 3 | Tập hợp thành phần được công nhận và trọng số. |
| 4 | Lưu revision, snapshot đầu vào, công thức và kết quả làm tròn. |

#### Alternative and Exception Flows

- **UC-RS-03-A1.** Thiếu đầu điểm hoặc tổng trọng số bằng 0 bị chặn.
- **UC-RS-03-A2.** Đầu vào đã đổi khiến bản cũ được nhận diện lỗi thời.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RS-03](../2-diagrams/sequence/UC-RS-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RS-03.puml)

### Activities Flow

![Luồng hoạt động UC-RS-03](../2-diagrams/activity/UC-RS-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RS-03.puml)

### Business Rules

- **UC-RS-03-BR1.** Điểm thuộc 0–10.
- **UC-RS-03-BR2.** Chỉ chia tổng tích trên tổng trọng số được công nhận.
- **UC-RS-03-BR3.** Làm tròn hai chữ số, điểm giữa ra xa 0.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có cấu hình Active, nguồn điểm và bằng chứng lưu chiểu hợp lệ. Thực hiện đủ các bước trong Normal Flow. | Có bản kết quả dự thảo giải thích được phép tính. |
| Nhánh A1 | Thiếu đầu điểm hoặc tổng trọng số bằng 0 bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Đầu vào đã đổi khiến bản cũ được nhận diện lỗi thời. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RS-04 — Công bố kết quả theo đợt

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RS-04 |
| Use Case Name | Công bố kết quả theo đợt |
| Description | Hoàn thành công việc “công bố kết quả theo đợt” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu công bố kết quả theo đợt. |
| Preconditions | Đã tính revision và đủ điều kiện công bố. |
| Input | Đợt, nhóm được chọn và phiên bản dự kiến. |
| Success Postconditions | Có kết quả chính thức PublishedToStudent. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Rà các nhóm và bản kết quả. |
| 2 | Chọn danh sách để công bố. |
| 3 | Kiểm tra lại toàn bộ nguồn, phiên bản, lưu chiểu và đợt. |
| 4 | Ghi phát hành nguyên tử và tạo thông báo. |

#### Alternative and Exception Flows

- **UC-RS-04-A1.** Một nhóm lỗi thời khiến cả lượt bị từ chối.
- **UC-RS-04-A2.** Gửi lại yêu cầu đã thành công được xử lý theo cơ chế chống lặp.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RS-04](../2-diagrams/sequence/UC-RS-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RS-04.puml)

### Activities Flow

![Luồng hoạt động UC-RS-04](../2-diagrams/activity/UC-RS-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RS-04.puml)

### Business Rules

- **UC-RS-04-BR1.** Nhóm trong lượt phải cùng đợt.
- **UC-RS-04-BR2.** Kiểm tra toàn lượt trước khi ghi.
- **UC-RS-04-BR3.** Sau công bố dữ liệu nguồn chịu bảo vệ theo quy trình.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đã tính revision và đủ điều kiện công bố. Thực hiện đủ các bước trong Normal Flow. | Có kết quả chính thức PublishedToStudent. |
| Nhánh A1 | Một nhóm lỗi thời khiến cả lượt bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Gửi lại yêu cầu đã thành công được xử lý theo cơ chế chống lặp. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RS-05 — Sinh viên tra điểm chính thức

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RS-05 |
| Use Case Name | Sinh viên tra điểm chính thức |
| Description | Hoàn thành công việc “sinh viên tra điểm chính thức” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu sinh viên tra điểm chính thức. |
| Preconditions | Confirmed vào đúng nhóm và kết quả đã phát hành. |
| Input | Nhóm và tài khoản người đọc. |
| Success Postconditions | Có điểm chính thức của sinh viên. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở trang kết quả cá nhân. |
| 2 | Kiểm tra tư cách, revision và bằng chứng lưu chiểu. |
| 3 | Lấy thành phần công nhận, áp chi tiết cá nhân nếu có. |
| 4 | Hiển thị công thức, điểm và chức năng in. |

#### Alternative and Exception Flows

- **UC-RS-05-A1.** Chưa phát hành trả trạng thái chờ.
- **UC-RS-05-A2.** Người ngoài nhóm bị từ chối dù kết quả đã công bố.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RS-05](../2-diagrams/sequence/UC-RS-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RS-05.puml)

### Activities Flow

![Luồng hoạt động UC-RS-05](../2-diagrams/activity/UC-RS-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RS-05.puml)

### Business Rules

- **UC-RS-05-BR1.** Thiếu chi tiết cá nhân dùng điểm thành phần nhóm.
- **UC-RS-05-BR2.** Có chi tiết cá nhân thì tính lại theo trọng số revision.
- **UC-RS-05-BR3.** In trên giao diện dùng hộp thoại trình duyệt.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Confirmed vào đúng nhóm và kết quả đã phát hành. Thực hiện đủ các bước trong Normal Flow. | Có điểm chính thức của sinh viên. |
| Nhánh A1 | Chưa phát hành trả trạng thái chờ. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Người ngoài nhóm bị từ chối dù kết quả đã công bố. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RS-06 — Tra cứu và xuất báo cáo kết quả

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RS-06 |
| Use Case Name | Tra cứu và xuất báo cáo kết quả |
| Description | Hoàn thành công việc “tra cứu và xuất báo cáo kết quả” theo điều kiện của hồ sơ. |
| Primary Actor | Phòng Đào tạo, Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu tra cứu và xuất báo cáo kết quả. |
| Preconditions | Có quyền đọc kết quả toàn trường hoặc phạm vi tương ứng. |
| Input | Đợt, bộ lọc, trang và định dạng XLSX hoặc PDF. |
| Success Postconditions | Có báo cáo đúng phạm vi lọc. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn đợt và bộ lọc. |
| 2 | Xem danh sách, giữa kỳ và cuối kỳ. |
| 3 | Mở chi tiết nhóm để đọc nguồn kết quả. |
| 4 | Xuất báo cáo theo định dạng và phạm vi quyền. |

#### Alternative and Exception Flows

- **UC-RS-06-A1.** Thiếu quyền xuất bị từ chối.
- **UC-RS-06-A2.** Bộ lọc không có dữ liệu trả tập rỗng phù hợp.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RS-06](../2-diagrams/sequence/UC-RS-06.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RS-06.puml)

### Activities Flow

![Luồng hoạt động UC-RS-06](../2-diagrams/activity/UC-RS-06.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RS-06.puml)

### Business Rules

- **UC-RS-06-BR1.** Điểm dự thảo và điểm công bố có trạng thái riêng.
- **UC-RS-06-BR2.** Đọc báo cáo không thay quyết định học vụ.
- **UC-RS-06-BR3.** Xuất cần nhất quán với dữ liệu đang lọc.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền đọc kết quả toàn trường hoặc phạm vi tương ứng. Thực hiện đủ các bước trong Normal Flow. | Có báo cáo đúng phạm vi lọc. |
| Nhánh A1 | Thiếu quyền xuất bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Bộ lọc không có dữ liệu trả tập rỗng phù hợp. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
