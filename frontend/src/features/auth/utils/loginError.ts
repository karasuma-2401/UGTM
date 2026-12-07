import axios from 'axios';
import type { ApiResponse } from '@/shared/api/types';
import {
  DEFAULT_RATE_LIMIT_SECONDS,
  MAX_RATE_LIMIT_SECONDS,
} from '../constants/auth.constants';

export type LoginErrorResolution =
  | { kind: 'account_locked'; message: string }
  | { kind: 'rate_limited'; message: string; retryAfterSeconds: number }
  | { kind: 'error'; message: string };

function parseRetryAfterSeconds(headerValue: unknown): number {
  if (headerValue == null) return DEFAULT_RATE_LIMIT_SECONDS;
  const raw = String(headerValue).trim();
  if (!raw) return DEFAULT_RATE_LIMIT_SECONDS;

  const asInteger = Number.parseInt(raw, 10);
  if (/^\d+$/.test(raw) && Number.isFinite(asInteger) && asInteger > 0) {
    return Math.min(asInteger, MAX_RATE_LIMIT_SECONDS);
  }

  const retryDate = Date.parse(raw);
  if (!Number.isNaN(retryDate)) {
    const deltaSeconds = Math.ceil((retryDate - Date.now()) / 1000);
    if (deltaSeconds > 0) {
      return Math.min(deltaSeconds, MAX_RATE_LIMIT_SECONDS);
    }
  }

  return DEFAULT_RATE_LIMIT_SECONDS;
}

export function resolveLoginError(err: unknown): LoginErrorResolution {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const apiError = err.response?.data as ApiResponse<unknown> | undefined;
    const errorCode = apiError?.error?.code;
    const errorMessage = apiError?.error?.message;

    if (errorCode === 'Identity.AccountLocked') {
      return {
        kind: 'account_locked',
        message:
          errorMessage ||
          'Tài khoản đang bị khóa tạm thời do nhập sai mật khẩu quá 5 lần. Vui lòng thử lại sau tối đa 15 phút hoặc đặt lại mật khẩu để mở khóa ngay.',
      };
    }

    if (errorCode === 'Identity.RateLimitExceeded' || status === 429) {
      return {
        kind: 'rate_limited',
        message:
          errorMessage ||
          'Bạn đã gửi quá nhiều yêu cầu đăng nhập từ thiết bị này. Vui lòng chờ giây lát rồi thử lại.',
        retryAfterSeconds: parseRetryAfterSeconds(err.response?.headers?.['retry-after']),
      };
    }

    return {
      kind: 'error',
      message: errorMessage || err.message || 'Đăng nhập không thành công.',
    };
  }

  return {
    kind: 'error',
    message: (err as Error).message || 'Đã có lỗi xảy ra khi đăng nhập.',
  };
}
