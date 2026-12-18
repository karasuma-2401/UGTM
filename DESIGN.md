# UGTM design context

Tệp này ghi nhận nền tảng giao diện từ source hiện tại, không phải một đợt redesign hay chứng nhận rằng UI đã đạt accessibility.

## Nền tảng hiện có

- React 19, TypeScript, Vite 8 và Tailwind CSS 3.
- Component dùng chung: `frontend/src/components/ui/`.
- Layout/điều hướng: `frontend/src/shared/layout/`.
- Token CSS: `frontend/src/styles/theme.css` (auth & biến nền chung); font chính đang khai báo là Inter với system fallback.
- Token ngữ nghĩa & HSL của Tailwind/shadcn nằm tập trung ở `frontend/src/index.css` (`:root` cho Light và `.dark` cho Dark), ánh xạ tại `frontend/tailwind.config.js` thành các namespace `surface-*`, `ink-*`, `line-*`, `brand-*` và `tone-*` (để đổi bảng màu trung tâm không cần lặp lại hàng loạt lớp `dark:` trên từng trang/component).
- **Bảng màu & Chế độ Sáng / Tối (`ugtm:theme`)**:
  - Hỗ trợ 2 chế độ `'light' | 'dark'` (mặc định `'light'`, bỏ chế độ `'system'`; lưu `localStorage['ugtm:theme']`, kích hoạt sớm trước React qua inline script trong `frontend/index.html` để tránh FOUC, đồng bộ `.dark` / `data-theme` / `colorScheme` trên `<html>` qua `ThemeProvider` tại `frontend/src/shared/theme/ThemeContext.tsx` và đồng bộ `ConfigProvider` của Ant Design trong `frontend/src/App.tsx`).
  - Khi chuyển chế độ qua thao tác bấm nút, áp dụng hiệu ứng lan tỏa hình tròn (`document.startViewTransition` với `clip-path: circle(...)` mở rộng từ tâm nút bấm trong `480ms`, `cubic-bezier(0.4, 0, 0.2, 1)`), tự động fallback chuyển trực tiếp khi trình duyệt không hỗ trợ hoặc bật `prefers-reduced-motion`.
  - **Light Mode**: Giữ nguyên bảng màu sáng chuẩn (`--surface-canvas` `#f8fafc`, `--surface-card` `#ffffff`, `--surface-subtle` `#f8fafc`, `--line-default` `#e2e8f0`, `--brand-ink` `#2054a5`, primary `#2563eb`).
  - **Dark Mode (Cool Slate Layered + Fluent 2 elevation)**: Phân tầng độ sâu theo sắc độ tối lạnh (`--surface-canvas` `#090d16`, `--surface-sidebar` `#0c1220`, `--surface-card` `#0f172a`, `--surface-elevated` `#162033`, `--surface-subtle` `#0b1120`, `--surface-muted` `#1e293b`, `--line-subtle` `#1e293b`, `--line-input` `#334155`, `--ink-primary` `#f1f5f9`, `--ink-muted` `#94a3b8`, `--ink-subtle` `#8c9ab0`, `--brand-ink` `#60a5fa`, `--brand-solid` `#2563eb`).
  - **Ngoại lệ tài liệu in & PDF**: `CouncilMinutePrintDocument.tsx`, khung xem trước giấy PDF và `@media print` luôn giữ giấy trắng / chữ đen bất kể chế độ giao diện.
- Màu primary hiện tại là xanh `#2563eb` (tối: `#3b82f6` cho Ant Design / `#60a5fa` `--brand-ink`). Ant Design vẫn được sử dụng ở một số nơi; kiểm tra component đang dùng trước khi thay đổi.
- Phong cách chủ đạo: **Modern Clean SaaS** — giữ bố cục tối giản, thoáng đãng kết hợp lớp nền phân tầng tinh tế (`bg-surface-canvas` + thẻ `bg-surface-card` viền `border-line/80` bóng đổ nhẹ), thanh tiêu đề kính mờ (`bg-surface-card/85 backdrop-blur-md`), nút chuyển giao diện `ThemeToggle` dạng nút tròn chỉ icon (`rounded-full`, `size-9`, hiện Mặt trăng khi đang Sáng / Mặt trời khi đang Tối, bấm đổi trực tiếp 1 chạm) cạnh điều hướng nhanh `Ctrl+K` (đồng thời có 2 lựa chọn `Sáng` / `Tối` bên trong `Ctrl+K`; không hiển thị trên `AuthLayout`), cùng bảng tổng quan dạng Bento Grid dùng dữ liệu thật từ API.
- Không sử dụng chữ chuyển sắc (`gradient-text`) cho tiêu đề hoặc số liệu; nhấn mạnh bằng độ đậm (`font-semibold`/`font-bold`) và tỷ lệ kích thước chữ.

## Cách mở rộng giao diện

- Tương đồng gắn với báo cáo cuối kỳ và phiên bản cụ thể. GVHD mở từ **Tiến độ sinh viên → chọn nhóm → Báo cáo cuối kỳ**; hộp thoại (`FinalReportSimilarityDialog`) hiển thị nhóm, tên đề tài, phiên bản/tệp và phần **Kiểm tra tương đồng** đồng bộ bề mặt `bg-surface-subtle/50` với `SimilarityReportDialog`. **Đề tài hướng dẫn** giữ liên kết phụ tới cùng dữ liệu.
- GVPB mở **Kiểm tra tương đồng** từ phiếu chấm phản biện bằng phiên bản được phân công, không nạp lịch sử các bản của nhóm. Menu **Tương đồng Hội đồng** và tiêu đề **Báo cáo tương đồng Hội đồng** phải nêu rõ phạm vi, tránh nhầm với nhóm đang hướng dẫn. Chỉ hiển thị nút quét lại khi API cho phép.
- Chi tiết kết quả tương đồng (`SimilarityReportPanel` + `SimilarityReview`):
  - Trạng thái `Completed` dùng dải xác nhận gọn 1 dòng thay cho khối stepper 3 bước đầy đủ (chỉ giữ `PipelineStepper` khi đang xếp hàng/xử lý/chờ GPU/lỗi).
  - Bốn chỉ số tổng quan và khối **Tài liệu tham khảo** dùng thẻ hairline 4 cột (`divide-x`/`divide-y`), nhấn màu ngữ nghĩa (`tone-danger-text`, `tone-warning-text`) khi có mục bất thường.
  - Khối **Sau rà soát** (`ReviewOverview`) hiển thị tỷ lệ điều chỉnh kèm huy hiệu chênh lệch so với AI ban đầu, nút `In / Lưu PDF` (mẫu in A4 đơn sắc có bảng phân bổ và đối chiếu 2 cột), cùng nhóm nút chuyển tab thu gọn/mở rộng (`Theo nguồn`, `Theo chương`, `Lịch sử đánh giá`) với thanh tỷ lệ ngang; khi lọc theo nguồn/chương, chip bỏ lọc tích hợp ngay trên thanh công cụ danh sách đoạn đối chiếu.
  - Thẻ đoạn đối chiếu (`FindingCard`) highlight câu trùng bằng `<mark>` thích ứng sáng/tối (`bg-amber-200/85 dark:bg-amber-400/25`), nhãn phân loại dạng pill, nút mở trang PDF và form đánh giá giảng viên dạng nút chọn phân tông màu (`Hợp lệ`, `Cần xem xét`, `Loại khỏi tỷ lệ`, `Hủy đánh giá`) kèm đếm ký tự nhận xét.

