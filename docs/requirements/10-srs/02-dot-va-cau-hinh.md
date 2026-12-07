# Đợt khóa luận và cấu hình

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-AC-01 — Lập đợt khóa luận

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AC-01 |
| Use Case Name | Lập đợt khóa luận |
| Description | Hoàn thành công việc “lập đợt khóa luận” theo điều kiện của hồ sơ. |
| Primary Actor | Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu lập đợt khóa luận. |
| Preconditions | Có quyền quản lý đợt. |
| Input | Năm học, học kỳ, tên, ngày và mẫu lịch. |
| Success Postconditions | Có đợt nháp và lịch riêng. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn mẫu lịch và thời gian bắt đầu. |
| 2 | Kiểm tra trùng năm học, học kỳ. |
| 3 | Tạo đợt nháp và vật chất hóa bảy giai đoạn. |
| 4 | Đọc timeline để rà lại hạn. |

#### Alternative and Exception Flows

- **UC-AC-01-A1.** Đợt cùng năm học và học kỳ đã tồn tại trả xung đột.
- **UC-AC-01-A2.** Mẫu hoặc khoảng ngày không hợp lệ ngăn tạo đợt.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AC-01](../2-diagrams/sequence/UC-AC-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AC-01.puml)

### Activities Flow

![Luồng hoạt động UC-AC-01](../2-diagrams/activity/UC-AC-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AC-01.puml)

### Business Rules

- **UC-AC-01-BR1.** Mẫu lịch có phiên bản.
- **UC-AC-01-BR2.** Đổi mẫu cho lần sau không tự sửa lịch hiện hữu.
- **UC-AC-01-BR3.** Thời điểm UTC và múi giờ đợt cùng được quản lý.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền quản lý đợt. Thực hiện đủ các bước trong Normal Flow. | Có đợt nháp và lịch riêng. |
| Nhánh A1 | Đợt cùng năm học và học kỳ đã tồn tại trả xung đột. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Mẫu hoặc khoảng ngày không hợp lệ ngăn tạo đợt. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AC-02 — Điều chỉnh lịch và hạn cổng xét

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AC-02 |
| Use Case Name | Điều chỉnh lịch và hạn cổng xét |
| Description | Hoàn thành công việc “điều chỉnh lịch và hạn cổng xét” theo điều kiện của hồ sơ. |
| Primary Actor | Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu điều chỉnh lịch và hạn cổng xét. |
| Preconditions | Có quyền quản lý đợt hoặc cấu hình cổng. |
| Input | Bảy giai đoạn, lý do, hạn nộp đầu, hạn phản hồi và hạn đóng. |
| Success Postconditions | Lịch áp dụng được cập nhật đúng đợt. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở lịch hiện hữu và chọn phần cần điều chỉnh. |
| 2 | Nhập nguyên bộ lịch hoặc ba hạn của một cổng. |
| 3 | Kiểm tra thứ tự thời gian và phiên bản hiện tại. |
| 4 | Lưu lịch, ghi lý do thay đổi và trả timeline mới. |

#### Alternative and Exception Flows

- **UC-AC-02-A1.** Sửa lịch đợt mở thiếu lý do bị chặn.
- **UC-AC-02-A2.** Hạn nộp đầu lớn hơn hoặc bằng hạn phản hồi bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AC-02](../2-diagrams/sequence/UC-AC-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AC-02.puml)

### Activities Flow

![Luồng hoạt động UC-AC-02](../2-diagrams/activity/UC-AC-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AC-02.puml)

### Business Rules

- **UC-AC-02-BR1.** Hạn nộp đầu nhỏ hơn hạn phản hồi, nhỏ hơn hạn đóng.
- **UC-AC-02-BR2.** Cổng Syllabus và Midterm được cấu hình độc lập.
- **UC-AC-02-BR3.** Một cổng mỗi đợt được cập nhật thay thế.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền quản lý đợt hoặc cấu hình cổng. Thực hiện đủ các bước trong Normal Flow. | Lịch áp dụng được cập nhật đúng đợt. |
| Nhánh A1 | Sửa lịch đợt mở thiếu lý do bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Hạn nộp đầu lớn hơn hoặc bằng hạn phản hồi bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AC-03 — Soạn và phát hành cấu hình điểm

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AC-03 |
| Use Case Name | Soạn và phát hành cấu hình điểm |
| Description | Hoàn thành công việc “soạn và phát hành cấu hình điểm” theo điều kiện của hồ sơ. |
| Primary Actor | Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu soạn và phát hành cấu hình điểm. |
| Preconditions | Có đợt hợp lệ và quyền quản lý cấu hình. |
| Input | Phương pháp tính, thành phần, trọng số, ngưỡng và lý do. |
| Success Postconditions | Đợt có phiên bản cấu hình hiệu lực. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Tạo bản nháp đầu hoặc sao từ bản hiệu lực. |
| 2 | Sửa thành phần và phạm vi áp dụng. |
| 3 | Kiểm tra điều kiện khi yêu cầu phát hành. |
| 4 | Chuyển nháp sang Active và bản Active cũ sang Retired. |

