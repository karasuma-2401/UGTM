import axios from 'axios';
import { ArrowLeft, ArrowRight, Mail, Shield } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ApiResponse } from '@/shared/api/types';
import { startRecoveryApi } from '../services/authApi';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedIdentifier = identifier.trim();
  const isEmailInput = trimmedIdentifier.includes('@');
  const isStudentCode = /^\d{6,12}$/.test(trimmedIdentifier);
  const normalizedEmail = isEmailInput
    ? trimmedIdentifier
    : isStudentCode
      ? `${trimmedIdentifier}@gm.uit.edu.vn`
      : '';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = identifier.trim();
    if (!trimmed) return;

    if (/\s/.test(trimmed)) {
      setError('Vui lòng chỉ nhập địa chỉ Email hoặc MSSV (không nhập họ tên kèm khoảng trắng).');
      return;
    }

    if (!isEmailInput && !isStudentCode) {
      setError(
        'Vui lòng nhập MSSV (6–12 chữ số) hoặc địa chỉ email đầy đủ (@gm.uit.edu.vn / @uit.edu.vn).',
      );
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      const emailToSend = normalizedEmail;
      const response = await startRecoveryApi(emailToSend);

      if (!response.success || !response.data) {
        throw new Error(response.error?.message || 'Không thể gửi mã xác thực. Vui lòng thử lại sau.');
      }

      const { challengeId, expiresAt } = response.data;

      sessionStorage.setItem('ugtm_recovery_challenge_id', challengeId);
      sessionStorage.setItem('ugtm_recovery_email', emailToSend);
      sessionStorage.setItem('ugtm_recovery_expires_at', expiresAt);

      navigate('/verify-otp', {
        state: {
          challengeId,
          email: emailToSend,
          expiresAt,
        },
      });
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const apiError = err.response?.data as ApiResponse<unknown> | undefined;
        setError(apiError?.error?.message || err.message || 'Không thể kết nối đến máy chủ.');
      } else {
        setError((err as Error).message || 'Đã có lỗi xảy ra. Vui lòng thử lại.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-card auth-forgot">
      <Link className="auth-back" to="/login">
        <ArrowLeft size={14} />
        Quay lại Đăng nhập
      </Link>
      <h1>Quên mật khẩu truy cập?</h1>
      <p className="auth-subtitle">Xác minh tài khoản của bạn để đặt lại mật khẩu mới.</p>
      <form onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="recovery-id">EMAIL TÀI KHOẢN HOẶC MSSV</label>
          <Input
            id="recovery-id"
            required
            disabled={isSubmitting}
            placeholder="Nhập Email hoặc MSSV..."
            leftIcon={<Mail size={16} />}
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            className="bg-surface-card border-[var(--color-border-input)] text-sm h-[44px]"
          />
          {normalizedEmail ? (
            <p className="auth-hint">
              Mã OTP sẽ được gửi về hộp thư: <strong>{normalizedEmail}</strong>
            </p>
          ) : trimmedIdentifier ? (
            <p className="auth-hint">
              Với giảng viên hoặc cán bộ, vui lòng nhập đầy đủ email (ví dụ: ten@uit.edu.vn).
            </p>
          ) : null}
        </div>
        <div className="auth-methods">
          <p className="auth-methods-label">PHƯƠNG THỨC NHẬN MÃ XÁC THỰC OTP</p>
          <div className="auth-delivery-note">
            <span className="auth-method-icon" aria-hidden="true">
              <Mail size={18} />
            </span>
            <span>
              <strong>Gửi mã qua Email trường</strong>
              <p>{normalizedEmail || 'Hộp thư trường (@gm.uit.edu.vn / @uit.edu.vn)'}</p>
            </span>
          </div>
        </div>
        <div className="auth-warning">
          <Shield size={20} />
          <p>
            <strong>Lưu ý bảo mật:</strong> Tuyệt đối không chia sẻ mã OTP với bất kỳ ai, kể cả cán
            bộ quản trị hệ thống. Mã chỉ có hiệu lực trong vòng 10 phút.
          </p>
        </div>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="auth-submit"
          disabled={isSubmitting}
          isLoading={isSubmitting}
          loadingText="Đang gửi mã OTP…"
          rightIcon={<ArrowRight size={16} />}
        >
          Gửi mã xác thực
        </Button>
      </form>
    </section>
  );
}