- Sidebar dùng nền slate-50, chữ menu 13px theo `--font-size-md`, icon Lucide 16px nét 1.75 và hàng 36px trên desktop / tối thiểu 44px trên mobile. Mục đang chọn dùng nền primary/10, chữ và icon primary, không gradient hoặc bóng. Giữ logo và tên ứng dụng ở dòng dưới. Nút thu gọn/mở rộng desktop là chevron đơn trái/phải trong nút tròn 28px nằm vắt qua mép phải sidebar, tâm cách đỉnh 64px, theo ảnh tham chiếu của người dùng; không đặt trong thanh tiêu đề nội dung hoặc dưới logo.
- Điều hướng chia thành Tổng quan, Tổ chức & kế hoạch, Đề tài & hướng dẫn, Tiến độ & đánh giá và Hệ thống; giữ nguyên route và phân quyền. Admin có nhóm đóng/mở, lưu trạng thái theo tài khoản và tự mở nhóm khi chuyển tới trang bên trong; vai trò có ít mục dùng danh sách chia nhóm. Dải icon trên desktop vẫn hiển thị mọi liên kết được phép; mobile luôn có nhãn đầy đủ, đóng bằng Escape và giữ focus trong menu khi mở.
- Thông tin đợt ở sidebar dùng vùng gọn có đường phân cách, không bọc nhiều thẻ. Giữ tên/năm/học kỳ của tất cả đợt hiện hành từ API cùng trạng thái loading, lỗi/thử lại và thiếu quyền.

- Trang tài khoản dùng header gọn, thống kê dạng bộ lọc nhanh và thanh lọc sát danh sách. Hàng bảng khoảng 72px trên desktop; màn hình nhỏ chuyển thành danh sách gọn. Thao tác thay đổi trạng thái nằm trong menu phụ và giữ bước xác nhận.
- Tab tài khoản liền nhau và sát mép thẻ. Nền tab, vạch chọn hàng và khung chọn vai trò trượt bằng transform trong 360ms; nội dung giữ nguyên vị trí. Khi giảm chuyển động, dấu chọn đổi vị trí ngay.
- Chuyển tab tài khoản ưu tiên commit route ngay (`navigate` với `flushSync`), hiển thị skeleton độc lập khi API đang tải. Không đợi hiệu ứng hoặc dữ liệu; router vẫn chặn rời trang nếu phân quyền chưa lưu. Ctrl/Cmd + bấm giữ hành vi mở liên kết của trình duyệt.
- Nhấp một lần chọn hàng tài khoản; nhấp đúp mở chi tiết giống nút Chi tiết. Thao tác trên nút/menu trong hàng không kích hoạt nhấp đúp của hàng. Bộ lọc và nhãn Vô hiệu hóa dùng màu đỏ, vẫn giữ tên trạng thái bằng chữ.
- Input và Select dùng viền xanh cùng ring xanh nhạt 2px khi focus; không chuyển tiếp outline mặc định. Combobox giữ viền focus khi con trỏ chuyển vào ô tìm kiếm; trường lỗi giữ màu đỏ.
- Phân trang dùng `TablePagination` chung: số trang hiện tại nền xanh, các trang lân cận và dấu “…” cho danh sách dài. Chọn số hàng bằng nhóm nút 10 / 20 / 50 thay dropdown native; giữ giá trị tùy chỉnh nếu trang đang dùng kích thước khác. Mobile dùng chỉ báo trang và nút đầu/trước/sau/cuối, bố cục xuống dòng để tránh tràn ngang.
- Thao tác Excel dùng xanh lá emerald: nút chính `success`, nút phụ `successOutline`, biểu tượng và vùng chọn file cùng tông. Giữ màu đỏ cho lỗi và màu xanh dương cho điều hướng hệ thống.
- Popup nhập sinh viên chia hai bước: chuẩn bị file mẫu và chọn danh sách. Vùng upload hỗ trợ bấm/kéo thả, đổi/xóa file, báo lỗi ngay với file rỗng/sai định dạng/quá 5 MB. Footer giữ trong tầm nhìn khi cuộn; khóa đóng/chỉnh file trong lúc nhập. Giữ giới hạn 5.000 sinh viên/lần và thông báo tài khoản chờ kích hoạt.
- Chi tiết tài khoản dùng `Dialog variant="drawer"` rộng 560px bên phải, toàn màn hình trên mobile. Header là avatar, tên và mã tài khoản; trạng thái nằm bên phải, căn giữa cụm tên/mã. Nội dung mở ở chế độ xem; nút Chỉnh sửa chuyển sang form trong cùng drawer. Nhãn vai trò căn phải cùng hàng tiêu đề. Header/footer giữ khi cuộn.
- Tạo tài khoản dùng popup giữa màn hình, tiêu đề một cấp, trường bắt buộc có dấu *, giải thích email kích hoạt và lựa chọn vai trò theo nhóm. Form chỉ bật Lưu khi có thay đổi; giữ dữ liệu nếu lỗi, xác nhận trước khi đóng/hủy/rời trang với thay đổi chưa lưu và chặn thao tác khi đang lưu. Drawer trượt từ phải trong 360ms; giảm chuyển động dùng opacity 120ms.
- Hộp thoại xác nhận (`ConfirmDialog`) dùng bố cục tối giản không icon theo phong cách sản phẩm thực tế: tiêu đề căn giữa phía trên đường kẻ ngang phân cách rõ nét (`border-slate-300`), nội dung giải thích và đối tượng tác động căn trái bên dưới, cụm nút Hủy và Xác nhận căn phải gọn gàng ở góc dưới (mobile tự xếp chồng).
- Trang Tài khoản & Phân quyền dùng gradient nhận diện ở năm điểm: dải 4px trên PageHeader, gạch chân 2px của tab đang chọn (dùng `--gradient-brand`), nền header drawer xanh nhạt → trắng → cam nhạt, viền chuyển sắc mảnh với nền sáng cho vai trò đang chọn và nền chuyển sắc xanh nhạt cho avatar tài khoản. Giữ chữ màu đơn, màu trạng thái và Excel; không thêm gradient vào hàng dữ liệu hoặc các nút nghiệp vụ.
- Vai trò và phân hệ dùng tên tiếng Việt trên giao diện; mã gửi API giữ nguyên. Tên phân hệ quyền lấy từ `shared/config/modules.ts`. Phân quyền giữ thay đổi chưa lưu, cảnh báo khi chuyển vai trò/rời trang và khóa chỉnh sửa khi tải lỗi.
- Chuyển trang bắt đầu trước khi vẽ bằng `useLayoutEffect`, dịch 10px trong 360ms và giữ opacity từ 0.94 để tránh chớp nội dung. Đổi vai trò dùng panel dịch 8px/360ms; dialog mở dịch/zoom nhẹ trong 320ms, backdrop 260ms. Easing cho nội dung là `cubic-bezier(0.22, 1, 0.36, 1)`. Nút giữ phản hồi nhấn ngắn. Với `prefers-reduced-motion`, chỉ giữ opacity 0.97 → 1 trong 120ms, bỏ chuyển động vị trí/zoom.

- Ưu tiên tái sử dụng component và token hiện có; kiểm tra cả hai nguồn token trước khi thêm giá trị mới.
- Với chỉnh sửa cục bộ, giữ bố cục, nội dung nghiệp vụ và nhận diện ngoài phạm vi yêu cầu. Thay toàn bộ phong cách cần một yêu cầu redesign rõ ràng.
- Bảng và form cần nhãn rõ, focus bàn phím nhìn thấy được, phản hồi loading/lỗi và trạng thái không chỉ phân biệt bằng màu.
- Font size nhỏ hiện có trong source là hiện trạng cần đánh giá theo ngữ cảnh, không phải tiêu chuẩn để sao chép vào mọi màn hình mới.
- Kiểm tra giao diện hẹp, chuỗi tiếng Việt dài, dữ liệu thiếu và trạng thái disabled/pending của các thao tác bị ảnh hưởng.
- Nguồn tên người dùng, đợt, trạng thái và số liệu là API; không tự thêm thông tin giả định để làm đầy bố cục.

