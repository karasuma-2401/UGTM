# Landing page và kho khóa luận

## Đường dẫn

- `/`: khách xem landing page; tài khoản đã xác thực chuyển tới `/dashboard`.
- `/welcome`: luôn mở landing page, kể cả khi đã đăng nhập.
- `/dashboard`: dashboard cũ; các đường dẫn nghiệp vụ khác không đổi.
- `/library`: tra cứu công khai, bộ lọc lưu trong URL.
- `/library/:slug`: metadata công khai; đăng nhập để lấy PDF được duyệt công bố.

Chạy frontend: `npm --prefix frontend run dev`. API dùng `VITE_API_BASE_URL`, mặc định development `http://localhost:5287`.

## Công bố metadata và tài liệu

Backend đọc metadata từ database nghiệp vụ: hồ sơ `ArchiveConfirmed` có thời điểm xác nhận không ở tương lai tự xuất hiện trên landing page và `/library`. Metadata gồm tên đề tài, tóm tắt/từ khóa tiếng Việt, tên thành viên đã xác nhận, GVHD, năm học và học kỳ của đợt. Hồ sơ chưa được Khoa xác nhận không xuất hiện. Hồ sơ thiếu đề tài, năm học, tóm tắt hoặc tên tác giả chưa đủ để hiển thị. Schema hiện chưa có khoa/ngành nên trường đó để trống, không tự suy đoán. Link công khai dùng slug ổn định không chứa ID hồ sơ gốc.

Việc hiển thị không phụ thuộc vào database vector, trạng thái indexing hay dịch vụ AI. Database AI tiếp tục phục vụ kiểm tra tương đồng. Bản sửa hỗ trợ khóa luận lịch sử cần migration `20261206085940_AddImportedThesisPublications` trước khi chạy API mới.

Công khai metadata **không cấp thêm quyền đọc tài liệu**: entry tự sinh có `hasDocument: false`; người có quyền với hồ sơ vẫn dùng API lưu chiểu hiện có. Chỉ các entry có binding tài liệu được phê duyệt như dưới đây mới cấp PDF qua API thư viện.

Danh sách biên tập `ThesisLibrary:Publications` vẫn được hỗ trợ để giữ các link cũ và quyền đọc PDF đã cấp. Mặc định danh sách này rỗng; không cần nhập nó để metadata lưu chiểu xuất hiện. Entry đã đến ngày công bố và có `SubmissionId` thay thế metadata tự sinh của cùng hồ sơ, tránh kết quả trùng.

### Khóa luận lịch sử chỉ có trong kho AI

Metadata lịch sử được nhập vào `thesis.imported_thesis_publication`, không tạo nhóm, tài khoản hay hồ sơ lưu chiểu giả. API đọc bảng này cùng metadata lưu chiểu và danh sách biên tập. Chỉ row có `published_at` không null và không ở tương lai xuất hiện; dữ liệu vẫn đọc được khi AI không hoạt động. Mã corpus, source key, version và SHA-256 chỉ dùng nội bộ để đối chiếu/chống trùng, không xuất trong DTO công khai. Entry nhập không có binding PDF và không mở thêm quyền đọc tài liệu.

Chuẩn bị bản nhập từ **metadata nguồn active đã được phép xuất**, không lấy vectors hoặc nội dung chunks:

```powershell
./scripts/Invoke-SkillPython.ps1 ./scripts/prepare_legacy_library_import.py `
  --sources-json ./artifacts/legacy-library-sources.json `
  --overrides-json ./artifacts/legacy-library-metadata-overrides.json `
  --plan-out ./artifacts/legacy-library-import-plan.json `
  --sql-out ./artifacts/legacy-library-import.sql
```

`--overrides-json` tùy chọn, chỉ điền metadata đã đối chiếu tài liệu gốc. Tool không kết nối database: nó đọc export, tách tên đề tài/tác giả từ tên hiển thị, tạo plan và SQL để review. Tên file hash đơn thuần, metadata mơ hồ, mã sinh viên/email trong trường tác giả hoặc nhiều version của cùng source được đưa vào `needs_review`; exit khác 0 và không sinh SQL mới khi còn mục cần review. Năm học/học kỳ, GVHD, khoa, tóm tắt và từ khóa thiếu được giữ rỗng; không suy ra từ ngày index. UI hiện trạng thái thiếu thông tin và không tạo lựa chọn bộ lọc rỗng.

