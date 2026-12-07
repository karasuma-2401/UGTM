# Thông báo, thư viện và dịch vụ AI

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-SV-01 — Đọc và quản lý thông báo cá nhân

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-SV-01 |
| Use Case Name | Đọc và quản lý thông báo cá nhân |
| Description | Hoàn thành công việc “đọc và quản lý thông báo cá nhân” theo điều kiện của hồ sơ. |
| Primary Actor | Người dùng đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu đọc và quản lý thông báo cá nhân. |
| Preconditions | Phiên đăng nhập hợp lệ. |
| Input | Trang, lọc chưa đọc và mã thông báo. |
| Success Postconditions | Hộp tin và trạng thái đọc được cập nhật. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở hộp thông báo. |
| 2 | Đọc số chưa đọc và danh sách. |
| 3 | Mở thông báo để đến công việc liên quan. |
| 4 | Đánh dấu một hoặc toàn bộ tin đã đọc. |

#### Alternative and Exception Flows

- **UC-SV-01-A1.** Thông báo thuộc người khác bị chặn.
- **UC-SV-01-A2.** Tải tin lỗi cần thử lại, không đổi bộ đếm thành 0 giả định.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-SV-01](../2-diagrams/sequence/UC-SV-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-SV-01.puml)

### Activities Flow

![Luồng hoạt động UC-SV-01](../2-diagrams/activity/UC-SV-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-SV-01.puml)

### Business Rules

- **UC-SV-01-BR1.** Trạng thái đã đọc theo người nhận.
- **UC-SV-01-BR2.** Thông báo không thay thao tác xét hay nộp hồ sơ.
- **UC-SV-01-BR3.** Đường dẫn trong tin tiếp tục xét quyền khi mở.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Phiên đăng nhập hợp lệ. Thực hiện đủ các bước trong Normal Flow. | Hộp tin và trạng thái đọc được cập nhật. |
| Nhánh A1 | Thông báo thuộc người khác bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Tải tin lỗi cần thử lại, không đổi bộ đếm thành 0 giả định. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-SV-02 — Đăng ký thiết bị nhận push

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-SV-02 |
| Use Case Name | Đăng ký thiết bị nhận push |
| Description | Hoàn thành công việc “đăng ký thiết bị nhận push” theo điều kiện của hồ sơ. |
| Primary Actor | Người dùng đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu đăng ký thiết bị nhận push. |
| Preconditions | Có phiên và thiết bị hỗ trợ kênh push. |
| Input | Mã cài đặt, token thiết bị và nền tảng. |
| Success Postconditions | Có đăng ký hoặc trạng thái đã thu hồi. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chấp nhận nhận thông báo trên thiết bị. |
| 2 | Gửi thông tin đăng ký theo cài đặt. |
| 3 | Liên kết với tài khoản hiện tại. |
| 4 | Thu hồi đăng ký khi không dùng. |

#### Alternative and Exception Flows

- **UC-SV-02-A1.** Token không hợp lệ bị từ chối.
- **UC-SV-02-A2.** Thiết bị không cho quyền cần xử lý tại trình duyệt.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-SV-02](../2-diagrams/sequence/UC-SV-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-SV-02.puml)

### Activities Flow

![Luồng hoạt động UC-SV-02](../2-diagrams/activity/UC-SV-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-SV-02.puml)

### Business Rules

- **UC-SV-02-BR1.** Token được bảo vệ trong lưu trữ.
- **UC-SV-02-BR2.** Quyền thiết bị và hộp tin trong ứng dụng độc lập.
- **UC-SV-02-BR3.** Đăng ký phải gắn đúng tài khoản.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có phiên và thiết bị hỗ trợ kênh push. Thực hiện đủ các bước trong Normal Flow. | Có đăng ký hoặc trạng thái đã thu hồi. |
| Nhánh A1 | Token không hợp lệ bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Thiết bị không cho quyền cần xử lý tại trình duyệt. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-SV-03 — Tạo lời nhắc hạn và chuyển tin

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-SV-03 |
| Use Case Name | Tạo lời nhắc hạn và chuyển tin |
| Description | Hoàn thành công việc “tạo lời nhắc hạn và chuyển tin” theo điều kiện của hồ sơ. |
| Primary Actor | Thời gian — sự kiện đến lịch xử lý |
| Trigger | Đến lịch chạy tác vụ nhắc và cấu hình cho phép xử lý. |
| Preconditions | Tác vụ nhắc được bật, có lịch đợt và công việc cần làm. |
| Input | Thời gian xét, trạng thái hồ sơ và tập người nhận. |
| Success Postconditions | Có tin và dấu giao nhận theo kênh. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tác vụ nền đọc hạn và tình trạng hồ sơ. |
| 2 | Chọn người nhận theo công việc còn thiếu. |
| 3 | Tạo tin cá nhân hoặc bản tổng hợp cho nhân sự. |
| 4 | Chuyển theo kênh và ghi trạng thái gửi. |

