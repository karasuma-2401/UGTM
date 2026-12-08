# Cuối kỳ, phản biện và tương đồng

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-FN-01 — Nộp báo cáo cuối kỳ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-01 |
| Use Case Name | Nộp báo cáo cuối kỳ |
| Description | Hoàn thành công việc “nộp báo cáo cuối kỳ” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu nộp báo cáo cuối kỳ. |
| Preconditions | Nhóm đủ điều kiện giữa kỳ, Confirmed, đợt mở và còn cửa sổ. |
| Input | Tệp báo cáo, liên kết, ảnh và nội dung kèm theo. |
| Success Postconditions | Có phiên bản báo cáo cuối kỳ và biên nhận. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc điều kiện nộp của nhóm. |
| 2 | Chọn bản báo cáo và minh chứng. |
| 3 | Kiểm tra lịch, quyền, tệp và trạng thái chấm. |
| 4 | Lưu phiên bản cuối kỳ và tạo lượt quét theo cấu hình. |

#### Alternative and Exception Flows

- **UC-FN-01-A1.** Nhóm chỉ InProgress nhưng chưa đạt giữa kỳ bị chặn.
- **UC-FN-01-A2.** Bản đang chấm bị khóa thay trực tiếp.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-01](../2-diagrams/sequence/UC-FN-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-01.puml)

### Activities Flow

![Luồng hoạt động UC-FN-01](../2-diagrams/activity/UC-FN-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-01.puml)

### Business Rules

- **UC-FN-01-BR1.** Theo dõi quét gắn với phiên bản nộp.
- **UC-FN-01-BR2.** Tệp tối đa 20 MiB qua bộ kiểm tra nội dung.
- **UC-FN-01-BR3.** Lưu tệp thành công chưa cấp quyền bảo vệ.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Nhóm đủ điều kiện giữa kỳ, Confirmed, đợt mở và còn cửa sổ. Thực hiện đủ các bước trong Normal Flow. | Có phiên bản báo cáo cuối kỳ và biên nhận. |
| Nhánh A1 | Nhóm chỉ InProgress nhưng chưa đạt giữa kỳ bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Bản đang chấm bị khóa thay trực tiếp. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-02 — GVHD đánh giá và bàn giao phản biện

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-02 |
| Use Case Name | GVHD đánh giá và bàn giao phản biện |
| Description | Hoàn thành công việc “gvhd đánh giá và bàn giao phản biện” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD |
| Trigger | Tác nhân mở chức năng và bắt đầu gvhd đánh giá và bàn giao phản biện. |
| Preconditions | Đúng GVHD và có bản cuối kỳ đủ điều kiện bắt đầu chấm. |
| Input | Báo cáo, điểm tiêu chí, nhận xét và quyết định. |
| Success Postconditions | Có phiếu GVHD và quyết định trên đúng bản. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Bắt đầu đánh giá để khóa bản hiện tại. |
| 2 | Đọc bản báo cáo và barem. |
| 3 | Lưu phiếu hướng dẫn với điểm theo tiêu chí. |
| 4 | Ra quyết định đồng ý hoặc chưa đồng ý chuyển phản biện. |

#### Alternative and Exception Flows

- **UC-FN-02-A1.** Sai phân công không mở được phiếu riêng.
- **UC-FN-02-A2.** Thiếu phiếu hoặc nguồn không khớp cản bàn giao.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-02](../2-diagrams/sequence/UC-FN-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-02.puml)

### Activities Flow

![Luồng hoạt động UC-FN-02](../2-diagrams/activity/UC-FN-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-02.puml)

### Business Rules

- **UC-FN-02-BR1.** Bản dùng để chấm phải được xác định rõ.
- **UC-FN-02-BR2.** Điểm trong giới hạn từng tiêu chí.
- **UC-FN-02-BR3.** Góp ý cho sinh viên có phạm vi khác điểm riêng tư.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đúng GVHD và có bản cuối kỳ đủ điều kiện bắt đầu chấm. Thực hiện đủ các bước trong Normal Flow. | Có phiếu GVHD và quyết định trên đúng bản. |
| Nhánh A1 | Sai phân công không mở được phiếu riêng. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Thiếu phiếu hoặc nguồn không khớp cản bàn giao. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-03 — Phân công và thay GVPB

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-03 |
| Use Case Name | Phân công và thay GVPB |
| Description | Hoàn thành công việc “phân công và thay gvpb” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu phân công và thay gvpb. |
| Preconditions | Nhóm đủ điều kiện bàn giao, có quyền phân công. |
| Input | Nhóm, GVPB và phiên bản căn cứ. |
| Success Postconditions | Có người phản biện đang chịu trách nhiệm. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc nhóm sẵn sàng và ứng viên. |
| 2 | Chọn giảng viên phản biện. |
| 3 | Kiểm tra xung đột và hồ sơ GVHD căn cứ. |
| 4 | Lưu phân công đang hoạt động. |

