# View Description

Các trường Component, Data Type, Editable, Mandatory, Default Value và Description giữ cấu trúc bảng mẫu. Editable phản ánh hành vi theo trạng thái hiện tại. Mandatory có thể phụ thuộc thao tác. Giá trị thực tế được xác minh lại khi gửi.

<a id="view-01"></a>

## VIEW-01 — Đăng nhập

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/login` |
| Actor | Người chưa đăng nhập |
| Mục đích | Đăng nhập |
| Trạng thái và phản hồi | Sai thông tin, tài khoản bị khóa và kết nối lỗi có thông báo. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Email hoặc mã người dùng | InputText | Có | Có | Trống | Định danh tài khoản |
| Mật khẩu | Password | Có | Có | Trống | Nhập mật khẩu |
| Đăng nhập | Button | Có | Có | Sẵn sàng | Gửi thông tin và chờ kết quả |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-02"></a>

## VIEW-02 — Kích hoạt

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/activate` |
| Actor | Người chưa đăng nhập |
| Mục đích | Kích hoạt tài khoản |
| Trạng thái và phản hồi | Token hết hạn cần yêu cầu mới. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Email | Email | Có | Theo bước | Trống | Yêu cầu thư kích hoạt |
| Mật khẩu đầu tiên | Password | Có | Có | Trống | Đạt chính sách |
| Xác nhận mật khẩu | Password | Có | Có | Trống | Khớp mật khẩu |
| Token kích hoạt | Hidden | Không | Có khi hoàn tất | Theo liên kết | Quyền một lần |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-03"></a>

## VIEW-03 — Quên mật khẩu

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/forgot-password` |
| Actor | Người chưa đăng nhập |
| Mục đích | Khôi phục mật khẩu |
| Trạng thái và phản hồi | Tiếp nhận yêu cầu chưa chứng minh thư đã tới. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Email | Email | Có | Có | Trống | Địa chỉ nhận OTP |
| Gửi yêu cầu | Button | Có | Có | Sẵn sàng | Bắt đầu phục hồi |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-04"></a>

## VIEW-04 — Xác minh OTP

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/verify-otp` |
| Actor | Người chưa đăng nhập |
| Mục đích | Khôi phục mật khẩu |
| Trạng thái và phản hồi | Sai mã hoặc hết hạn yêu cầu làm lại bước phù hợp. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| OTP | InputText | Có | Có | Trống | Mã sáu chữ số |
| Mã yêu cầu | Hidden | Không | Có | Theo bước trước | Liên kết OTP |
| Xác minh | Button | Có | Có | Sẵn sàng | Xin quyền đặt lại |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-05"></a>

## VIEW-05 — Đặt mật khẩu mới

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/reset-password` |
| Actor | Người chưa đăng nhập |
| Mục đích | Khôi phục mật khẩu |
| Trạng thái và phản hồi | Thành công quay về đăng nhập. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Mật khẩu mới | Password | Có | Có | Trống | Đạt chính sách |
| Xác nhận | Password | Có | Có | Trống | Khớp mật khẩu |
| Quyền đặt lại | Hidden | Không | Có | Theo bước OTP | Dùng một lần |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-06"></a>

## VIEW-06 — Tổng quan

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/dashboard` |
| Actor | Người dùng đăng nhập |
| Mục đích | Mở, đóng và lưu trữ đợt |
| Trạng thái và phản hồi | Tập công việc tùy vai trò và quyền. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Vai trò và hồ sơ | Text | Không | Có | Theo tài khoản | Ngữ cảnh người dùng |
| Đợt hiện hành | Card | Không | Theo quyền | Đợt được đọc | Mở công việc theo đợt |
| Lối vào chức năng | Link | Không | Không | Theo quyền | Dẫn tới trang chuyên trách |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-07"></a>

