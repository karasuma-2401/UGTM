# Tài khoản và phân quyền

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-ID-01 — Đăng nhập

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-01 |
| Use Case Name | Đăng nhập |
| Description | Hoàn thành công việc “đăng nhập” theo điều kiện của hồ sơ. |
| Primary Actor | Người chưa đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu đăng nhập. |
| Preconditions | Tài khoản đã kích hoạt và đang hoạt động. |
| Input | Email hoặc mã người dùng và mật khẩu. |
| Success Postconditions | Có phiên hợp lệ gắn với người dùng. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở trang và nhập thông tin. |
| 2 | Kiểm tra mật khẩu, trạng thái và số lần thử. |
| 3 | Tạo phiên, access token và refresh cookie. |
| 4 | Nạp hồ sơ, chuyển đến trang tổng quan. |

#### Alternative and Exception Flows

- **UC-ID-01-A1.** Sai thông tin hoặc tài khoản chưa hoạt động trả lỗi đăng nhập.
- **UC-ID-01-A2.** Tài khoản khóa tạm thời cần chờ theo chính sách.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-01](../2-diagrams/sequence/UC-ID-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-01.puml)

### Activities Flow

![Luồng hoạt động UC-ID-01](../2-diagrams/activity/UC-ID-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-01.puml)

### Business Rules

- **UC-ID-01-BR1.** Đối chiếu mật khẩu bằng bản băm.
- **UC-ID-01-BR2.** Phản hồi công khai hạn chế dò trạng thái tài khoản.
- **UC-ID-01-BR3.** Quyền tiếp tục được xét trên từng hồ sơ.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Tài khoản đã kích hoạt và đang hoạt động. Thực hiện đủ các bước trong Normal Flow. | Có phiên hợp lệ gắn với người dùng. |
| Nhánh A1 | Sai thông tin hoặc tài khoản chưa hoạt động trả lỗi đăng nhập. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Tài khoản khóa tạm thời cần chờ theo chính sách. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-02 — Kích hoạt tài khoản

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-02 |
| Use Case Name | Kích hoạt tài khoản |
| Description | Hoàn thành công việc “kích hoạt tài khoản” theo điều kiện của hồ sơ. |
| Primary Actor | Người chưa đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu kích hoạt tài khoản. |
| Preconditions | Đã được cấp tài khoản chờ kích hoạt. |
| Input | Email, token và mật khẩu đầu tiên. |
| Success Postconditions | Có thể đăng nhập bằng mật khẩu vừa đặt. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Yêu cầu gửi thư kích hoạt. |
| 2 | Tạo yêu cầu có thời hạn và xếp thư vào hàng đợi. |
| 3 | Mở liên kết, xác minh và chọn mật khẩu. |
| 4 | Tiêu thụ token và chuyển tài khoản sang hoạt động. |

#### Alternative and Exception Flows

- **UC-ID-02-A1.** Token sai hoặc hết hạn bị từ chối.
- **UC-ID-02-A2.** Tài khoản đã hoạt động không kích hoạt lần nữa.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-02](../2-diagrams/sequence/UC-ID-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-02.puml)

### Activities Flow

![Luồng hoạt động UC-ID-02](../2-diagrams/activity/UC-ID-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-02.puml)

### Business Rules

- **UC-ID-02-BR1.** Token chỉ dùng một lần.
- **UC-ID-02-BR2.** Mật khẩu đạt chính sách.
- **UC-ID-02-BR3.** Sau kích hoạt người dùng thực hiện đăng nhập.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đã được cấp tài khoản chờ kích hoạt. Thực hiện đủ các bước trong Normal Flow. | Có thể đăng nhập bằng mật khẩu vừa đặt. |
| Nhánh A1 | Token sai hoặc hết hạn bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Tài khoản đã hoạt động không kích hoạt lần nữa. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-03 — Khôi phục mật khẩu

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-03 |
| Use Case Name | Khôi phục mật khẩu |
| Description | Hoàn thành công việc “khôi phục mật khẩu” theo điều kiện của hồ sơ. |
| Primary Actor | Người chưa đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu khôi phục mật khẩu. |
| Preconditions | Có tài khoản hoạt động và truy cập được email. |
| Input | Email, OTP, quyền đặt lại và mật khẩu mới. |
| Success Postconditions | Mật khẩu mới có hiệu lực. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Gửi yêu cầu phục hồi. |
| 2 | Tạo OTP sáu chữ số và xếp email vào hàng đợi. |
| 3 | Xác minh OTP để cấp quyền đặt lại. |
| 4 | Đổi mật khẩu bằng quyền hợp lệ và thu hồi phiên cũ. |

