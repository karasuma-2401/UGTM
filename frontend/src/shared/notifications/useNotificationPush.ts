import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/shared/auth';
import { notify } from './notify';
import {
  checkPushSupport,
  disablePushForCurrentDevice,
  enablePushForUser,
  isPushMarkedEnabled,
  subscribeForegroundPushMessages,
  syncPushRegistrationIfGranted,
} from './pushNotifications';

export type PushNotificationState =
  | 'unsupported'
  | 'idle'
  | 'enabled'
  | 'denied';

export function useNotificationPush() {
  const { user } = useAuth();
  const userId = user?.id;
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [state, setState] = useState<PushNotificationState>('unsupported');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!userId) {
        setState('unsupported');
        return;
      }

      const supported = await checkPushSupport();
      if (cancelled) return;
      if (!supported) {
        setState('unsupported');
        return;
      }

      if (Notification.permission === 'denied') {
        setState('denied');
        return;
      }

      if (Notification.permission === 'granted' && isPushMarkedEnabled()) {
        setState('enabled');
        try {
          await syncPushRegistrationIfGranted(userId);
        } catch {
          // Keep current state; user can manually toggle if needed.
        }
        return;
      }

      setState('idle');
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId || state !== 'enabled') return;

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void subscribeForegroundPushMessages((payload) => {
      void queryClient.invalidateQueries({ queryKey: ['notifications-unread-count', userId] });
      void queryClient.invalidateQueries({ queryKey: ['notifications-inbox', userId] });

      const safePath =
        payload.actionPath &&
        payload.actionPath.startsWith('/') &&
        !payload.actionPath.startsWith('//')
          ? payload.actionPath
          : undefined;

      notify.info(payload.body || payload.title, {
        title: payload.title,
        dedupeKey: payload.notificationId ? `push:${payload.notificationId}` : undefined,
        action: safePath
          ? {
              label: 'Xem',
              onClick: () => {
                void navigate(safePath);
              },
            }
          : undefined,
      });
    }).then((fn) => {
      if (cancelled) {
        fn();
      } else {
        unsubscribe = fn;
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [navigate, queryClient, state, userId]);

  const enable = useCallback(async () => {
    if (!userId || isBusy) return;
    setIsBusy(true);
    try {
      const result = await enablePushForUser(userId);
      if (result.status === 'enabled') {
        setState('enabled');
        notify.success('Đã bật thông báo đẩy trên thiết bị này.');
      } else if (result.status === 'denied') {
        setState('denied');
        notify.warning(
          'Trình duyệt đang chặn thông báo. Hãy cho phép thông báo trong cài đặt trang web để sử dụng.',
        );
      } else {
        setState('unsupported');
        notify.warning('Trình duyệt hiện tại không hỗ trợ thông báo đẩy.');
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Không thể bật thông báo đẩy. Vui lòng thử lại.';
      notify.error(message);
    } finally {
      setIsBusy(false);
    }
  }, [isBusy, userId]);

  const disable = useCallback(async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await disablePushForCurrentDevice();
      setState('idle');
      notify.info('Đã tắt thông báo đẩy trên thiết bị này.');
    } catch {
      notify.error('Không thể tắt thông báo đẩy. Vui lòng thử lại.');
    } finally {
      setIsBusy(false);
    }
  }, [isBusy]);

  return {
    state,
    isBusy,
    enable,
    disable,
  };
}