#### Alternative and Exception Flows

- **UC-SV-03-A1.** Lỗi email hoặc push được xét retry riêng.
- **UC-SV-03-A2.** Nhóm đã hoàn tất công việc không nhận cùng lời nhắc của nhóm còn thiếu.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-SV-03](../2-diagrams/sequence/UC-SV-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-SV-03.puml)

### Activities Flow

![Luồng hoạt động UC-SV-03](../2-diagrams/activity/UC-SV-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-SV-03.puml)

### Business Rules

- **UC-SV-03-BR1.** Nhắc xét cả hạn lẫn trạng thái.
- **UC-SV-03-BR2.** Quyết định đã lưu không bị suy ra thất bại vì email trễ.
- **UC-SV-03-BR3.** Tác vụ nền là yếu tố kích hoạt tự động trong phạm vi UGTM.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Tác vụ nhắc được bật, có lịch đợt và công việc cần làm. Thực hiện đủ các bước trong Normal Flow. | Có tin và dấu giao nhận theo kênh. |
| Nhánh A1 | Lỗi email hoặc push được xét retry riêng. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Nhóm đã hoàn tất công việc không nhận cùng lời nhắc của nhóm còn thiếu. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-SV-04 — Tra thư viện và đọc PDF đã công bố

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-SV-04 |
| Use Case Name | Tra thư viện và đọc PDF đã công bố |
| Description | Hoàn thành công việc “tra thư viện và đọc pdf đã công bố” theo điều kiện của hồ sơ. |
| Primary Actor | Người chưa đăng nhập, Người dùng đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu tra thư viện và đọc pdf đã công bố. |
| Preconditions | Ấn phẩm đã đến thời điểm công bố, đọc PDF cần tài khoản Active. |
| Input | Từ khóa, năm học, học kỳ, đơn vị, slug. |
| Success Postconditions | Có thông tin công trình và PDF được cấp quyền. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tra danh mục theo bộ lọc. |
| 2 | Mở chi tiết để đọc metadata. |
| 3 | Nếu có tài liệu, đăng nhập và yêu cầu mở PDF. |
| 4 | Đối chiếu gói, phiên bản, mã kiểm tra rồi cấp liên kết năm phút. |

#### Alternative and Exception Flows

- **UC-SV-04-A1.** Ấn phẩm chỉ có metadata vẫn tra được nhưng chưa mở PDF.
- **UC-SV-04-A2.** Gói không khớp hoặc tài khoản không hoạt động không được cấp liên kết.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-SV-04](../2-diagrams/sequence/UC-SV-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-SV-04.puml)

### Activities Flow

![Luồng hoạt động UC-SV-04](../2-diagrams/activity/UC-SV-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-SV-04.puml)

### Business Rules

- **UC-SV-04-BR1.** Mỗi trang từ 1 đến 24 bản ghi.
- **UC-SV-04-BR2.** Tìm kiếm chuẩn hóa dấu tiếng Việt.
- **UC-SV-04-BR3.** Liên kết chỉ cấp PDF gắn đúng package được công bố.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Ấn phẩm đã đến thời điểm công bố, đọc PDF cần tài khoản Active. Thực hiện đủ các bước trong Normal Flow. | Có thông tin công trình và PDF được cấp quyền. |
| Nhánh A1 | Ấn phẩm chỉ có metadata vẫn tra được nhưng chưa mở PDF. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Gói không khớp hoặc tài khoản không hoạt động không được cấp liên kết. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-SV-05 — Ghi nhận hiện diện campus

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-SV-05 |
| Use Case Name | Ghi nhận hiện diện campus |
| Description | Hoàn thành công việc “ghi nhận hiện diện campus” theo điều kiện của hồ sơ. |
| Primary Actor | Người chưa đăng nhập, Người dùng đăng nhập |
| Trigger | Tác nhân mở chức năng và bắt đầu ghi nhận hiện diện campus. |
| Preconditions | Mở trang có bật hiện diện và dịch vụ sẵn sàng. |
| Input | Mã khách, mã tab và nhịp hiện diện. |
| Success Postconditions | Có số hiện diện web trong khoảng ngắn. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Trang tạo thông tin khách và tab. |
| 2 | Gửi nhịp hiện diện. |
| 3 | Hệ thống cập nhật thời hạn và khử trùng. |
| 4 | Trang đọc số hiện diện gần đây. |

#### Alternative and Exception Flows