#### Alternative and Exception Flows

- **UC-FN-03-A1.** Nhóm đã có phân công hoạt động cần xử lý trước.
- **UC-FN-03-A2.** Phân công đã có phiếu đánh giá cản hủy.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-03](../2-diagrams/sequence/UC-FN-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-03.puml)

### Activities Flow

![Luồng hoạt động UC-FN-03](../2-diagrams/activity/UC-FN-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-03.puml)

### Business Rules

- **UC-FN-03-BR1.** Phân công liên kết đúng phiên bản báo cáo.
- **UC-FN-03-BR2.** Hủy mềm cần lý do và không xóa lịch sử.
- **UC-FN-03-BR3.** Thay người phải bảo toàn các phiếu đã tồn tại.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Nhóm đủ điều kiện bàn giao, có quyền phân công. Thực hiện đủ các bước trong Normal Flow. | Có người phản biện đang chịu trách nhiệm. |
| Nhánh A1 | Nhóm đã có phân công hoạt động cần xử lý trước. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Phân công đã có phiếu đánh giá cản hủy. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-04 — Soạn và chốt phiếu phản biện

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-04 |
| Use Case Name | Soạn và chốt phiếu phản biện |
| Description | Hoàn thành công việc “soạn và chốt phiếu phản biện” theo điều kiện của hồ sơ. |
| Primary Actor | GVPB |
| Trigger | Tác nhân mở chức năng và bắt đầu soạn và chốt phiếu phản biện. |
| Preconditions | Được giao phản biện đúng báo cáo. |
| Input | Chi tiết barem, nhận xét, quyết định và thao tác nháp hoặc chốt. |
| Success Postconditions | Có phiếu nháp hoặc đánh giá cuối được khóa. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc phân công và bản được bàn giao. |
| 2 | Soạn điểm và nhận xét. |
| 3 | Lưu nháp để tiếp tục hoặc gửi chốt. |
| 4 | Kiểm tra điều kiện và khóa phiếu đã chốt. |

#### Alternative and Exception Flows

- **UC-FN-04-A1.** Nháp thiếu nội dung chưa được xem là quyết định cuối.
- **UC-FN-04-A2.** Phiếu chốt thiếu dữ liệu bắt buộc bị chặn.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-04](../2-diagrams/sequence/UC-FN-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-04.puml)

### Activities Flow

![Luồng hoạt động UC-FN-04](../2-diagrams/activity/UC-FN-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-04.puml)

### Business Rules

- **UC-FN-04-BR1.** Chỉ GVPB theo phân công được nhập phiếu riêng.
- **UC-FN-04-BR2.** Điểm từng tiêu chí không vượt mức tối đa.
- **UC-FN-04-BR3.** Chốt xác lập quyết định dùng để xét bảo vệ.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Được giao phản biện đúng báo cáo. Thực hiện đủ các bước trong Normal Flow. | Có phiếu nháp hoặc đánh giá cuối được khóa. |
| Nhánh A1 | Nháp thiếu nội dung chưa được xem là quyết định cuối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Phiếu chốt thiếu dữ liệu bắt buộc bị chặn. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-05 — Xét điều kiện bảo vệ và đọc góp ý

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-05 |
| Use Case Name | Xét điều kiện bảo vệ và đọc góp ý |
| Description | Hoàn thành công việc “xét điều kiện bảo vệ và đọc góp ý” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Sinh viên, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu xét điều kiện bảo vệ và đọc góp ý. |
| Preconditions | Có nhóm, phiếu phản biện và cấu hình áp dụng. |
| Input | Mã nhóm và tư cách người đọc. |
| Success Postconditions | Biết điều kiện bảo vệ và nội dung được chia sẻ. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc phiên bản nguồn và cấu hình hiệu lực. |
| 2 | Xác định ngưỡng phản biện theo phạm vi áp dụng. |
| 3 | Trả điều kiện đủ hoặc thiếu cho người phụ trách. |
| 4 | Sinh viên đọc phần góp ý đã được phép chia sẻ. |

