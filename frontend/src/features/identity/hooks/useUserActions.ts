import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type {
  AdminResetPasswordRequest,
  AdminResetPasswordResult,
  UserFormValues,
  UserSummary,
} from '../types/user.types';
import { userApi } from '../services/userApi';
import { resendActivationApi } from '@/features/auth/services/authApi';

interface UserActionsParams {
  canManage: boolean;
  isAdmin: boolean;
  currentUserId?: string;
  onFormClose: () => void;
  onSetNotice: (msg: string) => void;
  onResetPage: () => void;
  onSetEditingUser: (user: UserSummary | null) => void;
  onOpenForm: () => void;
}

export function canResetUserPassword(
  user: UserSummary,
  currentUserId: string | undefined,
  isAdmin: boolean,
): boolean {
  if (user.id === currentUserId) return false;
  if (user.status === 'PendingActivation') return false;
  const targetIsAdmin = user.roles.some((role) => role.toLowerCase() === 'admin');
  if (targetIsAdmin && !isAdmin) return false;
  return true;
}

export function useUserActions({
  canManage,
  isAdmin,
  currentUserId,
  onFormClose,
  onSetNotice,
  onResetPage,
  onSetEditingUser,
  onOpenForm,
}: UserActionsParams) {
  const queryClient = useQueryClient();
  const [pendingStatusUser, setPendingStatusUser] = useState<UserSummary | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserSummary | null>(null);
  const [resetPasswordResult, setResetPasswordResult] = useState<AdminResetPasswordResult | null>(
    null,
  );

  const saveMutation = useMutation({
    mutationFn: async ({ user, values }: { user: UserSummary | null; values: UserFormValues }) => {
      if (user) {
        return userApi.updateUser(user.id, values);
      }
      return userApi.createUser(values);
    },
    onSuccess: async () => {
      onFormClose();
      onSetNotice('Đã lưu tài khoản thành công.');
      await queryClient.invalidateQueries({
        queryKey: ['admin-users'],
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'Active' | 'Disabled' }) =>
      userApi.updateStatus(id, status),
    onSuccess: async () => {
      onSetNotice('Đã cập nhật trạng thái tài khoản.');
      onResetPage();
      await queryClient.invalidateQueries({
        queryKey: ['admin-users'],
      });
    },
  });

  const activationMutation = useMutation({
    mutationFn: async (user: UserSummary) => {
      const response = await resendActivationApi(user.email);
      if (!response.success) throw new Error(response.error.message);
    },
    onSuccess: () => onSetNotice('Đã gửi email kích hoạt tài khoản.'),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: AdminResetPasswordRequest }) =>
      userApi.resetPassword(userId, payload),
    onSuccess: async (result) => {
      if (result.mode === 'Generated' && result.temporaryPassword) {
        setResetPasswordResult(result);
      } else {
        setResetPasswordUser(null);
        setResetPasswordResult(null);
        onSetNotice('Đã đặt lại mật khẩu cho tài khoản.');
      }
      await queryClient.invalidateQueries({
        queryKey: ['admin-users'],
      });
    },
  });

  const handleOpenForm = (user: UserSummary | null) => {
    saveMutation.reset();
    statusMutation.reset();
    activationMutation.reset();
    onSetNotice('');
    onSetEditingUser(user);
    onOpenForm();
  };

  const handleChangeStatus = (user: UserSummary) => {
    if (!canManage || statusMutation.isPending) return;
    if (user.id === currentUserId) return;
    if (user.status === 'PendingActivation') return;

    setPendingStatusUser(user);
  };

  const confirmChangeStatus = () => {
    if (!pendingStatusUser || statusMutation.isPending) return;
    const user = pendingStatusUser;
    const status: 'Active' | 'Disabled' = user.status === 'Active' ? 'Disabled' : 'Active';
    setPendingStatusUser(null);
    saveMutation.reset();
    onSetNotice('');
    statusMutation.mutate({
      id: user.id,
      status,
    });
  };

  const handleResendActivation = (user: UserSummary) => {
    onSetNotice('');
    activationMutation.mutate(user);
  };

  const handleOpenResetPassword = (user: UserSummary) => {
    if (!canManage || !canResetUserPassword(user, currentUserId, isAdmin)) return;
    resetPasswordMutation.reset();
    setResetPasswordResult(null);
    onSetNotice('');
    onFormClose();
    setResetPasswordUser(user);
  };

  const handleCloseResetPassword = () => {
    if (resetPasswordMutation.isPending) return;
    resetPasswordMutation.reset();
    setResetPasswordUser(null);
    setResetPasswordResult(null);
  };

  const handleSubmitResetPassword = (payload: AdminResetPasswordRequest) => {
    if (!resetPasswordUser || resetPasswordMutation.isPending) return;
    resetPasswordMutation.mutate({
      userId: resetPasswordUser.id,
      payload,
    });
  };

  const mutationError = saveMutation.error || statusMutation.error || activationMutation.error;
  const isUpdating =
    saveMutation.isPending ||
    statusMutation.isPending ||
    activationMutation.isPending ||
    resetPasswordMutation.isPending;

  return {
    saveMutation,
    statusMutation,
    activationMutation,
    resetPasswordMutation,
    handleOpenForm,
    handleChangeStatus,
    pendingStatusUser,
    cancelChangeStatus: () => setPendingStatusUser(null),
    confirmChangeStatus,
    handleResendActivation,
    resetPasswordUser,
    resetPasswordResult,
    handleOpenResetPassword,
    handleCloseResetPassword,
    handleSubmitResetPassword,
    mutationError,
    isUpdating,
  };
}