#### Alternative and Exception Flows

- **UC-ID-03-A1.** Email không tồn tại vẫn nhận phản hồi tiếp nhận.
- **UC-ID-03-A2.** OTP hết hạn hoặc hết lượt thử bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-03](../2-diagrams/sequence/UC-ID-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-03.puml)

### Activities Flow

![Luồng hoạt động UC-ID-03](../2-diagrams/activity/UC-ID-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-03.puml)

### Business Rules

- **UC-ID-03-BR1.** Yêu cầu mới vô hiệu OTP cũ còn mở.
- **UC-ID-03-BR2.** Quyền đặt lại dùng một lần.
- **UC-ID-03-BR3.** Đổi mật khẩu và thu hồi phiên trong cùng giao dịch.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có tài khoản hoạt động và truy cập được email. Thực hiện đủ các bước trong Normal Flow. | Mật khẩu mới có hiệu lực. |
| Nhánh A1 | Email không tồn tại vẫn nhận phản hồi tiếp nhận. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | OTP hết hạn hoặc hết lượt thử bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-04 — Đăng xuất và quản lý phiên

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-04 |
| Use Case Name | Đăng xuất và quản lý phiên |
| Description | Hoàn thành công việc “đăng xuất và quản lý phiên” theo điều kiện của hồ sơ. |
| Primary Actor | Người dùng đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu đăng xuất và quản lý phiên. |
| Preconditions | Đã đăng nhập hoặc còn refresh cookie hợp lệ. |
| Input | Phiên hiện tại hoặc mã phiên muốn thu hồi. |
| Success Postconditions | Phiên bị thu hồi không được tiếp tục làm mới. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở danh sách phiên cá nhân. |
| 2 | Đọc trạng thái các phiên. |
| 3 | Chọn thu hồi một, toàn bộ hoặc đăng xuất. |
| 4 | Thu hồi phiên và cập nhật trạng thái giao diện. |

#### Alternative and Exception Flows

- **UC-ID-04-A1.** Không được thu hồi phiên người khác qua đường cá nhân.
- **UC-ID-04-A2.** Gửi lại thao tác cần phản ánh phiên đã bị thu hồi.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-04](../2-diagrams/sequence/UC-ID-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-04.puml)

### Activities Flow

![Luồng hoạt động UC-ID-04](../2-diagrams/activity/UC-ID-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-04.puml)

### Business Rules

- **UC-ID-04-BR1.** Refresh token được xoay khi sử dụng.
- **UC-ID-04-BR2.** Tái sử dụng token cũ được xét theo cơ chế bảo vệ phiên.
- **UC-ID-04-BR3.** Quản trị phiên người khác cần quyền riêng.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đã đăng nhập hoặc còn refresh cookie hợp lệ. Thực hiện đủ các bước trong Normal Flow. | Phiên bị thu hồi không được tiếp tục làm mới. |
| Nhánh A1 | Không được thu hồi phiên người khác qua đường cá nhân. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Gửi lại thao tác cần phản ánh phiên đã bị thu hồi. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-05 — Cập nhật hồ sơ và đổi mật khẩu

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-05 |
| Use Case Name | Cập nhật hồ sơ và đổi mật khẩu |
| Description | Hoàn thành công việc “cập nhật hồ sơ và đổi mật khẩu” theo điều kiện của hồ sơ. |
| Primary Actor | Người dùng đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu cập nhật hồ sơ và đổi mật khẩu. |
| Preconditions | Phiên hợp lệ. |
| Input | Trường hồ sơ cho phép sửa hoặc mật khẩu hiện tại và mới. |
| Success Postconditions | Thông tin mới được ghi vào tài khoản. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc hồ sơ hiện tại. |
| 2 | Sửa thông tin hoặc chọn đổi mật khẩu. |
| 3 | Xác minh dữ liệu và mật khẩu hiện tại. |
| 4 | Lưu thay đổi và tải lại thông tin. |

#### Alternative and Exception Flows

- **UC-ID-05-A1.** Mật khẩu hiện tại sai làm yêu cầu bị từ chối.
- **UC-ID-05-A2.** Trường sai định dạng cần sửa trước khi lưu.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-05](../2-diagrams/sequence/UC-ID-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-05.puml)

### Activities Flow

![Luồng hoạt động UC-ID-05](../2-diagrams/activity/UC-ID-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-05.puml)

### Business Rules