#### Alternative and Exception Flows

- **UC-AC-03-A1.** Sửa bản Active bị chặn.
- **UC-AC-03-A2.** Nháp còn tổng 90% có thể lưu cập nhật nhưng không được phát hành.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AC-03](../2-diagrams/sequence/UC-AC-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AC-03.puml)

### Activities Flow

![Luồng hoạt động UC-AC-03](../2-diagrams/activity/UC-AC-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AC-03.puml)

### Business Rules

- **UC-AC-03-BR1.** Tỷ lệ phát hành cộng đủ 100%.
- **UC-AC-03-BR2.** Hệ số dùng để tính là số nguyên không âm, tổng dương.
- **UC-AC-03-BR3.** Tạo phiên bản kế tiếp cần lý do thay đổi.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có đợt hợp lệ và quyền quản lý cấu hình. Thực hiện đủ các bước trong Normal Flow. | Đợt có phiên bản cấu hình hiệu lực. |
| Nhánh A1 | Sửa bản Active bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Nháp còn tổng 90% có thể lưu cập nhật nhưng không được phát hành. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AC-04 — Mở, đóng và lưu trữ đợt

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AC-04 |
| Use Case Name | Mở, đóng và lưu trữ đợt |
| Description | Hoàn thành công việc “mở, đóng và lưu trữ đợt” theo điều kiện của hồ sơ. |
| Primary Actor | Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu mở, đóng và lưu trữ đợt. |
| Preconditions | Có quyền quản lý đợt. |
| Input | Mã đợt và hành động vòng đời. |
| Success Postconditions | Đợt chuyển theo vòng đời được cho phép. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc trạng thái và lịch đợt. |
| 2 | Chọn mở, đóng hoặc lưu trữ. |
| 3 | Kiểm tra cấu hình hiệu lực và trạng thái phù hợp. |
| 4 | Ghi chuyển trạng thái cùng nhật ký. |

#### Alternative and Exception Flows

- **UC-AC-04-A1.** Mở khi có đợt khác đang Open bị chặn.
- **UC-AC-04-A2.** Lưu trữ đợt đang Open bị từ chối.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AC-04](../2-diagrams/sequence/UC-AC-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AC-04.puml)

### Activities Flow

![Luồng hoạt động UC-AC-04](../2-diagrams/activity/UC-AC-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AC-04.puml)

### Business Rules

- **UC-AC-04-BR1.** Mở cần đủ bảy giai đoạn và cấu hình Active thuộc đợt.
- **UC-AC-04-BR2.** Draft sang Open, Open sang Closed, Closed sang Archived.
- **UC-AC-04-BR3.** Lưu trữ đợt và lưu chiểu từng nhóm là hai thao tác riêng.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền quản lý đợt. Thực hiện đủ các bước trong Normal Flow. | Đợt chuyển theo vòng đời được cho phép. |
| Nhánh A1 | Mở khi có đợt khác đang Open bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Lưu trữ đợt đang Open bị từ chối. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-AC-05 — Thiết lập barem chấm

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-AC-05 |
| Use Case Name | Thiết lập barem chấm |
| Description | Hoàn thành công việc “thiết lập barem chấm” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu thiết lập barem chấm. |
| Preconditions | Đợt hợp lệ và barem chưa được dùng để chấm. |
| Input | Mã tiêu chí, tên, nhóm, ELO và mức điểm tối đa. |
| Success Postconditions | Có barem ổn định dùng cho các phiếu. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc barem của đợt. |
| 2 | Nhập hoặc thay bộ tiêu chí trước khi chấm. |
| 3 | Kiểm tra mã duy nhất và tổng điểm tối đa. |
| 4 | Lưu bộ tiêu chí theo đợt. |

#### Alternative and Exception Flows

- **UC-AC-05-A1.** Tổng khác 10 bị từ chối.
- **UC-AC-05-A2.** Sau khi có chi tiết đánh giá, yêu cầu thay barem trả xung đột.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-AC-05](../2-diagrams/sequence/UC-AC-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-AC-05.puml)

### Activities Flow

![Luồng hoạt động UC-AC-05](../2-diagrams/activity/UC-AC-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-AC-05.puml)

### Business Rules

- **UC-AC-05-BR1.** Barem mới có 1–100 tiêu chí.
- **UC-AC-05-BR2.** Điểm tối đa từng tiêu chí dương và nhiều nhất hai số thập phân.
- **UC-AC-05-BR3.** Barem mặc định được khởi tạo cho đợt trống chưa sử dụng.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đợt hợp lệ và barem chưa được dùng để chấm. Thực hiện đủ các bước trong Normal Flow. | Có barem ổn định dùng cho các phiếu. |
| Nhánh A1 | Tổng khác 10 bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Sau khi có chi tiết đánh giá, yêu cầu thay barem trả xung đột. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
