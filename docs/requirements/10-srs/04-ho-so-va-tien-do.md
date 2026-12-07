# Đề cương, tiến độ và giữa kỳ

Các Use Case trong phần này sử dụng cùng quy ước mô tả của [SRS](SRS.md). Mỗi thao tác tiếp tục kiểm tra dữ liệu hiện hành trước khi ghi kết quả.

## UC-TH-01 — Nộp và nộp lại đề cương

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-01 |
| Use Case Name | Nộp và nộp lại đề cương |
| Description | Hoàn thành công việc “nộp và nộp lại đề cương” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu nộp và nộp lại đề cương. |
| Preconditions | Thành viên Confirmed, nhóm hợp lệ và đủ điều kiện nộp. |
| Input | Tệp đề cương và thông tin hồ sơ. |
| Success Postconditions | Đề cương có phiên bản chờ thẩm định. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Đọc trạng thái nhóm, lịch và phản hồi nếu có. |
| 2 | Chọn tệp theo định dạng được chấp nhận. |
| 3 | Kiểm tra quyền, hạn và nội dung tệp. |
| 4 | Lưu phiên bản nộp, chuyển trạng thái và trả biên nhận. |

#### Alternative and Exception Flows

- **UC-TH-01-A1.** Lần đầu quá hạn bị chặn.
- **UC-TH-01-A2.** Sau đổi tên được duyệt cuối, quyền nộp lại được xét riêng.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-01](../2-diagrams/sequence/UC-TH-01.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-01.puml)

### Activities Flow

![Luồng hoạt động UC-TH-01](../2-diagrams/activity/UC-TH-01.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-01.puml)

### Business Rules

- **UC-TH-01-BR1.** Người chưa Confirmed không nộp cho nhóm.
- **UC-TH-01-BR2.** Phiên bản và phản hồi được giữ lịch sử.
- **UC-TH-01-BR3.** Tệp báo cáo tối đa 20 MiB qua bộ kiểm tra nội dung.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Thành viên Confirmed, nhóm hợp lệ và đủ điều kiện nộp. Thực hiện đủ các bước trong Normal Flow. | Đề cương có phiên bản chờ thẩm định. |
| Nhánh A1 | Lần đầu quá hạn bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Sau đổi tên được duyệt cuối, quyền nộp lại được xét riêng. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TH-02 — Thẩm định đề cương

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-02 |
| Use Case Name | Thẩm định đề cương |
| Description | Hoàn thành công việc “thẩm định đề cương” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu thẩm định đề cương. |
| Preconditions | Có quyền xét cổng và đề cương đang chờ. |
| Input | Nhóm, phiên bản, quyết định và phản hồi. |
| Success Postconditions | Nhóm đi tiếp, được nộp sửa hoặc dừng theo kết luận. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn hồ sơ đề cương trong hàng đợi. |
| 2 | Đọc tệp và lịch sử đúng phiên bản. |
| 3 | Chọn đạt, cần sửa hoặc từ chối. |
| 4 | Lưu quyết định và cập nhật quyền đi tiếp của nhóm. |

#### Alternative and Exception Flows

- **UC-TH-02-A1.** Sai trạng thái hoặc phiên bản đã đổi yêu cầu tải lại.
- **UC-TH-02-A2.** Kết luận cần phản hồi mà thiếu nội dung bị chặn.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-02](../2-diagrams/sequence/UC-TH-02.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-02.puml)

### Activities Flow

![Luồng hoạt động UC-TH-02](../2-diagrams/activity/UC-TH-02.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-02.puml)

### Business Rules