## Bằng chứng và cập nhật

- Trường ngày dùng `DatePicker`, trường ngày giờ dùng `DateTimePicker` từ `frontend/src/components/ui/calendar.tsx`; không dùng calendar của Ant Design.
- Calendar dùng tiếng Việt, tuần bắt đầu thứ Hai; hiển thị `dd/MM/yyyy` và giờ 24 giờ. Giá trị controlled giữ `yyyy-MM-dd` hoặc `yyyy-MM-ddTHH:mm` theo giờ địa phương; chuyển đổi UTC thuộc adapter nghiệp vụ.
- Tiêu đề calendar chuyển tầng ngày → tháng → năm theo thập niên; chọn năm → tháng → ngày để quay lại. Không dùng dropdown cho tháng/năm; các nút điều hướng đổi tháng, năm hoặc thập niên theo tầng đang mở.
- Chuyển tầng calendar dùng zoom/fade 200ms theo chiều mở rộng hoặc đi vào chi tiết; `prefers-reduced-motion` dùng phản hồi opacity 80ms, không zoom.
- Giữ `min`, `max`, `required`, `disabled` và nhãn truy cập khi tích hợp. Popup dùng Popover API để hiển thị trên native dialog; hỗ trợ phím mũi tên, Home/End, PageUp/PageDown và Escape.

Trước khi sửa UI, xem component và giao diện được render. Sau khi sửa, kiểm tra các viewport và trạng thái có liên quan, lưu ảnh/trace trong `artifacts/playwright/` nếu cần.

Khi một quyết định thiết kế được chấp nhận, cập nhật tệp này hoặc nguồn token/component tương ứng. Kết quả tra cứu từ skill là gợi ý; không tự ghi đè các quyết định hiện có.

## Thông báo và phản hồi

Toast dùng Sonner qua API chung `notify`, giao diện Tailwind và nội dung tiếng Việt. Thành công/thông tin tự đóng sau 5 giây; cảnh báo/lỗi/có thao tác giữ đến khi đóng. Tối đa ba toast hiển thị, không tạo trùng cùng nội dung. Giữ lỗi nhập liệu cạnh trường cùng summary có liên kết; lỗi tải và cảnh báo cần xử lý lâu dài dùng InlineAlert tại vùng bị ảnh hưởng. ConfirmDialog dành cho quyết định có hậu quả, warning dùng amber. Không thay inbox nghiệp vụ bằng toast. Quy ước và ví dụ: [docs/notifications.md](docs/notifications.md).

Toast dùng thẻ trắng bo góc 12px, viền và bóng nhẹ, icon tròn đặc căn giữa cạnh nội dung. Giữ màu thành công emerald, thông tin blue, cảnh báo amber và lỗi rose; bỏ dải màu cố định phía trên. Toast tự đóng có thanh thời gian 3px ở cạnh dưới, co dần theo thời gian và tạm dừng cùng Sonner khi hover, focus hoặc tab bị ẩn. Toast giữ đến khi đóng và loading không hiển thị thanh đếm ngược. Khi giảm chuyển động, thanh cập nhật theo nhịp giây. Nhiều toast xếp chồng và mở rộng khi hover hoặc dùng F8.

## Quản lý đề tài & Hướng dẫn khóa luận

- Thẻ phân đoạn chuyển trạng thái (`StatusTabs`):
  - Kế thừa và chuẩn hóa component `StatusTabs` (`frontend/src/components/ui/status-tabs.tsx`) dùng chung cho toàn bộ hệ thống (Tài khoản người dùng, Đề xuất đề tài, Đề tài hướng dẫn).
  - Sử dụng thẻ trượt mượt mà bằng phần cứng (`translate3d`, `width`, cubic-bezier `(0.16, 1, 0.3, 1)` 220ms), nền `bg-slate-100/90`, indicator `bg-white shadow-2xs border border-slate-200/90`, huy hiệu đếm số lượng dạng pill với số định dạng theo locale tiếng Việt (`tabular-nums`).
- Thẻ Bento cột phải (4 cột) trên trang Đề tài:
  - Cụm thống kê (`StatisticsBar` dạng `layout="card"`): Dùng lưới 2 cột (`grid-cols-2 gap-2.5`) hoặc 3 cột cân đối, tuyệt đối không dồn 4 ô vào một hàng ngang hẹp khiến nhãn bị co rút thành 1 ký tự (`T`, `C`, `N`, `S`).
  - Danh sách quy định/chính sách: Căn chỉnh `items-start` với nhãn tự động xuống hàng mềm mại (`leading-snug break-words`), nghiêm cấm áp dụng `whitespace-nowrap` khiến nội dung tràn qua mép thẻ (out khỏi vùng chứa chữ).
- Bảng dữ liệu và định danh thực thể:
  - Hệ thống Component Bảng dữ liệu chuẩn (`frontend/src/components/ui/table.tsx`):
    - Khung bảng chuẩn Modern Clean SaaS: Container bo góc lớn (`rounded-2xl border border-slate-200/80 bg-white shadow-xs`), hàng tiêu đề kính mờ dính (`sticky top-0 z-10 bg-slate-50/90 backdrop-blur-xs border-b border-slate-200/80`), đường phân dòng tinh tế (`divide-slate-100`).
    - Tiêu đề cột hỗ trợ sắp xếp tương tác (`TableHead sortable`): Tích hợp chỉ báo trạng thái `aria-sort`, chuyển đổi linh hoạt tăng dần (`ArrowUp`), giảm dần (`ArrowDown`) hoặc chưa chọn (`ArrowUpDown`), hỗ trợ tooltip hướng dẫn và phím bấm thân thiện.
    - Phân tầng thông tin 2 lớp (2-Tier Typography): Hàng dữ liệu áp dụng dòng chính chữ đậm (`font-semibold text-slate-900 line-clamp-2`) và dòng phụ chú thích thanh nhã (`text-xs text-slate-500 font-normal`) cho tên tiếng Anh, đợt hoặc ngày tạo.
    - Thanh thao tác hàng loạt nổi (`TableFloatingBar` - `frontend/src/components/ui/table-floating-bar.tsx`): Dock nổi cố định đáy giữa màn hình (`fixed bottom-6 left-1/2 -translate-x-1/2 z-40`), nền kính mờ (`bg-white/95 backdrop-blur-md`), viền bo tròn mềm mại (`rounded-2xl border border-slate-200/90 shadow-xl`), hiển thị số lượng chọn (`Đã chọn: N`), nhóm nút hành động hàng loạt và nút Bỏ chọn (hỗ trợ phím Escape).
    - Cụm Avatar xếp lớp (`AvatarGroup` - `frontend/src/components/ui/avatar-group.tsx`): Vòng tròn avatar xếp chồng âm (`-space-x-2`), viền trắng nổi (`ring-2 ring-white`), bảng màu pastel hài hòa dựa trên mã băm của tên, huy hiệu hiển thị số lượng vượt mức `+N` và tooltip tên/MSSV chi tiết khi hover.
    - Trạng thái bảng rỗng chuẩn (`TableEmpty`): Hiển thị icon trực quan, tiêu đề và giải thích thân thiện, đi kèm nút bỏ bộ lọc nhanh.
    - Thanh chip bộ lọc kích hoạt (`TableActiveFilters`, `TableFilterChip`): Hiển thị các tiêu chí lọc đang chọn dưới dạng chip có thể bỏ nhanh bằng nút `✕`.
    - Trải nghiệm tương tác dòng (Row UX & Motion): Hỗ trợ nhấp đúp (`onDoubleClick`) để mở modal chi tiết thực thể tức thì; hiệu ứng vạch trượt chỉ báo dòng chọn (`SelectionIndicator` variant="rail") trượt mượt mà giữa các hàng.
    - Nút thao tác tối giản (Clean Minimal Action): Nút xem chi tiết trên bảng chỉ hiển thị nhãn chữ ngắn gọn `Xem` (không dùng icon con mắt `Eye` gây nhiễu thị giác), viền `variant="outline"` bo cong thanh thoát.
    - Chỉ bật lựa chọn hàng loạt khi các hành động thực sự xử lý nhiều mục. Trang đề tài của giảng viên dùng chọn một dòng; thẩm định/công bố vẫn theo phạm vi được API hỗ trợ.
  - Hộp chọn thả xuống chuẩn (`Select` - `frontend/src/components/ui/select.tsx`): Kế thừa phong cách Fluent SaaS từ trang Roster (`rounded-xl`, `w-max min-w-full sm:max-w-md shadow-lg`, item `rounded-lg py-2 px-3 hover:bg-slate-50`, vạch chọn `Check` màu xanh primary bên phải).
  - Không dùng số thứ tự theo trang làm mã nhóm. Khi chưa có mã nghiệp vụ, dùng UUID rút gọn ổn định và cho xem định danh đầy đủ trong chi tiết; giảm các icon trang trí lặp lại.
  - Phân tầng giao diện & chống trùng lặp bộ lọc: Khi cụm thẻ Bento phía trên đã có các ô thống kê đóng vai trò bộ lọc nhanh trạng thái (`StatisticsBar`), tuyệt đối không lặp lại cụm tab trạng thái (`StatusTabs`) thứ hai ở đầu bảng; loại bỏ các chỉ báo xoay tải giật cục (`Đang làm mới...`), thay bằng hiệu ứng chuyển mờ `opacity-60 transition-opacity` êm dịu trên bảng.
  - Phân trang: Luôn sử dụng component chuẩn `<TablePagination>` với thuộc tính `onPageSizeChange` tích hợp sẵn nút phân đoạn (`[ 10 ] [ 20 ] [ 50 ]`); không tự viết thêm các thẻ `<select>` lẻ tẻ trên giao diện.