## VIEW-07 — Hồ sơ cá nhân

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/profile` |
| Actor | Người dùng đăng nhập |
| Mục đích | Cập nhật hồ sơ và đổi mật khẩu |
| Trạng thái và phản hồi | Thông tin đang sửa cần xử lý trước khi rời trang. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Thông tin cá nhân | Form | Có | Theo trường | Hồ sơ hiện tại | Chỉ sửa trường cho phép |
| Bảo mật | Tab | Có | Không | Tổng quan | Đổi mật khẩu |
| Phiên đăng nhập | List | Không | Không | Phiên của mình | Xem và thu hồi |
| Hoạt động | Timeline | Không | Không | Theo thời gian | Diễn biến tài khoản |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-08"></a>

## VIEW-08 — Sinh viên

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/modules/identity/students` |
| Actor | Quản trị viên, Phòng Đào tạo, Văn phòng Khoa |
| Mục đích | Quản trị danh sách tài khoản |
| Trạng thái và phản hồi | Quyền đọc và quản lý khác nhau. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Từ khóa | InputText | Có | Không | Trống | Tìm hồ sơ |
| Trạng thái | Select | Có | Không | Theo bộ lọc | Lọc tài khoản |
| Hồ sơ tài khoản | Form | Theo quyền | Theo trường | Theo bản ghi | Mã, email và thông tin cá nhân |
| Vai trò | Select | Theo quyền | Theo thao tác | Theo tài khoản | Phân vai trò |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-09"></a>

## VIEW-09 — Nhân sự

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/modules/identity/staff` |
| Actor | Quản trị viên, Phòng Đào tạo, Văn phòng Khoa |
| Mục đích | Quản trị danh sách tài khoản |
| Trạng thái và phản hồi | Tài khoản Admin được bảo vệ khi quản trị. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Từ khóa | InputText | Có | Không | Trống | Tìm giảng viên và nhân sự |
| Vai trò | Select | Theo quyền | Theo thao tác | Theo tài khoản | Quyền quản lý |
| Trạng thái | Select | Theo quyền | Có khi đổi | Hiện hành | Kích hoạt, đình chỉ hoặc vô hiệu theo điều kiện |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-10"></a>

## VIEW-10 — Vai trò

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/modules/identity/roles` |
| Actor | Quản trị viên |
| Mục đích | Quản lý vai trò và quyền |
| Trạng thái và phản hồi | Vai trò hệ thống hoặc còn người dùng bị chặn ẩn. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Tên vai trò | InputText | Có khi tạo | Có | Trống | Vai trò tùy chỉnh |
| Mô tả | TextArea | Có | Không | Hiện hành | Giải thích vai trò |
| Bao gồm vai trò ẩn | Checkbox | Có | Không | Theo bộ lọc | Tra vai trò đã ẩn |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-11"></a>

## VIEW-11 — Quyền của vai trò

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/modules/identity/permissions` |
| Actor | Quản trị viên |
| Mục đích | Quản lý vai trò và quyền |
| Trạng thái và phản hồi | Thay tập quyền ảnh hưởng các phiên mang vai trò. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Vai trò | Select | Có | Có | Theo lựa chọn | Đối tượng thay quyền |
| Danh mục module | Group | Không | Có | Từ máy chủ | Nhóm quyền |
| Tập quyền | CheckboxList | Có | Có | Đang được gán | Lưu tập thay đổi |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-12"></a>

## VIEW-12 — Nhật ký

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/admin/audit-logs` |
| Actor | Quản trị viên |
| Mục đích | Tra cứu và xuất nhật ký kiểm toán |
| Trạng thái và phản hồi | Thống kê, danh sách và chi tiết tải riêng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Từ ngày và đến ngày | DateRange | Có | Không | Theo bộ lọc | Khoảng ngày địa phương |
| Hành động và kết quả | Select | Có | Không | Tất cả | Thu hẹp sự kiện |
| Mã yêu cầu, đối tượng, phiên | InputText | Có | Không | Trống | Tìm đúng diễn biến |
| Chi tiết sự kiện | Drawer | Không | Không | Đang đóng | Đọc metadata |
| Xuất CSV | Button | Có | Không | Sẵn sàng | Tối đa 100.000 bản ghi |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-13"></a>

## VIEW-13 — Đợt khóa luận

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/academic/periods` |
| Actor | Phòng Đào tạo, Quản trị viên |
| Mục đích | Lập đợt khóa luận |
| Trạng thái và phản hồi | Lỗi thời và trùng đợt cần tải lại. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Năm học và học kỳ | Form | Có khi tạo | Có | Theo lựa chọn | Nhận diện đợt |
| Tên đợt | InputText | Có | Có | Theo hồ sơ | Tên hiển thị |
| Lịch giai đoạn | DateTable | Có theo trạng thái | Có | Theo mẫu | Bảy giai đoạn |
| Lý do đổi lịch | TextArea | Có | Khi đợt mở | Trống | Căn cứ điều chỉnh |
| Mở, đóng, lưu trữ | Button | Theo trạng thái | Không | Theo đợt | Chuyển vòng đời |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-14"></a>

## VIEW-14 — Danh sách trường

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/academic/roster` |
| Actor | Phòng Đào tạo, Quản trị viên |
| Mục đích | Nhập danh sách tài khoản XLSX |
| Trạng thái và phản hồi | Chọn tệp và xem trước chưa tạo tài khoản. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Loại tài khoản | Tabs | Có | Có | Theo lựa chọn | Sinh viên hoặc giảng viên |
| Tệp XLSX | File | Có | Có khi nhập | Chưa chọn | Theo mẫu, giao diện tối đa 20 MiB |
| Dòng xem trước | Table | Không | Không | Rỗng | Valid, NeedsFix, DuplicateCode |
| Xác nhận nhập | Button | Có khi đủ điều kiện | Không | Chưa sẵn sàng | Máy chủ kiểm tra lại |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-15"></a>