- **UC-TH-02-BR1.** Quyền hướng dẫn chưa đồng nghĩa quyền xét cổng.
- **UC-TH-02-BR2.** Phản hồi liên hệ bản đã xét.
- **UC-TH-02-BR3.** Từ chối cổng làm nhóm dừng.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền xét cổng và đề cương đang chờ. Thực hiện đủ các bước trong Normal Flow. | Nhóm đi tiếp, được nộp sửa hoặc dừng theo kết luận. |
| Nhánh A1 | Sai trạng thái hoặc phiên bản đã đổi yêu cầu tải lại. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Kết luận cần phản hồi mà thiếu nội dung bị chặn. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TH-03 — Lập mốc tiến độ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-03 |
| Use Case Name | Lập mốc tiến độ |
| Description | Hoàn thành công việc “lập mốc tiến độ” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD |
| Trigger | Tác nhân mở chức năng và bắt đầu lập mốc tiến độ. |
| Preconditions | Được giao hướng dẫn nhóm đã qua đề cương và còn hoạt động. |
| Input | Nhóm, tiêu đề, nội dung và hạn mốc. |
| Success Postconditions | Nhóm có công việc cần nộp theo mốc. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở nhóm được hướng dẫn. |
| 2 | Nhập nhiệm vụ và hạn nộp. |
| 3 | Kiểm tra nhóm, phân công và thời gian. |
| 4 | Tạo mốc riêng cho nhóm. |

#### Alternative and Exception Flows

- **UC-TH-03-A1.** Hạn mới đã qua bị từ chối.
- **UC-TH-03-A2.** GVHD nhóm khác không được tạo mốc.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-03](../2-diagrams/sequence/UC-TH-03.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-03.puml)

### Activities Flow

![Luồng hoạt động UC-TH-03](../2-diagrams/activity/UC-TH-03.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-03.puml)

### Business Rules

- **UC-TH-03-BR1.** Mốc thuộc một nhóm.
- **UC-TH-03-BR2.** Mốc tạo mới có hạn trong tương lai.
- **UC-TH-03-BR3.** Nhóm đã dừng không nhận công việc theo luồng này.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Được giao hướng dẫn nhóm đã qua đề cương và còn hoạt động. Thực hiện đủ các bước trong Normal Flow. | Nhóm có công việc cần nộp theo mốc. |
| Nhánh A1 | Hạn mới đã qua bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | GVHD nhóm khác không được tạo mốc. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TH-04 — Nộp sản phẩm theo mốc

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-04 |
| Use Case Name | Nộp sản phẩm theo mốc |
| Description | Hoàn thành công việc “nộp sản phẩm theo mốc” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu nộp sản phẩm theo mốc. |
| Preconditions | Đã Confirmed và có mốc thuộc nhóm. |
| Input | Tệp, nội dung, liên kết và ảnh minh chứng. |
| Success Postconditions | Sản phẩm gắn đúng mốc và phiên bản. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Chọn mốc và đọc yêu cầu. |
| 2 | Soạn báo cáo và gắn minh chứng. |
| 3 | Kiểm tra số lượng, dung lượng và tư cách. |
| 4 | Lưu lần nộp, đánh dấu trễ nếu sau hạn. |

#### Alternative and Exception Flows

- **UC-TH-04-A1.** Vượt năm liên kết hoặc năm ảnh bị từ chối.
- **UC-TH-04-A2.** Nhóm đã dừng hoặc thành viên chưa xác nhận không nộp được.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-04](../2-diagrams/sequence/UC-TH-04.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-04.puml)

### Activities Flow

![Luồng hoạt động UC-TH-04](../2-diagrams/activity/UC-TH-04.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-04.puml)

### Business Rules