## Quản lý đợt & Kế hoạch đào tạo

- Phong cách chủ đạo của trang Khởi tạo đợt & Deadline (`/academic/periods`): Kết hợp **Modern Clean SaaS** và **Fluent Design** — tối giản, thanh lịch, nền slate canvas thoáng đãng, thẻ `bg-white` phẳng viền `border-slate-200/80` bo góc 16px (`rounded-2xl`), triệt tiêu hoàn toàn tình trạng thẻ lồng thẻ (card soup) và nhãn chú thích thừa.
- Điểm nhấn nhận diện (Brand Accent): Sử dụng màu xanh primary (`#2563eb`) và dải gradient chuyển sắc nhận diện từ xanh dương `#2054A5` sang cam `#FA7921` (`linear-gradient(90deg, #2054a5 0%, #2563eb 55%, #fa7921 100%)` hoặc `--gradient-brand`) trên thanh accent đỉnh của `PageHeader`, viền/hover active và vạch trạng thái; tuyệt đối không áp dụng gradient lên văn bản nội dung (`gradient-text`) hoặc hàng dữ liệu.
- Dòng thời gian kế hoạch (`PeriodTimeline`):
  - Dải tiến trình phân đoạn ngang dùng bảng màu trung tính Tonal Slate (`bg-slate-100/70` bọc các pill `bg-white/95`), thay thế hoàn toàn bảng màu sặc sỡ đa sắc trước đây.
  - Áp dụng thang tỷ lệ trọng số động (weighted flex scaling) kết hợp `min-width: 78px` và `whitespace-nowrap`, đảm bảo các giai đoạn ngắn 1 tuần (*Đề xuất, Đăng ký, Giữa kỳ, Công bố*) luôn hiển thị trọn vẹn tên mà không bao giờ bị cắt chữ `...`.
  - Hiệu ứng Fluent Motion: Chi tiết từng giai đoạn chỉ trượt xuống từ trên khi rê chuột vào dải tiến trình (`slide-in-from-top-3` với `animate-in fade-in duration-300 ease-out`), không giữ khung rỗng tĩnh khi chưa hover để giữ giao diện luôn gọn gàng.
- Cấu hình cổng thẩm định (`PeriodReviewGateDialog`):
  - Tự động điền trước (auto-prefill) các mốc gợi ý chuẩn suy diễn từ hạn nộp đề cương và giữa kỳ của đợt (`defaultSyllabusDeadline`, `defaultMidtermDeadline`), giải quyết dứt điểm lỗi trường trống `dd/mm/yyyy`.
  - Quy trình 3 bước trực quan: *Sinh viên nộp đề cương/báo cáo ban đầu ➔ Khoa / GV phản hồi & thẩm định ➔ Hạn chót đóng cổng & nộp hoàn thiện*.
- Biểu mẫu & điều hướng:
  - Dropdown chọn đợt mở rộng (`w-full sm:w-96 md:w-[440px]`), menu danh sách tự động co giãn theo độ dài nội dung (`w-max min-w-full sm:min-w-[440px] max-w-[90vw] sm:right-0 sm:left-auto`), hiển thị trọn vẹn tên đợt và học kỳ mà không bị cắt xén chữ `...`; `PageHeader` dùng cấu trúc `relative z-20` không có `overflow-hidden` để menu con hiển thị nổi.
  - Các mục trong dropdown dùng cỡ chữ `text-xs` (12px) đồng bộ tỉ lệ với nút trigger, góc bo mềm mại `rounded-lg`, hover `hover:bg-slate-50` thanh nhã, giữ nguyên cấu trúc văn bản thuần túy không lạm dụng icon hay nhãn trang trí rườm rà.
  - Nút bấm `Select` có `select-none` để tránh hiện con trỏ văn bản `|` khi tương tác.
- Trang Danh sách Sinh viên & Giảng viên (`/academic/roster`):
  - Áp dụng cấu trúc Bento Grid 8-4 cột đồng bộ phong cách Modern Clean SaaS + Fluent Design: Thẻ cấu hình tải tệp bên trái (8 cột) kết hợp Thẻ tiêu chuẩn danh sách dạng quy chuẩn đào tạo bên phải (4 cột).
  - Thẻ tiêu chuẩn danh sách bên phải (`RosterGuideCard`) sử dụng cấu trúc phân tầng thông tin đa lớp đồng bộ với `PeriodSummaryCard`: gồm 2 ô thông số kỹ thuật chuẩn (`Định dạng tệp`, `Cột bắt buộc`), cụm huy hiệu dữ liệu cột trực quan (`Mã số định danh`, `Họ và tên`, `Hộp thư @uit.edu.vn`, `Khoa / Đơn vị`) và danh mục nguyên tắc tài khoản/phân quyền dạng key-value cô đọng. Triệt tiêu hoàn toàn cảm giác trống trải cũng như tình trạng dồn ứ chữ hoặc lạm dụng icon hộp màu ("AI design").
  - Thẻ tiêu chuẩn danh sách bên phải (`RosterGuideCard`) sử dụng cấu trúc phân tầng thông tin đa lớp đồng bộ với `PeriodSummaryCard`: gồm 2 ô thông số kỹ thuật chuẩn (`Định dạng tệp`, `Cột bắt buộc`), cụm huy hiệu dữ liệu cột trực quan (`Mã số định danh`, `Họ và tên`, `Hộp thư @uit.edu.vn`, `Khoa / Đơn vị`) và danh mục nguyên tắc tài khoản/phân quyền dạng key-value cô đọng. Triệt tiêu hoàn toàn cảm giác trống trải cũng như tình trạng dồn ứ chữ hoặc lạm dụng icon hộp màu ("AI design").
  - Nghiêm cấm sử dụng các từ viết tắt gây khó hiểu: Dùng trọn vẹn "Sinh viên & Giảng viên" (thay cho "SV / GV"), "Mã số sinh viên" / "Mã số giảng viên" (thay cho "Mã SV / GV"), "Giảng viên hướng dẫn & phản biện" (thay cho "GVHD/GVPB"), "Học kỳ 1" (thay cho "HK1").
  - Phân loại đối tượng dùng Fluent Segmented Control có icon (`GraduationCap`, `Briefcase`) và `select-none`, chuyển đổi mượt mà giữa danh sách Sinh viên và Giảng viên.
  - Thao tác Excel dùng tông màu xanh lá Emerald chuẩn (`emerald-600`, `emerald-50`, `border-emerald-300`), hover nâng sắc độ nhẹ nhàng (`hover:bg-emerald-100 hover:border-emerald-400`), không đảo màu đột ngột sang nền đặc tối.
  - Vùng tải tệp Excel hỗ trợ kéo thả (`border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40`), hiển thị trạng thái tệp đã chọn với icon rõ ràng và nút đổi tệp nhanh.
  - Bảng đối chiếu xem trước có hàng tiêu đề tự động điều chỉnh theo vai trò đang chọn ("Mã số sinh viên" hoặc "Mã số giảng viên"), các huy hiệu trạng thái đối chiếu dạng pill có icon rõ nét (`Hợp lệ`, `Cần điều chỉnh`, `Trùng lặp mã trong tệp`).

