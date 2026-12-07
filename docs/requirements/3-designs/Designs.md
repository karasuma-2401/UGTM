# Designs

## 1. Phạm vi thiết kế

Bản thiết kế mô tả cấu trúc thông tin của giao diện đã triển khai. Các phác thảo bằng văn bản giúp đọc bố cục ngay trong Markdown. Mã màn hình được gắn với View Description để xác định dữ liệu và hành động. Bố cục chi tiết có thể đối chiếu trực tiếp với thành phần giao diện được ghi trong References.

Người dùng bắt đầu từ trang giới thiệu hoặc đăng nhập. Sau đăng nhập, điều hướng hiển thị công việc theo vai trò và quyền. Trong công việc học vụ, cần chọn đúng đợt, nhóm, phiên bản trước khi ra quyết định. Khu vực trạng thái và phản hồi giúp nhận ra bước đang chờ.

## 2. Hành trình theo tác nhân

| Tác nhân | Hành trình chính | Thông tin cần đọc trước khi rời bước |
| --- | --- | --- |
| Sinh viên | Danh mục → nhóm → đề cương → tiến độ → giữa kỳ → cuối kỳ → lưu chiểu → kết quả | Tư cách thành viên, phiên bản nộp, người đang xét, điều kiện đi tiếp |
| GVHD | Đề tài và nhóm → mốc tiến độ → hồ sơ cuối kỳ → phiếu hướng dẫn → lưu chiểu | Đúng nhóm được giao, bản báo cáo, kết luận cần phản hồi |
| GVPB | Phân công → bản báo cáo → phiếu phản biện → chốt | Bản căn cứ, nội dung nháp, mức điểm và quyết định cuối |
| Khoa | Hàng đợi xét → phản biện → thành phần và lịch Hội đồng → lưu chiểu → công bố | Hồ sơ đủ điều kiện, xung đột, package và revision điểm |
| PĐT | Đợt → lịch → cấu hình → duyệt cuối đổi tên → quyết định Hội đồng → báo cáo | Phiên bản hiệu lực và phạm vi quyết định |
| Hội đồng | Nhóm được giao → chấm → biên bản | Vai trò trên nhóm, tiêu chí và trạng thái khóa |
| Admin | Tài khoản → vai trò → phiên → nhật ký | Quyền tác nhân, tài khoản đích và mã yêu cầu |
| Độc giả | Thư viện → chi tiết → đăng nhập nếu đọc PDF | Metadata, tình trạng tài liệu và hiệu lực liên kết |

## 3. Phác thảo các màn hình

### VIEW-01 — Đăng nhập

Đường dẫn giao diện `/login`. Tác nhân sử dụng gồm Người chưa đăng nhập.

```text
Đăng nhập
  Email hoặc mã người dùng  [InputText]
  Mật khẩu  [Password]
  Đăng nhập  [Button]
```

Sai thông tin, tài khoản bị khóa và kết nối lỗi có thông báo. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-01).

### VIEW-02 — Kích hoạt

Đường dẫn giao diện `/activate`. Tác nhân sử dụng gồm Người chưa đăng nhập.

```text
Kích hoạt
  Email  [Email]
  Mật khẩu đầu tiên  [Password]
  Xác nhận mật khẩu  [Password]
  Token kích hoạt  [Hidden]
```

Token hết hạn cần yêu cầu mới. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-02).

### VIEW-03 — Quên mật khẩu

Đường dẫn giao diện `/forgot-password`. Tác nhân sử dụng gồm Người chưa đăng nhập.

```text
Quên mật khẩu
  Email  [Email]
  Gửi yêu cầu  [Button]
```

Tiếp nhận yêu cầu chưa chứng minh thư đã tới. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-03).

### VIEW-04 — Xác minh OTP

Đường dẫn giao diện `/verify-otp`. Tác nhân sử dụng gồm Người chưa đăng nhập.

```text
Xác minh OTP
  OTP  [InputText]
  Mã yêu cầu  [Hidden]
  Xác minh  [Button]
```

Sai mã hoặc hết hạn yêu cầu làm lại bước phù hợp. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-04).

### VIEW-05 — Đặt mật khẩu mới