Review plan, backup database, áp migration và triển khai theo runbook production sau khi được phép. SQL nhập chạy trong transaction, tạo slug ổn định, bỏ qua bản nhập lại giống hệt và từ chối khi metadata/version/hash xung đột với row hiện có. Không cập nhật/xóa dữ liệu cũ hoặc sửa kho AI. Không commit export/plan/SQL chứa metadata thật trong `artifacts/`. Muốn tạm ẩn nhóm vừa nhập, đặt `published_at` về null cho đúng các source key trong plan; giữ metadata để đối chiếu thay vì downgrade migration xóa bảng.

Mỗi entry cấu hình là một quyết định biên tập được người vận hành phê duyệt. Không điền MSSV, email, số điện thoại, điểm hay nhận xét nội bộ. `PublishedAt` ở tương lai chưa xuất hiện trong danh sách và facets; hồ sơ lưu chiểu đủ điều kiện vẫn có metadata tự sinh trong thời gian chờ đó.

Ví dụ cấu trúc **để điền thông tin thật đã được duyệt**, không phải dữ liệu được tự động nạp:

```json
{
  "ThesisLibrary": {
    "Publications": [{
      "Slug": "ten-khoa-luan-da-duyet",
      "Title": "Tên khóa luận đã được duyệt công bố",
      "Abstract": "Tóm tắt được phép hiển thị công khai.",
      "Authors": ["Tên tác giả được phép hiển thị"],
      "Advisor": "Tên giảng viên hướng dẫn",
      "Department": "Khoa / ngành",
      "AcademicYear": "2025-2026",
      "Semester": "Học kỳ 2",
      "Keywords": ["Từ khóa"],
      "PublishedAt": "2026-11-17T00:00:00Z"
    }]
  }
}
```

Nếu chỉ có metadata, bỏ cả ba trường binding tài liệu. Để cho **mọi tài khoản UGTM đang Active** đọc PDF của entry đã được duyệt, thêm đủ `SubmissionId`, `PackageVersion`, `ManifestSha256` lấy từ hồ sơ lưu chiểu đã xác nhận. Đây là quyền đọc theo danh sách công bố, độc lập với quyền quản lý hồ sơ gốc. Không nhập object key hoặc URL tài liệu vào cấu hình.

API download kiểm tra xác thực, trạng thái tài khoản hiện tại, entry đã công bố, trạng thái lưu chiểu, phiên bản, archive proof, manifest và file PDF. Chỉ cấp URL private TTL 300 giây; không cấp DOCX, bản cũ hoặc tài liệu ngoài danh sách. Bỏ binding để ngừng cấp URL mới; URL đã cấp tồn tại tối đa đến hết TTL. Metadata từ database được đọc lại mỗi request; frontend giữ cache danh sách tối đa 60 giây trước khi cần refetch. Thay đổi danh sách cấu hình cần khởi động lại API (`IOptions` snapshot), không có màn hình biên tập trong phạm vi landing page này. Cấu hình sai/slug trùng làm validation khởi động thất bại.

## API

- `GET /api/library/theses?q=&year=&semester=&department=&sort=newest&page=1&pageSize=12`: anonymous; tìm không phân biệt dấu tiếng Việt, các từ khóa kết hợp AND; giới hạn 200 ký tự, 24 mục/trang. Facets từ toàn bộ entry đã công bố.
- `GET /api/library/theses/{slug}`: anonymous; chỉ DTO metadata, không chứa binding hay URL.
- `GET /api/library/theses/{slug}/document`: Bearer token, tài khoản Active; trả `{ downloadUrl, expiresAt }` sau kiểm tra binding. Chưa công bố/binding sai trả 404, tài khoản inactive trả 403, chưa xác thực trả 401. Các response không cache.

Envelope dùng `ApiResponse<T>` hiện có. UI phân biệt loading, rỗng, không có kết quả và lỗi kết nối. Metadata client không dùng private auth interceptor; tra cứu lỗi không kích hoạt refresh/logout.

## Campus 3D