## Đề tài hướng dẫn (`/topics/advising`)

Cập nhật 13/11/2026 theo lựa chọn sản phẩm: giữ luồng đăng ký hiện tại, không có bước GV phê duyệt tiếp nhận riêng.

- Hai tab `Đề tài của tôi` và `Nhóm & tiến độ`; giữ `NavigationTabs` và nhận diện hiện tại. Đổi tab giữ bộ lọc đợt; URL cũ registrations/advising vẫn mở được.
- Mỗi tab có một dải thống kê ngang và toolbar lọc gọn. Bỏ bố cục 8–4 với thẻ quy định cao đẩy bảng xuống; quy định đề xuất đặt trong vùng có thể mở rộng.
- Chỉ có một tầng điều hướng và một vùng chip bộ lọc đang áp dụng. Nhãn đợt của thống kê lấy từ bộ lọc đã áp dụng; trạng thái mặc định là Tất cả đợt khóa luận.
- Tab đề tài dùng chọn một dòng và các hành động tương ứng. Không dùng checkbox/chọn nhiều nếu API và UI chỉ xử lý một đề tài. Giữ cảnh báo thay đổi chưa lưu, bản lưu tạm và các bước xác nhận gửi thẩm định.
- Hai bảng desktop dùng chung `SelectionIndicator` dạng `rail` để thanh chọn trượt giữa các dòng trong 360ms; tắt thanh tĩnh của từng dòng bằng `hideSelectionMarker`. Giữ hỗ trợ `prefers-reduced-motion` của component chung.
- Hai bảng dùng `DataTable` trong `components/ui`: page khai báo cột/dữ liệu/callback, không lặp logic chọn dòng, animation và phân trang. `cell` và `renderMobileItem` giữ nội dung tùy chỉnh. `TableRow` ủy quyền cho `SelectableTableRow` để hành vi thống nhất. Xem [hướng dẫn DataTable](docs/frontend-data-table.md).
- Desktop nhấp một lần chọn dòng, nhấp đúp nội dung mở chi tiết; nút/menu/checkbox giữ hành vi riêng. Nút Xem mở trực tiếp, kể cả trên mobile. Đề tài sắp xếp tên/chỉ tiêu/ngày tạo trên server trước khi phân trang; mặc định ngày tạo giảm dần.
- Tab nhóm có phạm vi đang thực hiện / tất cả / hoàn thành / đã dừng, bộ lọc tiến độ và lời mời riêng; hỗ trợ mọi StudentGroupStatus, gồm Chờ phân công phản biện. Trạng thái nhóm khác trạng thái đề tài và xác nhận sinh viên.
- Danh sách nhóm lọc, sắp xếp và phân trang trên server. Lời mời hết hạn lấy kết luận từ server; không tự suy ra hiệu lực từ joinedAt hay giờ máy khách.
- Định danh nhóm dùng UUID rút gọn ổn định, đầy đủ trong tooltip/chi tiết; không gọi số thứ tự theo trang là mã nhóm.
- Desktop dùng bảng; màn hình nhỏ dùng danh sách gọn với tên đề tài, đợt, thành viên, tiến độ và nút Xem nhìn thấy được, không yêu cầu cuộn ngang cả bảng.
- Nút Xem giữ nền trắng, viền xám 1px, bo nhẹ `rounded-md` và bóng nhẹ theo ảnh người dùng. Tiêu đề có thể mở chi tiết phải là button hỗ trợ bàn phím.
- Chi tiết nhóm đọc theo groupId, gồm cả nhóm đã dừng. Các khối đề cương/giữa kỳ/cuối kỳ/milestones tải và thử lại độc lập; lỗi một phần không che những khối khác.
- Liên hệ Khoa ghi rõ là soạn/sao chép nội dung, chưa gửi yêu cầu; không có thao tác gửi giả.

## Quy chuẩn chung Modern Clean SaaS + Fluent Design (áp dụng toàn hệ thống)

Khi thiết kế màn hình mới hoặc nâng cấp giao diện hiện có trong UGTM, áp dụng thống nhất các nguyên tắc sau:

- **Ngôn ngữ thị giác & phân cấp**: Kết hợp **Modern Clean SaaS** và **Fluent Design** — dùng semantic color tokens (`bg-surface-canvas`, thẻ `bg-surface-card rounded-2xl border border-line/80 shadow-xs`, chữ `text-ink-*`, trạng thái `tone-*`), hạn chế thẻ lồng thẻ rườm rà và không lặp icon trang trí thừa.
- **Dùng Gradient để nhấn đúng chỗ**: Giữ dải gradient thương hiệu 4px làm điểm nhấn duy nhất ở `<PageHeader>` trên mỗi màn hình (không lặp lại dải gradient 4px ở các thẻ trạng thái hoặc tờ nội dung bên dưới khiến màn hình có cảm giác 2 header chồng nhau); giữ gradient tinh tế cho vạch chọn tab và khối xem trước công thức; không dùng `gradient-text` cho chữ tiêu đề/số liệu và không đổ nền gradient lên từng hàng dữ liệu.
- **Tiêu đề tối giản không gắn ô icon trang trí**: `<PageHeader>`, `<ListCardHeader>`, header của các thẻ nội dung và header của `Dialog` / `Drawer` sử dụng phân cấp chữ rõ ràng, không gắn ô icon vuông trang trí bên cạnh tiêu đề (prop `icon` đã được gỡ bỏ khỏi `PageHeader` và `ListCardHeader` để đảm bảo nhất quán lâu dài).
- **Bảng dữ liệu thống nhất (`DataTable`)**:
  - Sử dụng `DataTable` (`frontend/src/components/ui/data-table.tsx`), cột sắp xếp qua `TableHead sortable` (sort phía server khi có phân trang), hiệu ứng chọn dòng `SelectionIndicator`, `TableFloatingBar` nổi ở đáy giữa màn hình khi chọn bản ghi, và `TablePagination` chuẩn (`10 / 20 / 50`).
  - Các cột tiêu đề ngắn (`STT`, `MSSV`, `Trạng thái`, `Kết quả`, `Lần truy cập`, `Thao tác`) giữ `whitespace-nowrap` để không tách chữ thành 2 dòng.
  - Nút mở chi tiết trên hàng bảng thống nhất nhãn chữ gọn `"Xem"` (`variant="outline"`, `rounded-md`, không kèm icon con mắt).