## VIEW-15 — Cấu hình điểm

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/admin/grade-config` |
| Actor | Phòng Đào tạo, Quản trị viên |
| Mục đích | Soạn và phát hành cấu hình điểm |
| Trạng thái và phản hồi | Nháp sửa dở có thể lưu thiếu tỷ lệ, phát hành cần đủ. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Đợt | Select | Có | Có | Theo ngữ cảnh | Chọn phạm vi |
| Phương pháp | Select | Có ở nháp | Có | Theo cấu hình | Tỷ lệ hoặc hệ số |
| Thành phần và trọng số | Table | Có ở nháp | Có | Theo phiên bản | Nguồn và phạm vi áp dụng |
| Lý do thay đổi | TextArea | Có | Khi tạo phiên bản tiếp | Trống | Căn cứ phiên bản |
| Phát hành | Button | Có khi hợp lệ | Không | Theo trạng thái | Active mới và Retired cũ |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-16"></a>

## VIEW-16 — Đề tài hướng dẫn

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/topics/advising` |
| Actor | GVHD, Quản trị viên |
| Mục đích | Đề xuất và sửa đề tài |
| Trạng thái và phản hồi | Tên đã công bố có luồng đổi tên riêng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Đợt và trạng thái | Filter | Có | Không | Theo ngữ cảnh | Lọc đề tài |
| Tên Việt, Anh | InputText | Có theo trạng thái | Theo trường | Theo đề tài | Soạn nội dung |
| Mô tả và chỉ tiêu | Form | Có theo trạng thái | Theo trường | Theo đề tài | Phạm vi và số người |
| Gửi xét | Button | Theo trạng thái | Không | Theo bản ghi | Chuyển Submitted |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-17"></a>

## VIEW-17 — Khoa thẩm định đề tài

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/topics/review` |
| Actor | Văn phòng Khoa, Quản trị viên |
| Mục đích | Gửi và thẩm định đề tài |
| Trạng thái và phản hồi | Phản hồi riêng chưa được trả vào danh mục sinh viên. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Đợt, trạng thái, từ khóa | Filter | Có | Không | Theo lựa chọn | Thu hẹp hàng đợi |
| Quyết định | Select | Có | Có khi xét | Chưa chọn | Duyệt, sửa, từ chối |
| Ghi chú | TextArea | Có | Khi sửa hoặc từ chối | Trống | Tối đa 2.000 ký tự |
| Công bố | Button | Theo quyền | Không | Theo tập chọn | Đề tài đã Approved |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-18"></a>

## VIEW-18 — Danh mục đề tài

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/topics/catalog` |
| Actor | Sinh viên |
| Mục đích | Đăng ký đề tài và mời thành viên |
| Trạng thái và phản hồi | Lời mời Pending khác tư cách Confirmed. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Từ khóa và bộ lọc | Filter | Có | Không | Theo lựa chọn | Tìm đề tài |
| Đề tài và chỗ còn | CardList | Không | Không | Theo danh mục | Published |
| Bạn cùng nhóm | Lookup | Có | Không | Trống | Mời người phù hợp |
| Đăng ký | Button | Khi đủ điều kiện | Không | Theo đề tài | Nhận tư cách nhóm |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-19"></a>