- **UC-ID-05-BR1.** Mật khẩu mới đạt chính sách.
- **UC-ID-05-BR2.** Trang cá nhân chỉ sửa trường cho phép.
- **UC-ID-05-BR3.** Hoạt động và phiên cá nhân giới hạn theo tài khoản.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Phiên hợp lệ. Thực hiện đủ các bước trong Normal Flow. | Thông tin mới được ghi vào tài khoản. |
| Nhánh A1 | Mật khẩu hiện tại sai làm yêu cầu bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Trường sai định dạng cần sửa trước khi lưu. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-06 — Quản trị danh sách tài khoản

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-06 |
| Use Case Name | Quản trị danh sách tài khoản |
| Description | Hoàn thành công việc “quản trị danh sách tài khoản” theo điều kiện của hồ sơ. |
| Primary Actor | Quản trị viên, Phòng Đào tạo, Văn phòng Khoa |
| Trigger | Tác nhân mở chức năng và bắt đầu quản trị danh sách tài khoản. |
| Preconditions | Có quyền đọc hoặc quản lý tương ứng. |
| Input | Bộ lọc, hồ sơ, vai trò và trạng thái tài khoản. |
| Success Postconditions | Hồ sơ phản ánh thay đổi hợp lệ. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tìm sinh viên hoặc nhân sự. |
| 2 | Đọc danh sách phân trang. |
| 3 | Người có quyền tạo, sửa hoặc đổi trạng thái. |
| 4 | Kiểm tra bảo vệ Admin, ghi dữ liệu và nhật ký. |

#### Alternative and Exception Flows

- **UC-ID-06-A1.** Người có quyền đọc chưa đủ quyền sửa.
- **UC-ID-06-A2.** Thao tác làm mất toàn bộ Admin hoạt động bị chặn.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-06](../2-diagrams/sequence/UC-ID-06.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-06.puml)

### Activities Flow

![Luồng hoạt động UC-ID-06](../2-diagrams/activity/UC-ID-06.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-06.puml)

### Business Rules

- **UC-ID-06-BR1.** Quyền đọc, quản lý và nhập là riêng biệt.
- **UC-ID-06-BR2.** Mã và email phải vượt kiểm tra trùng.
- **UC-ID-06-BR3.** Thay đổi bảo mật ảnh hưởng tính hợp lệ của phiên.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền đọc hoặc quản lý tương ứng. Thực hiện đủ các bước trong Normal Flow. | Hồ sơ phản ánh thay đổi hợp lệ. |
| Nhánh A1 | Người có quyền đọc chưa đủ quyền sửa. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Thao tác làm mất toàn bộ Admin hoạt động bị chặn. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-07 — Nhập danh sách tài khoản XLSX

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-07 |
| Use Case Name | Nhập danh sách tài khoản XLSX |
| Description | Hoàn thành công việc “nhập danh sách tài khoản xlsx” theo điều kiện của hồ sơ. |
| Primary Actor | Quản trị viên, Phòng Đào tạo |
| Trigger | Tác nhân mở chức năng và bắt đầu nhập danh sách tài khoản xlsx. |
| Preconditions | Có quyền nhập người dùng. |
| Input | Tệp XLSX và loại Student hoặc Lecturer. |
| Success Postconditions | Tài khoản mới ở trạng thái chờ kích hoạt. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tải mẫu đúng loại tài khoản. |
| 2 | Chọn tệp và xem trước các dòng. |
| 3 | Máy chủ chuẩn hóa, kiểm tra toàn tệp và dữ liệu hiện có. |
| 4 | Tạo toàn bộ tài khoản hợp lệ rồi trả số lượng. |

#### Alternative and Exception Flows

- **UC-ID-07-A1.** Tệp trên 5.000 dòng bị từ chối.
- **UC-ID-07-A2.** Một dòng sai hoặc trùng khiến cả lượt tạo bằng 0.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-07](../2-diagrams/sequence/UC-ID-07.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-07.puml)

### Activities Flow

![Luồng hoạt động UC-ID-07](../2-diagrams/activity/UC-ID-07.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-07.puml)

### Business Rules