- **Avatar thực thể đồng bộ**: Dùng `Avatar` (`frontend/src/components/ui/avatar.tsx`) dạng tròn (`rounded-full ring-2 ring-white`) phối màu pastel theo hash tên; trạng thái vô hiệu hóa chuyển sang tông trung tính.
- **Popover / Select / Menu ngữ cảnh**: Khung menu thả xuống dùng `w-max` kết hợp giới hạn tràn màn hình (`max-w-[calc(100vw-16px)]`) để ôm khít nội dung chữ, không dư khoảng trắng bên phải và không cắt chữ. Nhãn hành động giữ ngắn gọn, trực tiếp (ví dụ `"Vô hiệu hóa"` thay vì `"Vô hiệu hóa tài khoản"`).
- **Thao tác Excel / CSV**: Nút nhập/xuất bảng tính dùng tông màu xanh lá emerald (`variant="success"` / `variant="successOutline"`) kèm icon bảng tính (`FileSpreadsheet`) đồng nhất toàn hệ thống.
- **Xem chi tiết nhiều nội dung & Lịch sử**: Không đổ trực tiếp khối dữ liệu chi tiết hoặc lịch sử phiên bản ra trang chính; mở qua `Dialog` (modal hoặc drawer) có chế độ chỉ đọc rõ ràng (ví dụ nhãn `"Chế độ chỉ đọc"`).
- **Khối công thức & danh sách chip tóm tắt**: Không tạo thanh cuộn ngang (`overflow-x-auto`); tối ưu khoảng cách, kích thước chữ và breakpoint responsive (`lg:`, `min-[1440px]:`, `2xl:`) để nhóm thành phần tiêu chuẩn hiển thị trọn vẹn trên **1 dòng** ở màn hình desktop, đồng thời giữ `flex-wrap` mềm mại trên màn hình nhỏ hoặc khi số lượng phần tử lớn.
- **Toast ổn định (`NotificationProvider` / Sonner)**: Giữ chiều cao/bố cục toast cố định khi rê chuột vào hoặc lúc thanh đếm ngược chạy để không bị giật/nhấp nháy giao diện.
- **Soạn thảo & hiển thị nội dung có định dạng (`RichTextEditor` / `RichTextContent`)**: Dùng bộ component dùng chung (`frontend/src/components/ui/rich-text-editor.tsx` và `rich-text-content.tsx`) theo WYSIWYG (TipTap xuất/nhận Markdown an toàn, render thuần React JSX không dùng `dangerouslySetInnerHTML`, hỗ trợ `stripRichText` cho tooltip bảng). Thanh công cụ gọn (`Bold`, `Italic`, `Underline`, danh sách `- ` / `1. `, trích dẫn `> `, liên kết kiểm tra scheme an toàn), có `toolbarExtra` cho nút ngữ cảnh (`Mẫu` dùng `popover="auto"`), và nút **Mở rộng** sang Focus Modal `<Dialog>` Top Layer (chỉ giữ 1 nút `Thu gọn` ở header dialog mở rộng, ẩn nút thu gọn trùng trong toolbar). Hỗ trợ cả chế độ giới hạn ký tự (`maxLength`, đếm `{serializedLength}/{maxLength}`) lẫn không giới hạn (đếm `{words} từ`).
- **Xem chi tiết thực thể nhiều nội dung (`TopicPreview` pattern)**: Tránh eyebrow kicker in hoa phía trên tiêu đề chính và tránh cụm 3 ô KPI đóng khung cứng dễ gãy dòng; đặt tiêu đề chính kèm phụ đề nghiêng thanh thoát, theo sau là dải metadata gọn dùng `Avatar` tròn pastel cùng pill ngữ cảnh (đợt, chỉ tiêu). Phân tách thị giác giữa phần **mô tả tự do** (văn bản thoáng qua `RichTextContent`) và phần **tiêu chí/yêu cầu** (đặt trong vùng nền dịu `bg-slate-50/70 rounded-xl`, tự chuyển các dòng gạch đầu dòng thành danh sách bullet kèm huy hiệu đếm `{N} tiêu chí`).

## Cấu hình điểm (`/admin/grade-config`)

- `PageHeader` của `ScoreConfigPage` dùng `accent` và giữ tiêu đề tối giản không gắn icon trang trí đầu trang.
- Lịch sử phiên bản cấu hình điểm mở qua modal `ScoreConfigHistoryDialog` cho phép chọn phiên bản và xem chi tiết ở chế độ chỉ đọc (`Chế độ chỉ đọc`) với nút `Quay lại danh sách`, thay vì đổ trực tiếp cấu hình cũ ra trang chính.
- Khối **Xem trước cách tính** ở chân `ScoreComponentTable` dùng dải accent gradient phía trên, nền chuyển sắc nhẹ và phân tách trực quan: tên + trọng số trong pill gradient xanh dương (`font-medium` cho tên, `font-semibold tabular-nums` cho trọng số), mẫu số chia trong pill gradient cam/hổ phách. Không dùng scroll ngang; căn chỉnh breakpoint riêng cho cả chế độ `Weighted` và `Percentage` (`%`) để bộ thành phần tiêu chuẩn hiển thị gọn trên 1 dòng ở desktop và tự xuống dòng gọn trên mobile.

## Tài khoản, Phân quyền & Nhật ký hệ thống (`/modules/identity/students`, `/modules/identity/staff`, `/admin/audit-logs`)

- `UsersTable` và `AuditLogTable` dùng chung `DataTable` chuẩn với `Avatar` tròn pastel, nút `"Xem"` đồng bộ, header cột ngắn có `whitespace-nowrap`, hỗ trợ sort cột phía server và `TableFloatingBar` cho dòng đang chọn.
- Menu thao tác phụ trên `UsersTable` dùng `popover="auto"` với `w-max` tự co vừa nhãn chữ; thao tác vô hiệu hóa hiển thị nhãn `"Vô hiệu hóa"`.
- Nút `Xuất CSV` trên `AuditLogPage` sử dụng `variant="success"` kèm icon `FileSpreadsheet` đồng bộ phong cách Excel.

## Thẩm định & công bố đề tài (`/topics/review`)

- `TopicReviewTable` dùng chung `DataTable` (`frontend/src/components/ui/data-table.tsx`) với vạch chọn trượt `SelectionIndicator` (`variant="rail"`), hỗ trợ nhấp đúp hàng để mở chi tiết, checkbox hàng loạt chọn toàn bộ đề tài `Approved` cùng đợt hợp lệ, cột chỉ tiêu hiển thị số gọn kết hợp biểu tượng và huy hiệu `Có góp ý` dùng `stripRichText` làm tooltip.
- `TopicReviewDialog` dùng bố cục 2 cột (`minmax(0,1.1fr)_minmax(430px,1fr)`): cột trái hiển thị `TopicPreview` + `TopicReviewNote`; cột phải tách thẻ chọn quyết định thẩm định, khung `RichTextEditor` (giới hạn `maxLength={2000}`, nút `Mẫu` bật `popover="auto"` thoát khỏi vùng `overflow-hidden`) và chân nút hành động ghim cố định (`shrink-0 sticky bottom-0`).

## Biên bản hội đồng (`/councils/minutes`)

