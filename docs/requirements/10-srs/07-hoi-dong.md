# Hội đồng và bảo vệ

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-CO-01 — Lập dự thảo và lịch Hội đồng

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-01 |
| Use Case Name | Lập dự thảo và lịch Hội đồng |
| Description | Hoàn thành công việc “lập dự thảo và lịch hội đồng” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu lập dự thảo và lịch hội đồng. |
| Preconditions | Có quyền tổ chức Hội đồng trong đợt. |
| Input | Mã Hội đồng, tên, ngày, ca và phòng. |
| Success Postconditions | Có Hội đồng Draft. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn đợt và lập dự thảo. |
| 2 | Nhập lịch bảo vệ. |
| 3 | Kiểm tra mã và phạm vi đợt. |
| 4 | Lưu dự thảo để thêm người và nhóm. |

#### Alternative and Exception Flows

- **UC-CO-01-A1.** Mã trùng trong đợt bị chặn.
- **UC-CO-01-A2.** Đổi lịch trái trạng thái dự thảo bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-01](../2-diagrams/sequence/UC-CO-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-01.puml)

### Activities Flow

![Luồng hoạt động UC-CO-01](../2-diagrams/activity/UC-CO-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-01.puml)

### Business Rules

- **UC-CO-01-BR1.** Lịch cần được xét cùng phòng và người tham gia.
- **UC-CO-01-BR2.** Thời gian nhóm phụ thuộc thứ tự xếp.
- **UC-CO-01-BR3.** Dự thảo chưa phải quyết định thành lập có hiệu lực.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền tổ chức Hội đồng trong đợt. Thực hiện đủ các bước trong Normal Flow. | Có Hội đồng Draft. |
| Nhánh A1 | Mã trùng trong đợt bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Đổi lịch trái trạng thái dự thảo bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-02 — Bố trí thành viên Hội đồng

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-02 |
| Use Case Name | Bố trí thành viên Hội đồng |
| Description | Hoàn thành công việc “bố trí thành viên hội đồng” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu bố trí thành viên hội đồng. |
| Preconditions | Hội đồng Draft. |
| Input | Chủ tịch, Thư ký và các ủy viên. |
| Success Postconditions | Cơ cấu thành viên được ghi. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tra ứng viên và cờ xung đột. |
| 2 | Chọn thành phần, vai trò. |
| 3 | Kiểm tra trùng người và ghế bắt buộc. |
| 4 | Thêm, thay bộ hoặc gỡ thành viên theo điều kiện. |

#### Alternative and Exception Flows

- **UC-CO-02-A1.** Trùng ghế Chủ tịch hoặc Thư ký bị chặn.
- **UC-CO-02-A2.** Thành phần xung đột với nhóm cần bố trí lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-02](../2-diagrams/sequence/UC-CO-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-02.puml)

### Activities Flow

![Luồng hoạt động UC-CO-02](../2-diagrams/activity/UC-CO-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-02.puml)

### Business Rules

- **UC-CO-02-BR1.** GVHD không xét nhóm mình hướng dẫn.
- **UC-CO-02-BR2.** GVPB của nhóm không làm Chủ tịch hoặc Thư ký nhóm đó.
- **UC-CO-02-BR3.** Phải đủ ghế cần thiết trước khi trình duyệt.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Hội đồng Draft. Thực hiện đủ các bước trong Normal Flow. | Cơ cấu thành viên được ghi. |
| Nhánh A1 | Trùng ghế Chủ tịch hoặc Thư ký bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Thành phần xung đột với nhóm cần bố trí lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-03 — Xếp nhóm và thứ tự bảo vệ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-03 |
| Use Case Name | Xếp nhóm và thứ tự bảo vệ |
| Description | Hoàn thành công việc “xếp nhóm và thứ tự bảo vệ” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu xếp nhóm và thứ tự bảo vệ. |
| Preconditions | Hội đồng Draft và nhóm đủ điều kiện. |
| Input | Danh sách nhóm, thứ tự và phiên bản điều kiện. |
| Success Postconditions | Có danh sách nhóm bảo vệ đúng thứ tự. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tìm nhóm ứng viên. |
| 2 | Đối chiếu điều kiện bảo vệ hiện tại. |
| 3 | Gán nhóm, sắp lại thứ tự hoặc gỡ nhóm được phép. |
| 4 | Lưu lịch và kiểm tra xung đột. |