## VIEW-19 — Nộp đề cương

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/proposal` |
| Actor | Sinh viên, Quản trị viên |
| Mục đích | Nộp và nộp lại đề cương |
| Trạng thái và phản hồi | Sau duyệt cuối đổi tên xét quyền nộp lại riêng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Nhóm và trạng thái | Card | Không | Có | Theo tài khoản | Quyền nộp |
| Tệp đề cương | File | Có khi được nộp | Có | Chưa chọn | Nội dung theo loại |
| Lịch sử và phản hồi | Timeline | Không | Không | Theo hồ sơ | Các phiên bản |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-20"></a>

## VIEW-20 — Xét đề cương

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/review/syllabus` |
| Actor | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Mục đích | Thẩm định đề cương |
| Trạng thái và phản hồi | Quyền vào trang chưa thay quyền ra quyết định. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Bộ lọc hồ sơ | Filter | Có | Không | Theo đợt | Chọn nhóm |
| Phiên bản và tệp | Document | Không | Có | Hiện tại | Đọc căn cứ |
| Quyết định | Select | Theo quyền xét | Có khi gửi | Chưa chọn | Đạt, cần sửa, từ chối |
| Phản hồi | TextArea | Theo quyền | Theo quyết định | Trống | Căn cứ xét |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-21"></a>

## VIEW-21 — Lập mốc

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/advisor/milestones` |
| Actor | GVHD |
| Mục đích | Theo dõi tiến độ, lập mốc và mở báo cáo cuối kỳ của nhóm hướng dẫn |
| Trạng thái và phản hồi | Điều kiện qua đề cương và còn hoạt động áp dụng cho lập mốc. Xem báo cáo cuối kỳ theo phân công GVHD, kể cả khi nhóm không còn được tạo mốc. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Nhóm | Select | Có | Có | Được hướng dẫn | Chọn phạm vi |
| Tiêu đề, nội dung | Form | Có | Có | Trống | Yêu cầu công việc |
| Hạn | DateTime | Có | Có | Chưa chọn | Ở tương lai khi lập |
| Báo cáo cuối kỳ | Report | Theo quyền quét lại | Không | Phiên bản hiện hành | Mở kết quả tương đồng của đúng nhóm và phiên bản; phân biệt chưa nộp, đang quét, lỗi và hoàn tất |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-22"></a>

## VIEW-22 — Sinh viên nộp tiến độ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/milestones` |
| Actor | Sinh viên, Quản trị viên |
| Mục đích | Nộp sản phẩm theo mốc |
| Trạng thái và phản hồi | Bản trễ có dấu hiệu trễ. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Mốc | Select | Có | Có | Theo nhóm | Chọn nhiệm vụ |
| Tệp và nội dung | Form | Có khi được nộp | Theo trường | Trống | Sản phẩm |
| Liên kết và ảnh | AttachmentList | Có | Không | Rỗng | Tối đa năm mỗi loại |
| Phản hồi | Timeline | Không | Không | Theo phiên bản | Theo dõi sửa |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-23"></a>

## VIEW-23 — GVHD xét tiến độ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/advisor/milestones/:milestoneId/review` |
| Actor | GVHD |
| Mục đích | Nhận xét và yêu cầu sửa tiến độ |
| Trạng thái và phản hồi | Xét riêng phân công của nhóm thuộc mốc. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Sản phẩm và minh chứng | Document | Không | Có | Theo mốc | Đọc bản nộp |
| Nhận xét | TextArea | Có | Theo thao tác | Trống | Yêu cầu hoàn thiện |
| Lịch sử | Timeline | Không | Không | Theo hồ sơ | So sánh các lần nộp |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-24"></a>

## VIEW-24 — Nộp giữa kỳ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/midterm` |
| Actor | Sinh viên, Quản trị viên |
| Mục đích | Nộp báo cáo giữa kỳ |
| Trạng thái và phản hồi | Trạng thái đã nộp đang chờ kết luận. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Tệp giữa kỳ | File | Có khi được nộp | Có | Chưa chọn | Bản cần xét |
| Hạn và trạng thái | Card | Không | Có | Theo cổng | Quyền hiện tại |
| Phản hồi | Timeline | Không | Không | Theo hồ sơ | Đọc khi cần sửa |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-25"></a>

## VIEW-25 — Xét giữa kỳ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/review/midterm` |
| Actor | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Mục đích | Thẩm định giữa kỳ |
| Trạng thái và phản hồi | Từ chối làm nhóm dừng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Đợt và nhóm | Filter | Có | Có | Theo đợt | Chọn hồ sơ |
| Báo cáo | Document | Không | Có | Bản hiện tại | Căn cứ |
| Quyết định và phản hồi | Form | Theo quyền | Có khi gửi | Trống | Đạt, sửa hoặc dừng |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-26"></a>

