# Đề tài và nhóm

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-TP-01 — Đề xuất và sửa đề tài

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TP-01 |
| Use Case Name | Đề xuất và sửa đề tài |
| Description | Hoàn thành công việc “đề xuất và sửa đề tài” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu đề xuất và sửa đề tài. |
| Preconditions | Có quyền đề xuất trong ngữ cảnh đợt. |
| Input | Tên Việt, tên Anh nếu có, mô tả, chỉ tiêu và đợt. |
| Success Postconditions | Đề tài lưu ở trạng thái thích hợp để gửi xét. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở danh sách đề tài hướng dẫn. |
| 2 | Tạo đề tài hoặc mở bản được phép sửa. |
| 3 | Nhập nội dung và chỉ tiêu. |
| 4 | Kiểm tra rồi lưu bản đề tài. |

#### Alternative and Exception Flows

- **UC-TP-01-A1.** Người ngoài quyền sở hữu không sửa được.
- **UC-TP-01-A2.** Dữ liệu trống hoặc vượt giới hạn được trả để sửa.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TP-01](../2-diagrams/sequence/UC-TP-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TP-01.puml)

### Activities Flow

![Luồng hoạt động UC-TP-01](../2-diagrams/activity/UC-TP-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TP-01.puml)

### Business Rules

- **UC-TP-01-BR1.** Quyền sửa phụ thuộc trạng thái và người phụ trách.
- **UC-TP-01-BR2.** Chỉ tiêu giới hạn việc tiếp nhận sinh viên.
- **UC-TP-01-BR3.** Sửa nội dung chưa thay cho gửi xét.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền đề xuất trong ngữ cảnh đợt. Thực hiện đủ các bước trong Normal Flow. | Đề tài lưu ở trạng thái thích hợp để gửi xét. |
| Nhánh A1 | Người ngoài quyền sở hữu không sửa được. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Dữ liệu trống hoặc vượt giới hạn được trả để sửa. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TP-02 — Gửi và thẩm định đề tài

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TP-02 |
| Use Case Name | Gửi và thẩm định đề tài |
| Description | Hoàn thành công việc “gửi và thẩm định đề tài” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD, Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu gửi và thẩm định đề tài. |
| Preconditions | Đề tài đã soạn hoặc cần chỉnh sửa. |
| Input | Đề tài, quyết định và ghi chú thẩm định. |
| Success Postconditions | Đề tài Approved, NeedRevision hoặc Rejected. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | GVHD gửi đề tài để thẩm định. |
| 2 | Khoa mở hàng đợi Submitted. |
| 3 | Khoa chọn duyệt, yêu cầu sửa hoặc từ chối. |
| 4 | Hệ thống lưu trạng thái và phản hồi. |

#### Alternative and Exception Flows

- **UC-TP-02-A1.** Quyết định cần sửa hoặc từ chối thiếu lý do bị chặn.
- **UC-TP-02-A2.** Duyệt bản không còn Submitted trả xung đột.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TP-02](../2-diagrams/sequence/UC-TP-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TP-02.puml)

### Activities Flow

![Luồng hoạt động UC-TP-02](../2-diagrams/activity/UC-TP-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TP-02.puml)

### Business Rules

- **UC-TP-02-BR1.** Ghi chú tối đa 2.000 ký tự.
- **UC-TP-02-BR2.** Duyệt không ghi chú sẽ xóa lý do cũ.
- **UC-TP-02-BR3.** Đề tài cần sửa có thể được sửa và gửi lại.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đề tài đã soạn hoặc cần chỉnh sửa. Thực hiện đủ các bước trong Normal Flow. | Đề tài Approved, NeedRevision hoặc Rejected. |
| Nhánh A1 | Quyết định cần sửa hoặc từ chối thiếu lý do bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Duyệt bản không còn Submitted trả xung đột. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TP-03 — Công bố và tra danh mục đề tài

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TP-03 |
| Use Case Name | Công bố và tra danh mục đề tài |
| Description | Hoàn thành công việc “công bố và tra danh mục đề tài” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Sinh viên, GVHD, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu công bố và tra danh mục đề tài. |
| Preconditions | Có đề tài Approved để công bố hoặc người đọc có quyền tra cứu. |
| Input | Đợt, tập đề tài, từ khóa và bộ lọc. |
| Success Postconditions | Danh mục Published có thể được dùng đăng ký. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Khoa chọn đề tài đã được duyệt. |
| 2 | Kiểm tra trước khi công bố danh mục. |
| 3 | Sinh viên tìm đề tài và xem chi tiết còn chỗ. |
| 4 | Giảng viên đọc tình trạng nhóm thuộc phạm vi của mình. |