Đường dẫn giao diện `/reset-password`. Tác nhân sử dụng gồm Người chưa đăng nhập.

```text
Đặt mật khẩu mới
  Mật khẩu mới  [Password]
  Xác nhận  [Password]
  Quyền đặt lại  [Hidden]
```

Thành công quay về đăng nhập. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-05).

### VIEW-06 — Tổng quan

Đường dẫn giao diện `/dashboard`. Tác nhân sử dụng gồm Người dùng đăng nhập.

```text
Tổng quan
  Vai trò và hồ sơ  [Text]
  Đợt hiện hành  [Card]
  Lối vào chức năng  [Link]
```

Tập công việc tùy vai trò và quyền. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-06).

### VIEW-07 — Hồ sơ cá nhân

Đường dẫn giao diện `/profile`. Tác nhân sử dụng gồm Người dùng đăng nhập.

```text
Hồ sơ cá nhân
  Thông tin cá nhân  [Form]
  Bảo mật  [Tab]
  Phiên đăng nhập  [List]
  Hoạt động  [Timeline]
```

Thông tin đang sửa cần xử lý trước khi rời trang. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-07).

### VIEW-08 — Sinh viên

Đường dẫn giao diện `/modules/identity/students`. Tác nhân sử dụng gồm Quản trị viên, Phòng Đào tạo, Văn phòng Khoa.

```text
Sinh viên
  Từ khóa  [InputText]
  Trạng thái  [Select]
  Hồ sơ tài khoản  [Form]
  Vai trò  [Select]
```

Quyền đọc và quản lý khác nhau. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-08).

### VIEW-09 — Nhân sự

Đường dẫn giao diện `/modules/identity/staff`. Tác nhân sử dụng gồm Quản trị viên, Phòng Đào tạo, Văn phòng Khoa.

```text
Nhân sự
  Từ khóa  [InputText]
  Vai trò  [Select]
  Trạng thái  [Select]
```

Tài khoản Admin được bảo vệ khi quản trị. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-09).

### VIEW-10 — Vai trò

Đường dẫn giao diện `/modules/identity/roles`. Tác nhân sử dụng gồm Quản trị viên.

```text
Vai trò
  Tên vai trò  [InputText]
  Mô tả  [TextArea]
  Bao gồm vai trò ẩn  [Checkbox]
```

Vai trò hệ thống hoặc còn người dùng bị chặn ẩn. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-10).

### VIEW-11 — Quyền của vai trò

Đường dẫn giao diện `/modules/identity/permissions`. Tác nhân sử dụng gồm Quản trị viên.

```text
Quyền của vai trò
  Vai trò  [Select]
  Danh mục module  [Group]
  Tập quyền  [CheckboxList]
```

Thay tập quyền ảnh hưởng các phiên mang vai trò. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-11).

### VIEW-12 — Nhật ký

Đường dẫn giao diện `/admin/audit-logs`. Tác nhân sử dụng gồm Quản trị viên.

```text
Nhật ký
  Từ ngày và đến ngày  [DateRange]
  Hành động và kết quả  [Select]
  Mã yêu cầu, đối tượng, phiên  [InputText]
  Chi tiết sự kiện  [Drawer]
  Xuất CSV  [Button]
```

Thống kê, danh sách và chi tiết tải riêng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-12).

### VIEW-13 — Đợt khóa luận

Đường dẫn giao diện `/academic/periods`. Tác nhân sử dụng gồm Phòng Đào tạo, Quản trị viên.

```text
Đợt khóa luận
  Năm học và học kỳ  [Form]
  Tên đợt  [InputText]
  Lịch giai đoạn  [DateTable]
  Lý do đổi lịch  [TextArea]
  Mở, đóng, lưu trữ  [Button]
```

Lỗi thời và trùng đợt cần tải lại. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-13).

### VIEW-14 — Danh sách trường

Đường dẫn giao diện `/academic/roster`. Tác nhân sử dụng gồm Phòng Đào tạo, Quản trị viên.

```text
Danh sách trường
  Loại tài khoản  [Tabs]
  Tệp XLSX  [File]
  Dòng xem trước  [Table]
  Xác nhận nhập  [Button]
```

Chọn tệp và xem trước chưa tạo tài khoản. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-14).