## VIEW-26 — Lập đơn đổi tên

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/topics/rename` |
| Actor | Sinh viên |
| Mục đích | Lập đơn đổi tên đề tài |
| Trạng thái và phản hồi | Ít nhất một tên thay đổi. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Tên hiện tại | Text | Không | Có | Theo đề tài | Tên đang hiệu lực |
| Tên Việt đề nghị | InputText | Có | Có | Theo đơn | Tối đa 300 ký tự |
| Tên Anh đề nghị | InputText | Có | Không | Theo đơn | Tối đa 350 ký tự |
| Lý do | TextArea | Có | Có | Trống | Mục đích thay đổi |
| Trạng thái ba cấp | Stepper | Không | Có | Theo đơn | Theo dõi |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-27"></a>

## VIEW-27 — Duyệt đổi tên ba cấp

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/topics/rename/review/advisor; /topics/rename/review/faculty; /topics/rename/review/academic-affairs` |
| Actor | GVHD, Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Mục đích | PĐT quyết định cuối đổi tên |
| Trạng thái và phản hồi | Chỉ PĐT duyệt cuối cập nhật tên chính thức. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Hàng đợi cấp xử lý | Table | Không | Có | Theo tư cách | Đơn chờ đúng cấp |
| Tên cũ, đề nghị, lý do | Detail | Không | Có | Theo đơn | Căn cứ |
| Đồng ý hoặc từ chối | Form | Theo quyền | Có khi gửi | Chưa chọn | Lý do khi từ chối |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-28"></a>

## VIEW-28 — Nộp cuối kỳ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/final-report` |
| Actor | Sinh viên, Quản trị viên |
| Mục đích | Nộp báo cáo cuối kỳ |
| Trạng thái và phản hồi | Bản đã bắt đầu chấm bị khóa theo luồng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Loại bản nộp | State | Không | Có | Theo điều kiện | Gốc hoặc sửa |
| Tệp | File | Có khi được nộp | Có | Chưa chọn | Tối đa 20 MiB |
| Minh chứng | AttachmentList | Có | Không | Rỗng | Theo điều kiện |
| Biên nhận quét | Status | Không | Không | Theo tác vụ | Phiên bản và trạng thái |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-29"></a>

## VIEW-29 — Giảng viên chấm và phản biện

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/lecturer-grading` |
| Actor | GVHD, GVPB |
| Mục đích | Soạn và chốt phiếu phản biện |
| Trạng thái và phản hồi | Phân biệt nhiệm vụ hướng dẫn và phản biện. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Phân công | Select | Có | Có | Theo tài khoản | Nhóm và vai trò |
| Bản báo cáo | Document | Không | Có | Bản căn cứ | Tệp đúng phiên bản |
| Điểm tiêu chí | ScoreTable | Có theo quyền | Khi chốt | Theo phiếu | 0 đến tối đa từng tiêu chí |
| Nhận xét, quyết định | Form | Có theo quyền | Theo thao tác | Theo phiếu | Nháp hoặc chốt |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-30"></a>

## VIEW-30 — Phân công phản biện

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/reviewer-assignments` |
| Actor | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Mục đích | Phân công và thay GVPB |
| Trạng thái và phản hồi | Trang cần phân biệt thiếu quyền với lỗi tải ứng viên. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Nhóm sẵn sàng | Table | Không | Có | Theo đợt | Căn cứ GVHD |
| GVPB | Lookup | Theo quyền | Có khi tạo | Chưa chọn | Ứng viên |
| Lý do hủy | TextArea | Theo quyền | Khi hủy | Trống | Lưu lịch sử |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-31"></a>

## VIEW-31 — Hồ sơ tương đồng Hội đồng

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/similarity-reports` |
| Actor | Thành viên Hội đồng |
| Mục đích | Đọc báo cáo tương đồng |
| Trạng thái và phản hồi | Quyền Hội đồng còn xét UnderEvaluation. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Báo cáo được giao | List | Không | Có | Theo phân công | Chọn nhóm |
| Phiên bản và trạng thái | Detail | Không | Có | Theo scan | Căn cứ xử lý |
| Bằng chứng đối chiếu | Report | Không | Khi hoàn tất | Theo tác vụ | Nguồn và vị trí |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-32"></a>

## VIEW-32 — Thành phần và lịch Hội đồng

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/members` |
| Actor | Văn phòng Khoa, Quản trị viên |
| Mục đích | Xếp nhóm và thứ tự bảo vệ |
| Trạng thái và phản hồi | Ứng viên có cờ xung đột, phải kiểm tra lại khi ghi. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Đợt và Hội đồng | Select | Có | Có | Theo lựa chọn | Phạm vi |
| Ngày, ca, phòng | Form | Có ở Draft | Có | Theo lịch | Lịch |
| Vai trò thành viên | MemberList | Có ở Draft | Có | Theo dự thảo | Chủ tịch, Thư ký, ủy viên |
| Nhóm và thứ tự | OrderTable | Có ở Draft | Có | Theo dự thảo | Xếp lịch |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-33"></a>