#### Alternative and Exception Flows

- **UC-CO-03-A1.** Gỡ nhóm đã có điểm hoặc biên bản bị chặn.
- **UC-CO-03-A2.** Dữ liệu phản biện đã đổi buộc kiểm tra lại điều kiện.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-03](../2-diagrams/sequence/UC-CO-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-03.puml)

### Activities Flow

![Luồng hoạt động UC-CO-03](../2-diagrams/activity/UC-CO-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-03.puml)

### Business Rules

- **UC-CO-03-BR1.** Không dùng kết quả GET cũ làm bằng chứng ghi.
- **UC-CO-03-BR2.** Phòng và người không được xếp trùng lịch.
- **UC-CO-03-BR3.** Thứ tự nhóm trong một Hội đồng phải duy nhất.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Hội đồng Draft và nhóm đủ điều kiện. Thực hiện đủ các bước trong Normal Flow. | Có danh sách nhóm bảo vệ đúng thứ tự. |
| Nhánh A1 | Gỡ nhóm đã có điểm hoặc biên bản bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Dữ liệu phản biện đã đổi buộc kiểm tra lại điều kiện. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-04 — Trình và phê duyệt Hội đồng

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-04 |
| Use Case Name | Trình và phê duyệt Hội đồng |
| Description | Hoàn thành công việc “trình và phê duyệt hội đồng” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu trình và phê duyệt hội đồng. |
| Preconditions | Dự thảo đủ dữ liệu, người duyệt có thẩm quyền. |
| Input | Số quyết định, ngày ký và tham chiếu tệp. |
| Success Postconditions | Hội đồng được phê duyệt với thông tin quyết định. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Khoa kiểm tra và gửi dự thảo. |
| 2 | PĐT mở hồ sơ và rà điều kiện. |
| 3 | Nhập số quyết định, ngày ký và tham chiếu. |
| 4 | Kiểm tra lại nhóm, thành phần, lịch rồi phê duyệt. |

#### Alternative and Exception Flows

- **UC-CO-04-A1.** Thiếu Chủ tịch, Thư ký hoặc nhóm cản phê duyệt.
- **UC-CO-04-A2.** Xung đột xuất hiện sau lúc lập dự thảo vẫn bị chặn.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-04](../2-diagrams/sequence/UC-CO-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-04.puml)

### Activities Flow

![Luồng hoạt động UC-CO-04](../2-diagrams/activity/UC-CO-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-04.puml)

### Business Rules

- **UC-CO-04-BR1.** Số quyết định bắt buộc tối đa 100 ký tự ở giao diện.
- **UC-CO-04-BR2.** Tham chiếu tệp không chứng minh bytes PDF đã được tải lên.
- **UC-CO-04-BR3.** Phê duyệt xét lại dữ liệu tại thời điểm ghi.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Dự thảo đủ dữ liệu, người duyệt có thẩm quyền. Thực hiện đủ các bước trong Normal Flow. | Hội đồng được phê duyệt với thông tin quyết định. |
| Nhánh A1 | Thiếu Chủ tịch, Thư ký hoặc nhóm cản phê duyệt. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Xung đột xuất hiện sau lúc lập dự thảo vẫn bị chặn. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-05 — Tra lịch bảo vệ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-05 |
| Use Case Name | Tra lịch bảo vệ |
| Description | Hoàn thành công việc “tra lịch bảo vệ” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên, GVHD, GVPB, Thành viên Hội đồng, Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu tra lịch bảo vệ. |
| Preconditions | Có quyền xem lịch theo tư cách. |
| Input | Mã nhóm, sinh viên hoặc Hội đồng. |
| Success Postconditions | Người tham gia biết lịch liên quan. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở thông tin lịch từ công việc của mình. |
| 2 | Xác định Hội đồng và phạm vi. |
| 3 | Đọc phòng, ca, nhóm và thành viên. |
| 4 | Đối chiếu lịch trước buổi bảo vệ. |