- Asset: `frontend/public/models/uit-campus.glb`, khoảng 5,6 MiB. Chỉ có một cảnh 3D tương tác ở hero; bỏ phần mô hình trùng bên dưới. Three.js tải riêng khi vùng cảnh đến gần viewport; GLB được cache. Cả lúc tải chunk 3D và GLB đều dùng chung skeleton, không hiển thị ảnh UIT trong trạng thái loading. Ảnh chỉ dùng khi lỗi GPU hoặc tải asset. Dừng render khi ngoài màn hình/tab ẩn.
- Tạo lại bằng `npm --prefix frontend run build:campus`. Script merge geometry theo vật liệu và xuất GLB, không có custom WebGL renderer.
- Phần đất bên dưới bám theo ranh khuôn viên, thu dần vào một đáy lệch tâm. Đây là mặt cắt minh họa dùng chất liệu đá phong hóa của Rob Tuytel. [Rock 06, Poly Haven (CC0)](https://polyhaven.com/a/rock_06).
- Nguồn nhận diện: [hướng dẫn tòa nhà UIT 2026](https://www.uit.edu.vn/bai-viet/danhgianangluc2026-thi-sinh-luu-y-khi-tham-du-ky-thi-danh-gia-nang-luc-2026-tai-uit), [UIT 360°](https://tuyensinh.uit.edu.vn/uit-tour-360/), ảnh `frontend/assets/background_campus.png` có sẵn trong dự án. Không đóng gói lại ảnh panorama của bên thứ ba.
- Mặt bằng lấy [MyUIT / UIT iMap](https://myuit.vercel.app/) làm tham chiếu. `campusLayout.ts` định nghĩa ranh đất, tâm công trình và lối đi bộ trong cùng hệ trục nhìn từ cổng A. Hai khối A và thư viện nối nhau ở tiền cảnh. Giữa mỗi mái có một đĩa trắng mang logo kỷ niệm 20 năm UIT (2006–2026), mẫu màu UIT20-02 trong [bộ nhận diện do trường công bố](https://link.uit.edu.vn/Logo20namUIT). Nhà B có mặt ngoài cong, sáu khối mái giật cấp theo đường vòng cung, các khoảng lùi phía sân tròn và giàn lam xanh trên năm khối thấp hơn. Nhà C nằm chéo phía sau E, gồm hai cánh song song, một sân trong hở và hai khối nối mái màu đất nung. Mái che từ phía A đến C rẽ nhánh sang E. Nhà D nằm gần cổng B. Các tọa độ, chiều cao và mặt đứng là xấp xỉ theo bản đồ và ảnh, chưa có số đo khảo sát.
- Bộ 23 ảnh hiện trạng và ảnh bảng sơ đồ tại trường được dùng để đối chiếu lam ngang nhà A, các mảng tường và dải kính phía sân B, mặt kính chia ô và sảnh nhà E, chữ UIT ở sân cờ, mái che nan ở sân gạch và khu thể thao sau C. Vật liệu kính, sảnh, hành lang, bụi cây và mặt đất dùng các mảng cắt từ ảnh hiện trạng, được nhúng trong GLB. Khi mở bản đồ, cảnh chụp một lần môi trường quanh nhà E để tạo phản chiếu. Hàng cây bám theo ảnh bảng sơ đồ và các ảnh sân trường. Mô hình dùng chung hình học giữa các cây, còn vị trí từng thân, chiều sâu và các mặt khuất vẫn là ước lượng.
- Góc mặc định và nút đặt lại nhìn từ cổng A vào trường. Ở các góc toàn cảnh, camera dùng các đỉnh bao lồi lưu trong GLB để giữ trọn khu đất trong vùng bản đồ. Phần vẽ neo sát bảng điều khiển, chiều cao thích ứng với màn hình nhỏ. Canvas tương tác dùng `touch-action: none` để thao tác kéo không cuộn trang.
- Tour tự động bay một vòng quanh khuôn viên trong 36 giây. Camera hạ thấp ở mặt đứng rồi nâng dần để thấy bố cục mái. Mỗi góc tự căn theo đường bao GLB để thấy cả phần đế trên máy tính và điện thoại. Dừng và tiếp tục giữ vị trí trên quỹ đạo. Chế độ giảm chuyển động chuyển giữa các góc toàn cảnh tĩnh theo cùng thứ tự.
- Điều khiển thu phóng: nút +/− bật tương tác và dừng tour; trong chế độ tự xoay dùng con lăn chuột hoặc chụm/tách hai ngón. Góc toàn cảnh cho phép khoảng cách 35–450. Bốn góc A, B, C và E dùng khung hình riêng cho mặt đứng hoặc sân trong và cho phép tiến gần đến 7 đơn vị. Đặt lại góc nhìn đưa camera về cổng A. Khi bắt đầu tương tác, chuyển vùng vẽ mở rộng sang viewport cố định với cùng phép chiếu để auto-fit không triệt tiêu zoom. Hàng dưới cùng chứa nút dừng người đi bộ và liên kết UIT 360° đã bỏ theo yêu cầu.
- Khu thể thao nằm trong ranh đất. Cụm sân bóng rổ và pickleball cạnh nhà phục vụ sinh viên, sân bóng chuyền nằm gần đường bên trái, một cụm sân khác nằm phía sau dãy C. Test dùng hình học GLB để kiểm tra sân và đường nằm trên nền, sân tách khỏi công trình, tuyến tham quan và người đi bộ có đủ khoảng trống.
- Người đi bộ dùng instanced meshes, có chuyển động tay/chân, hai tuyến sân trường đã đối chiếu GLB. Kiểm tra khoảng trống theo chiều cao nhân vật cho phép đi dưới mái che nhưng phát hiện cột, tường và đồ vật chắn đường. Hạt giống từ ID ẩn danh và giờ server giữ tuyến đi nhất quán giữa người xem. `prefers-reduced-motion` giữ nhân vật đứng yên.
- Font Manrope tự lưu trữ qua Fontsource (OFL-1.1); CSS giới hạn trong `.public-site`, không đổi theme dashboard.

## Hiện diện trên sân trường

- `POST /api/campus/presence`: anonymous hoặc Bearer token của phiên UGTM hợp lệ. Body `{ visitorId, tabId, leaving?: boolean }`, hai ID phải là UUID khác rỗng. Trả `{ visitors: string[], serverTime: number }`, không cache; không công khai tên, email, user ID hay access token.
- Provider chạy cho khách đang xem landing page và tài khoản đã đăng nhập trên mọi route. Đồng bộ bằng heartbeat mỗi 3 giây khi xem, 15 giây ở trang khác/tab ẩn; một nhân vật cho mỗi khách trên một browser hoặc mỗi tài khoản. Nhiều tab cùng browser và cùng tài khoản trên nhiều browser được gộp. Không thể nhận diện cùng một khách ẩn danh qua các browser/thiết bị khác nhau.
- `pagehide`/unmount gửi leave best effort. Mất mạng/đóng cưỡng bức tự hết hạn sau 75 giây không heartbeat. Khi API lỗi, UI báo chưa đồng bộ và bỏ nhân vật cũ; tự kết nối lại. Presence không kích hoạt refresh/logout của auth client.
- Dùng Redis khi cấu hình qua các khóa Redis hiện có; Lua cập nhật lease nguyên tử, dùng giờ Redis, cùng hash slot để chạy Redis Cluster. Các API replica phải dùng chung Redis và `Redis:InstanceName`. Nếu không cấu hình Redis, local dùng singleton memory (chỉ đồng bộ trong một API process). Redis lỗi trả 503, không fallback sang danh sách cục bộ gây sai số.
- Giới hạn 5.000 kết nối/tab đồng thời, 600 request/phút/IP; đây là chỉ báo hiện diện để minh họa sân trường, không phải số liệu thống kê truy cập hoặc bằng chứng về danh tính khách ẩn danh. Không lưu lịch sử truy cập.

## Kiểm tra

`npm --prefix frontend run test:auth`, `node --test frontend/test/thesis-library.test.mjs`, lint, build; `dotnet test backend/tests/ThesisManagement.Tests/UGTM.Modules.ThesisManagement.Tests.csproj --filter FullyQualifiedName~ThesisLibraryTests -m:1`.

Integration test thư viện: `dotnet test backend/tests/ThesisManagement.Tests/UGTM.Modules.ThesisManagement.Tests.csproj --filter "FullyQualifiedName~Library_reads_confirmed_metadata|FullyQualifiedName~Library_preserves_editorial" -m:1`. Cần Docker cho PostgreSQL/MinIO tạm. Kiểm tra metadata trước/sau xác nhận của Khoa, bộ lọc/phân trang, không phụ thuộc indexing AI, không lộ dữ liệu nội bộ và giữ nguyên quyền đọc PDF.

Presence/tour: `node --test frontend/test/campus-journey.test.mjs`; `dotnet test backend/tests/ThesisManagement.Tests/UGTM.Modules.ThesisManagement.Tests.csproj --filter "FullyQualifiedName~CampusPresenceTests|FullyQualifiedName~CampusRedisPresenceTests" -m:1`. Redis test dùng container tạm `redis:7-alpine`, cần Docker. HTTP test kiểm tra input, phiên không hợp lệ và metadata ẩn danh; store tests kiểm tra nhiều khách/tab, guest → login, logout, hết hạn và cạnh tranh.

Browser QA dùng desktop/mobile, rỗng/lỗi/danh sách, chi tiết và quay lại sau đăng nhập. Dữ liệu mô phỏng phục vụ browser QA chỉ đặt trong `artifacts/`, không ship làm dữ liệu thật. Cấp URL S3 với hồ sơ thật cần backend, database và object storage đang hoạt động.
