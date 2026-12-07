import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';

import logo from '../../../../assets/logo_UGTM_mark.svg';

import '../styles/auth.css';

export function AuthLayout() {
  return (
    <div className="auth-shell">
      <header className="auth-header">
        <Link to="/welcome" className="auth-brand">
          <span className="auth-logo">
            <img src={logo} alt="UGTM" />
          </span>
          <span>
            HỆ THỐNG QUẢN LÝ KHÓA LUẬN TỐT NGHIỆP<small>UGTM PORTAL</small>
          </span>
        </Link>
        <Link to="/library" className="auth-public">
          Tra cứu khóa luận <span aria-hidden="true">↗</span>
        </Link>
      </header>
      <main className="auth-main">
        <Suspense
          fallback={
            <>
              <div className="ugtm-top-progress-rail" aria-hidden="true" />
              <div
                className="auth-card auth-card-skeleton"
                role="status"
                aria-label="Đang tải trang"
              >
                <div className="flex flex-col items-center space-y-2.5 mb-7">
                  <div className="h-7 w-44 rounded-lg ugtm-shimmer" />
                  <div className="h-3.5 w-64 max-w-full rounded ugtm-shimmer" />
                  <div className="h-3.5 w-36 rounded ugtm-shimmer" />
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="h-3 w-36 rounded ugtm-shimmer" />
                    <div className="h-11 w-full rounded-lg ugtm-shimmer" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="h-3 w-32 rounded ugtm-shimmer" />
                      <div className="h-3 w-20 rounded ugtm-shimmer" />
                    </div>
                    <div className="h-11 w-full rounded-lg ugtm-shimmer" />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <div className="h-4 w-4 rounded ugtm-shimmer" />
                    <div className="h-3.5 w-32 rounded ugtm-shimmer" />
                  </div>
                  <div className="h-11 w-full rounded-lg ugtm-shimmer" />
                  <div className="flex justify-center pt-2">
                    <div className="h-3.5 w-52 rounded ugtm-shimmer" />
                  </div>
                </div>
              </div>
            </>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <footer className="auth-footer">
        Hệ thống chỉ dành cho Sinh viên, Giảng viên và Cán bộ có nhiệm vụ trong Đợt Khóa luận tốt
        nghiệp.
        <br />
        Mọi truy cập đều được ghi nhật ký bảo mật theo quy chế an toàn dữ liệu học thuật.
      </footer>
    </div>
  );
}
