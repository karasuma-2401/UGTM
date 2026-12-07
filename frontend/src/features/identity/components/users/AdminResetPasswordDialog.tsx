import { useEffect, useRef, useState } from 'react';
import { Check, Copy, KeyRound, ShieldAlert, Sparkles, SlidersHorizontal } from 'lucide-react';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog } from '@/components/ui/dialog';
import { InlineAlert } from '@/components/ui/inline-alert';
import { PasswordField } from '@/features/auth/components/PasswordField';
import { PasswordStrength } from '@/features/auth/components/PasswordStrength';
import { isStrongPassword } from '@/features/auth/utils/passwordValidation';
import { cn } from '@/lib/utils';

import type {
  AdminPasswordResetMode,
  AdminResetPasswordRequest,
  AdminResetPasswordResult,
  UserSummary,
} from '../../types/user.types';

const MAX_REASON_LENGTH = 500;

interface AdminResetPasswordDialogProps {
  user: UserSummary;
  isSubmitting: boolean;
  error: string | null;
  result: AdminResetPasswordResult | null;
  onSubmit: (payload: AdminResetPasswordRequest) => void;
  onClose: () => void;
}

export function AdminResetPasswordDialog({
  user,
  isSubmitting,
  error,
  result,
  onSubmit,
  onClose,
}: AdminResetPasswordDialogProps) {
  const [mode, setMode] = useState<AdminPasswordResetMode>('Generated');
  const [newPassword, setNewPassword] = useState('');
  const [requirePasswordChange, setRequirePasswordChange] = useState(true);
  const [reason, setReason] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleModeChange = (nextMode: AdminPasswordResetMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setValidationError(null);
    if (nextMode === 'Generated') {
      setNewPassword('');
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (mode === 'Custom' && !isStrongPassword(newPassword)) {
      setValidationError(
        'Mật khẩu mới chưa đáp ứng yêu cầu bảo mật (tối thiểu 12 ký tự, gồm chữ hoa, chữ thường, số, ký tự đặc biệt và không chứa khoảng trắng).',
      );
      return;
    }

    if (!adminPassword) {
      setValidationError('Vui lòng nhập mật khẩu hiện tại của bạn để xác nhận thao tác.');
      return;
    }

    setValidationError(null);
    onSubmit({
      mode,
      newPassword: mode === 'Custom' ? newPassword : null,
      requirePasswordChange,
      adminPassword,
      reason: reason.trim() || null,
    });
  };

  const handleCopyTemporaryPassword = async () => {
    if (!result?.temporaryPassword) return;
    try {
      await navigator.clipboard.writeText(result.temporaryPassword);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const displayError = validationError || error;
  const isResultStep = Boolean(result?.temporaryPassword);

  return (
    <Dialog
      variant="modal"
      className="max-w-lg"
      headerClassName="border-b border-line/80 bg-surface-card px-5 py-4 sm:px-6"
      busy={isSubmitting}
      onClose={onClose}
      title={
        <span className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tone-warning-bg text-tone-warning-icon ring-1 ring-inset ring-tone-warning-border/70"
          >
            <KeyRound className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-semibold text-ink-primary">
              {isResultStep ? 'Mật khẩu tạm đã được cấp' : 'Đặt lại mật khẩu tài khoản'}
            </span>
            <span className="mt-0.5 block text-xs font-normal text-ink-muted">
              {isResultStep
                ? 'Sao chép mật khẩu tạm và gửi cho người dùng qua kênh bảo mật'
                : 'Thu hồi phiên đăng nhập cũ và cấp mật khẩu mới cho tài khoản'}
            </span>
          </span>
        </span>
      }
    >
      {isResultStep && result?.temporaryPassword ? (
        <div className="flex flex-col">
          <div className="space-y-4 px-5 py-5 sm:px-6">
            <InlineAlert tone="warning">
              Mật khẩu tạm này chỉ hiển thị <strong>duy nhất một lần</strong>. Sau khi đóng hộp
              thoại, hệ thống không thể hiển thị lại mật khẩu này.
            </InlineAlert>

            <div className="flex items-center gap-3 rounded-xl border border-line-subtle bg-surface-subtle/70 px-3.5 py-2.5">
              <Avatar name={user.fullName} muted={user.status === 'Disabled'} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-primary">{user.fullName}</p>
                <p className="truncate text-xs text-ink-muted">
                  {user.email}
                  {user.userCode ? ` · ${user.userCode}` : ''}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-line-input bg-surface-subtle p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-ink-muted">Mật khẩu tạm</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopyTemporaryPassword()}
                  leftIcon={copied ? <Check className="size-3.5 text-tone-success-icon" /> : <Copy className="size-3.5" />}
                  className="h-8 rounded-lg px-2.5 text-xs font-semibold"
                >
                  {copied ? 'Đã sao chép' : 'Sao chép'}
                </Button>
              </div>
              <p className="mt-2 break-all rounded-lg border border-line-subtle bg-surface-card px-3 py-2.5 font-mono text-base font-semibold tracking-wider text-ink-primary select-all">
                {result.temporaryPassword}
              </p>
            </div>

            <dl className="divide-y divide-line-subtle rounded-xl border border-line-subtle bg-surface-card text-xs">
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <dt className="text-ink-muted">Yêu cầu đổi mật khẩu khi đăng nhập</dt>
                <dd className="font-semibold text-ink-primary">
                  {result.mustChangePassword ? 'Bắt buộc' : 'Không bắt buộc'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <dt className="text-ink-muted">Email cảnh báo bảo mật</dt>
                <dd className="font-medium text-ink-secondary">
                  {result.notificationEmailQueued
                    ? 'Đã xếp hàng gửi (không kèm mật khẩu)'
                    : 'Chưa gửi'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="sticky bottom-0 z-10 flex justify-end border-t border-line/80 bg-surface-card/95 px-5 py-3.5 backdrop-blur-md sm:px-6">
            <Button
              type="button"
              onClick={onClose}
              className="h-9 rounded-xl px-4 text-xs font-semibold"
            >
              Đã lưu lại, đóng
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col" noValidate>
          <div className="space-y-4 px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3 rounded-xl border border-line-subtle bg-surface-subtle/70 px-3.5 py-2.5">
              <Avatar name={user.fullName} muted={user.status === 'Disabled'} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-primary">{user.fullName}</p>
                <p className="truncate text-xs text-ink-muted">
                  {user.email}
                  {user.userCode ? ` · ${user.userCode}` : ''}
                </p>
              </div>
            </div>

            {displayError && <InlineAlert tone="error">{displayError}</InlineAlert>}

            <fieldset className="space-y-2" disabled={isSubmitting}>
              <legend className="text-xs font-semibold text-ink-secondary">
                Phương thức đặt lại mật khẩu
              </legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'Generated'}
                  onClick={() => handleModeChange('Generated')}
                  className={cn(
                    'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35',
                    mode === 'Generated'
                      ? 'border-primary bg-primary/5 text-ink-primary'
                      : 'border-line-input bg-surface-card text-ink-secondary hover:bg-surface-hover',
                  )}
                >
                  <Sparkles
                    className={cn(
                      'mt-0.5 size-4 shrink-0',
                      mode === 'Generated' ? 'text-primary' : 'text-ink-muted',
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Tự sinh mật khẩu tạm</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
                      Sinh ngẫu nhiên 16 ký tự, hiển thị 1 lần sau khi xác nhận
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'Custom'}
                  onClick={() => handleModeChange('Custom')}
                  className={cn(
                    'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35',
                    mode === 'Custom'
                      ? 'border-primary bg-primary/5 text-ink-primary'
                      : 'border-line-input bg-surface-card text-ink-secondary hover:bg-surface-hover',
                  )}
                >
                  <SlidersHorizontal
                    className={cn(
                      'mt-0.5 size-4 shrink-0',
                      mode === 'Custom' ? 'text-primary' : 'text-ink-muted',
                    )}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold">Đặt mật khẩu chỉ định</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">
                      Tự nhập mật khẩu mới đáp ứng chính sách bảo mật
                    </span>
                  </span>
                </button>
              </div>
            </fieldset>

            {mode === 'Custom' && (
              <div className="space-y-2">
                <PasswordField
                  label={
                    <span>
                      Mật khẩu mới <span className="text-tone-danger-icon">*</span>
                    </span>
                  }
                  value={newPassword}
                  onValueChange={(value) => {
                    setNewPassword(value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Nhập mật khẩu mới..."
                  autoComplete="new-password"
                  disabled={isSubmitting}
                  required
                />
                <PasswordStrength password={newPassword} showRules hideMessage />
              </div>
            )}

            <div className="rounded-xl border border-line-subtle bg-surface-subtle/50 px-3.5 py-3">
              <Checkbox
                checked={requirePasswordChange}
                onCheckedChange={setRequirePasswordChange}
                disabled={isSubmitting}
                label="Bắt buộc đổi mật khẩu ở lần đăng nhập kế tiếp"
                description="Tài khoản sẽ phải cập nhật mật khẩu cá nhân trước khi sử dụng các chức năng khác."
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="admin-reset-reason"
                  className="text-xs font-medium text-ink-secondary"
                >
                  Lý do (không bắt buộc)
                </label>
                <span className="text-[11px] tabular-nums text-ink-subtle">
                  {reason.length}/{MAX_REASON_LENGTH}
                </span>
              </div>
              <textarea
                id="admin-reset-reason"
                rows={2}
                maxLength={MAX_REASON_LENGTH}
                value={reason}
                disabled={isSubmitting}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Ví dụ: Sinh viên quên mật khẩu và không truy cập được email khôi phục..."
                className="w-full resize-none rounded-xl border border-line-input bg-surface-card px-3 py-2 text-sm text-ink-primary placeholder:text-ink-placeholder focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div className="space-y-2 border-t border-line-subtle pt-4">
              <PasswordField
                label={
                  <span>
                    Mật khẩu hiện tại của bạn <span className="text-tone-danger-icon">*</span>
                  </span>
                }
                value={adminPassword}
                onValueChange={(value) => {
                  setAdminPassword(value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Nhập mật khẩu quản trị viên để xác nhận..."
                autoComplete="current-password"
                disabled={isSubmitting}
                required
              />
              <p className="flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
                <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-tone-warning-icon" />
                <span>
                  Thao tác này sẽ thu hồi toàn bộ phiên đăng nhập hiện tại của tài khoản mục tiêu,
                  ghi nhật ký hệ thống và gửi email cảnh báo bảo mật.
                </span>
              </p>
            </div>
          </div>

          <div className="sticky bottom-0 z-10 flex justify-end gap-2.5 border-t border-line/80 bg-surface-card/95 px-5 py-3.5 backdrop-blur-md sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-9 rounded-xl px-4 text-xs font-semibold"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              className="h-9 rounded-xl px-4 text-xs font-semibold"
            >
              Xác nhận đặt lại
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