#### Alternative and Exception Flows

- **UC-FN-05-A1.** Thiếu ngưỡng trả thiếu cấu hình.
- **UC-FN-05-A2.** Nhiều ngưỡng mâu thuẫn trả cấu hình không rõ ràng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-05](../2-diagrams/sequence/UC-FN-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-05.puml)

### Activities Flow

![Luồng hoạt động UC-FN-05](../2-diagrams/activity/UC-FN-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-05.puml)

### Business Rules

- **UC-FN-05-BR1.** Không tự mặc định ngưỡng 5.
- **UC-FN-05-BR2.** Đủ điều kiện đọc không thay cho kiểm tra lúc xếp lịch.
- **UC-FN-05-BR3.** Sinh viên không nhận toàn bộ phiếu riêng của giảng viên.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có nhóm, phiếu phản biện và cấu hình áp dụng. Thực hiện đủ các bước trong Normal Flow. | Biết điều kiện bảo vệ và nội dung được chia sẻ. |
| Nhánh A1 | Thiếu ngưỡng trả thiếu cấu hình. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Nhiều ngưỡng mâu thuẫn trả cấu hình không rõ ràng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-06 — Nộp bản sửa sau phản biện

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-06 |
| Use Case Name | Nộp bản sửa sau phản biện |
| Description | Hoàn thành công việc “nộp bản sửa sau phản biện” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu nộp bản sửa sau phản biện. |
| Preconditions | Confirmed, đạt điều kiện bản sửa, đúng đợt và cửa sổ. |
| Input | Tệp sửa và minh chứng. |
| Success Postconditions | Có bản sửa phân biệt với bản gốc dùng phản biện. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc góp ý được chia sẻ. |
| 2 | Kiểm tra quyền nộp bản sửa. |
| 3 | Gửi tệp cập nhật theo loại Revised. |
| 4 | Lưu lịch sử bản sửa để Hội đồng đọc theo quyền. |

#### Alternative and Exception Flows

- **UC-FN-06-A1.** Bản sửa ngoài hạn hoặc sai trạng thái bị chặn.
- **UC-FN-06-A2.** Thiếu điều kiện phản biện không tự được phép nộp.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-06](../2-diagrams/sequence/UC-FN-06.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-06.puml)

### Activities Flow

![Luồng hoạt động UC-FN-06](../2-diagrams/activity/UC-FN-06.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-06.puml)

### Business Rules

- **UC-FN-06-BR1.** Bản sửa và bản phản biện có loại hồ sơ riêng.
- **UC-FN-06-BR2.** Không cấp quyền bảo vệ chỉ vì đã nộp sửa.
- **UC-FN-06-BR3.** Lịch sử và phiên bản tiếp tục được giữ.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Confirmed, đạt điều kiện bản sửa, đúng đợt và cửa sổ. Thực hiện đủ các bước trong Normal Flow. | Có bản sửa phân biệt với bản gốc dùng phản biện. |
| Nhánh A1 | Bản sửa ngoài hạn hoặc sai trạng thái bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Thiếu điều kiện phản biện không tự được phép nộp. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-07 — Đọc báo cáo tương đồng

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-07 |
| Use Case Name | Đọc báo cáo tương đồng |
| Description | Hoàn thành công việc “đọc báo cáo tương đồng” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD, GVPB, Thành viên Hội đồng, Văn phòng Khoa, Sinh viên, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu đọc báo cáo tương đồng. |
| Preconditions | Có quyền đọc đúng nhóm, loại báo cáo và phân công. |
| Input | Báo cáo và phiên bản cần tra. |
| Success Postconditions | Có thông tin quét đúng phạm vi người đọc. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở báo cáo hoặc biên nhận tương đồng. |
| 2 | Xác định người đọc và phiên bản quét. |
| 3 | Đồng bộ trạng thái tác vụ khi cần. |
| 4 | Trả trạng thái, bằng chứng hoặc biên nhận theo tư cách. |

#### Alternative and Exception Flows

- **UC-FN-07-A1.** Người ngoài nhóm và phân công bị chặn.
- **UC-FN-07-A2.** Tác vụ chưa xong chỉ trả trạng thái tương ứng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-07](../2-diagrams/sequence/UC-FN-07.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-07.puml)

### Activities Flow

![Luồng hoạt động UC-FN-07](../2-diagrams/activity/UC-FN-07.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-07.puml)

### Business Rules