#### Alternative and Exception Flows

- **UC-TP-03-A1.** Đề tài chưa được duyệt không được công bố.
- **UC-TP-03-A2.** Sinh viên không nhận nội dung phản hồi riêng của Khoa.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TP-03](../2-diagrams/sequence/UC-TP-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TP-03.puml)

### Activities Flow

![Luồng hoạt động UC-TP-03](../2-diagrams/activity/UC-TP-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TP-03.puml)

### Business Rules

- **UC-TP-03-BR1.** Duyệt và công bố là hai bước riêng.
- **UC-TP-03-BR2.** Sinh viên chỉ đọc danh mục đã công bố.
- **UC-TP-03-BR3.** Theo dõi nội bộ có phạm vi rộng hơn danh mục sinh viên.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có đề tài Approved để công bố hoặc người đọc có quyền tra cứu. Thực hiện đủ các bước trong Normal Flow. | Danh mục Published có thể được dùng đăng ký. |
| Nhánh A1 | Đề tài chưa được duyệt không được công bố. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Sinh viên không nhận nội dung phản hồi riêng của Khoa. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TP-04 — Đăng ký đề tài và mời thành viên

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TP-04 |
| Use Case Name | Đăng ký đề tài và mời thành viên |
| Description | Hoàn thành công việc “đăng ký đề tài và mời thành viên” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu đăng ký đề tài và mời thành viên. |
| Preconditions | Đợt mở, cửa sổ đăng ký hợp lệ, sinh viên đủ tư cách. |
| Input | Đề tài, xác nhận ý định và mã bạn cùng nhóm nếu có. |
| Success Postconditions | Người gửi có nhóm, người được mời còn chờ xác nhận. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn đề tài còn chỉ tiêu. |
| 2 | Nhập người được mời nếu làm nhóm. |
| 3 | Kiểm tra cả hai sinh viên, chỉ tiêu và đăng ký hiện có. |
| 4 | Lập hoặc ghép nhóm, xác nhận người gửi và tạo lời mời. |

#### Alternative and Exception Flows

- **UC-TP-04-A1.** Tự mời mình hoặc mời người đã có nhóm bị chặn.
- **UC-TP-04-A2.** Hai lượt tranh chỗ cuối được xử lý nhất quán.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TP-04](../2-diagrams/sequence/UC-TP-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TP-04.puml)

### Activities Flow

![Luồng hoạt động UC-TP-04](../2-diagrams/activity/UC-TP-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TP-04.puml)

### Business Rules

