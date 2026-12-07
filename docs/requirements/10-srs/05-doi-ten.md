# Đổi tên đề tài

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-RN-01 — Lập đơn đổi tên đề tài

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RN-01 |
| Use Case Name | Lập đơn đổi tên đề tài |
| Description | Hoàn thành công việc “lập đơn đổi tên đề tài” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu lập đơn đổi tên đề tài. |
| Preconditions | Nhóm InProgress hoặc MidtermSubmitted, đợt mở, còn hạn và chưa có đơn hoạt động. |
| Input | Tên Việt, tên Anh tùy chọn và lý do. |
| Success Postconditions | Có đơn chờ GVHD, tên hiện hành giữ nguyên. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc tên hiện tại và lịch lập đơn. |
| 2 | Nhập tên đề nghị và lý do. |
| 3 | So sánh thay đổi, tư cách và đơn đang chờ. |
| 4 | Tạo đơn Created để GVHD xác nhận. |

#### Alternative and Exception Flows

- **UC-RN-01-A1.** Tên không đổi hoặc thiếu lý do bị từ chối.
- **UC-RN-01-A2.** Đã có đơn đang xử lý không tạo thêm.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RN-01](../2-diagrams/sequence/UC-RN-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RN-01.puml)

### Activities Flow

![Luồng hoạt động UC-RN-01](../2-diagrams/activity/UC-RN-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RN-01.puml)

### Business Rules

- **UC-RN-01-BR1.** Tên Việt tối đa 300, tên Anh tối đa 350 ký tự sau trim.
- **UC-RN-01-BR2.** Cho phép chỉ đổi tên Anh khi tên Việt hợp lệ.
- **UC-RN-01-BR3.** Tối đa một đơn hoạt động mỗi nhóm.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Nhóm InProgress hoặc MidtermSubmitted, đợt mở, còn hạn và chưa có đơn hoạt động. Thực hiện đủ các bước trong Normal Flow. | Có đơn chờ GVHD, tên hiện hành giữ nguyên. |
| Nhánh A1 | Tên không đổi hoặc thiếu lý do bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Đã có đơn đang xử lý không tạo thêm. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RN-02 — GVHD xác nhận đổi tên

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RN-02 |
| Use Case Name | GVHD xác nhận đổi tên |
| Description | Hoàn thành công việc “gvhd xác nhận đổi tên” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD |
| Trigger | Tác nhân mở chức năng và bắt đầu gvhd xác nhận đổi tên. |
| Preconditions | Được phân công và đơn Created. |
| Input | Đơn, quyết định và lý do nếu từ chối. |
| Success Postconditions | Đơn AdvisorConfirmed hoặc dừng tại GVHD. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở đơn của nhóm mình. |
| 2 | Đối chiếu tên hiện tại, tên đề nghị và lý do. |
| 3 | Đồng ý hoặc từ chối. |
| 4 | Ghi quyết định, chuyển đúng cấp tiếp theo. |

#### Alternative and Exception Flows

- **UC-RN-02-A1.** Người không được giao bị từ chối.
- **UC-RN-02-A2.** Đơn đã qua bước GVHD không được quyết định lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RN-02](../2-diagrams/sequence/UC-RN-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RN-02.puml)

### Activities Flow

![Luồng hoạt động UC-RN-02](../2-diagrams/activity/UC-RN-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RN-02.puml)

### Business Rules