- `CouncilMinutesPage` sử dụng bố cục `Document-First + Audit Dock` (`xl:grid-cols-[minmax(0,1fr)_340px]`):
  - **Cột trái (`CouncilMinuteSheet`)**: Tờ biên bản điện tử nền trắng (`rounded-2xl border-slate-200/80`) giữ bề mặt giấy gọn sạch (không lặp dải gradient 4px đã có trên `PageHeader`), gồm khối tiêu đề hành chính, thẻ tóm tắt đề tài/sinh viên/Hội đồng, bảng tổng hợp đầu điểm đáp ứng đa màn hình (bảng 6 cột gọn cho `>=md` với căn giữa Avatar trên hàng không có phụ chú, thẻ xếp chồng cho `<md`), khối đối soát sai biệt & quyết định 3 trạng thái của Thư ký (`Chưa quyết định` / `Giữ nguyên tất cả` / `Loại một đầu điểm`), `RichTextEditor` cho góp ý sinh viên (`maxLength={2000}`), và khối chữ ký chính thức khi in.
  - **Cột phải (`CouncilMinuteAuditDock`)**: Thanh kiểm toán ghim cố định `340px` gồm 2 ô đối chiếu điểm **Trước điều chỉnh / Sau điều chỉnh** (`tabular-nums`, badge biến động `±0.xx`), khối **Diễn giải phép tính dạng Ledger** liệt kê từng thành phần (`GVHD`, `GVPB`, `Chủ tịch`, `Thư ký`, `Ủy viên` × trọng số, gạch ngang nhãn `Loại` khi loại trừ, tách dòng `Tổng tử số / Mẫu số` và `Làm tròn AwayFromZero`), danh sách điều kiện khóa biên bản, cùng nút Lưu nháp / Xác thực khóa / Mở khóa đặc biệt và chế độ **Xem bản in A4** (`window.print()`).
- Thanh chuyển nhanh nhóm bảo vệ cùng hội đồng + ngăn kéo `CouncilMinuteGroupDrawer` (`Dialog variant="drawer"`) hỗ trợ lọc theo 5 nhóm trạng thái và bảo vệ dữ liệu nháp qua `ConfirmDialog`. Liên kết nhanh `"Biên bản hội đồng"` đặt cạnh badge trạng thái trên `CouncilGradingPage` dẫn trực tiếp tới `?assignmentId=...`.

## Xin đổi tên đề tài (`/topics/rename`)

- `StudentRenameRequestPage` sử dụng bố cục `Fluent Clean Sheet` (`lg:grid-cols-[minmax(0,1fr)_340px]`):
  - `PageHeader` dùng `accent`, giữ tiêu đề tối giản không gắn icon trang trí, kèm badge trạng thái gửi đơn và nút `Làm mới`.
  - **Cột trái theo trạng thái (`State-Driven Sheet`)**:
    - Khi có đơn đang chờ duyệt: hiển thị trực tiếp phiếu theo dõi đơn đang xử lý (đối chiếu `TitleDiffText`, `RichTextContent` lý do và nút `Xem chi tiết`), không hiển thị form trống bị khóa.
    - Khi chưa đủ điều kiện giai đoạn hoặc ngoài hạn Tuần 3–10: hiển thị `InlineAlert` cảnh báo cùng tên đề tài hiện tại gọn gàng.
    - Khi đủ điều kiện soạn đơn: hiển thị `InlineAlert` khôi phục lý do từ chối gần nhất (nếu có, kèm nút `"Điền lại để sửa"`) hoặc thông báo mở khóa nộp lại Đề cương (`/thesis/proposal` khi có đơn `Completed`); phiếu soạn gồm tên hiện tại dạng tham chiếu phẳng, nút `"Lấy từ tên hiện tại"` ở tên tiếng Việt, `"Khôi phục tên EN gốc"`, khối **Xem trước thay đổi** chỉ mở khi có khác biệt thật (`TitleDiffText`), `RichTextEditor` cho lý do điều chỉnh, `FormErrorSummary` và chân nút gửi gắn liền trong cùng `Card`.
    - Bảo vệ nội dung đang soạn bằng `useBlocker` + `beforeunload` và `ConfirmDialog`.
  - **Lịch sử đơn của nhóm**: Dùng chung `DataTable` 4 cột gọn (`Tên đề xuất`, `Trạng thái`, `Ngày gửi`, `Thao tác` với nút `"Xem"`), hỗ trợ card xếp chồng trên `<lg` và mở `StudentRenameDetailDialog` (`Chế độ chỉ đọc`, hỗ trợ `"Dùng lại nội dung"` trên đơn bị từ chối).
  - **Cột phải (`StudentRenamePipelineDock`)**: Gom thành một thẻ Dock duy nhất `340px` phân chia bằng `divide-y divide-line-subtle`, gồm `ProgressBar` thời hạn Tuần 3–10, `RenameApprovalTimeline` dạng danh sách phẳng (`flat`, dùng chung với `RenameReviewDialog`) với khoảng cách các mốc cân đối, và thông tin nhóm/GVHD dạng key-value cô đọng.

## Hồ sơ lưu chiểu (/thesis/archival)

- `StudentArchivalPage` áp dụng bố cục **State-Driven Archival Dossier + Sticky 340px Readiness Rail** (`lg:grid-cols-[minmax(0,1fr)_340px]`):
  - `PageHeader` dùng `accent`, **không gắn icon** (`icon` bỏ trống đồng bộ với `AdvisorArchivalPage` và `ArchivalReviewPage`), kèm `StatusBadge`, badge phiên bản `v{n}` và nút `Làm mới`.
  - **Thanh tiến trình 3 bước (`ArchivalPipelineStrip`)**: Thay 3 thẻ hộp độc lập bằng dải tiến trình hairline 3 cột chia `divide-x`/`divide-y` (`Sinh viên nộp hồ sơ` -> `GVHD xác nhận` -> `Khoa nghiệm thu`) phản ánh trực tiếp trạng thái đang xử lý, cần bổ sung hoặc đã hoàn tất kèm mốc thời gian.
  - **Cột trái thích ứng theo trạng thái**:
    - *Chưa mở cổng (`Blocked`)*: Hiển thị `InlineAlert` nguyên nhân chặn, bảng key-value 3 điều kiện (`Đợt khóa luận`, `Cổng lưu chiểu GĐ 7`, `Biên bản Hội đồng`), tên đề tài và liên kết nhanh (`/thesis/final-report`, `/thesis/results`), không render form tải tệp bị vô hiệu hóa.
    - *Được phép nộp/cập nhật (`NotSubmitted`, `NeedRevision`, hoặc `Submitted` đang chờ duyệt)*: Hiển thị `InlineAlert` phản hồi yêu cầu bổ sung (nếu `NeedRevision`) hoặc lưu ý cập nhật trước khi GVHD duyệt (nếu `Submitted`); hợp nhất toàn bộ form trong một `Card` chia `divide-y divide-line-subtle` gồm hai ô kéo-thả `ArchivalFileDropSlot` (đồng bộ `ThesisFileTypeIcon`, nút `<Eye />` xem trước `PdfPreviewDialog` cho cả tệp chọn cục bộ qua Object URL lẫn bản đang lưu trên máy chủ), hai cột `Tóm tắt & Từ khóa song ngữ` VI/EN kèm bộ đếm từ/ký tự (`tabular-nums`) và xem trước thẻ từ khóa (`parseArchivalKeywords`), cùng chân action bar tích hợp (`Hoàn tác bản nháp` + nút nộp mở `ConfirmDialog`). Bảo vệ dữ liệu chưa nộp qua `useBlocker` và `beforeunload`.
    - *Đã khóa / Đã nghiệm thu (`AdvisorConfirmed`, `ArchiveConfirmed`)*: Chuyển sang chế độ hồ sơ đã lưu chỉ đọc với `InlineAlert` xác nhận, cặp thẻ tệp dùng `ThesisFileTypeIcon` + `PdfPreviewDialog` (`Xem trước`) + `Tải xuống`, và bản tóm tắt + thẻ từ khóa song ngữ có thu gọn/mở rộng.
  - **Cột phải (`ArchivalDossierSidebar`)**: Dock ghim cố định `340px` chia `divide-y divide-line-subtle` gom kiểm tra điều kiện (`x/4`), hạn nộp GĐ 7, góp ý sau bảo vệ, GVHD + `AvatarGroup` thành viên nhóm, và nút mở `ArchivalHistoryDialog` (đã kích hoạt `onPreviewPdf` đồng bộ với GVHD/Khoa).