### VIEW-15 — Cấu hình điểm

Đường dẫn giao diện `/admin/grade-config`. Tác nhân sử dụng gồm Phòng Đào tạo, Quản trị viên.

```text
Cấu hình điểm
  Đợt  [Select]
  Phương pháp  [Select]
  Thành phần và trọng số  [Table]
  Lý do thay đổi  [TextArea]
  Phát hành  [Button]
```

Nháp sửa dở có thể lưu thiếu tỷ lệ, phát hành cần đủ. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-15).

### VIEW-16 — Đề tài hướng dẫn

Đường dẫn giao diện `/topics/advising`. Tác nhân sử dụng gồm GVHD, Quản trị viên.

```text
Đề tài hướng dẫn
  Đợt và trạng thái  [Filter]
  Tên Việt, Anh  [InputText]
  Mô tả và chỉ tiêu  [Form]
  Gửi xét  [Button]
```

Tên đã công bố có luồng đổi tên riêng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-16).

### VIEW-17 — Khoa thẩm định đề tài

Đường dẫn giao diện `/topics/review`. Tác nhân sử dụng gồm Văn phòng Khoa, Quản trị viên.

```text
Khoa thẩm định đề tài
  Đợt, trạng thái, từ khóa  [Filter]
  Quyết định  [Select]
  Ghi chú  [TextArea]
  Công bố  [Button]
```

Phản hồi riêng chưa được trả vào danh mục sinh viên. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-17).

### VIEW-18 — Danh mục đề tài

Đường dẫn giao diện `/topics/catalog`. Tác nhân sử dụng gồm Sinh viên.

```text
Danh mục đề tài
  Từ khóa và bộ lọc  [Filter]
  Đề tài và chỗ còn  [CardList]
  Bạn cùng nhóm  [Lookup]
  Đăng ký  [Button]
```

Lời mời Pending khác tư cách Confirmed. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-18).

### VIEW-19 — Nộp đề cương

Đường dẫn giao diện `/thesis/proposal`. Tác nhân sử dụng gồm Sinh viên, Quản trị viên.

```text
Nộp đề cương
  Nhóm và trạng thái  [Card]
  Tệp đề cương  [File]
  Lịch sử và phản hồi  [Timeline]
```

Sau duyệt cuối đổi tên xét quyền nộp lại riêng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-19).

### VIEW-20 — Xét đề cương

Đường dẫn giao diện `/thesis/review/syllabus`. Tác nhân sử dụng gồm Văn phòng Khoa, Phòng Đào tạo, Quản trị viên.

```text
Xét đề cương
  Bộ lọc hồ sơ  [Filter]
  Phiên bản và tệp  [Document]
  Quyết định  [Select]
  Phản hồi  [TextArea]
```

Quyền vào trang chưa thay quyền ra quyết định. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-20).

### VIEW-21 — Lập mốc

Đường dẫn giao diện `/advisor/milestones`. Tác nhân sử dụng gồm GVHD.

```text
Lập mốc
  Nhóm  [Select]
  Tiêu đề, nội dung  [Form]
  Hạn  [DateTime]
```

Nhóm phải qua đề cương và còn hoạt động. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-21).

### VIEW-22 — Sinh viên nộp tiến độ

Đường dẫn giao diện `/thesis/milestones`. Tác nhân sử dụng gồm Sinh viên, Quản trị viên.

```text
Sinh viên nộp tiến độ
  Mốc  [Select]
  Tệp và nội dung  [Form]
  Liên kết và ảnh  [AttachmentList]
  Phản hồi  [Timeline]
```

Bản trễ có dấu hiệu trễ. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-22).

### VIEW-23 — GVHD xét tiến độ

Đường dẫn giao diện `/advisor/milestones/:milestoneId/review`. Tác nhân sử dụng gồm GVHD.

```text
GVHD xét tiến độ
  Sản phẩm và minh chứng  [Document]
  Nhận xét  [TextArea]
  Lịch sử  [Timeline]
```

Xét riêng phân công của nhóm thuộc mốc. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-23).

### VIEW-24 — Nộp giữa kỳ

Đường dẫn giao diện `/thesis/midterm`. Tác nhân sử dụng gồm Sinh viên, Quản trị viên.

