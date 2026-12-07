# UGTM frontend

Frontend dùng React 19, TypeScript và Vite 8. Người dùng có thể tra thư viện công khai hoặc đăng nhập để làm việc theo vai trò.

## Chạy phát triển

Dùng Node.js 24.x như Docker và CI:

```powershell
Set-Location frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Mở `http://localhost:5173`. API mặc định `http://localhost:5287`, cấu hình bằng `VITE_API_BASE_URL` trong `.env`. Backend đọc Cors:AllowedOrigins, fallback 5173; Compose có cả 5173/3000. Xem [README dự án](../README.md) để chạy API/Docker.

```powershell
npm run lint
npm run build
npm run preview
```

`build` chạy `tsc -b` và Vite. Biến `VITE_*` được đưa vào bundle khi build, không đổi bằng biến môi trường runtime của container Nginx.

## Deploy lên Vercel

Tạo Vercel project với Root Directory là `frontend`. Chọn Vite preset, install command
`npm ci`, build command `npm run build`, output directory `dist` và Production Branch là
`production`. Nhánh `dev` được Vercel triển khai dưới dạng Preview Deployment.

Khai báo `API_ORIGIN` cho từng Vercel environment được phép deploy. Giá trị phải là HTTPS
origin của Azure API gateway, không có path hoặc dấu gạch chéo cuối, ví dụ:

```dotenv
API_ORIGIN=https://api.example.edu.vn
```

`vercel.ts` proxy `/api/*` tới origin này và fallback về `index.html` cho React Router deep
link. Vì vậy browser dùng API cùng origin trong production. Local development tiếp tục dùng
`VITE_API_BASE_URL=http://localhost:5287` từ `.env`.

## Các phần hiện có

- `src/app/router.tsx`: route thực tế; `queryClient.ts`: TanStack Query.
- `src/shared/config/modules.ts`: danh mục 6 module để kiểm tra endpoint ping.
- `src/shared/layout/AppLayout.tsx`: layout được sử dụng.
- `src/shared/api`: Axios, token storage, event 401 và kiểu dữ liệu.
- `src/shared/auth` cung cấp xác thực và bảo vệ route theo vai trò hoặc quyền.
- `src/components/ui`: component giao diện dùng chung.

Ứng dụng có trang đăng nhập, dashboard và trang lỗi 403/404. Route kiểm tra module chỉ bật trong môi trường phát triển. [Router](src/app/router.tsx) · [Route phát triển](src/app/devRoutes.ts) · [Hướng dẫn xác thực frontend](src/features/auth/README.md)