## Hồ sơ cá nhân (`/profile`)

- `ProfilePage` áp dụng bố cục **State-Driven Identity Hub + Sticky 340px Security Dock** (`lg:grid-cols-[minmax(0,1fr)_340px]`) đồng bộ hoàn toàn với `StudentArchivalPage` và `StudentResultsPage`:
  - `PageHeader` dùng `compact` + `accent` (không gắn icon trang trí), hiển thị họ tên, email, mã định danh (`tabular-nums`), `StatusBadge` trạng thái tài khoản, huy hiệu `Cần đổi mật khẩu` (khi `mustChangePassword = true`) và `NavigationTabs` (`SelectionIndicator` trượt 360ms, chỉ dùng chữ không gắn icon tab) chuyển giữa 3 tab: `Hồ sơ và Quyền hạn`, `Mật khẩu và Bảo mật`, `Phiên và Nhật ký`.
  - **Tab `Hồ sơ và Quyền hạn`**: Gộp trong một `Card divide-y divide-line-subtle` gồm:
    - *Thông tin định danh và Liên hệ*: Giữ cố định họ tên, email, MSSV/MCB (kèm nút sao chép 1 chạm phản hồi 2 giây) và cho phép tự cập nhật **Số điện thoại liên hệ** qua `PATCH /api/identity/auth/me` (thanh action xuất hiện khi có thay đổi + bảo vệ dữ liệu chưa lưu bằng `useBlocker` và `beforeunload`).
    - *Dải 4 mốc hoạt động tài khoản hairline*: `Ngày tạo tài khoản` → `Kích hoạt email` → `Đổi mật khẩu cuối` → `Đăng nhập gần nhất` (`divide-x`).
    - *Phân hệ và Quyền truy cập (Chỉ đọc)*: Ô lọc tìm kiếm nhanh và lưới 2 cột hiển thị quyền thực tế của tài khoản gom nhóm theo phân hệ kèm `ProgressBar` tỷ trọng.
  - **Tab `Mật khẩu và Bảo mật`**: Cảnh báo `InlineAlert` ưu tiên khi `mustChangePassword = true`, tái sử dụng `PasswordField`, `PasswordFields` và `PasswordStrength` (`showRules`), ghi chú gọn việc thu hồi toàn bộ phiên và nút `Đổi mật khẩu`.
  - **Tab `Phiên và Nhật ký`**: Gộp danh sách phiên đăng nhập (tự phân tích User-Agent thành icon thiết bị + trình duyệt/OS, nhãn `Phiên hiện tại` có chấm emerald pulse, 2 thanh `ProgressBar` hạn nhàn rỗi 7 ngày / hạn tối đa 30 ngày, nút làm mới/thu hồi/đăng xuất tất cả căn phải qua `ConfirmDialog`) và khu vực **Nhật ký hoạt động bảo mật** gồm biểu đồ mật độ 36 tuần (`ActivityContributionGrid` co giãn đầy chiều rộng thẻ — bấm vào ô ngày để lọc, có viền cảnh báo cho ngày có đăng nhập lỗi/từ chối), cảnh báo 7 ngày gần nhất, chip lọc nhóm sự kiện (`Tất cả`, `Đăng nhập`, `Mật khẩu`, `Phiên`, `Hồ sơ`), dòng thời gian gom nhóm theo tháng và hành động kiểu GitHub (`ActivityTimelineFeed`, có thể mở rộng xem từng mốc giờ/kết quả) và nút `Xem thêm sự kiện` từ `GET /api/identity/auth/activity` + `/activity/summary`.
  - **Cột phải (`ProfileSecuritySidebar`)**: Dock ghim cố định `340px` chia `divide-y divide-line-subtle` gồm **Sức khỏe bảo mật** tính từ trạng thái thật (`X/4 tiêu chí`), **Vai trò được cấp** (`SYSTEM_ROLES`) và **Ngữ cảnh khóa luận theo vai trò** (`ProfileThesisContextSection` hiển thị đề tài/nhóm cho Sinh viên hoặc số đề tài/nhóm hướng dẫn cho Giảng viên).
- Truy cập từ vùng tài khoản ở đáy Sidebar (`AppLayout.tsx`, tách riêng khỏi nút Đăng xuất) hoặc phím tắt `Ctrl+K` (*Hồ sơ cá nhân*); tự động hiển thị `InlineAlert` nhắc đổi mật khẩu ở đầu `<main>` trên các trang khác khi `mustChangePassword = true`.

## Phân công phản biện (`/councils/reviewer-assignments`)

- Dùng `PageHeader compact accent` cùng bộ chọn đợt và nút làm mới. Danh sách dùng `DataTable` chung, bộ lọc tích hợp trong cùng thẻ, `SelectionIndicator` chọn một hàng, `StatusBadge` và nút `Xem`; định danh nhóm lấy UUID rút gọn ổn định.
- Desktop lớn dùng danh sách bên trái và dock 340px bên phải, gộp thông tin hồ sơ, `Avatar` thành viên và form phân công trong một `Card divide-y`. Chọn giảng viên bằng `Select searchable` chung, tìm theo tên/mã, không dùng native select.
- Màn hình nhỏ chuyển bảng thành danh sách, đặt hồ sơ và form ngay sau danh sách, trước phần kiểm tra tương đồng. Lỗi danh sách/giảng viên có nút thử lại; khóa thao tác liên quan khi đang phân công.

## Kết quả khóa luận (`/councils/results`)

- `StudentResultsPage` áp dụng bố cục **Official Score Transcript + Adaptive Gate Tracker** (`lg:grid-cols-[minmax(0,1fr)_340px]`):
  - `PageHeader` dùng `accent`, **không gắn icon** (đồng bộ với `AcademicResultsPage`, `StudentArchivalPage`, `StudentRenameRequestPage`), kèm `StatusBadge`, nút `In phiếu điểm` (khi đã công bố) và nút `Làm mới`.
  - **Cột trái thích ứng theo trạng thái**:
    - *Chưa mở điểm (`Locked`)*: Thay bảng 4 cột chứa cột `"Tiếp theo"` trống và thẻ khóa tách rời bằng một `Card` chia `divide-y divide-line-subtle` gồm `InlineAlert` lý do khóa, trình theo dõi **2 điều kiện mở bảng điểm** (`Khoa xác nhận lưu chiểu` -> liên kết `/thesis/archival`, `Khoa công bố kết quả` -> liên kết `/thesis/final-report`) và góp ý sau bảo vệ (nếu có).
    - *Đã công bố (`PublishedToStudent`)*: Hiển thị **Phiếu kết quả chính thức** thống nhất (`Card divide-y`) gồm băng tổng hợp 3 chỉ số (`Điểm tổng kết · Thang 10`, `Quy đổi · Thang 4`, `Xếp loại học lực tham khảo`) + công thức tổng hợp; bảng phân rã nguồn điểm có thanh tỷ trọng % (`computeWeightSharePercent`) cho desktop (`>=md`) và danh sách thẻ xếp chồng (`<md`); góp ý sau bảo vệ; và chân nút `In phiếu kết quả (A4)` (`window.print()`).
  - **Cột phải (`StudentResultsSidebar`)**: Dock ghim cố định `340px` chia `divide-y divide-line-subtle` hiển thị thông tin đề tài/đợt/mốc công bố/nghiệm thu, `AvatarGroup` thành viên & GVHD, điều kiện/căn cứ và liên kết `/thesis/archival` + `/thesis/final-report`.
  - **Bản in A4 (`StudentTranscriptPrintDocument`)**: Mẫu đơn sắc chuẩn A4 (`hidden print:block`) phối hợp với `print:hidden` trên khung ứng dụng và `@media print` trong `index.css`.