```text
Nộp giữa kỳ
  Tệp giữa kỳ  [File]
  Hạn và trạng thái  [Card]
  Phản hồi  [Timeline]
```

Trạng thái đã nộp đang chờ kết luận. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-24).

### VIEW-25 — Xét giữa kỳ

Đường dẫn giao diện `/thesis/review/midterm`. Tác nhân sử dụng gồm Văn phòng Khoa, Phòng Đào tạo, Quản trị viên.

```text
Xét giữa kỳ
  Đợt và nhóm  [Filter]
  Báo cáo  [Document]
  Quyết định và phản hồi  [Form]
```

Từ chối làm nhóm dừng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-25).

### VIEW-26 — Lập đơn đổi tên

Đường dẫn giao diện `/topics/rename`. Tác nhân sử dụng gồm Sinh viên.

```text
Lập đơn đổi tên
  Tên hiện tại  [Text]
  Tên Việt đề nghị  [InputText]
  Tên Anh đề nghị  [InputText]
  Lý do  [TextArea]
  Trạng thái ba cấp  [Stepper]
```

Ít nhất một tên thay đổi. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-26).

### VIEW-27 — Duyệt đổi tên ba cấp

Đường dẫn giao diện `/topics/rename/review/advisor; /topics/rename/review/faculty; /topics/rename/review/academic-affairs`. Tác nhân sử dụng gồm GVHD, Văn phòng Khoa, Phòng Đào tạo, Quản trị viên.

```text
Duyệt đổi tên ba cấp
  Hàng đợi cấp xử lý  [Table]
  Tên cũ, đề nghị, lý do  [Detail]
  Đồng ý hoặc từ chối  [Form]
```

Chỉ PĐT duyệt cuối cập nhật tên chính thức. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-27).

### VIEW-28 — Nộp cuối kỳ

Đường dẫn giao diện `/thesis/final-report`. Tác nhân sử dụng gồm Sinh viên, Quản trị viên.

```text
Nộp cuối kỳ
  Loại bản nộp  [State]
  Tệp  [File]
  Minh chứng  [AttachmentList]
  Biên nhận quét  [Status]
```

Bản đã bắt đầu chấm bị khóa theo luồng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-28).

### VIEW-29 — Giảng viên chấm và phản biện

Đường dẫn giao diện `/thesis/lecturer-grading`. Tác nhân sử dụng gồm GVHD, GVPB.

```text
Giảng viên chấm và phản biện
  Phân công  [Select]
  Bản báo cáo  [Document]
  Điểm tiêu chí  [ScoreTable]
  Nhận xét, quyết định  [Form]
```

Phân biệt nhiệm vụ hướng dẫn và phản biện. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-29).

### VIEW-30 — Phân công phản biện

Đường dẫn giao diện `/councils/reviewer-assignments`. Tác nhân sử dụng gồm Văn phòng Khoa, Phòng Đào tạo, Quản trị viên.

```text
Phân công phản biện
  Nhóm sẵn sàng  [Table]
  GVPB  [Lookup]
  Lý do hủy  [TextArea]
```

Trang cần phân biệt thiếu quyền với lỗi tải ứng viên. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-30).

### VIEW-31 — Hồ sơ tương đồng Hội đồng

Đường dẫn giao diện `/councils/similarity-reports`. Tác nhân sử dụng gồm Thành viên Hội đồng.

```text
Hồ sơ tương đồng Hội đồng
  Báo cáo được giao  [List]
  Phiên bản và trạng thái  [Detail]
  Bằng chứng đối chiếu  [Report]
```

Quyền Hội đồng còn xét UnderEvaluation. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-31).

### VIEW-32 — Thành phần và lịch Hội đồng

Đường dẫn giao diện `/councils/members`. Tác nhân sử dụng gồm Văn phòng Khoa, Quản trị viên.

```text
Thành phần và lịch Hội đồng
  Đợt và Hội đồng  [Select]
  Ngày, ca, phòng  [Form]
  Vai trò thành viên  [MemberList]
  Nhóm và thứ tự  [OrderTable]
```

Ứng viên có cờ xung đột, phải kiểm tra lại khi ghi. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-32).

### VIEW-33 — Phê duyệt Hội đồng

