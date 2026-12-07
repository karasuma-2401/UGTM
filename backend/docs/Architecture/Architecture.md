# Kiến trúc backend UGTM theo mô hình C4

Tài liệu mô tả kiến trúc từ mã nguồn và cấu hình trong working tree, rà soát ngày 08/12/2026, với commit `b6f6ddc98ed4ad5133bba7ce487cabcf575b3e96` làm mốc tham chiếu. Các hình đi từ phạm vi toàn hệ thống đến cấu trúc bên trong backend. Phần tiếp theo giải thích request, giao dịch, công việc nền, dữ liệu và triển khai.

Cách đọc các mức hình dựa trên định nghĩa [System Context](https://c4model.com/diagrams/system-context), [Container](https://c4model.com/diagrams/container) và [Component](https://c4model.com/diagrams/component) của C4.

| Mức                 | Câu hỏi cần trả lời                                  | Phạm vi trong tài liệu                                  |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| C1 — System Context | Ai dùng UGTM và hệ thống trao đổi với bên nào?       | Người sử dụng, UGTM và dịch vụ email bên ngoài          |
| C2 — Container      | Hệ thống gồm những ứng dụng và kho dữ liệu nào?      | Web, API, database, cache, kho tệp và các tiến trình AI |
| C3 — Component      | Backend .NET được chia trách nhiệm bên trong ra sao? | HTTP host, sáu module và transaction coordinators       |

Các sơ đồ sequence trong tài liệu này bổ sung thứ tự tương tác cho các cơ chế kỹ thuật cần giải thích sâu hơn. Bộ [sequence theo use case](../../../docs/requirements/2-diagrams/README.md#sequence-flow-và-activities-flow) mô tả thao tác và phản hồi nghiệp vụ ở mức người dùng, giao diện và hệ thống. Hai mức mô tả cùng dựa trên hành vi của codebase.

| Cơ chế tương tác         | Sơ đồ trong tài liệu                                                              | Nội dung cần quan sát                                                                 |
| ------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Transaction liên module  | [Phê duyệt đổi tên](#51-giao-dịch-dùng-chung-qua-luồng-phê-duyệt-đổi-tên)         | Các DbContext dùng chung connection, commit/rollback và thời điểm sự kiện có hiệu lực |
| Outbox và relay          | [Chuyển sự kiện thành thông báo](#61-outbox-relay-và-chống-trùng-thông-báo)       | Transaction của nguồn và bên nhận, khóa chống trùng, chuyển email độc lập             |
| Tác vụ AI bất đồng bộ    | [Tiếp nhận và đồng bộ job quét](#62-quét-tương-đồng-bất-đồng-bộ-và-khôi-phục-job) | Commit trước enqueue, worker/GPU, retry, reconciler và polling                        |
| Upload và thu hồi object | [Đối soát upload](#74-vòng-đời-upload-và-thu-hồi-object)                          | Attempt độc lập, lease, metadata đã commit và cleanup có thể thử lại                  |

## 1. C1 — System Context

UGTM hỗ trợ quy trình khóa luận tốt nghiệp, từ quản lý đợt và đề tài đến đăng ký nhóm, nộp hồ sơ, đánh giá, công bố kết quả và lưu chiểu. Kiểm tra tương đồng là một khả năng trong hệ thống, được triển khai bằng dịch vụ AI do nhóm phát triển.

![C1 — Người sử dụng và hệ thống bên ngoài UGTM](diagrams/C1-SystemContext.svg)

[Nguồn PlantUML C1](diagrams/C1-SystemContext.puml)

Sinh viên thao tác trên nhóm và hồ sơ của mình. Giảng viên tham gia theo phân công GVHD, GVPB hoặc thành viên Hội đồng. Khoa và PĐT thực hiện những bước điều phối, thẩm định và phê duyệt tương ứng với vai trò. Quản trị viên quản lý tài khoản, quyền và cấu hình; người vận hành theo dõi các dịch vụ. Độc giả truy cập nội dung thư viện được công khai.

Phạm vi UGTM bao gồm web nghiệp vụ, backend .NET, dịch vụ AI và các kho dữ liệu mà nhóm quản lý. Dịch vụ email là hệ thống bên ngoài tiếp nhận thư. Các nhà cung cấp Vercel, Azure, Neon và Modal được mô tả ở phần triển khai theo vai trò hạ tầng lưu trú ứng dụng hoặc dữ liệu.

## 2. C2 — Container

Container trong C4 là một ứng dụng hoặc kho dữ liệu có trách nhiệm rõ ràng. Hai hình dưới đây dùng chung ranh giới UGTM và cùng định danh Backend nghiệp vụ, AI API. Hình đầu tập trung vào luồng nghiệp vụ, hình sau mở rộng các container phục vụ AI.

### 2.1. Ứng dụng nghiệp vụ và các kết nối chính

![C2 — Các container phục vụ nghiệp vụ UGTM](diagrams/C2-Containers.svg)

[Nguồn PlantUML C2 nghiệp vụ](diagrams/C2-Containers.puml)

Backend nghiệp vụ là một Modular Monolith dùng ASP.NET Core .NET 10. API host ghép sáu module trong cùng tiến trình. Mỗi module có schema và DbContext runtime riêng trên database PostgreSQL nghiệp vụ. Các hosted service của module cũng chạy trong host này.

| Container hoặc tích hợp | Trách nhiệm                                                        | Giao tiếp chính                                      |
| ----------------------- | ------------------------------------------------------------------ | ---------------------------------------------------- |
| Web UGTM                | Giao diện theo vai trò, biểu mẫu, hồ sơ, thư viện và kết quả       | Trình duyệt gọi API bằng HTTPS/JSON                  |
| Backend nghiệp vụ       | Xác thực, phân quyền, xử lý sáu module, giao dịch và công việc nền | HTTP, Contracts trong tiến trình và adapter tích hợp |
| Database nghiệp vụ      | Sáu schema, outbox, cấu hình và dữ liệu phiên bản                  | EF Core/Npgsql, truy vấn và khóa của workflow        |
| Cache backend           | Lưu dữ liệu đọc, phục vụ các tính năng Redis riêng ở host          | Lớp caching và cấu hình của từng tính năng           |
| Kho tệp UGTM            | Tệp nộp, ảnh minh chứng và package lưu chiểu                       | S3 API, URL tải có thời hạn sau kiểm tra quyền       |
| AI API                  | Nhận tệp, tạo job quét hoặc lập chỉ mục và cung cấp báo cáo        | HTTP có API key từ backend nghiệp vụ                 |
| Dịch vụ email bên ngoài | Tiếp nhận thư tài khoản, lời mời và thông báo                      | SMTP có cơ chế TLS theo cấu hình                     |

Frontend lấy dữ liệu và kết quả từ backend. Backend kiểm tra quyền, thực hiện workflow, ghi database và sử dụng cache hoặc kho tệp khi cần. Với quét tương đồng, backend gửi yêu cầu đến AI API, lưu job ID và theo dõi kết quả qua worker.

Thông báo trong ứng dụng được quản lý tại Notifications và đọc qua API. Nhánh FCM hiện ghi nhận `Skipped` với mã `FcmDisabled` hoặc `FcmTransportNotConfigured`, nên sơ đồ chỉ biểu diễn dịch vụ email ở ranh giới tích hợp ngoài. [Module registration](../../host/Api/Modules/ModuleRegistration.cs) · [Notification delivery](../../Modules/Notifications/Infrastructure/Delivery/NotificationDeliveryWorker.cs) · [Cấu hình triển khai](../../../docker/docker-compose.prod.yml)

### 2.2. Các container phục vụ AI

![C2 — Các container của dịch vụ kiểm tra tương đồng](diagrams/C2-AIContainers.svg)

[Nguồn PlantUML C2 AI](diagrams/C2-AIContainers.puml)

AI API, Celery worker và reconciler là các tiến trình riêng. Chúng dùng chung database AI, broker và kho tệp AI. GPU Inference là ứng dụng do nhóm triển khai lên Modal. Hình này giữ mức container và tập trung vào các kết nối chính của luồng quét, lập chỉ mục và khôi phục job.

| Container     | Trách nhiệm và ranh giới                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI Console    | Ứng dụng React chạy trong trình duyệt, dùng API key để thao tác quét, corpus, báo cáo, lịch sử và trạng thái dịch vụ. Bản build được FastAPI phục vụ |
| AI API        | Xác thực API key, nhận tệp, lưu job vào database, đưa tác vụ vào Celery và cung cấp trạng thái hoặc báo cáo                                          |
| AI Worker     | Nhận tác vụ Celery, đọc tài liệu, truy hồi corpus, yêu cầu inference và lưu kết quả                                                                  |
| AI Reconciler | Đối soát các job đã lưu nhưng chưa được phát vào broker hoặc đang chờ compute đủ điều kiện, rồi đưa lại vào hàng đợi                                 |
| Broker AI     | Redis riêng cho Celery, giữ hàng đợi tác vụ quét và lập chỉ mục                                                                                      |
| Database AI   | PostgreSQL với pgvector/pg_trgm, quản lý job, source, chunk, vector và kết quả xử lý                                                                 |
| Kho tệp AI    | Bucket S3/MinIO riêng, lưu tệp đầu vào phục vụ các tiến trình AI                                                                                     |
| GPU Inference | API Python/PyTorch thực hiện embedding và reranking, giao tiếp bằng HTTP có API key                                                                  |

Luồng chính bắt đầu từ backend nghiệp vụ hoặc AI Console. AI API lưu tệp và job, sau đó đưa tác vụ vào broker. Worker nhận job, truy cập database và kho tệp, gọi GPU inference khi cần, rồi cập nhật trạng thái và kết quả. Reconciler xử lý khoảng gián đoạn giữa việc commit job và phát tác vụ vào broker.

AI Console sử dụng API key của dịch vụ AI. Danh tính và phiên đăng nhập nghiệp vụ vẫn do Identity của backend .NET quản lý. Redis cache của backend và Redis broker AI được cấu hình thành hai dịch vụ riêng. Hai bucket UGTM và AI có quyền truy cập riêng trên MinIO. [AI API](../../../services/plagiarism-ai/app/main.py) · [Celery](../../../services/plagiarism-ai/app/celery_app.py) · [Reconciler](../../../services/plagiarism-ai/app/reconciler.py) · [GPU application](../../../services/plagiarism-ai/scripts/modal_gpu_worker.py) · [AI Console](../../../services/plagiarism-ai/frontend/src/App.tsx)

## 3. C3 — Component của Backend nghiệp vụ

Phạm vi hình C3 là container ASP.NET Core. HTTP pipeline ghép endpoint của sáu module; mỗi module chứa xử lý nghiệp vụ và persistence thuộc trách nhiệm của mình. Transaction coordinators đặt tại host để phối hợp các workflow cần nhiều DbContext.

![C3 — HTTP host, sáu module và transaction coordinators](diagrams/C3-BackendComponents.svg)

[Nguồn PlantUML C3 backend](diagrams/C3-BackendComponents.puml)

Hình tập trung vào định tuyến request, quyền sở hữu schema và giao dịch dùng chung. Mỗi ô module tổng hợp endpoint, handler, domain, adapter và worker liên quan. Phần dưới giải thích quyền sở hữu, các lớp và quy tắc phụ thuộc Contracts. Các tích hợp của backend được trình bày ở C2.

### 3.1. Sáu module và quyền sở hữu dữ liệu

| Module           | DbContext runtime         | Schema        | Trách nhiệm                                                                  |
| ---------------- | ------------------------- | ------------- | ---------------------------------------------------------------------------- |
| Identity         | IdentityDbContext         | identity      | Tài khoản, phiên, kích hoạt, khôi phục, vai trò, quyền và nhật ký            |
| AcademicPeriods  | AcademicPeriodsDbContext  | academic      | Đợt, lịch bảy giai đoạn, mẫu lịch và phiên bản cấu hình điểm                 |
| TopicCatalog     | TopicCatalogDbContext     | topics        | Đề xuất, thẩm định, công bố đề tài và thông tin hướng dẫn                    |
| ThesisManagement | ThesisManagementDbContext | thesis        | Nhóm, hồ sơ nộp, tiến độ, đổi tên, lưu chiểu, thư viện và liên kết tác vụ AI |
| DefenseCouncil   | DefenseCouncilDbContext   | councils      | Phiếu GVHD/GVPB, phân công, Hội đồng, biên bản và phiên bản kết quả          |
| Notifications    | NotificationsDbContext    | notifications | Hộp tin, chuyển kênh, thiết bị push và nhắc hạn                              |

### 3.2. Các lớp trong module

| Lớp                 | Trách nhiệm và phụ thuộc                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Domain              | Entity, trạng thái, bất biến và interface miền. Tham chiếu BuildingBlocks.Domain                                          |
| Application         | Handler, DTO và cổng truy cập dữ liệu hoặc dịch vụ. Sử dụng Domain, Contracts và BuildingBlocks.Application               |
| Contracts           | Interface và dữ liệu trao đổi công khai. Các project Contracts hiện không khai báo ProjectReference hoặc PackageReference |
| Infrastructure      | DbContext, mapping EF, repository, adapter tích hợp, worker và endpoint của module                                        |
| API host            | Đăng ký module, middleware và các implementation coordinator cần ghép nhiều module                                        |
| Database.Migrations | Ghép model, cấu hình khóa liên schema và quản lý migration                                                                |

Các Application có thể tham chiếu Contracts của module khác. Ví dụ, khi xử lý hồ sơ, ThesisManagement đọc thông tin đợt từ AcademicPeriods và thông tin đề tài từ TopicCatalog qua các hợp đồng đã đăng ký. Các project module giữ phụ thuộc vào các lớp nội bộ của chính mình và các Contracts cần dùng.

API host và project migration là hai nơi ghép hạ tầng của nhiều module. Coordinator được định nghĩa qua interface để handler gọi, còn implementation tại host truy cập các context cần phối hợp. [Module registration](../../host/Api/Modules/ModuleRegistration.cs) · [Kiểm thử phụ thuộc module](../../tests/Architecture.Tests/ModuleBoundaryTests.cs)

### 3.3. Ranh giới ghi dữ liệu

Mỗi context runtime áp dụng mapping của module sở hữu. Các tham chiếu liên module dùng ID và Contracts. `ModuleDbContext` kiểm tra các entity đang được thêm, sửa hoặc xóa khi gọi SaveChanges, từ chối entity có schema khác schema của context.

Model migration ghép các mapping và khóa ngoại liên schema để bảo đảm toàn vẹn trên database nghiệp vụ. Phạm vi bảo vệ của context nằm ở các thay đổi qua EF ChangeTracker. Raw SQL trong các workflow khóa dữ liệu được xác định theo trách nhiệm của từng module. [ModuleDbContext](../../BuildingBlocks/Infrastructure/Persistence/ModuleDbContext.cs) · [Khóa liên module](../../Database.Migrations/CrossModuleForeignKeys.cs) · [Kiểm thử persistence](../../tests/Architecture.Tests/PersistenceBoundaryTests.cs)

## 4. Luồng xử lý request và bảo mật

1. Host nạp cấu hình, đăng ký module và các dịch vụ. Trong Production, host kiểm tra cấu hình tích hợp trước khi tiếp nhận request.
2. Forwarded headers được xử lý khi có proxy tin cậy được cấu hình. Tiếp theo là middleware lỗi toàn cục, HTTPS theo môi trường, CORS và rate limiting.
3. Authentication xác minh JWT. Callback của Identity tiếp tục kiểm tra phiên, trạng thái tài khoản và dấu bảo mật.
4. Middleware yêu cầu đổi mật khẩu và Authorization áp dụng điều kiện truy cập. Endpoint có thể yêu cầu đăng nhập, vai trò hoặc permission tương ứng.
5. Endpoint ánh xạ dữ liệu đầu vào sang command hoặc query và gọi handler đã đăng ký qua DI.
6. Handler kiểm tra quy tắc nghiệp vụ, phân công, thời hạn và phiên bản. Khi cần dữ liệu module khác, handler sử dụng Contracts. Thay đổi được ghi qua unit of work hoặc coordinator của workflow.
7. Kết quả được chuyển về HTTP response. Các công việc có outbox hoặc mã job được tiếp tục theo dõi qua trạng thái riêng.

Việc có quyền vào endpoint còn đi kèm điều kiện trên bản ghi. Ví dụ, giảng viên phải có phân công phù hợp khi đọc hoặc đánh giá báo cáo của nhóm. Refresh cookie và các thao tác xác thực dùng cookie có cơ chế CSRF tương ứng tại endpoint Identity.

OpenAPI và Scalar được host ánh xạ trong môi trường Development. API cũng có các chế độ riêng cho bootstrap quản trị viên và kiểm tra schema trước khi chạy dịch vụ. [Program.cs](../../host/Api/Program.cs) · [Cấu hình Identity](../../Modules/Identity/Infrastructure/IdentityModule.cs) · [Cấu hình OpenAPI](../../host/Api/OpenApi/OpenApiConfiguration.cs)

## 5. Giao dịch và phối hợp liên module

Một workflow có thể cần cập nhật nhiều schema hoặc giữ các nguồn đọc ổn định trong lúc quyết định. Coordinator ở API host cho các DbContext tham gia cùng connection và PostgreSQL transaction. Mỗi context tiếp tục kiểm tra quyền sở hữu khi ghi.

| Coordinator                                   | Context tham gia                                                          | Cách phối hợp                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| RenameRequestTransactionCoordinator           | ThesisManagement, TopicCatalog                                            | Ghi tên đề tài, trạng thái đơn, quyền nộp lại và sự kiện trong cùng transaction |
| TopicMutationTransactionCoordinator           | TopicCatalog, ThesisManagement                                            | Phối hợp thay đổi đề tài với điều kiện hồ sơ ở ThesisManagement                 |
| AdvisorWorkflowTransactionCoordinator         | ThesisManagement, DefenseCouncil                                          | Phối hợp phiếu GVHD và trạng thái bàn giao của hồ sơ                            |
| ReviewerAssignmentTransactionCoordinator      | DefenseCouncil, ThesisManagement, TopicCatalog, AcademicPeriods, Identity | DefenseCouncil ghi phân công. Bốn context còn lại tham gia để giữ khóa đọc      |
| FinalSubmissionWorkflowTransactionCoordinator | ThesisManagement, DefenseCouncil, TopicCatalog, AcademicPeriods, Identity | ThesisManagement ghi lưu chiểu. Các context đọc xác minh bằng chứng và quyền    |
| ScoreSummaryWorkflowTransactionCoordinator    | DefenseCouncil, ThesisManagement, TopicCatalog, AcademicPeriods, Identity | DefenseCouncil ghi kết quả. Các context đọc bảo toàn căn cứ tính và công bố     |

Các coordinator dùng chung transaction yêu cầu context ở trạng thái phù hợp trước khi bắt đầu. Luồng có `ShouldCommit` hoặc điều kiện kết quả kiểm tra quyết định commit. Khi workflow bị từ chối hoặc phát sinh lỗi theo nhánh rollback, transaction được hủy và ChangeTracker liên quan được làm sạch.

Với lưu chiểu, phân công và tổng hợp điểm, coordinator kiểm tra rằng các context chỉ đọc không phát sinh thay đổi. Nhờ vậy quyền sở hữu dữ liệu vẫn rõ khi nhiều module cùng tham gia một quyết định. Cơ chế post-save cho phép dùng giá trị do database sinh, như xmin, trước khi transaction hoàn tất. [Coordinator dùng chung](../../BuildingBlocks/Infrastructure/Persistence/SharedPostgresTransactionCoordinator.cs) · [Coordinator kết quả](../../host/Api/ScoreSummaries/ScoreSummaryWorkflowTransactionCoordinator.cs) · [Coordinator lưu chiểu](../../host/Api/FinalSubmissions/FinalSubmissionWorkflowTransactionCoordinator.cs)

### 5.1. Giao dịch dùng chung qua luồng phê duyệt đổi tên

Sơ đồ đi sâu vào nhánh PĐT phê duyệt cuối của [UC-RN-04](../../../docs/requirements/2-diagrams/sequence/UC-RN-04.puml), dùng tình huống này để giải thích transaction liên module. Nhánh lỗi tóm tắt cách coordinator hủy các thay đổi khi callback thất bại hoặc phát sinh exception.

![Giao dịch phê duyệt đổi tên](diagrams/CrossModuleTransaction.svg)

[Mở SVG](diagrams/CrossModuleTransaction.svg) · [Nguồn PlantUML](diagrams/CrossModuleTransaction.puml)

Handler kiểm tra quyền PĐT và quyết định đầu vào, sau đó chạy phần nghiệp vụ trong coordinator. Đơn được khóa và phải ở trạng thái FacultyApproved. Khi duyệt, tên được cập nhật qua `ITopicRenameContract`, đơn hoàn tất cấp cuối và nhóm được mở quyền nộp lại đề cương. Audit và yêu cầu thông báo được ghi cùng dữ liệu nghiệp vụ.

Các lần SaveChanges trong callback và coordinator cùng tham gia transaction đang mở. Commit xác lập kết quả của toàn workflow. Worker xử lý các sự kiện đã commit ở bước sau. [Handler duyệt cuối](../../Modules/ThesisManagement/Application/RenameRequests/ReviewByAcademicAffairs/ReviewRenameRequestByAcademicAffairsHandler.cs) · [Coordinator đổi tên](../../host/Api/RenameRequests/RenameRequestTransactionCoordinator.cs)

## 6. Công việc nền và sự kiện

Outbox giữ sự kiện hoặc nội dung cần chuyển trong database của module sở hữu. Handler có thể ghi thay đổi nghiệp vụ và bản ghi outbox cùng transaction. Worker đọc các bản ghi đủ điều kiện, chuyển sang bộ nhận hoặc kênh đích, rồi cập nhật trạng thái xử lý.

| Cơ chế                | Thành phần chính                                                | Trách nhiệm                                                                                 |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Email Identity        | IdentityOutboxProcessor                                         | Gửi thư kích hoạt, khôi phục và các email tài khoản đã xếp hàng                             |
| Kiểm toán liên module | AuditIntegrationEventProcessor                                  | Nhận sự kiện từ AcademicPeriods, ThesisManagement và DefenseCouncil để ghi nhật ký Identity |
| Relay thông báo       | NotificationEventRelayWorker                                    | Chuyển sự kiện từ outbox các module vào hệ thống Notifications                              |
| Chuyển kênh           | NotificationDeliveryWorker                                      | Gửi email, ghi nhận lần thử và trạng thái. Nhánh FCM hiện được đánh dấu bỏ qua              |
| Nhắc hạn              | DeadlineReminderBackgroundService                               | Tạo thông báo theo lịch và công việc học vụ còn tồn tại                                     |
| Thư mời nhóm          | TopicRegistrationEmailWorker, TopicRegistrationExpirationWorker | Gửi lời mời và xử lý thời hạn theo trạng thái thực tế                                       |
| Hạn cổng xét          | ReviewGateDeadlineEnforcementWorker                             | Xử lý các mốc đóng hoặc chuyển trạng thái của cổng theo điều kiện                           |
| Quét và lập chỉ mục   | PlagiarismScanWorker, FinalSubmissionCorpusIndexWorker          | Gửi, theo dõi job AI và đồng bộ nguồn lưu chiểu                                             |
| Dọn tệp               | ThesisUploadCleanupWorker, FinalSubmissionUploadCleanupWorker   | Đối soát các lần upload chưa hoàn tất và dọn object theo trạng thái                         |

Kiểm toán liên module sử dụng EventId và khóa duy nhất ở nhật ký để xử lý việc nhận lại cùng sự kiện. Metadata được chọn theo sự kiện trước khi ghi. Với email Identity, nội dung nhạy cảm trong outbox được Data Protection bảo vệ; partition và key ring liên quan đến khả năng worker đọc nội dung đã lưu.

Thông báo trong ứng dụng, bản ghi chuyển kênh và trạng thái người nhận đã đọc được quản lý riêng. Tác vụ AI cũng có các trạng thái chờ, xử lý, hoàn tất hoặc lỗi theo job. Khi xác minh kết quả, cần đọc trạng thái của đúng công việc nền bên cạnh trạng thái hồ sơ nghiệp vụ. [Worker kiểm toán](../../Modules/Identity/Infrastructure/Auditing/AuditIntegrationEventProcessor.cs) · [Bộ nhận kiểm toán](../../Modules/Identity/Infrastructure/Auditing/AuditIntegrationEventConsumer.cs) · [Đăng ký Notifications](../../Modules/Notifications/Infrastructure/NotificationsModule.cs) · [Đăng ký ThesisManagement](../../Modules/ThesisManagement/Infrastructure/ThesisManagementModule.cs)

### 6.1. Outbox, relay và chống trùng thông báo

![Sequence — Outbox, relay và chuyển email](diagrams/NotificationOutboxRelay.svg)

[Mở SVG](diagrams/NotificationOutboxRelay.svg) · [Nguồn PlantUML](diagrams/NotificationOutboxRelay.puml)

Hình sử dụng outbox của ThesisManagement làm nguồn. Handler thêm sự kiện vào context đang xử lý rồi lưu cùng thay đổi nghiệp vụ. Sau commit, `NotificationEventRelayWorker` tìm các nguồn đã đăng ký và gọi `ProcessBatchAsync` của nguồn. Nguồn mở transaction, khóa batch đến hạn bằng `FOR UPDATE SKIP LOCKED` và chuyển từng sự kiện cho consumer.

Consumer tìm người nhận còn hoạt động qua Identity Contracts, áp dụng danh sách loại trừ và gọi ingestion theo từng người nhận. Khóa chống trùng gồm người nhận và `DeduplicationKey`. Mặc định key xuất phát từ EventId. Khi sự kiện cung cấp `DeduplicationKeyPrefix`, consumer dùng giá trị này sau khi trim làm key. Ingestion kiểm tra bản ghi đã có và xử lý cả xung đột unique constraint khi có cạnh tranh. Thông báo mới và các delivery được tạo trong cùng lần SaveChanges của Notifications.

Transaction ghi thông báo thuộc context Notifications. Nguồn đánh dấu `ProcessedAt` và commit transaction của nguồn sau khi consumer hoàn tất. Nếu consumer lỗi sau khi một số người nhận đã được lưu, nguồn ghi lại lịch thử tiếp. Lần relay sau có thể nhận lại sự kiện, còn khóa chống trùng bảo vệ các bản ghi đã tạo. Trường hợp không còn người nhận hợp lệ được consumer kết thúc bình thường.

Delivery worker chạy độc lập, nhận các email đến hạn và gửi qua SMTP. Kết quả được lưu thành `Accepted`, `RetryScheduled` hoặc `FailedPermanent`. `Accepted` ghi nhận SMTP đã tiếp nhận thư. Việc gửi thư và lưu outcome là hai bước riêng; email có thể được gửi lại nếu tiến trình dừng sau khi gửi nhưng trước khi ghi kết quả. Cơ chế chống trùng bản ghi thông báo có phạm vi ở tầng ingestion.

[Outbox nguồn](../../Modules/ThesisManagement/Infrastructure/Notifications/ThesisNotificationOutbox.cs) · [Đọc và đánh dấu sự kiện](../../Modules/ThesisManagement/Infrastructure/Notifications/ThesisNotificationEventSource.cs) · [Relay và consumer](../../Modules/Notifications/Infrastructure/Relay/NotificationEventRelayWorker.cs) · [Ingestion](../../Modules/Notifications/Infrastructure/Persistence/NotificationIngestionService.cs) · [Delivery](../../Modules/Notifications/Infrastructure/Delivery/NotificationDeliveryWorker.cs)

### 6.2. Quét tương đồng bất đồng bộ và khôi phục job

![Sequence — Job quét AI, worker, reconciler và polling](diagrams/AIAsyncProcessing.svg)

[Mở SVG](diagrams/AIAsyncProcessing.svg) · [Nguồn PlantUML](diagrams/AIAsyncProcessing.puml)

Sơ đồ bắt đầu khi `PlagiarismScanWorker` xử lý một scan `PendingSubmission` thuộc worker partition được cấu hình. `ExecutePlagiarismScanHandler` đọc tệp từ kho object và gọi AI API qua `IPlagiarismAiClient`. Hình tập trung vào một job quét mới và các tình huống gián đoạn của pipeline.

AI API kiểm tra metadata, lưu tệp và commit job vào PostgreSQL trước khi phát tác vụ Celery. Nếu broker gặp lỗi, `safe_enqueue_job` ghi nhận lỗi và API vẫn trả định danh của job đã lưu. Backend .NET lưu JobId cùng trạng thái Queued. Với yêu cầu lặp có cùng loại job, corpus, định danh tài liệu, version và dấu tệp, API trả job hiện có. Cùng định danh và version nhưng nội dung khác bị từ chối với HTTP 409.

Celery worker đọc job, cập nhật trạng thái processing và heartbeat, đọc tài liệu, tạo embedding, truy hồi nguồn rồi rerank các ứng viên. Khi hoàn tất, worker ghi report và trạng thái completed với điều kiện status còn là processing và attempt vẫn trùng lần thực thi đang xử lý. Bước này giới hạn việc một lần xử lý cũ ghi đè kết quả sau khi job đã bị thay thế hoặc hủy.

| Điểm gián đoạn                                            | Cách xử lý trong code hiện tại                                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| .NET chưa nhận được job vì AI API tạm thời không sẵn sàng | Scan giữ PendingSubmission, lưu lịch backoff và được gửi lại khi đến hạn                                                              |
| Job đã commit nhưng broker chưa nhận tác vụ               | Reconciler tìm job queued chưa enqueue hoặc đã chờ đủ lâu, phát lại tác vụ và ghi mốc đối soát                                        |
| Worker gặp lỗi inference hoặc lỗi storage tạm thời        | Lưu checkpoint, attempt và retry_after; còn lượt thì chuyển waiting_for_compute và lên lịch Celery với countdown                      |
| Job waiting_for_compute đã đến hạn                        | Reconciler có thể đưa lại tác vụ vào hàng đợi theo điều kiện và khoảng cách đối soát                                                  |
| Hết số lần thử compute                                    | Job AI chuyển failed. Backend ánh xạ các mã hết lượt compute tương ứng thành ComputeUnavailable để thể hiện khả năng yêu cầu quét lại |
| Job completed nhưng report chưa có summary hợp lệ         | Backend tiếp tục hẹn polling và chỉ đánh dấu scan hoàn tất khi đọc được report hợp lệ                                                 |

Phát tác vụ, xử lý GPU và polling là các hoạt động có thời điểm riêng. Một job có thể được đưa vào hàng đợi lại. Trạng thái, attempt, checkpoint và điều kiện cập nhật kết quả phải được đọc cùng nhau khi xác minh một lần quét.

[Worker .NET](../../Modules/ThesisManagement/Infrastructure/BackgroundServices/PlagiarismScanWorker.cs) · [Handler gửi và đồng bộ scan](../../Modules/ThesisManagement/Application/PlagiarismAI/Handlers/ExecutePlagiarismScanHandler.cs) · [AI API](../../../services/plagiarism-ai/app/main.py) · [Celery tasks](../../../services/plagiarism-ai/app/tasks.py) · [Trạng thái và retry](../../../services/plagiarism-ai/app/db.py) · [Reconciler](../../../services/plagiarism-ai/app/reconciler.py)

## 7. Dữ liệu, cache và tệp

### 7.1. Dữ liệu nghiệp vụ

EF Core/Npgsql quản lý dữ liệu trên PostgreSQL. Khóa chính, khóa ngoại, chỉ mục duy nhất và concurrency token hỗ trợ kiểm soát dữ liệu đồng thời. Các workflow còn kiểm tra trạng thái, phiên bản và bằng chứng trước khi ghi.

Hồ sơ lưu chiểu có package, danh sách tệp, mã kiểm tra và lịch sử xác nhận. Kết quả có revision, cấu hình, nguồn điểm và dấu nhận diện đầu vào. Những cấu trúc này giúp phát hiện bản dự thảo đã lỗi thời và giải thích số đã phát hành. [ERD và từ điển dữ liệu](../../../docs/requirements/5-database/Database.md) · [Snapshot EF](../../Database.Migrations/Migrations/UGTMDbContextModelSnapshot.cs)

### 7.2. Cache

Backend đăng ký `ICacheService` dùng Redis khi có cấu hình kết nối. Khi cấu hình Redis vắng mặt, đăng ký sử dụng distributed memory cache. Lớp caching có cơ chế backoff và bỏ qua cache khi gặp lỗi.

Trong cấu hình dùng database revision, phiên bản dữ liệu được đọc từ `public.cache_revision`. Các trigger thay revision trong giao dịch thay đổi dữ liệu. Provider giữ một giá trị revision trong DI scope và có thể reset sau thao tác ghi. Khi revision không đọc được, request bỏ qua cache. Cơ chế này gắn hiệu lực dữ liệu đọc với thay đổi đã commit.

Campus presence được đăng ký riêng tại host và có điều kiện sử dụng Redis riêng. Hành vi bỏ qua cache ở `ICacheService` được áp dụng trong phạm vi lớp caching đó. [Đăng ký cache](../../BuildingBlocks/Infrastructure/Caching/RedisCacheRegistration.cs) · [Cache service](../../BuildingBlocks/Infrastructure/Caching/DistributedCacheService.cs) · [Revision provider](../../BuildingBlocks/Infrastructure/Caching/CacheRevisionProvider.cs) · [Campus presence](../../host/Api/Campus/CampusPresence.cs)

### 7.3. Tệp và dịch vụ AI

Các module gọi adapter S3 để lưu tệp và tạo URL tải có thời hạn sau khi kiểm tra quyền. Metadata trong database nhận diện loại hồ sơ, nhóm, phiên bản và dấu nội dung. Các bản ghi upload attempt và worker cleanup quản lý tình huống lưu object và ghi hồ sơ không hoàn tất cùng lúc.

Luồng quét gửi tệp cùng metadata đến AI API, lưu job ID rồi theo dõi kết quả. Gói lưu chiểu có tác vụ đưa vào corpus riêng. Database AI lưu job, source và chunk; các kết quả trả về được gắn lại với báo cáo hoặc package tương ứng của UGTM. [Tích hợp AI](../../../docs/deployment/ai-integration-operations.md) · [Vòng đời upload](../../Modules/ThesisManagement/Infrastructure/Storage/ThesisUploadLifecycle.cs)

### 7.4. Vòng đời upload và thu hồi object

![Sequence — Attempt upload, commit hồ sơ và cleanup](diagrams/UploadLifecycleCleanup.svg)

[Mở SVG](diagrams/UploadLifecycleCleanup.svg) · [Nguồn PlantUML](diagrams/UploadLifecycleCleanup.puml)

Hình mô tả `SubmitSyllabusHandler` cùng `ThesisUploadLifecycle`. Các luồng nộp đề cương, tiến độ và giữa kỳ sử dụng lifecycle này. Lưu chiểu quản lý attempt riêng cho cặp PDF/DOCX và có cleanup worker riêng. Handler nộp báo cáo cuối đợt thực hiện compensation riêng khi lưu hồ sơ thất bại.

`BeginAsync` ghi attempt trạng thái Uploading bằng context độc lập trước khi gọi storage, với lease ban đầu mười phút. Bản ghi này tồn tại qua tình huống lần lưu hồ sơ sau đó bị rollback. Sau khi upload thành công, handler chuẩn bị hồ sơ, metadata tệp và outbox rồi gọi `SaveAsync`.

Lifecycle mở transaction, khóa attempt và kiểm tra trạng thái cùng thời hạn lease. Khi hợp lệ, trạng thái Committed được ghi cùng các thay đổi của callback. Commit xác nhận hồ sơ và tham chiếu đến object. Nếu lease hết hạn hoặc callback lỗi, transaction kết thúc qua nhánh rollback và attempt vẫn có thể được đối soát.

`FinishAsync` được gọi trong finally của handler. Khi tiến trình bị gián đoạn trước bước này hoặc cleanup cần thử tiếp, `ThesisUploadCleanupWorker` xử lý attempt đủ điều kiện. Cleanup dùng context mới và khóa dòng attempt để chờ giao dịch đang xử lý kết thúc. Attempt đã Committed được giữ nguyên; nếu tìm thấy SubmissionFile tham chiếu đến object, cleanup xác nhận trạng thái Committed và giữ tệp.

Với attempt đủ điều kiện dọn và chưa có tham chiếu, cleanup ghi Cleaning cùng lease riêng rồi commit trước khi gọi DeleteAsync. Kết quả dọn chỉ được cập nhật khi trạng thái và lease vẫn khớp lượt xử lý đó. Lỗi xóa chuyển sang CleanupPending với lịch backoff. Với lifecycle trong hình, object đã dọn được hẹn quét lại mỗi mười lăm phút trong ngày đầu tính từ lúc tạo attempt, nhằm xử lý upload hoàn tất muộn sau một lần xóa trước đó.

Cơ chế này phối hợp transaction trong database với thao tác object storage bằng bản ghi attempt và đối soát. Phạm vi từng implementation phải được giữ rõ khi kiểm thử các loại hồ sơ.

[Handler đề cương](../../Modules/ThesisManagement/Application/SyllabusSubmissions/SubmitSyllabus/SubmitSyllabusHandler.cs) · [Lifecycle và cleanup worker](../../Modules/ThesisManagement/Infrastructure/Storage/ThesisUploadLifecycle.cs) · [Nộp lưu chiểu](../../Modules/ThesisManagement/Application/FinalSubmissions/SubmitFinalSubmissionHandler.cs) · [Cleanup lưu chiểu](../../Modules/ThesisManagement/Infrastructure/Storage/FinalSubmissionUploadCleanup.cs) · [Compensation báo cáo cuối đợt](../../Modules/ThesisManagement/Application/FinalReportSubmissions/SubmitFinalReport/SubmitFinalReportHandler.cs)

## 8. Model migration và kiểm tra schema

`Database.Migrations` là project ghép toàn bộ model từ sáu module và cấu hình khóa liên schema. `UGTMDbContext` phục vụ migration và kiểm tra schema, từ chối SaveChanges cho dữ liệu ứng dụng. Các DbContext runtime được đăng ký riêng trong module.

Cấu hình database dùng tên snake_case và lưu lịch sử EF ở schema public. Kết nối migration có thứ tự ưu tiên riêng để có thể dùng direct connection phù hợp. Nhà cung cấp triển khai hiện dùng Neon cho hai database, còn provider trong backend là PostgreSQL/Npgsql.

Việc đối chiếu model và snapshot kiểm tra thay đổi cấu trúc cần tạo migration. Schema preflight tại API host đối chiếu tập migration của release với tập đã áp dụng trên database, bao gồm cả trường hợp database có migration nằm ngoài release. Áp dụng migration là bước của quy trình triển khai được quản lý riêng. [Migration context](../../Database.Migrations/UGTMDbContext.cs) · [DatabaseOptions](../../BuildingBlocks/Infrastructure/Persistence/DatabaseOptions.cs) · [Factory](../../Database.Migrations/UGTMDbContextFactory.cs) · [Schema preflight](../../host/Api/SchemaPreflight.cs)

## 9. Triển khai và căn cứ kiểm chứng

Cấu hình triển khai hiện tổ chức frontend trên Vercel; Azure VM chạy .NET API, AI API, Celery worker, reconciler, Redis, MinIO và Caddy qua Docker Compose. Neon cung cấp hai database, Modal cung cấp inference GPU. Tài liệu triển khai quản lý chi tiết môi trường, release, backup và recovery.

Host nạp cấu hình theo môi trường. Development có file local bổ sung, biến môi trường và đối số ứng dụng. Production kiểm tra các tích hợp trước khi chạy HTTP host. Data Protection key ring, khóa JWT, partition outbox và thông tin kết nối là các thành phần cấu hình ảnh hưởng hoạt động của hệ thống. [Host](../../host/Api/Program.cs) · [Kiểm tra cấu hình production](../../host/Api/Modules/ProductionIntegrationConfiguration.cs) · [Triển khai](../../../docs/deployment/production-deployment.md) · [Runbook](../../../docs/deployment/production-operations-runbook.md)

Các quy tắc kiến trúc có mã kiểm thử đối chiếu phụ thuộc module, model persistence, cấu hình database và đăng ký DI. Các bài kiểm thử tích hợp xác minh thêm giao dịch, publication và cache revision. Trạng thái chạy trên môi trường production được nhóm ghi nhận theo release và lần kiểm thử thực tế. [Kiểm thử kiến trúc](../../tests/Architecture.Tests) · [Luồng lưu chiểu và điểm](../../tests/ThesisManagement.Tests/Integration/ArchivalScoreEndToEndIntegrationTests.cs) · [Công bố kết quả](../../tests/ThesisManagement.Tests/Integration/ScorePublicationIntegrationTests.cs) · [Cache revision](../../tests/ThesisManagement.Tests/Integration/CacheRevisionIntegrationTests.cs)

Các sequence bổ sung được đối chiếu với implementation và các tình huống đã được mô tả trong [kiểm thử relay](../../tests/Architecture.Tests/NotificationPhase4RelayTests.cs), [kiểm thử cleanup upload](../../tests/ThesisManagement.Tests/Integration/ThesisUploadCleanupIntegrationTests.cs), [kiểm thử commit/enqueue](../../../services/plagiarism-ai/tests/test_commit_enqueue_reconciler.py) và [kiểm thử vòng đời job AI](../../../services/plagiarism-ai/tests/test_job_lifecycle_resilience.py). Kết quả chạy kiểm thử ứng dụng được ghi nhận riêng theo lần thực thi.

[Hồ sơ phân tích yêu cầu](../../../docs/requirements/README.md)