- **UC-SV-05-A1.** Redis đã cấu hình nhưng lỗi trả trạng thái tạm không phục vụ.
- **UC-SV-05-A2.** Nhịp hết hạn được loại khỏi số hiện diện.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-SV-05](../2-diagrams/sequence/UC-SV-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-SV-05.puml)

### Activities Flow

![Luồng hoạt động UC-SV-05](../2-diagrams/activity/UC-SV-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-SV-05.puml)

### Business Rules

- **UC-SV-05-BR1.** Lease hiện diện 75 giây.
- **UC-SV-05-BR2.** Số hiện diện chưa đại diện sinh viên đăng ký.
- **UC-SV-05-BR3.** Dữ liệu này không cấp tư cách nhóm hay điểm danh.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Mở trang có bật hiện diện và dịch vụ sẵn sàng. Thực hiện đủ các bước trong Normal Flow. | Có số hiện diện web trong khoảng ngắn. |
| Nhánh A1 | Redis đã cấu hình nhưng lỗi trả trạng thái tạm không phục vụ. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Nhịp hết hạn được loại khỏi số hiện diện. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AI-01 — Tiếp nhận quét và lập chỉ mục

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AI-01 |
| Use Case Name | Tiếp nhận quét và lập chỉ mục |
| Description | Hoàn thành công việc “tiếp nhận quét và lập chỉ mục” theo điều kiện của hồ sơ. |
| Primary Actor | Nhân sự vận hành AI |
| Trigger | Tác nhân mở chức năng và bắt đầu tiếp nhận quét và lập chỉ mục. |
| Preconditions | Kênh gọi dịch vụ có API key hợp lệ, tệp thuộc phạm vi được xử lý. |
| Input | Loại scan hoặc index, corpus, document key, phiên bản và tệp. |
| Success Postconditions | Có một job xác định cho tài liệu, phiên bản và loại việc. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Gửi yêu cầu và tệp PDF hoặc DOCX. |
| 2 | Kiểm tra nội dung và dấu tệp. |
| 3 | Ghi job trước khi chuyển hàng đợi. |
| 4 | Trả định danh để theo dõi. |

#### Alternative and Exception Flows

- **UC-AI-01-A1.** Cùng định danh và cùng tệp trả job cũ.
- **UC-AI-01-A2.** Cùng định danh khác tệp trả xung đột.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AI-01](../2-diagrams/sequence/UC-AI-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AI-01.puml)

### Activities Flow

![Luồng hoạt động UC-AI-01](../2-diagrams/activity/UC-AI-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AI-01.puml)

### Business Rules

- **UC-AI-01-BR1.** Khóa nghiệp vụ gồm loại, corpus, document key và version.
- **UC-AI-01-BR2.** Tác vụ đối soát xử lý khoảng trống commit đến enqueue.
- **UC-AI-01-BR3.** Scan và index có kết quả khác nhau.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Kênh gọi dịch vụ có API key hợp lệ, tệp thuộc phạm vi được xử lý. Thực hiện đủ các bước trong Normal Flow. | Có một job xác định cho tài liệu, phiên bản và loại việc. |
| Nhánh A1 | Cùng định danh và cùng tệp trả job cũ. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Cùng định danh khác tệp trả xung đột. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AI-02 — Theo dõi và phục hồi job AI

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AI-02 |
| Use Case Name | Theo dõi và phục hồi job AI |
| Description | Hoàn thành công việc “theo dõi và phục hồi job ai” theo điều kiện của hồ sơ. |
| Primary Actor | Nhân sự vận hành AI |
| Trigger | Tác nhân mở chức năng và bắt đầu theo dõi và phục hồi job ai. |
| Preconditions | Có API key và quyền truy cập kênh vận hành. |
| Input | Job, lệnh retry, cancel, reclaim hoặc reconcile. |
| Success Postconditions | Job có trạng thái và lần xử lý có thể đối chiếu. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tra trạng thái và tiến độ. |
| 2 | Đọc nguyên nhân chờ hoặc lỗi. |
| 3 | Chọn tác vụ phục hồi phù hợp với trạng thái. |
| 4 | Theo dõi lần thử kế tiếp hoặc hủy theo yêu cầu. |

#### Alternative and Exception Flows

- **UC-AI-02-A1.** Thiếu GPU chuyển waiting_for_compute theo chính sách.
- **UC-AI-02-A2.** Job ngoài điều kiện retry trả lỗi tương ứng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AI-02](../2-diagrams/sequence/UC-AI-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AI-02.puml)

### Activities Flow

![Luồng hoạt động UC-AI-02](../2-diagrams/activity/UC-AI-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AI-02.puml)

### Business Rules

