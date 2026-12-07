import { ArrowRight, Clock, IdCard, Lock } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/shared/auth';
import { PasswordField } from '../components/PasswordField';
import {
  LEGACY_LOGIN_LOCK_REASON_KEY,
  LEGACY_LOGIN_LOCK_UNTIL_KEY,
  REMEMBERED_IDENTIFIER_KEY,
} from '../constants/auth.constants';
import { loginApi } from '../services/authApi';
import { resolveLoginError } from '../utils/loginError';

function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return '00:00';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    login,
    isAuthenticated,
    isLoading: isRestoringSession,
    isLoggingOut,
    sessionError,
    sessionNotice,
    retrySession,
  } = useAuth();
  const isLoading = isRestoringSession || isLoggingOut;
  const [identifier, setIdentifier] = useState(
    () => localStorage.getItem(REMEMBERED_IDENTIFIER_KEY) || '',
  );
  const [password, setPassword] = useState('');
  const [shouldRememberIdentifier, setShouldRememberIdentifier] = useState(
    () => Boolean(localStorage.getItem(REMEMBERED_IDENTIFIER_KEY)),
  );
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [accountLocked, setAccountLocked] = useState<{
    identifier: string;
    message: string;
  } | null>(null);
  const [rateLimitUntil, setRateLimitUntil] = useState<number | null>(null);
  const [rateLimitReason, setRateLimitReason] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const success = location.state?.success as string | undefined;

  const isRateLimited = Boolean(rateLimitUntil && remainingSeconds > 0);
  const isFormBlocked = isSubmitting || isLoading || Boolean(sessionError);

  const from = (location.state as { from?: { pathname?: string; search?: string; hash?: string } })?.from;
  const redirectFrom = from?.pathname?.startsWith('/') && !from.pathname.startsWith('//') && !from.pathname.includes('\\')
    ? `${from.pathname}${from.search || ''}${from.hash || ''}`
    : '/';

  useEffect(() => {
    localStorage.removeItem(LEGACY_LOGIN_LOCK_UNTIL_KEY);
    localStorage.removeItem(LEGACY_LOGIN_LOCK_REASON_KEY);
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate(redirectFrom, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, redirectFrom]);

  useEffect(() => {
    if (!rateLimitUntil) return;

    const tick = () => {
      const diff = Math.ceil((rateLimitUntil - Date.now()) / 1000);
      if (diff <= 0) {
        setRateLimitUntil(null);
        setRemainingSeconds(0);
        setRateLimitReason('');
        setNotice('Bạn có thể tiếp tục đăng nhập.');
      } else {
        setRemainingSeconds(diff);
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [rateLimitUntil]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isRateLimited || isFormBlocked) return;

    const normalizedIdentifier = identifier.trim();
    setError('');
    setNotice('');
    setAccountLocked(null);
    setIsSubmitting(true);
    try {
      const response = await loginApi({
        identifier: normalizedIdentifier,
        password,
        rememberMe: shouldRememberIdentifier,
      });

      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Đăng nhập không thành công.');
      }

      if (shouldRememberIdentifier) {
        localStorage.setItem(REMEMBERED_IDENTIFIER_KEY, normalizedIdentifier);
      } else {
        localStorage.removeItem(REMEMBERED_IDENTIFIER_KEY);
      }

      const { accessToken, user } = response.data;
      login(accessToken, user);

      navigate(redirectFrom, { replace: true });
    } catch (err: unknown) {
      const resolution = resolveLoginError(err);
      if (resolution.kind === 'account_locked') {
        setAccountLocked({
          identifier: normalizedIdentifier.toLowerCase(),
          message: resolution.message,
        });
        return;
      }

      if (resolution.kind === 'rate_limited') {
        const until = Date.now() + resolution.retryAfterSeconds * 1000;
        setRateLimitUntil(until);
        setRateLimitReason(resolution.message);
        setRemainingSeconds(resolution.retryAfterSeconds);
        return;
      }

      setError(resolution.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card auth-login">
      <h1>Chào mừng trở lại!</h1>
      <p className="auth-subtitle">
        Đăng nhập tài khoản định danh để truy cập không gian làm việc Khóa luận
      </p>
      {sessionNotice && (
        <p className="auth-hint" role="status">
          {sessionNotice}
        </p>
      )}
      {isLoading && (
        <p className="auth-hint" role="status">
          Đang kiểm tra phiên đăng nhập…
        </p>
      )}
      {sessionError && (
        <div className="auth-error" role="alert">
          <p>{sessionError}</p>
          <Button type="button" variant="outline" onClick={retrySession}>
            Thử lại
          </Button>
        </div>
      )}
      {success && (
        <p className="auth-success" role="status">
          {success}
        </p>
      )}

      {accountLocked && (
        <div
          role="alert"
          aria-live="assertive"
          className="my-3 p-3.5 rounded-lg border border-tone-danger-border bg-tone-danger-bg text-tone-danger-strong shadow-sm transition-all"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-tone-danger-border/35 rounded-full text-tone-danger-icon shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-semibold text-tone-danger-strong uppercase tracking-wide">
                Tài khoản tạm thời bị khóa
              </h4>
              <p className="text-xs text-tone-danger-text mt-1 leading-relaxed">
                {accountLocked.message}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-tone-danger-border">
                <span className="text-xs text-tone-danger-text">
                  Bạn vẫn có thể đăng nhập tài khoản khác.
                </span>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-tone-danger-text hover:text-tone-danger-strong underline underline-offset-2 hover:no-underline transition-colors ml-auto"
                >
                  Quên mật khẩu? Đặt lại ngay &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {isRateLimited && (
        <div
          role="alert"
          aria-live="assertive"
          className="my-3 p-3.5 rounded-lg border border-tone-warning-border bg-tone-warning-bg text-tone-warning-strong shadow-sm transition-all"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-tone-warning-border/35 rounded-full text-tone-warning-icon shrink-0 mt-0.5">
              <Clock className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-semibold text-tone-warning-strong uppercase tracking-wide">
                Tạm giới hạn tốc độ đăng nhập
              </h4>
              <p className="text-xs text-tone-warning-text mt-1 leading-relaxed">
                {rateLimitReason}
              </p>
              <div className="mt-2.5 flex items-center gap-1.5 pt-2 border-t border-tone-warning-border text-xs font-medium text-tone-warning-strong">
                <Clock className="w-3.5 h-3.5 text-tone-warning-icon" />
                <span>Thử lại sau:</span>
                <span className="font-mono font-bold text-xs bg-tone-warning-border/35 text-tone-warning-text px-2 py-0.5 rounded border border-tone-warning-border">
                  {formatCountdown(remainingSeconds)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {notice && !isRateLimited && (
        <p className="auth-hint" role="status">
          {notice}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="identifier">MSSV HOẶC EMAIL CÁN BỘ</label>
          <Input
            id="identifier"
            autoComplete="username"
            required
            disabled={isFormBlocked}
            placeholder="Nhập MSSV hoặc Email..."
            leftIcon={<IdCard size={16} />}
            value={identifier}
            onChange={(event) => {
              const nextValue = event.target.value;
              setIdentifier(nextValue);
              if (
                accountLocked &&
                nextValue.trim().toLowerCase() !== accountLocked.identifier
              ) {
                setAccountLocked(null);
              }
            }}
            className="bg-[var(--color-bg-input-muted)] border-[var(--color-border-input-muted)] text-sm h-[44px]"
          />
        </div>
        <PasswordField
          id="login-password"
          label="MẬT KHẨU TRUY CẬP"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          disabled={isFormBlocked}
          className="bg-[var(--color-bg-input-muted)] border-[var(--color-border-input-muted)] text-sm h-[44px]"
        >
          <Link to="/forgot-password">Quên mật khẩu?</Link>
        </PasswordField>
        <label className="auth-checkbox">
          <input
            type="checkbox"
            disabled={isFormBlocked}
            checked={shouldRememberIdentifier}
            onChange={(event) => setShouldRememberIdentifier(event.target.checked)}
          />
          Ghi nhớ MSSV / Email
        </label>
        {error && !accountLocked && !isRateLimited && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="auth-submit"
          disabled={isFormBlocked || isRateLimited}
          isLoading={isSubmitting}
          loadingText="Đang đăng nhập…"
          rightIcon={isRateLimited ? <Clock size={16} /> : <ArrowRight size={16} />}
        >
          {isRateLimited
            ? `Thử lại sau (${formatCountdown(remainingSeconds)})`
            : 'Đăng nhập vào Không gian Khóa luận'}
        </Button>
      </form>
      <p className="auth-bottom">
        Sinh viên đủ điều kiện chưa kích hoạt tài khoản?{' '}
        <Link to="/activate">Kích hoạt tài khoản KLTN ngay</Link>
      </p>
    </section>
  );
}