Đường dẫn giao diện `/councils/approval`. Tác nhân sử dụng gồm Phòng Đào tạo, Quản trị viên.

```text
Phê duyệt Hội đồng
  Dự thảo và readiness  [Detail]
  Số quyết định  [InputText]
  Ngày ký  [Date]
  Tham chiếu PDF  [InputFile]
```

Chọn tên tệp chưa chứng minh bytes đã upload. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-33).

### VIEW-34 — Chấm bảo vệ

Đường dẫn giao diện `/councils/grading`. Tác nhân sử dụng gồm Thành viên Hội đồng.

```text
Chấm bảo vệ
  Phân công bảo vệ  [Select]
  Sinh viên  [Tabs]
  Điểm tiêu chí  [ScoreTable]
```

GVPB kiêm ủy viên không nhập thêm điểm ủy viên. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-34).

### VIEW-35 — Biên bản bảo vệ

Đường dẫn giao diện `/councils/minutes`. Tác nhân sử dụng gồm Thư ký Hội đồng, Thành viên Hội đồng, Văn phòng Khoa, Quản trị viên.

```text
Biên bản bảo vệ
  Nguồn điểm, sai biệt  [Table]
  Kết luận và góp ý  [TextArea]
  Thành phần loại, lý do  [Form]
  Mật khẩu khóa  [Password]
```

Quyền xem trang khác quyền khóa. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-35).

### VIEW-36 — Sinh viên lưu chiểu

Đường dẫn giao diện `/thesis/archival`. Tác nhân sử dụng gồm Sinh viên.

```text
Sinh viên lưu chiểu
  PDF và DOCX  [File]
  Tóm tắt Việt và Anh  [TextArea]
  Từ khóa Việt và Anh  [InputText]
  Xác nhận hai bước  [Stepper]
```

Gói mới khi trả sửa cần xác nhận lại. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-36).

### VIEW-37 — GVHD xác nhận lưu chiểu

Đường dẫn giao diện `/advisor/archival`. Tác nhân sử dụng gồm GVHD.

```text
GVHD xác nhận lưu chiểu
  Nhóm và package  [ListDetail]
  Tệp và metadata  [Document]
  Xác nhận hoặc trả sửa  [Form]
```

Xác nhận phải gắn đúng package. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-37).

### VIEW-38 — Khoa nghiệm thu lưu chiểu

Đường dẫn giao diện `/thesis/review/archival`. Tác nhân sử dụng gồm Văn phòng Khoa, Quản trị viên.

```text
Khoa nghiệm thu lưu chiểu
  Bộ lọc và nhóm  [Table]
  Bằng chứng GVHD  [Detail]
  Xác nhận cuối hoặc trả sửa  [Form]
```

ArchiveConfirmed đóng vòng xét. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-38).

### VIEW-39 — Kết quả cá nhân

Đường dẫn giao diện `/councils/results`. Tác nhân sử dụng gồm Sinh viên.

```text
Kết quả cá nhân
  Trạng thái tư cách  [Card]
  Thành phần và công thức  [Table]
  Góp ý chia sẻ  [Detail]
  In  [Button]
```

Chưa có điểm và điểm 0 có ý nghĩa khác nhau. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-39).

### VIEW-40 — Kết quả quản lý

Đường dẫn giao diện `/councils/results`. Tác nhân sử dụng gồm Văn phòng Khoa, Phòng Đào tạo, Quản trị viên.

```text
Kết quả quản lý
  Đợt và bộ lọc  [Filter]
  Bảng kết quả  [Table]
  Nhóm công bố  [CheckboxList]
  Xuất XLSX hoặc PDF  [Button]
```

Một nhóm lỗi thời làm lượt công bố dừng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-40).

### VIEW-41 — Thư viện công khai

Đường dẫn giao diện `/library`. Tác nhân sử dụng gồm Người chưa đăng nhập, Người dùng đăng nhập.

```text
Thư viện công khai
  Từ khóa  [InputText]
  Năm, học kỳ, đơn vị  [Select]
  Sắp xếp  [Select]
  Danh mục và trang  [List]
```

Không tìm thấy là tập rỗng, lỗi tải cần phản hồi riêng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-41).