- **UC-FN-07-BR1.** Sinh viên chỉ mang vai trò sinh viên nhận biên nhận.
- **UC-FN-07-BR2.** Thành viên Hội đồng cần phân công và báo cáo UnderEvaluation.
- **UC-FN-07-BR3.** Phần trăm tương đồng chưa phải kết luận học thuật.
- **UC-FN-07-BR4.** GVHD mở từ **Tiến độ sinh viên → chọn nhóm → Báo cáo cuối kỳ → Kiểm tra tương đồng**. Liên kết tại **Đề tài hướng dẫn** là lối truy cập phụ tới cùng dữ liệu.
- **UC-FN-07-BR5.** GVPB mở từ **Chấm điểm khóa luận → Phản biện → chọn phiếu → Kiểm tra tương đồng**. Quyền đọc giới hạn ở đúng tệp và phiên bản được phân công còn hiệu lực; không cấp quyền đọc toàn bộ lịch sử nộp bài của nhóm.
- **UC-FN-07-BR6.** Menu **Tương đồng Hội đồng** chỉ hiển thị phạm vi hội đồng, không gộp các nhóm mà tài khoản đang hướng dẫn hoặc phản biện. Sinh viên xem biên nhận tại **Báo cáo và tiến độ → Cuối kỳ**.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền đọc đúng nhóm, loại báo cáo và phân công. Thực hiện đủ các bước trong Normal Flow. | Có thông tin quét đúng phạm vi người đọc. |
| Nhánh A1 | Người ngoài nhóm và phân công bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Tác vụ chưa xong chỉ trả trạng thái tương ứng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-FN-08 — Yêu cầu quét lại và khôi phục tác vụ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-FN-08 |
| Use Case Name | Yêu cầu quét lại và khôi phục tác vụ |
| Description | Hoàn thành công việc “yêu cầu quét lại và khôi phục tác vụ” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD, Quản trị viên, Văn phòng Khoa |
| Trigger | Tác nhân mở chức năng và bắt đầu yêu cầu quét lại và khôi phục tác vụ. |
| Preconditions | Có quyền quét lại hoặc phục hồi tương ứng. |
| Input | Báo cáo, tác vụ, phiên bản và giới hạn lô. |
| Success Postconditions | Có yêu cầu xử lý lại có thể theo dõi. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Xác định lượt quét đang lỗi hoặc chờ. |
| 2 | Kiểm tra quyền GVHD hoặc Admin cho quét lại. |
| 3 | Gửi lại tác vụ hợp lệ hoặc khôi phục lô theo quyền. |
| 4 | Theo dõi mã tác vụ và trạng thái mới. |

#### Alternative and Exception Flows

- **UC-FN-08-A1.** Thiếu GPU có thể tiếp tục chờ tài nguyên.
- **UC-FN-08-A2.** Quyền phục hồi lô không tự cho phép mọi cá nhân quét lại mọi nhóm.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-FN-08](../2-diagrams/sequence/UC-FN-08.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-FN-08.puml)

### Activities Flow

![Luồng hoạt động UC-FN-08](../2-diagrams/activity/UC-FN-08.svg)

[Mã PlantUML](../2-diagrams/activity/UC-FN-08.puml)

### Business Rules

- **UC-FN-08-BR1.** Giữ quan hệ tác vụ với đúng bản báo cáo.
- **UC-FN-08-BR2.** Tiếp nhận yêu cầu khác với hoàn tất xử lý.
- **UC-FN-08-BR3.** Các lần thử có giới hạn và trạng thái lỗi riêng.
- **UC-FN-08-BR4.** Quét lại từng phiên bản chỉ dành cho GVHD được phân công hoặc Admin. GVPB và thành viên Hội đồng không tự có quyền quét lại; Khoa có quyền phục hồi lô riêng theo cấu hình phân quyền.
- **UC-FN-08-BR5.** **Làm mới** chỉ đọc trạng thái. **Yêu cầu quét lại** chạy lại cùng tệp và phiên bản, không tạo phiên bản nộp mới; không gửi thêm khi lượt quét đang xử lý hoặc đang chờ tài nguyên theo lịch.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền quét lại hoặc phục hồi tương ứng. Thực hiện đủ các bước trong Normal Flow. | Có yêu cầu xử lý lại có thể theo dõi. |
| Nhánh A1 | Thiếu GPU có thể tiếp tục chờ tài nguyên. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Quyền phục hồi lô không tự cho phép mọi cá nhân quét lại mọi nhóm. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
