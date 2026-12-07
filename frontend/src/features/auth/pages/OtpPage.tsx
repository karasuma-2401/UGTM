import { OperationToast } from '@/shared/notifications';
import axios from 'axios';
import { ArrowLeft, ArrowRight, Check, Clock, Mail, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { ApiResponse } from '@/shared/api/types';
import { MAX_OTP_ATTEMPTS, OTP_LENGTH } from '../constants/auth.constants';
import { startRecoveryApi, verifyRecoveryOtpApi } from '../services/authApi';

interface LocationState {
  challengeId?: string;
  email?: string;
  expiresAt?: string;
}

export function OtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LocationState) || {};

  const [challengeId, setChallengeId] = useState<string>(
    () => locationState.challengeId || sessionStorage.getItem('ugtm_recovery_challenge_id') || '',
  );
  const email = locationState.email || sessionStorage.getItem('ugtm_recovery_email') || '';
  const [expiresAt, setExpiresAt] = useState<string>(
    () => locationState.expiresAt || sessionStorage.getItem('ugtm_recovery_expires_at') || '',
  );

  const [digits, setDigits] = useState<string[]>(Array<string>(OTP_LENGTH).fill(''));
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [resendCooldownUntil, setResendCooldownUntil] = useState(() => Date.now() + 45 * 1000);

  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!challengeId) {
    return <Navigate to="/forgot-password" replace />;
  }

  const expiryTimestamp = expiresAt
    ? new Date(expiresAt).getTime()
    : now + 10 * 60 * 1000;
  const seconds = Math.max(0, Math.ceil((expiryTimestamp - now) / 1000));
  const resendSeconds = Math.max(0, Math.ceil((resendCooldownUntil - now) / 1000));
  const isLocked = attempts >= MAX_OTP_ATTEMPTS;

  function handleDigitChange(value: string, index: number) {
    const numbers = value.replace(/\D/g, '').slice(0, OTP_LENGTH - index);
    setDigits((current) => {
      const next = [...current];
      if (!numbers) {
        next[index] = '';
      } else {
        numbers.split('').forEach((digit, offset) => {
          next[index + offset] = digit;
        });
      }
      return next;
    });
    if (numbers) {
      inputs.current[Math.min(index + numbers.length, OTP_LENGTH - 1)]?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLocked || isSubmitting || digits.some((d) => !d)) return;

    setError('');
    setNotice('');
    setIsSubmitting(true);

    const code = digits.join('');

    try {
      const response = await verifyRecoveryOtpApi(challengeId, code);

      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
      }

      const { resetGrant } = response.data;

      sessionStorage.setItem('ugtm_recovery_reset_grant', resetGrant);
      sessionStorage.removeItem('ugtm_recovery_challenge_id');

      navigate('/reset-password', {
        state: {
          resetGrant,
          email,
        },
      });
    } catch (err: unknown) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        sessionStorage.removeItem('ugtm_recovery_challenge_id');
        sessionStorage.removeItem('ugtm_recovery_expires_at');
        sessionStorage.removeItem('ugtm_recovery_reset_grant');
      }
      if (axios.isAxiosError(err)) {
        const apiError = err.response?.data as ApiResponse<unknown> | undefined;
        setError(apiError?.error?.message || err.message || 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
      } else {
        setError((err as Error).message || 'Đã có lỗi xảy ra khi xác thực OTP.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend() {
    if (resendSeconds > 0 || isLocked || isResending) return;

    setError('');
    setNotice('');
    setIsResending(true);

    try {
      const response = await startRecoveryApi(email);
      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Không thể gửi lại mã OTP. Vui lòng thử lại sau.');
      }

      const newChallengeId = response.data.challengeId;
      const newExpiresAt = response.data.expiresAt;

      setChallengeId(newChallengeId);
      setExpiresAt(newExpiresAt);
      sessionStorage.setItem('ugtm_recovery_challenge_id', newChallengeId);
      sessionStorage.setItem('ugtm_recovery_expires_at', newExpiresAt);

      setDigits(Array<string>(OTP_LENGTH).fill(''));
      setResendCooldownUntil(Date.now() + 60 * 1000);
      setNotice('Đã gửi lại mã OTP mới đến hộp thư của bạn. Vui lòng kiểm tra email.');
      inputs.current[0]?.focus();
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiError = err.response?.data as ApiResponse<unknown> | undefined;
        setError(apiError?.error?.message || err.message || 'Không thể gửi lại mã OTP.');
      } else {
        setError((err as Error).message || 'Đã có lỗi xảy ra khi gửi lại mã OTP.');
      }
    } finally {
      setIsResending(false);
    }
  }

  function handleRequestNewOtp() {
    sessionStorage.removeItem('ugtm_recovery_challenge_id');
    sessionStorage.removeItem('ugtm_recovery_expires_at');
    sessionStorage.removeItem('ugtm_recovery_reset_grant');
    navigate('/forgot-password', { replace: true });
  }

  const displayDestination = email || 'Hộp thư định danh trường của bạn';

  return (
    <section className="auth-card auth-otp">
      <Link className="auth-back" to="/login">
        <ArrowLeft size={14} />
        Quay lại Đăng nhập
      </Link>
      <h1>Xác thực Mã bảo mật OTP</h1>
      <p className="auth-subtitle">Mã OTP 6 số đã được gửi đến</p>
      <div className="auth-destination">
        <Mail size={14} />
        <span>{displayDestination}</span>
        <Check size={14} className="auth-green" />
      </div>
      <form onSubmit={handleSubmit}>
        <div className="auth-otp-inputs">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(node) => {
                inputs.current[index] = node;
              }}
              aria-label={`Chữ số OTP thứ ${index + 1}`}
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              value={digit}
              disabled={isLocked || isSubmitting || seconds === 0}
              onChange={(event) => handleDigitChange(event.target.value, index)}
              onPaste={(event) => {
                event.preventDefault();
                handleDigitChange(event.clipboardData.getData('text'), index);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Backspace' && !digit && index > 0)
                  inputs.current[index - 1]?.focus();
                if (event.key === 'ArrowLeft' && index > 0) inputs.current[index - 1]?.focus();
                if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1)
                  inputs.current[index + 1]?.focus();
              }}
            />
          ))}
        </div>
        <p className="auth-countdown">
          <Clock size={14} />
          {seconds > 0 ? (
            <>
              Mã có hiệu lực trong{' '}
              <strong>
                {String(Math.floor(seconds / 60)).padStart(2, '0')}:
                {String(seconds % 60).padStart(2, '0')}
              </strong>
            </>
          ) : (
            <span className="text-tone-danger-icon font-medium">Mã đã hết hạn. Vui lòng bấm gửi lại mã bên dưới.</span>
          )}
        </p>
        <p className="auth-resend">
          Chưa nhận được mã?{' '}
          <button
            type="button"
            disabled={resendSeconds > 0 || isLocked || isResending}
            onClick={handleResend}
          >
            {isResending ? 'Đang gửi lại…' : `Gửi lại mã OTP ${resendSeconds > 0 ? `(${resendSeconds}s)` : ''}`}
          </button>
        </p>
        {isLocked ? (
          <div
            role="alert"
            className="my-4 rounded-xl border border-tone-danger-border bg-tone-danger-bg p-4 text-left text-sm text-tone-danger-text space-y-3"
          >
            <p className="font-semibold text-tone-danger-strong">
              Mã OTP hiện tại đã bị hủy sau {MAX_OTP_ATTEMPTS} lần nhập sai.
            </p>
            <p className="text-xs leading-relaxed">
              Vui lòng yêu cầu một mã xác thực mới để tiếp tục đặt lại mật khẩu.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw size={14} />}
              onClick={handleRequestNewOtp}
              className="border-tone-danger-border bg-surface-card text-tone-danger-strong hover:bg-tone-danger-bg"
            >
              Yêu cầu mã OTP mới
            </Button>
          </div>
        ) : (
          error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )
        )}
        <OperationToast message={notice} tone="info" onConsumed={() => setNotice('')} />
        <Button
          type="submit"
          className="auth-submit"
          disabled={digits.some((digit) => !digit) || seconds === 0 || isLocked || isSubmitting}
          isLoading={isSubmitting}
          loadingText="Đang xác thực OTP…"
          rightIcon={<ArrowRight size={16} />}
        >
          Xác nhận mã OTP
        </Button>
      </form>
    </section>
  );
}