## VIEW-33 — Phê duyệt Hội đồng

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/approval` |
| Actor | Phòng Đào tạo, Quản trị viên |
| Mục đích | Trình và phê duyệt Hội đồng |
| Trạng thái và phản hồi | Chọn tên tệp chưa chứng minh bytes đã upload. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Dự thảo và readiness | Detail | Không | Có | Theo đợt | Rà điều kiện |
| Số quyết định | InputText | Có | Có | Theo hồ sơ | Tối đa 100 ký tự |
| Ngày ký | Date | Có | Theo thao tác | Theo hồ sơ | Thông tin ký |
| Tham chiếu PDF | InputFile | Có | Không | Theo hồ sơ | Bộ chọn PDF đến 20 MiB |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-34"></a>

## VIEW-34 — Chấm bảo vệ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/grading` |
| Actor | Thành viên Hội đồng |
| Mục đích | Chấm bảo vệ theo barem |
| Trạng thái và phản hồi | GVPB kiêm ủy viên không nhập thêm điểm ủy viên. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Phân công bảo vệ | Select | Có | Có | Theo tài khoản | Nhóm được xét |
| Sinh viên | Tabs | Có | Theo cách chấm | Theo nhóm | Phạm vi phiếu |
| Điểm tiêu chí | ScoreTable | Có theo quyền | Có | Theo phiếu | Giới hạn từng tiêu chí |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-35"></a>

## VIEW-35 — Biên bản bảo vệ

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/minutes` |
| Actor | Thư ký Hội đồng, Thành viên Hội đồng, Văn phòng Khoa, Quản trị viên |
| Mục đích | Khóa và mở khóa đặc biệt biên bản |
| Trạng thái và phản hồi | Quyền xem trang khác quyền khóa. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Nguồn điểm, sai biệt | Table | Không | Có | Theo hồ sơ | Căn cứ |
| Kết luận và góp ý | TextArea | Theo quyền | Khi lưu | Theo biên bản | Nội dung |
| Thành phần loại, lý do | Form | Theo quyền | Khi loại | Theo biên bản | Ảnh hưởng công thức |
| Mật khẩu khóa | Password | Có khi khóa | Có | Trống | Xác thực |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-36"></a>

## VIEW-36 — Sinh viên lưu chiểu

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/archival` |
| Actor | Sinh viên |
| Mục đích | Nộp gói lưu chiểu |
| Trạng thái và phản hồi | Gói mới khi trả sửa cần xác nhận lại. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| PDF và DOCX | File | Có khi được nộp | Có | Chưa chọn | Cùng gói |
| Tóm tắt Việt và Anh | TextArea | Có | Có | Theo package | Tối đa 10.000 mỗi trường |
| Từ khóa Việt và Anh | InputText | Có | Có | Theo package | Tối đa 1.000 mỗi trường |
| Xác nhận hai bước | Stepper | Không | Có | Theo hồ sơ | GVHD rồi Khoa |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-37"></a>

## VIEW-37 — GVHD xác nhận lưu chiểu

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/advisor/archival` |
| Actor | GVHD |
| Mục đích | Xác nhận và trả sửa gói lưu chiểu |
| Trạng thái và phản hồi | Xác nhận phải gắn đúng package. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Nhóm và package | ListDetail | Không | Có | Theo phân công | Đúng phiên bản |
| Tệp và metadata | Document | Không | Có | Theo package | Đối chiếu |
| Xác nhận hoặc trả sửa | Form | Có theo trạng thái | Có khi gửi | Chưa chọn | Lý do khi trả |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-38"></a>

## VIEW-38 — Khoa nghiệm thu lưu chiểu

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/thesis/review/archival` |
| Actor | Văn phòng Khoa, Quản trị viên |
| Mục đích | Xác nhận và trả sửa gói lưu chiểu |
| Trạng thái và phản hồi | ArchiveConfirmed đóng vòng xét. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Bộ lọc và nhóm | Table | Có | Không | Theo đợt | Hàng đợi |
| Bằng chứng GVHD | Detail | Không | Có | Theo package | Điều kiện |
| Xác nhận cuối hoặc trả sửa | Form | Có theo trạng thái | Có khi gửi | Chưa chọn | Khóa lưu chiểu |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-39"></a>