- **UC-TH-04-BR1.** Ảnh tối đa 5 MiB mỗi ảnh.
- **UC-TH-04-BR2.** Nộp sau hạn có cờ trễ.
- **UC-TH-04-BR3.** Nộp lại giữ lịch sử trước đó.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Đã Confirmed và có mốc thuộc nhóm. Thực hiện đủ các bước trong Normal Flow. | Sản phẩm gắn đúng mốc và phiên bản. |
| Nhánh A1 | Vượt năm liên kết hoặc năm ảnh bị từ chối. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Nhóm đã dừng hoặc thành viên chưa xác nhận không nộp được. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TH-05 — Nhận xét và yêu cầu sửa tiến độ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-05 |
| Use Case Name | Nhận xét và yêu cầu sửa tiến độ |
| Description | Hoàn thành công việc “nhận xét và yêu cầu sửa tiến độ” theo điều kiện của hồ sơ. |
| Primary Actor | GVHD |
| Trigger | Tác nhân mở chức năng và bắt đầu nhận xét và yêu cầu sửa tiến độ. |
| Preconditions | Có phân công hướng dẫn và sản phẩm của nhóm. |
| Input | Mốc, lần nộp và nội dung phản hồi. |
| Success Postconditions | Phản hồi hiện ở mốc tương ứng. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở sản phẩm theo mốc. |
| 2 | Đọc tệp, minh chứng và các phiên bản. |
| 3 | Nhập phản hồi hoặc yêu cầu sửa. |
| 4 | Lưu nhận xét để sinh viên tiếp tục. |

#### Alternative and Exception Flows

- **UC-TH-05-A1.** Không có phân công thì không xét sản phẩm.
- **UC-TH-05-A2.** Hồ sơ không còn đúng trạng thái phải đọc lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-05](../2-diagrams/sequence/UC-TH-05.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-05.puml)

### Activities Flow

![Luồng hoạt động UC-TH-05](../2-diagrams/activity/UC-TH-05.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-05.puml)

### Business Rules

- **UC-TH-05-BR1.** Phản hồi từng mốc không tự thay kết luận giữa kỳ.
- **UC-TH-05-BR2.** Lần nộp lại có phiên bản riêng.
- **UC-TH-05-BR3.** Cần phân biệt trạng thái đang tải với chưa có sản phẩm.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có phân công hướng dẫn và sản phẩm của nhóm. Thực hiện đủ các bước trong Normal Flow. | Phản hồi hiện ở mốc tương ứng. |
| Nhánh A1 | Không có phân công thì không xét sản phẩm. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Hồ sơ không còn đúng trạng thái phải đọc lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TH-06 — Nộp báo cáo giữa kỳ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-06 |
| Use Case Name | Nộp báo cáo giữa kỳ |
| Description | Hoàn thành công việc “nộp báo cáo giữa kỳ” theo điều kiện của hồ sơ. |
| Primary Actor | Sinh viên |
| Trigger | Tác nhân mở chức năng và bắt đầu nộp báo cáo giữa kỳ. |
| Preconditions | Thành viên Confirmed, nhóm và cửa sổ nộp hợp lệ. |
| Input | Tệp giữa kỳ và thông tin kèm theo. |
| Success Postconditions | Có bản giữa kỳ chờ xét. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở cổng giữa kỳ và đọc hạn. |
| 2 | Chọn bản cần nộp hoặc bản sửa. |
| 3 | Kiểm tra tư cách, trạng thái và nội dung tệp. |
| 4 | Ghi phiên bản và đưa vào hàng đợi. |

#### Alternative and Exception Flows

- **UC-TH-06-A1.** Nhóm chưa đủ điều kiện bị chặn.
- **UC-TH-06-A2.** Tệp sai loại không được ghi làm báo cáo.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-06](../2-diagrams/sequence/UC-TH-06.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-06.puml)

### Activities Flow

![Luồng hoạt động UC-TH-06](../2-diagrams/activity/UC-TH-06.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-06.puml)

### Business Rules

- **UC-TH-06-BR1.** Giữa kỳ có hạn riêng.
- **UC-TH-06-BR2.** Bản cần sửa có lịch sử phản hồi.
- **UC-TH-06-BR3.** Nộp tệp chưa phải quyết định đạt cổng.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Thành viên Confirmed, nhóm và cửa sổ nộp hợp lệ. Thực hiện đủ các bước trong Normal Flow. | Có bản giữa kỳ chờ xét. |
| Nhánh A1 | Nhóm chưa đủ điều kiện bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Tệp sai loại không được ghi làm báo cáo. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |


## UC-TH-07 — Thẩm định giữa kỳ

### Use Case Description

| Trường | Nội dung |
| --- | --- |
| Use Case ID | UC-TH-07 |
| Use Case Name | Thẩm định giữa kỳ |
| Description | Hoàn thành công việc “thẩm định giữa kỳ” theo điều kiện của hồ sơ. |
| Primary Actor | Văn phòng Khoa, Quản trị viên |
| Trigger | Tác nhân mở chức năng và bắt đầu thẩm định giữa kỳ. |
| Preconditions | Có quyền xét và nhóm đang chờ kết luận giữa kỳ. |
| Input | Nhóm, phiên bản, quyết định và phản hồi. |
| Success Postconditions | Nhóm tiếp tục, sửa báo cáo hoặc dừng. |
| Failure Postconditions | Yêu cầu bị từ chối có thông tin để xử lý. Quyết định học vụ hoặc dữ liệu đích chỉ được ghi khi đủ điều kiện. |
| Frequency | Theo nhu cầu công việc trong đợt và trạng thái hồ sơ. |

#### Normal Flow

| Bước | Tương tác |
| --- | --- |
| 1 | Mở danh sách giữa kỳ. |
| 2 | Đọc phiên bản và các kết luận trước. |
| 3 | Chọn đạt, cần sửa hoặc từ chối. |
| 4 | Ghi quyết định và chuyển nhóm theo kết quả. |

#### Alternative and Exception Flows

- **UC-TH-07-A1.** Từ chối thiếu phản hồi bị chặn.
- **UC-TH-07-A2.** Bản đã đổi trạng thái cần kiểm tra lại.

- **Thông tin đầu vào thiếu hoặc sai.** Hệ thống phản hồi dữ liệu cần sửa trước khi tiếp nhận quyết định hoặc thay đổi dữ liệu.
- **Phản hồi kết nối bị gián đoạn.** Tác nhân đọc lại hồ sơ hoặc mã tác vụ để xác định trạng thái. Với thao tác có khóa chống lặp, lần gửi lại tuân theo khóa và nội dung đã được tiếp nhận.

### Sequence Flow

![Luồng tuần tự UC-TH-07](../2-diagrams/sequence/UC-TH-07.svg)

[Mã PlantUML](../2-diagrams/sequence/UC-TH-07.puml)

### Activities Flow

![Luồng hoạt động UC-TH-07](../2-diagrams/activity/UC-TH-07.svg)

[Mã PlantUML](../2-diagrams/activity/UC-TH-07.puml)

### Business Rules

- **UC-TH-07-BR1.** Nhóm InProgress chưa tự chứng minh đạt giữa kỳ.
- **UC-TH-07-BR2.** Nộp cuối kỳ còn kiểm tra bằng chứng đã qua cổng.
- **UC-TH-07-BR3.** Kết luận dừng ảnh hưởng các quyền đi tiếp.

### Acceptance Scenarios

| Tình huống | Chuẩn bị và thao tác | Kết quả mong đợi |
| --- | --- | --- |
| Hoàn tất luồng chính | Có quyền xét và nhóm đang chờ kết luận giữa kỳ. Thực hiện đủ các bước trong Normal Flow. | Nhóm tiếp tục, sửa báo cáo hoặc dừng. |
| Nhánh A1 | Từ chối thiếu phản hồi bị chặn. | Phản hồi thể hiện đúng nguyên nhân và trạng thái hồ sơ tương ứng. |
| Nhánh A2 | Bản đã đổi trạng thái cần kiểm tra lại. | Quy tắc được thực thi dù người dùng truy cập trực tiếp địa chỉ chức năng. |
