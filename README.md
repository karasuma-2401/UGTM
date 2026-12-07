# UGTM — Hệ thống Quản lý Khóa luận Tốt nghiệp

Đồ án môn Công nghệ .NET (SE310.R11), Nhóm 1, UIT. UGTM hỗ trợ quy trình khóa luận từ quản lý đợt, đề tài và đăng ký nhóm đến nộp hồ sơ, phản biện, bảo vệ, lưu chiểu và công bố điểm.

## Công nghệ và kiến trúc

- **Backend:** ASP.NET Core .NET 10, EF Core, PostgreSQL; kiến trúc Modular Monolith, mỗi module có các lớp Domain, Application, Infrastructure và Contracts.
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS, shadcn/Radix và Ant Design.
- **Tích hợp:** JWT và refresh cookie, SMTP/email outbox, lưu file S3/MinIO, dịch vụ kiểm tra tương đồng AI.
- **CI/CD:** GitHub Actions, Docker Compose; môi trường `dev` và `production` được cấu hình riêng.

Dự án có 6 module: **Identity** (tài khoản, phân quyền), **AcademicPeriods** (đợt và cấu hình điểm), **TopicCatalog** (đề tài), **ThesisManagement** (nhóm và hồ sơ khóa luận), **DefenseCouncil** (phản biện, hội đồng và điểm), **Notifications** (gửi thông báo).

Nhóm đã chốt codebase và đang kiểm thử trên production.

Bộ hồ sơ nộp môn Kỹ thuật phân tích yêu cầu nằm tại [Hồ sơ UGTM](docs/requirements/README.md), gồm các mục 0–10 theo mẫu giảng viên và sơ đồ Use Case bằng PlantUML.

## Cấu trúc source

| Thư mục                       | Nội dung                                  |
| ----------------------------- | ----------------------------------------- |
| `backend/host/Api`            | API host, cấu hình và kết nối các module  |
| `backend/Modules`             | Nghiệp vụ của 6 module                    |
| `backend/BuildingBlocks`      | Thành phần dùng chung                     |
| `backend/Database.Migrations` | Quản lý migration database tập trung      |
| `backend/tests`               | Unit, integration và architecture tests   |
| `frontend/src`                | Giao diện và kết nối API                  |
| `services/plagiarism-ai`      | FastAPI, Celery, Modal worker và tests AI |
| `docs`, `backend/docs`        | Hướng dẫn vận hành và kiến trúc           |
| `scripts`, `docker`           | Script phát triển và cấu hình triển khai  |

## Chạy local

Cần **.NET SDK 10.x**, **Node.js 24.x**, **Docker Compose** và một **database PostgreSQL phát triển**. Compose không cung cấp PostgreSQL.

Tại thư mục gốc, dùng PowerShell (chỉ sao chép `.env` ở lần thiết lập đầu):

```powershell
Copy-Item .env.example .env
# Điền DATABASE_CONNECTION_STRING của database phát triển trong .env.
./scripts/GenerateDevelopmentJwtKey.ps1
./scripts/ConfigureDevelopment.ps1
docker compose up -d mailpit minio

dotnet restore UGTM.sln
# Chỉ chạy Update trên database phát triển được chọn.
./scripts/Database.ps1 -Action Update
dotnet run --project backend/host/Api/UGTM.Api.csproj --launch-profile http
```

Mở terminal khác để chạy frontend:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

| Dịch vụ                 | Địa chỉ local                                        |
| ----------------------- | ---------------------------------------------------- |
| Frontend                | http://localhost:5173                                |
| Backend / API Reference | http://localhost:5287 / http://localhost:5287/scalar |
| Mailpit                 | http://localhost:8025                                |
| MinIO console           | http://localhost:9001                                |

API không tự chạy migration hoặc đọc `.env`; chạy lại `ConfigureDevelopment.ps1` sau khi đổi cấu hình. Nếu đặt `SMTP_HOST`, email sẽ gửi qua SMTP đó thay vì Mailpit. Database mới có thể tạo quản trị viên bằng [BootstrapAdmin.ps1](scripts/BootstrapAdmin.ps1). Cấu hình AI xem [hướng dẫn tích hợp](docs/deployment/ai-integration-operations.md).