#### Alternative and Exception Flows

- **UC-CO-05-A1.** Chưa được xếp trả trạng thái chưa có lịch.
- **UC-CO-05-A2.** Không được mở dữ liệu ngoài phạm vi.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-05](../2-diagrams/sequence/UC-CO-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-05.puml)

### Activities Flow

![Luồng hoạt động UC-CO-05](../2-diagrams/activity/UC-CO-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-05.puml)

### Business Rules

- **UC-CO-05-BR1.** Phải phân biệt lịch dự thảo và đã phê duyệt.
- **UC-CO-05-BR2.** Sinh viên tra lịch của nhóm mình.
- **UC-CO-05-BR3.** Thay lịch cần tải lại dữ liệu hiện tại.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền xem lịch theo tư cách. Thực hiện đủ các bước trong Normal Flow. | Người tham gia biết lịch liên quan. |
| Nhánh A1 | Chưa được xếp trả trạng thái chưa có lịch. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Không được mở dữ liệu ngoài phạm vi. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-06 — Chấm bảo vệ theo barem

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-06 |
| Use Case Name | Chấm bảo vệ theo barem |
| Description | Hoàn thành công việc “chấm bảo vệ theo barem” theo điều kiện của hồ sơ. |
| Primary Actor | Thành viên Hội đồng |
| Trigger | Tác nhân mở chức năng và bắt đầu chấm bảo vệ theo barem. |
| Preconditions | Được phân công vào Hội đồng đang đủ điều kiện chấm. |
| Input | Điểm từng tiêu chí cho nhóm hoặc từng sinh viên. |
| Success Postconditions | Có phiếu chấm bảo vệ hợp lệ. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn nhóm trong Hội đồng của mình. |
| 2 | Đọc barem và tư cách chấm. |
| 3 | Nhập đủ điểm tiêu chí theo phạm vi. |
| 4 | Kiểm tra và ghi phiếu cùng thời điểm. |

#### Alternative and Exception Flows

- **UC-CO-06-A1.** Điểm âm hoặc vượt mức tiêu chí bị chặn.
- **UC-CO-06-A2.** Trộn dòng điểm nhóm với dòng cá nhân trong một phiếu bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-06](../2-diagrams/sequence/UC-CO-06.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-06.puml)

### Activities Flow

![Luồng hoạt động UC-CO-06](../2-diagrams/activity/UC-CO-06.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-06.puml)

### Business Rules

- **UC-CO-06-BR1.** GVPB kiêm ủy viên không nhập thêm điểm ủy viên.
- **UC-CO-06-BR2.** Mỗi đối tượng được chấm cần đủ tiêu chí.
- **UC-CO-06-BR3.** Tổng cá nhân được tính trung bình để có điểm phiếu nhóm.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Được phân công vào Hội đồng đang đủ điều kiện chấm. Thực hiện đủ các bước trong Normal Flow. | Có phiếu chấm bảo vệ hợp lệ. |
| Nhánh A1 | Điểm âm hoặc vượt mức tiêu chí bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Trộn dòng điểm nhóm với dòng cá nhân trong một phiếu bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-07 — Ghi biên bản và xử lý sai biệt

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-07 |
| Use Case Name | Ghi biên bản và xử lý sai biệt |
| Description | Hoàn thành công việc “ghi biên bản và xử lý sai biệt” theo điều kiện của hồ sơ. |
| Primary Actor | Thư ký Hội đồng, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu ghi biên bản và xử lý sai biệt. |
| Preconditions | Có quyền ghi biên bản, nhóm đã có dữ liệu chấm. |
| Input | Nội dung kết luận, góp ý, thành phần bị loại và lý do. |
| Success Postconditions | Có biên bản dự thảo và tác động tính điểm rõ ràng. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở không gian biên bản với nguồn điểm. |
| 2 | Xem cảnh báo chênh lệch. |
| 3 | Ghi kết luận công nhận hoặc loại thành phần có lý do. |
| 4 | Lưu nháp và đọc kết quả tính dự kiến. |