## VIEW-39 — Kết quả cá nhân

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/results` |
| Actor | Sinh viên |
| Mục đích | Sinh viên tra điểm chính thức |
| Trạng thái và phản hồi | Chưa có điểm và điểm 0 có ý nghĩa khác nhau. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Trạng thái tư cách | Card | Không | Có | Theo nhóm | Confirmed |
| Thành phần và công thức | Table | Không | Khi công bố | Theo revision | Điểm cá nhân nếu có |
| Góp ý chia sẻ | Detail | Không | Không | Theo dữ liệu | Tách tải với điểm |
| In | Button | Có | Không | Theo dữ liệu | Mở hộp thoại in |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-40"></a>

## VIEW-40 — Kết quả quản lý

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/councils/results` |
| Actor | Văn phòng Khoa, Phòng Đào tạo, Quản trị viên |
| Mục đích | Tra cứu và xuất báo cáo kết quả |
| Trạng thái và phản hồi | Một nhóm lỗi thời làm lượt công bố dừng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Đợt và bộ lọc | Filter | Có | Có | Theo ngữ cảnh | Phạm vi |
| Bảng kết quả | Table | Không | Không | Theo dữ liệu | Draft và công bố |
| Nhóm công bố | CheckboxList | Theo quyền | Khi phát hành | Trống | Có phiên bản dự kiến |
| Xuất XLSX hoặc PDF | Button | Theo quyền | Không | Sẵn sàng | Báo cáo |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-41"></a>

## VIEW-41 — Thư viện công khai

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/library` |
| Actor | Người chưa đăng nhập, Người dùng đăng nhập |
| Mục đích | Tra thư viện và đọc PDF đã công bố |
| Trạng thái và phản hồi | Không tìm thấy là tập rỗng, lỗi tải cần phản hồi riêng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Từ khóa | InputText | Có | Không | Trống | Có dấu hoặc không dấu |
| Năm, học kỳ, đơn vị | Select | Có | Không | Tất cả | Lọc metadata |
| Sắp xếp | Select | Có | Không | Mới nhất | Hoặc tiêu đề |
| Danh mục và trang | List | Không | Không | Trang đầu | 1–24 bản ghi mỗi trang |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-42"></a>

## VIEW-42 — Chi tiết công trình

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/library/:slug` |
| Actor | Người chưa đăng nhập, Người dùng đăng nhập |
| Mục đích | Tra thư viện và đọc PDF đã công bố |
| Trạng thái và phản hồi | Không có tài liệu, cần đăng nhập và lỗi cấp URL có trạng thái riêng. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Tiêu đề, tác giả, GVHD | Text | Không | Có | Theo ấn phẩm | Metadata |
| Tóm tắt và từ khóa | Text | Không | Theo ấn phẩm | Theo hồ sơ | Tra chủ đề |
| Đọc hoặc tải PDF | ButtonLink | Theo tư cách | Không | Theo ấn phẩm | Xin URL hết hạn sau năm phút |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.

<a id="view-43"></a>

## VIEW-43 — Trang giới thiệu

| Thuộc tính màn hình | Giá trị |
| --- | --- |
| Route | `/welcome` |
| Actor | Người chưa đăng nhập, Người dùng đăng nhập |
| Mục đích | Ghi nhận hiện diện campus |
| Trạng thái và phản hồi | Hiện diện lỗi không suy ra số lượng bằng 0. |

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Thông tin sản phẩm | Section | Không | Có | Theo nội dung trang | Giới thiệu |
| Đi tới thư viện hoặc đăng nhập | Link | Không | Không | Sẵn sàng | Điều hướng |
| Hiện diện campus | Status | Không | Không | Theo dịch vụ | Khách và tab gần đây |

**Sau thao tác.** Đối chiếu kết quả trả về và cập nhật phần dữ liệu chịu ảnh hưởng. Nếu dữ liệu đã đổi ở phía máy chủ, tải lại hồ sơ và kiểm tra trước khi gửi lại. Lỗi được hiển thị để người dùng nhận ra thao tác chưa hoàn tất.


## Các địa chỉ chuyển tiếp và thành phần dùng chung