- **UC-TP-04-BR1.** Một sinh viên có tối đa một tư cách nhóm trong cùng đợt.
- **UC-TP-04-BR2.** Nhóm tối đa hai sinh viên theo mô hình hiện hành.
- **UC-TP-04-BR3.** Lời mời được ghi cùng giao dịch để gửi sau.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đợt mở, cửa sổ đăng ký hợp lệ, sinh viên đủ tư cách. Thực hiện đủ các bước trong Normal Flow. | Người gửi có nhóm, người được mời còn chờ xác nhận. |
| Nhánh A1 | Tự mời mình hoặc mời người đã có nhóm bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Hai lượt tranh chỗ cuối được xử lý nhất quán. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TP-05 — Xác nhận lời mời nhóm

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TP-05 |
| Use Case Name | Xác nhận lời mời nhóm |
| Description | Hoàn thành công việc “xác nhận lời mời nhóm” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu xác nhận lời mời nhóm. |
| Preconditions | Được mời vào nhóm và có thông tin xác nhận hợp lệ. |
| Input | Token lời mời và tài khoản người được mời. |
| Success Postconditions | Thành viên được xác nhận và có thể nộp hồ sơ theo điều kiện nhóm. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở lời mời đã nhận. |
| 2 | Đăng nhập đúng tài khoản nếu được yêu cầu. |
| 3 | Xác minh người nhận, hạn và trạng thái thành viên. |
| 4 | Ghi Confirmed và hiển thị tư cách nhóm. |

#### Alternative and Exception Flows

- **UC-TP-05-A1.** Token không thuộc người dùng bị chặn.
- **UC-TP-05-A2.** Lời mời hết hạn hoặc sai bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TP-05](../2-diagrams/sequence/UC-TP-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TP-05.puml)

### Activities Flow

![Luồng hoạt động UC-TP-05](../2-diagrams/activity/UC-TP-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TP-05.puml)

### Business Rules

- **UC-TP-05-BR1.** Tư cách Pending chưa đủ để nộp.
- **UC-TP-05-BR2.** Thời hạn mời tính từ lúc gửi email thành công.
- **UC-TP-05-BR3.** Xác nhận gắn đúng sinh viên và đợt.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Được mời vào nhóm và có thông tin xác nhận hợp lệ. Thực hiện đủ các bước trong Normal Flow. | Thành viên được xác nhận và có thể nộp hồ sơ theo điều kiện nhóm. |
| Nhánh A1 | Token không thuộc người dùng bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Lời mời hết hạn hoặc sai bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TP-06 — Xếp sinh viên trực tiếp và theo dõi nhóm

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TP-06 |
| Use Case Name | Xếp sinh viên trực tiếp và theo dõi nhóm |
| Description | Hoàn thành công việc “xếp sinh viên trực tiếp và theo dõi nhóm” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu xếp sinh viên trực tiếp và theo dõi nhóm. |
| Preconditions | GVHD được giao hoặc Admin, trong giai đoạn cho phép. |
| Input | Đề tài, mã sinh viên và ngữ cảnh đợt. |
| Success Postconditions | Nhóm và tư cách thành viên được ghi theo luồng xếp. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tra cứu sinh viên phù hợp. |
| 2 | Kiểm tra tư cách, chỉ tiêu và phân công. |
| 3 | Xếp trực tiếp vào đề tài theo luồng được cho phép. |
| 4 | Đọc danh sách nhóm và hồ sơ của nhóm. |

#### Alternative and Exception Flows

- **UC-TP-06-A1.** Giảng viên không được giao không tự xếp vào đề tài người khác.
- **UC-TP-06-A2.** Sinh viên bị chặn hoặc đã có nhóm cùng đợt bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TP-06](../2-diagrams/sequence/UC-TP-06.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TP-06.puml)

### Activities Flow

![Luồng hoạt động UC-TP-06](../2-diagrams/activity/UC-TP-06.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TP-06.puml)

### Business Rules

- **UC-TP-06-BR1.** Tra cứu mã sinh viên có kiểm tra quyền.
- **UC-TP-06-BR2.** Điều kiện xếp trực tiếp khác thao tác đăng ký của sinh viên.
- **UC-TP-06-BR3.** Đọc chi tiết nhóm tiếp tục xét phạm vi phân công.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | GVHD được giao hoặc Admin, trong giai đoạn cho phép. Thực hiện đủ các bước trong Normal Flow. | Nhóm và tư cách thành viên được ghi theo luồng xếp. |
| Nhánh A1 | Giảng viên không được giao không tự xếp vào đề tài người khác. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Sinh viên bị chặn hoặc đã có nhóm cùng đợt bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