- **UC-ID-07-BR1.** Mỗi lượt có một loại tài khoản.
- **UC-ID-07-BR2.** Import không tự gửi email kích hoạt.
- **UC-ID-07-BR3.** Chọn đợt trên roster không tự tạo tư cách thành viên nhóm.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền nhập người dùng. Thực hiện đủ các bước trong Normal Flow. | Tài khoản mới ở trạng thái chờ kích hoạt. |
| Nhánh A1 | Tệp trên 5.000 dòng bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Một dòng sai hoặc trùng khiến cả lượt tạo bằng 0. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-08 — Quản lý vai trò và quyền

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-08 |
| Use Case Name | Quản lý vai trò và quyền |
| Description | Hoàn thành công việc “quản lý vai trò và quyền” theo điều kiện của hồ sơ. |
| Primary Actor | Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu quản lý vai trò và quyền. |
| Preconditions | Có quyền quản lý vai trò và đọc danh mục quyền. |
| Input | Tên vai trò, mô tả, tập quyền và trạng thái hiển thị. |
| Success Postconditions | Vai trò có tập quyền mới. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc quyền theo module. |
| 2 | Tạo vai trò tùy chỉnh hoặc chọn vai trò hiện hữu. |
| 3 | Thay tập quyền hoặc trạng thái hiển thị. |
| 4 | Kiểm tra điều kiện và cập nhật dấu bảo mật khi tập quyền đổi. |

#### Alternative and Exception Flows

- **UC-ID-08-A1.** Vai trò hệ thống hoặc còn người dùng bị chặn ẩn.
- **UC-ID-08-A2.** Loại toàn bộ quyền Admin bị chặn.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-08](../2-diagrams/sequence/UC-ID-08.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-08.puml)

### Activities Flow

![Luồng hoạt động UC-ID-08](../2-diagrams/activity/UC-ID-08.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-08.puml)

### Business Rules

- **UC-ID-08-BR1.** Phân công GVHD và GVPB được xét theo nhóm.
- **UC-ID-08-BR2.** Vai trò ẩn có bộ lọc riêng.
- **UC-ID-08-BR3.** Tập quyền thực sự đổi mới xoay dấu bảo mật.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền quản lý vai trò và đọc danh mục quyền. Thực hiện đủ các bước trong Normal Flow. | Vai trò có tập quyền mới. |
| Nhánh A1 | Vai trò hệ thống hoặc còn người dùng bị chặn ẩn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Loại toàn bộ quyền Admin bị chặn. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-09 — Đặt lại mật khẩu bằng quyền quản trị

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-09 |
| Use Case Name | Đặt lại mật khẩu bằng quyền quản trị |
| Description | Hoàn thành công việc “đặt lại mật khẩu bằng quyền quản trị” theo điều kiện của hồ sơ. |
| Primary Actor | Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu đặt lại mật khẩu bằng quyền quản trị. |
| Preconditions | Có quyền quản lý tài khoản đích. |
| Input | Tài khoản, chế độ tự sinh hoặc tự nhập, lý do và yêu cầu đổi mật khẩu. |
| Success Postconditions | Tài khoản áp dụng mật khẩu mới. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn tài khoản và chế độ mật khẩu. |
| 2 | Kiểm tra chính sách và bảo vệ Admin. |
| 3 | Đổi mật khẩu, thu hồi phiên và vô hiệu quyền phục hồi cũ. |
| 4 | Xếp thư cảnh báo và trả kết quả. |

#### Alternative and Exception Flows

- **UC-ID-09-A1.** Tài khoản chờ kích hoạt dùng luồng kích hoạt.
- **UC-ID-09-A2.** Mật khẩu yếu bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-09](../2-diagrams/sequence/UC-ID-09.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-09.puml)

### Activities Flow

![Luồng hoạt động UC-ID-09](../2-diagrams/activity/UC-ID-09.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-09.puml)

### Business Rules

- **UC-ID-09-BR1.** Mật khẩu tự sinh chỉ trả theo chế độ tương ứng.
- **UC-ID-09-BR2.** Lưu lý do và người thực hiện.
- **UC-ID-09-BR3.** Thư cảnh báo theo dõi riêng trạng thái giao nhận.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền quản lý tài khoản đích. Thực hiện đủ các bước trong Normal Flow. | Tài khoản áp dụng mật khẩu mới. |
| Nhánh A1 | Tài khoản chờ kích hoạt dùng luồng kích hoạt. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Mật khẩu yếu bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-ID-10 — Tra cứu và xuất nhật ký kiểm toán

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-10 |
| Use Case Name | Tra cứu và xuất nhật ký kiểm toán |
| Description | Hoàn thành công việc “tra cứu và xuất nhật ký kiểm toán” theo điều kiện của hồ sơ. |
| Primary Actor | Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu tra cứu và xuất nhật ký kiểm toán. |
| Preconditions | Đăng nhập bằng Admin. |
| Input | Thời gian, hành động, kết quả, đối tượng và mã yêu cầu. |
| Success Postconditions | Có tập bằng chứng và CSV tương ứng. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn bộ lọc. |
| 2 | Đọc danh sách và thống kê. |
| 3 | Mở sự kiện để đối chiếu chi tiết. |
| 4 | Xuất CSV theo cùng bộ lọc. |