Địa chỉ gốc chọn điểm vào phù hợp với trạng thái đăng nhập. Các đường dẫn cũ như `/thesis/progress` hoặc `/thesis/review` chuyển về màn hình tương ứng. Hai đường dẫn `/admin/periods` và `/academic/periods` cùng dùng trang đợt. Trang 403 dùng cho thiếu quyền, trang 404 cho địa chỉ không tồn tại. Route phát triển và trang ping chỉ phục vụ kiểm tra kỹ thuật.

Hộp thông báo, đăng ký thiết bị và điều hướng là thành phần dùng chung của các màn hình sau đăng nhập. Mọi đường dẫn trong thông báo vẫn qua kiểm tra quyền khi mở.

## Giao diện dịch vụ AI

Các tab nằm trong ứng dụng React của dịch vụ AI và được chọn bằng trạng thái tab. Chúng dùng API nội bộ được xác thực theo khóa truy cập, phục vụ thao tác vận hành và thẩm định.

### AI-VIEW-01 — Khóa truy cập dịch vụ

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| API key | InputText | Có | Khi gọi API bảo vệ | Giá trị đang lưu | Đính kèm X-API-Key |
| Lưu khóa | Button | Có | Không | Sẵn sàng | Lưu giá trị trim và đóng hộp thoại |

Frontend dịch vụ lưu khóa ở localStorage theo ugtm_api_key. Server tiếp tục kiểm tra khóa trên các API được bảo vệ.

### AI-VIEW-02 — Quét tài liệu

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Corpus | InputText | Có | Có | uit_thesis | Kho cần đối chiếu |
| Mã bài nộp | InputText | Có | Có | Trống | Document key để nhận diện |
| Phiên bản | Number | Có | Có | 1 | Phiên bản dương |
| PDF hoặc DOCX | File | Có | Có | Chưa chọn | Tệp cần quét |
| Trạng thái job | Status | Không | Khi đã tiếp nhận | Theo job | Theo dõi tiến độ, chờ hoặc lỗi |

Chế độ quét mẫu chỉ hoạt động khi tính năng demo được cấu hình cho phép.

### AI-VIEW-03 — Báo cáo bằng chứng

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Báo cáo hiện tại | Report | Không | Khi có kết quả | Theo job đã mở | Nội dung kết quả |
| Độ phủ và tín hiệu | Metrics | Không | Theo schema | Theo báo cáo | Tách similarity coverage với điểm mô hình |
| Nguồn và đoạn khớp | EvidenceList | Không | Theo kết quả | Theo báo cáo | Vị trí và ngữ cảnh đối chiếu |
| Làm mới báo cáo gần nhất | Button | Có | Không | Theo job hiện tại | Nạp báo cáo bằng mã job |

Khi chưa có job trong phiên, chức năng làm mới phản hồi chưa có tác vụ để đọc.

### AI-VIEW-04 — Kho nguồn

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Corpus | InputText | Có | Có | Theo lựa chọn | Phạm vi nguồn |
| Source key | InputText | Có | Khi lập chỉ mục | Trống | Nhận diện tài liệu |
| Phiên bản | Number | Có | Khi lập chỉ mục | Theo biểu mẫu | Phiên bản nguồn |
| Tệp nguồn | File | Có | Khi lập chỉ mục | Chưa chọn | PDF hoặc DOCX |
| Danh sách nguồn | Table | Không | Không | Theo corpus | Trạng thái nguồn được lập chỉ mục |

Lập chỉ mục trả định danh công việc để theo dõi, cần đối chiếu kết quả trước khi coi nguồn đã sẵn sàng.

### AI-VIEW-05 — Lịch sử công việc

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Danh sách job | Table | Không | Không | Theo truy vấn | Mã, loại, phiên bản và trạng thái |
| Mở báo cáo | Button | Có | Không | Theo job | Đọc bằng mã công việc |

Báo cáo được nạp theo job đã chọn. Job đang chờ chưa có dữ liệu báo cáo hoàn tất.

### AI-VIEW-06 — Thông tin hệ thống AI

| Component | Data Type | Editable | Mandatory | Default Value | Description |
| --- | --- | --- | --- | --- | --- |
| Mô hình embedding và reranker | Text | Không | Theo cấu hình | Từ client-config | Nhận diện cấu hình inference |
| Kênh inference | Status | Không | Theo cấu hình | Theo dịch vụ | Thông tin remote GPU hoặc môi trường cấu hình |
| Làm mới cấu hình | Button | Có | Không | Sẵn sàng | Đọc client-config hiện tại |

Client-config công khai trả cờ và thông tin mô hình. Việc đọc được cấu hình chưa xác nhận năng lực GPU tại lúc có job.