- **UC-RN-02-BR1.** Đồng ý chưa đổi tên chính thức.
- **UC-RN-02-BR2.** Từ chối cần lý do.
- **UC-RN-02-BR3.** Mỗi quyết định cần đúng trạng thái hiện tại.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Được phân công và đơn Created. Thực hiện đủ các bước trong Normal Flow. | Đơn AdvisorConfirmed hoặc dừng tại GVHD. |
| Nhánh A1 | Người không được giao bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Đơn đã qua bước GVHD không được quyết định lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RN-03 — Khoa xét đơn đổi tên

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RN-03 |
| Use Case Name | Khoa xét đơn đổi tên |
| Description | Hoàn thành công việc “khoa xét đơn đổi tên” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu khoa xét đơn đổi tên. |
| Preconditions | Đơn đã AdvisorConfirmed và có quyền cấp Khoa. |
| Input | Đơn và quyết định cấp Khoa. |
| Success Postconditions | Đơn chờ PĐT hoặc dừng tại Khoa. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc hàng đợi đã có xác nhận GVHD. |
| 2 | Đối chiếu nội dung thay đổi. |
| 3 | Duyệt hoặc từ chối kèm lý do. |
| 4 | Ghi FacultyApproved hoặc kết luận từ chối. |

#### Alternative and Exception Flows

- **UC-RN-03-A1.** Đơn còn chờ GVHD bị chặn ở cấp Khoa.
- **UC-RN-03-A2.** Yêu cầu dựa trên trạng thái cũ cần tải lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RN-03](../2-diagrams/sequence/UC-RN-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RN-03.puml)

### Activities Flow

![Luồng hoạt động UC-RN-03](../2-diagrams/activity/UC-RN-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RN-03.puml)

### Business Rules

- **UC-RN-03-BR1.** Tên chính thức chỉ đổi ở cấp cuối.
- **UC-RN-03-BR2.** Lý do từ chối được giữ trong lịch sử.
- **UC-RN-03-BR3.** Quyết định đồng thời được xét lại theo dữ liệu đã ghi.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đơn đã AdvisorConfirmed và có quyền cấp Khoa. Thực hiện đủ các bước trong Normal Flow. | Đơn chờ PĐT hoặc dừng tại Khoa. |
| Nhánh A1 | Đơn còn chờ GVHD bị chặn ở cấp Khoa. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Yêu cầu dựa trên trạng thái cũ cần tải lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-RN-04 — PĐT quyết định cuối đổi tên

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-RN-04 |
| Use Case Name | PĐT quyết định cuối đổi tên |
| Description | Hoàn thành công việc “pđt quyết định cuối đổi tên” theo điều kiện của hồ sơ. |
| Primary Actor | Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu pđt quyết định cuối đổi tên. |
| Preconditions | Đơn FacultyApproved. |
| Input | Đơn, quyết định và phản hồi. |
| Success Postconditions | Tên mới có hiệu lực hoặc đơn kết thúc từ chối. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc đơn đã qua hai cấp. |
| 2 | Đối chiếu thông tin đề tài và tên đề nghị. |
| 3 | Phê duyệt cuối hoặc từ chối. |
| 4 | Nếu duyệt, cập nhật đề tài và mở quyền nộp lại đề cương cùng giao dịch. |

#### Alternative and Exception Flows

- **UC-RN-04-A1.** Đơn chưa qua Khoa bị từ chối.
- **UC-RN-04-A2.** Tên hoặc nhóm đã đổi khiến điều kiện không còn đúng cần rà lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-RN-04](../2-diagrams/sequence/UC-RN-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-RN-04.puml)

### Activities Flow

![Luồng hoạt động UC-RN-04](../2-diagrams/activity/UC-RN-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-RN-04.puml)

### Business Rules

- **UC-RN-04-BR1.** Tên đề tài và trạng thái đơn được ghi nhất quán.
- **UC-RN-04-BR2.** Quyền nộp lại đề cương là hậu quả của duyệt cuối.
- **UC-RN-04-BR3.** Theo dõi sự kiện và trạng thái gửi tin riêng với quyết định.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đơn FacultyApproved. Thực hiện đủ các bước trong Normal Flow. | Tên mới có hiệu lực hoặc đơn kết thúc từ chối. |
| Nhánh A1 | Đơn chưa qua Khoa bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Tên hoặc nhóm đã đổi khiến điều kiện không còn đúng cần rà lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
