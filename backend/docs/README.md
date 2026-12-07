# Tài liệu backend

Các tài liệu dưới đây phục vụ phát triển và vận hành backend. Hướng dẫn triển khai toàn hệ thống nằm trong [mục lục kỹ thuật](../../docs/README.md).

| Tài liệu                                     | Nội dung                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [Architecture](Architecture/Architecture.md) | C4 System Context, Container nghiệp vụ và AI, Component backend; request, giao dịch, worker và dữ liệu |

Các hình kiến trúc có mã nguồn PlantUML và bản SVG để đọc trực tiếp.

| Sơ đồ                                                                                | Phạm vi                                                                  |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| [C1 — System Context](Architecture/diagrams/C1-SystemContext.svg)                    | Người sử dụng, UGTM và dịch vụ email bên ngoài                           |
| [C2 — Container nghiệp vụ](Architecture/diagrams/C2-Containers.svg)                  | Web, backend, database, cache, kho tệp và AI API                         |
| [C2 — Container AI](Architecture/diagrams/C2-AIContainers.svg)                       | Console, API, worker, reconciler, broker, database, kho tệp và inference |
| [C3 — Component backend](Architecture/diagrams/C3-BackendComponents.svg)             | HTTP host, sáu module và transaction coordinators                        |
| [Sequence — Giao dịch liên module](Architecture/diagrams/CrossModuleTransaction.svg) | Dùng chung transaction, commit/rollback qua luồng phê duyệt đổi tên      |
| [Sequence — Outbox và relay](Architecture/diagrams/NotificationOutboxRelay.svg)      | Sự kiện nguồn, chống trùng theo người nhận, delivery và retry email      |
| [Sequence — AI bất đồng bộ](Architecture/diagrams/AIAsyncProcessing.svg)             | Commit/enqueue job, worker/GPU, reconciler và polling từ backend         |
| [Sequence — Vòng đời upload](Architecture/diagrams/UploadLifecycleCleanup.svg)       | Attempt, lease, commit metadata và cleanup object                        |

Các sequence ở đây giải thích cơ chế phối hợp kỹ thuật. Bộ [sequence theo use case](../../docs/requirements/2-diagrams/README.md#sequence-flow-và-activities-flow) mô tả tương tác nghiệp vụ với người dùng.

Luồng đề xuất, duyệt và công bố đề tài có thể đối chiếu ở [các endpoint TopicCatalog](../Modules/TopicCatalog/Infrastructure/Endpoints/TopicEndpoints.cs) và [kiểm thử TopicCatalog](../tests/TopicCatalog.Tests).

API host sinh đặc tả OpenAPI từ các endpoint của từng module. Khi chạy môi trường phát triển, mở Scalar tại `/scalar`. [Cấu hình OpenAPI](../../backend/host/Api/OpenApi/OpenApiConfiguration.cs)