#### Alternative and Exception Flows

- **UC-ID-10-A1.** Ngày đảo ngược bị chặn.
- **UC-ID-10-A2.** Quá 100.000 sự kiện cần thu hẹp phạm vi xuất.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-ID-10](../2-diagrams/sequence/UC-ID-10.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-ID-10.puml)

### Activities Flow

![Luồng hoạt động UC-ID-10](../2-diagrams/activity/UC-ID-10.svg)

[Mã PlantUML](../2-diagrams/activity/UC-ID-10.puml)

### Business Rules

- **UC-ID-10-BR1.** Đếm và xuất dùng cùng snapshot.
- **UC-ID-10-BR2.** CSV bảo vệ ô có thể thành công thức.
- **UC-ID-10-BR3.** Sự kiện chưa đồng bộ cần kiểm tra outbox nguồn.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đăng nhập bằng Admin. Thực hiện đủ các bước trong Normal Flow. | Có tập bằng chứng và CSV tương ứng. |
| Nhánh A1 | Ngày đảo ngược bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Quá 100.000 sự kiện cần thu hẹp phạm vi xuất. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |

## UC-ID-11 — Quản trị phiên người dùng

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-ID-11 |
| Use Case Name | Quản trị phiên người dùng |
| Description | Người có thẩm quyền đọc và thu hồi phiên còn hiệu lực của một tài khoản đích. |
| Primary Actor | Admin hoặc người được cấp identity.sessions.revoke |
| Trigger | Có yêu cầu xử lý phiên của tài khoản khác. |
| Preconditions | Đã xác thực, có permission và tài khoản đích tồn tại. |
| Input | UserId của tài khoản đích, SessionId khi thu hồi một phiên. |
| Success Postconditions | Các phiên được chọn bị thu hồi, kết quả trả số phiên đã xử lý. |
| Failure Postconditions | Khi sai tài khoản, sai phiên hoặc thiếu quyền, trả nguyên nhân và bảo toàn phạm vi tài khoản khác. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Người quản trị chọn tài khoản đích cần kiểm tra. |
| 2 | Hệ thống xác minh quyền và trả danh sách phiên còn hiệu lực theo hoạt động gần nhất. |
| 3 | Người quản trị chọn thu hồi một phiên hoặc toàn bộ phiên của tài khoản. |
| 4 | Hệ thống thu hồi, ghi lý do AdministratorRevoked và nhật ký tương ứng. |
| 5 | Hệ thống trả số phiên đã thu hồi để người quản trị đối chiếu. |

#### Alternative and Exception Flows

- Tài khoản không tồn tại trả UserNotFound.
- Phiên không thuộc tài khoản đích hoặc không thỏa điều kiện trả kết quả không tìm thấy phiên.
- Thu hồi toàn bộ khi không còn phiên vẫn trả thành công với số lượng bằng 0.
- Người có quyền đọc tài khoản nhưng thiếu identity.sessions.revoke chưa đủ thẩm quyền thực hiện Use Case này.

### Sequence Flow

![Luồng quản trị phiên](../2-diagrams/sequence/UC-ID-11.svg)

[Nguồn PlantUML](../2-diagrams/sequence/UC-ID-11.puml)

### Activities Flow

![Hoạt động quản trị phiên](../2-diagrams/activity/UC-ID-11.svg)

[Nguồn PlantUML](../2-diagrams/activity/UC-ID-11.puml)

### Business Rules

- Quyền quản trị phiên được kiểm tra riêng với xem hồ sơ hoặc sửa người dùng.
- Phiên cá nhân dùng đường quản lý của chính người đó. Kênh quản trị chỉ rõ tài khoản đích.
- Thu hồi một phiên cần đối chiếu đồng thời UserId và SessionId.
- Phiên đã thu hồi không được tiếp tục làm mới để duy trì truy cập.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Thu hồi đúng phạm vi | Chọn một phiên của A và thu hồi | Phiên đó không được refresh, phiên tài khoản B giữ trạng thái trước thao tác |
| Phiên không khớp | Gửi UserId A cùng SessionId B | Không thu hồi nhầm phiên của B |
| Tập phiên rỗng | Thu hồi tất cả khi A không còn phiên | Thành công, số phiên bằng 0 |