### VIEW-42 — Chi tiết công trình

Đường dẫn giao diện `/library/:slug`. Tác nhân sử dụng gồm Người chưa đăng nhập, Người dùng đăng nhập.

```text
Chi tiết công trình
  Tiêu đề, tác giả, GVHD  [Text]
  Tóm tắt và từ khóa  [Text]
  Đọc hoặc tải PDF  [ButtonLink]
```

Không có tài liệu, cần đăng nhập và lỗi cấp URL có trạng thái riêng. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-42).

### VIEW-43 — Trang giới thiệu

Đường dẫn giao diện `/welcome`. Tác nhân sử dụng gồm Người chưa đăng nhập, Người dùng đăng nhập.

```text
Trang giới thiệu
  Thông tin sản phẩm  [Section]
  Đi tới thư viện hoặc đăng nhập  [Link]
  Hiện diện campus  [Status]
```

Hiện diện lỗi không suy ra số lượng bằng 0. Xem trường và thao tác trong [View Description](../4-view-descriptions/ViewDescription.md#view-43).


## 4. Quy tắc đọc trạng thái

Đang tải, tải lỗi và chưa có dữ liệu là ba trạng thái cần phân biệt. Dữ liệu đang ở nháp, đang chờ hoặc được phát hành có ý nghĩa nghiệp vụ riêng. Người dùng cần nhận phản hồi sau khi gửi để tránh hiểu việc nhấn nút là quyết định đã được ghi.

Màn hình chấm thể hiện mức tối đa bên cạnh điểm. Màn hình đổi tên thể hiện tên hiện tại cùng tên đề nghị. Màn hình lưu chiểu gắn trạng thái xác nhận với package. Màn hình kết quả thể hiện thành phần được công nhận và phiên bản công bố.

## Giao diện AI

Ứng dụng dịch vụ có thanh chuyển tab dùng chung và hộp thoại đặt khóa truy cập. Tác nhân vận hành đi từ tab quét hoặc kho nguồn tới job, sau đó mở báo cáo theo định danh.

### AI-VIEW-01 — Khóa truy cập dịch vụ

```text
Khóa truy cập dịch vụ
  API key  [InputText]
  Lưu khóa  [Button]
```

Frontend dịch vụ lưu khóa ở localStorage theo ugtm_api_key. Server tiếp tục kiểm tra khóa trên các API được bảo vệ.

### AI-VIEW-02 — Quét tài liệu

```text
Quét tài liệu
  Corpus  [InputText]
  Mã bài nộp  [InputText]
  Phiên bản  [Number]
  PDF hoặc DOCX  [File]
  Trạng thái job  [Status]
```

Chế độ quét mẫu chỉ hoạt động khi tính năng demo được cấu hình cho phép.

### AI-VIEW-03 — Báo cáo bằng chứng

```text
Báo cáo bằng chứng
  Báo cáo hiện tại  [Report]
  Độ phủ và tín hiệu  [Metrics]
  Nguồn và đoạn khớp  [EvidenceList]
  Làm mới báo cáo gần nhất  [Button]
```

Khi chưa có job trong phiên, chức năng làm mới phản hồi chưa có tác vụ để đọc.

### AI-VIEW-04 — Kho nguồn

```text
Kho nguồn
  Corpus  [InputText]
  Source key  [InputText]
  Phiên bản  [Number]
  Tệp nguồn  [File]
  Danh sách nguồn  [Table]
```

Lập chỉ mục trả định danh công việc để theo dõi, cần đối chiếu kết quả trước khi coi nguồn đã sẵn sàng.

### AI-VIEW-05 — Lịch sử công việc

```text
Lịch sử công việc
  Danh sách job  [Table]
  Mở báo cáo  [Button]
```

Báo cáo được nạp theo job đã chọn. Job đang chờ chưa có dữ liệu báo cáo hoàn tất.

### AI-VIEW-06 — Thông tin hệ thống AI

```text
Thông tin hệ thống AI
  Mô hình embedding và reranker  [Text]
  Kênh inference  [Status]
  Làm mới cấu hình  [Button]
```

Client-config công khai trả cờ và thông tin mô hình. Việc đọc được cấu hình chưa xác nhận năng lực GPU tại lúc có job.
