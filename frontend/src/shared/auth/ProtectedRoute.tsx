import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

export interface ProtectedRouteProps {
  allowedRoles?: string[];
  requiredPermissions?: string[];
  redirectTo?: string;
  children?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  requiredPermissions,
  redirectTo = '/login',
  children,
}) => {
  const {
    isAuthenticated,
    isLoading,
    isLoggingOut,
    sessionError,
    retrySession,
    hasRole,
    hasPermission,
  } = useAuth();
  const location = useLocation();

  // An explicit logout starts a new login flow, without remembering the page
  // belonging to the previous session (or a different account).
  if (isLoggingOut) {
    return <Navigate to={redirectTo} state={null} replace />;
  }

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center bg-surface-subtle dark:bg-[#090d16] px-6">
        <div className="ugtm-top-progress-rail" aria-hidden="true" />
        <div role="status" className="flex flex-col items-center gap-5 text-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 72 56"
            fill="none"
            className="h-14 w-[72px] shrink-0"
          >
            <line
              x1="12"
              y1="16"
              x2="54"
              y2="16"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="text-slate-400 dark:text-slate-500 ugtm-editorial-line-1"
            />
            <line
              x1="12"
              y1="27"
              x2="48"
              y2="27"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="text-slate-400 dark:text-slate-500 ugtm-editorial-line-2"
            />
            <line
              x1="12"
              y1="38"
              x2="40"
              y2="38"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="text-slate-400 dark:text-slate-500 ugtm-editorial-line-3"
            />
            <g className="ugtm-editorial-lens">
              <circle
                cx="34"
                cy="24"
                r="10.5"
                className="fill-surface-subtle/85 dark:fill-[#090d16]/85 stroke-[#2054A5] dark:stroke-blue-400"
                strokeWidth="2.2"
              />
              <path
                d="M41.8 31.8L49.5 39.5"
                className="stroke-[#2054A5] dark:stroke-blue-400"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>
          </svg>
          <div className="space-y-1">
            <p className="text-sm font-medium tracking-tight text-ink-heading">
              Đang kiểm tra quyền truy cập
            </p>
            <p className="text-xs text-ink-muted">Vui lòng chờ trong giây lát</p>
          </div>
        </div>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-subtle dark:bg-[#090d16] p-6">
        <div className="max-w-md text-center space-y-4 text-ink-primary" role="alert">
          <p>{sessionError}</p>
          <button
            type="button"
            onClick={retrySession}
            className="rounded-md bg-blue-600 hover:bg-blue-700 px-4 py-2 text-white"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return <Navigate to="/403" replace />;
  }

  if (
    requiredPermissions &&
    requiredPermissions.length > 0 &&
    !hasPermission(requiredPermissions)
  ) {
    return <Navigate to="/403" replace />;
  }

  return children ? <>{children}</> : <Outlet />;
};