Redis cache dùng revision PostgreSQL theo transaction từ migration `20261121120000_AddTransactionalCacheRevision`. Cần áp dụng migration vào database phát triển trước khi kiểm tra cache; khi thiếu revision, API bỏ qua cache và ghi warning. Cấu hình Redis qua `Redis__ConnectionString` hoặc `ConnectionStrings__Redis`; Compose local chỉ publish Redis ở `127.0.0.1:6379`. Xem [cấu hình cache production](docs/deployment/production-deployment.md#redis-cache-của-backend) về secret, ngân sách RAM và quy trình triển khai.

### Dữ liệu mẫu (Seed demo)

Sau khi chạy migration trên database phát triển (`psql` đã cài sẵn), có thể dùng [SeedDemo.ps1](scripts/SeedDemo.ps1) để nạp dữ liệu mẫu chuẩn cho toàn bộ luồng (mật khẩu mặc định `UgtmDemo@2026`, tự tạo đợt `Open`, lịch và bộ tiêu chí chấm điểm fallback nếu database còn trống):

```powershell
# Nạp 6 tài khoản chuẩn + bộ dữ liệu mẫu tối giản xuyên suốt quy trình
./scripts/SeedDemo.ps1

# Hoặc chỉ nạp 6 tài khoản theo 6 role cơ bản
./scripts/SeedDemo.ps1 -Scope BaseUsers

# Xóa toàn bộ dữ liệu demo do script tạo (không ảnh hưởng dữ liệu thật)
./scripts/SeedDemo.ps1 -Reset
```

Tài khoản mẫu (mật khẩu mặc định `UgtmDemo@2026`, đổi qua `-Password`): `admin@ugtm.edu.vn` (Admin), `truongkhoa@ugtm.edu.vn` (Khoa), `pdt@ugtm.edu.vn` (Phòng Đào tạo), `lecturer@ugtm.edu.vn` (GVHD / Chủ tịch hội đồng), `council@ugtm.edu.vn` (Thư ký hội đồng), `student@ugtm.edu.vn` (Sinh viên chưa có nhóm) và `22520101..22520106@gm.uit.edu.vn` (3 nhóm ở các chặng Tiến độ/Đổi tên, Giữa kỳ/Tương đồng, và Hội đồng/Lưu chiểu).

Source AI được quản lý trong monorepo nhưng vẫn chạy thành service riêng, dùng database Neon và bucket MinIO riêng. Bắt đầu tại [hướng dẫn AI trong monorepo](services/plagiarism-ai/MONOREPO.md). Xem [tổng quan CI/CD và runbook Azure/Vercel/Modal](docs/deployment/production-deployment.md) để biết luồng phát hành, cấu hình, recovery và các sự cố đã xử lý; không dùng Compose local để thay thế cấu hình production.

## Kiểm tra trước khi gửi code

AI agent dùng bộ skill FE chung tại `.agents/skills/`. Xem [hướng dẫn thiết lập và kiểm tra](docs/agent-skills.md) cùng [ngữ cảnh sản phẩm](PRODUCT.md) và [thiết kế](DESIGN.md).

```powershell
dotnet build UGTM.sln
dotnet test UGTM.sln
npm --prefix frontend run lint
npm --prefix frontend run build
```

Integration tests dùng Testcontainers cần Docker đang chạy. Không commit `.env`, khóa JWT hoặc thông tin kết nối thật.

## Tài liệu tham khảo

- [Kiến trúc backend](backend/docs/Architecture/Architecture.md) và [cấu hình OpenAPI của API host](backend/host/Api/OpenApi/OpenApiConfiguration.cs).
- [Triển khai và khôi phục](docs/deployment/production-operations-runbook.md).
- [Mục lục tài liệu](docs/README.md).