- **UC-AI-02-BR1.** Trạng thái gồm queued, processing, waiting_for_compute, completed, failed, cancelled.
- **UC-AI-02-BR2.** Retry có giới hạn và backoff.
- **UC-AI-02-BR3.** Completed chỉ được ghi khi hoàn tất xử lý báo cáo.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có API key và quyền truy cập kênh vận hành. Thực hiện đủ các bước trong Normal Flow. | Job có trạng thái và lần xử lý có thể đối chiếu. |
| Nhánh A1 | Thiếu GPU chuyển waiting_for_compute theo chính sách. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Job ngoài điều kiện retry trả lỗi tương ứng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AI-03 — Đọc kho nguồn và bằng chứng đối chiếu

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AI-03 |
| Use Case Name | Đọc kho nguồn và bằng chứng đối chiếu |
| Description | Hoàn thành công việc “đọc kho nguồn và bằng chứng đối chiếu” theo điều kiện của hồ sơ. |
| Primary Actor | Nhân sự vận hành AI |
| Trigger | Tác nhân mở chức năng và bắt đầu đọc kho nguồn và bằng chứng đối chiếu. |
| Preconditions | Job hoàn tất hoặc có nguồn đã lập chỉ mục và API key. |
| Input | Corpus, job và tùy chọn báo cáo. |
| Success Postconditions | Có bằng chứng theo đoạn và trạng thái kho nguồn. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tra nguồn trong corpus. |
| 2 | Mở báo cáo của lần scan. |
| 3 | Đọc vị trí đoạn khớp, ngữ cảnh trích dẫn và tín hiệu mô hình. |
| 4 | Dùng bằng chứng để hỗ trợ thẩm định của người có thẩm quyền. |

#### Alternative and Exception Flows

- **UC-AI-03-A1.** Job chưa hoàn tất chưa có báo cáo cuối.
- **UC-AI-03-A2.** Định dạng không hỗ trợ được phản ánh riêng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AI-03](../2-diagrams/sequence/UC-AI-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AI-03.puml)

### Activities Flow

![Luồng hoạt động UC-AI-03](../2-diagrams/activity/UC-AI-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AI-03.puml)

### Business Rules

- **UC-AI-03-BR1.** Độ phủ ký tự khác điểm reranker cao nhất.
- **UC-AI-03-BR2.** Loại tự khớp có xét họ tài liệu khi có thông tin.
- **UC-AI-03-BR3.** Báo cáo AI không tự chuyển quyết định bảo vệ.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Job hoàn tất hoặc có nguồn đã lập chỉ mục và API key. Thực hiện đủ các bước trong Normal Flow. | Có bằng chứng theo đoạn và trạng thái kho nguồn. |
| Nhánh A1 | Job chưa hoàn tất chưa có báo cáo cuối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Định dạng không hỗ trợ được phản ánh riêng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AI-04 — Đồng bộ lưu chiểu vào corpus

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AI-04 |
| Use Case Name | Đồng bộ lưu chiểu vào corpus |
| Description | Hoàn thành công việc “đồng bộ lưu chiểu vào corpus” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu đồng bộ lưu chiểu vào corpus. |
| Preconditions | Có gói ArchiveConfirmed và quyền vận hành chỉ mục. |
| Input | Nhóm, gói lưu chiểu, phiên bản và giới hạn lô nếu backfill. |
| Success Postconditions | Nguồn đối chiếu có liên kết về đúng gói. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Xác định gói PDF đã được nghiệm thu. |
| 2 | Tiếp nhận yêu cầu đưa vào corpus. |
| 3 | Theo dõi job và kết quả đồng bộ. |
| 4 | Thử lại hoặc backfill bản cũ theo quyền. |

#### Alternative and Exception Flows

- **UC-AI-04-A1.** Thử lại chỉ mục không thay xác nhận lưu chiểu.
- **UC-AI-04-A2.** Job chưa hoàn tất giữ trạng thái chờ tương ứng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AI-04](../2-diagrams/sequence/UC-AI-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AI-04.puml)

### Activities Flow

![Luồng hoạt động UC-AI-04](../2-diagrams/activity/UC-AI-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AI-04.puml)

### Business Rules

- **UC-AI-04-BR1.** Giữ nhận diện nhóm, gói và phiên bản.
- **UC-AI-04-BR2.** Đẩy bù theo lô có giới hạn.
- **UC-AI-04-BR3.** Không dùng DOCX hay tệp ngoài gói làm thay bằng chứng PDF.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có gói ArchiveConfirmed và quyền vận hành chỉ mục. Thực hiện đủ các bước trong Normal Flow. | Nguồn đối chiếu có liên kết về đúng gói. |
| Nhánh A1 | Thử lại chỉ mục không thay xác nhận lưu chiểu. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Job chưa hoàn tất giữ trạng thái chờ tương ứng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