#### Alternative and Exception Flows

- **UC-CO-07-A1.** Thiếu nguồn cần thiết chưa đủ điều kiện khóa.
- **UC-CO-07-A2.** Kết luận dựa trên phiên bản cũ cần kiểm tra lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-07](../2-diagrams/sequence/UC-CO-07.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-07.puml)

### Activities Flow

![Luồng hoạt động UC-CO-07](../2-diagrams/activity/UC-CO-07.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-07.puml)

### Business Rules

- **UC-CO-07-BR1.** Sai biệt max trừ min từ hai điểm trở lên, làm tròn hai số rồi so ngưỡng 2.
- **UC-CO-07-BR2.** Cảnh báo không tự loại điểm.
- **UC-CO-07-BR3.** Loại thành phần thì loại cả đóng góp và trọng số.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền ghi biên bản, nhóm đã có dữ liệu chấm. Thực hiện đủ các bước trong Normal Flow. | Có biên bản dự thảo và tác động tính điểm rõ ràng. |
| Nhánh A1 | Thiếu nguồn cần thiết chưa đủ điều kiện khóa. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Kết luận dựa trên phiên bản cũ cần kiểm tra lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-CO-08 — Khóa và mở khóa đặc biệt biên bản

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-CO-08 |
| Use Case Name | Khóa và mở khóa đặc biệt biên bản |
| Description | Hoàn thành công việc “khóa và mở khóa đặc biệt biên bản” theo điều kiện của hồ sơ. |
| Primary Actor | Thư ký Hội đồng, Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu khóa và mở khóa đặc biệt biên bản. |
| Preconditions | Có tư cách khóa hoặc quyền mở đặc biệt, dữ liệu sẵn sàng. |
| Input | Mật khẩu khi khóa, lý do và thông tin mở đặc biệt. |
| Success Postconditions | Biên bản khóa hoặc được mở đặc biệt có căn cứ. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc điều kiện và phiên bản biên bản. |
| 2 | Thư ký hoặc Admin xác thực mật khẩu để khóa. |
| 3 | Ghi trạng thái khóa và nhật ký. |
| 4 | Khi được phép, người có thẩm quyền mở đặc biệt kèm lý do. |

#### Alternative and Exception Flows

- **UC-CO-08-A1.** Người không là Thư ký hoặc Admin không khóa được.
- **UC-CO-08-A2.** Kết quả đã công bố chặn luồng mở khóa này.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-CO-08](../2-diagrams/sequence/UC-CO-08.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-CO-08.puml)

### Activities Flow

![Luồng hoạt động UC-CO-08](../2-diagrams/activity/UC-CO-08.svg)

[Mã PlantUML](../2-diagrams/activity/UC-CO-08.puml)

### Business Rules

- **UC-CO-08-BR1.** Mở đặc biệt cần Admin hoặc Khoa có quyền tương ứng.
- **UC-CO-08-BR2.** Mật khẩu sai không ghi trạng thái khóa.
- **UC-CO-08-BR3.** Điểm phát hành bảo vệ dữ liệu nguồn khỏi sửa theo luồng này.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có tư cách khóa hoặc quyền mở đặc biệt, dữ liệu sẵn sàng. Thực hiện đủ các bước trong Normal Flow. | Biên bản khóa hoặc được mở đặc biệt có căn cứ. |
| Nhánh A1 | Người không là Thư ký hoặc Admin không khóa được. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Kết quả đã công bố chặn luồng mở khóa này. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
