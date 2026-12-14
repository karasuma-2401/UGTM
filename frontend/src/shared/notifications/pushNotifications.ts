import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported as isFirebaseMessagingSupported,
  onMessage,
  type Messaging,
} from 'firebase/messaging';
import { notificationApi } from './notificationApi';

const INSTALLATION_ID_KEY = 'ugtm.push.installationId';
const PUSH_OPT_IN_KEY = 'ugtm.push.enabled';
const REGISTERED_USER_KEY = 'ugtm.push.registeredUserId';
const SERVICE_WORKER_PATH = '/firebase-messaging-sw.js';

export interface ForegroundPushPayload {
  title: string;
  body: string;
  actionPath?: string;
  notificationId?: string;
}

interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  vapidKey: string;
}

function readFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();

  if (!apiKey || !projectId || !messagingSenderId || !appId || !vapidKey) {
    return null;
  }

  return {
    apiKey,
    authDomain: authDomain || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: storageBucket || '',
    messagingSenderId,
    appId,
    vapidKey,
  };
}

export function isPushConfigured(): boolean {
  return readFirebaseConfig() !== null;
}

export function getOrCreateInstallationId(): string {
  const existing = localStorage.getItem(INSTALLATION_ID_KEY);
  if (existing && existing.trim().length > 0) {
    return existing.trim();
  }
  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(INSTALLATION_ID_KEY, generated);
  return generated;
}

export function isPushOptedOut(): boolean {
  return localStorage.getItem(PUSH_OPT_IN_KEY) === 'false';
}

export function isPushMarkedEnabled(): boolean {
  return localStorage.getItem(PUSH_OPT_IN_KEY) === 'true';
}

let cachedApp: FirebaseApp | null = null;
let cachedMessaging: Messaging | null = null;

async function getMessagingInstance(): Promise<{
  messaging: Messaging;
  config: FirebaseWebConfig;
} | null> {
  const config = readFirebaseConfig();
  if (!config) return null;

  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return null;
  }

  const supported = await isFirebaseMessagingSupported().catch(() => false);
  if (!supported) return null;

  if (!cachedApp) {
    const existingApps = getApps();
    cachedApp =
      existingApps.length > 0
        ? existingApps[0]
        : initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            storageBucket: config.storageBucket || undefined,
            messagingSenderId: config.messagingSenderId,
            appId: config.appId,
          });
  }

  if (!cachedMessaging) {
    cachedMessaging = getMessaging(cachedApp);
  }

  return { messaging: cachedMessaging, config };
}

async function ensureServiceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  const registration = await navigator.serviceWorker.register(SERVICE_WORKER_PATH, {
    scope: '/',
  });
  await navigator.serviceWorker.ready;
  return registration;
}

export async function checkPushSupport(): Promise<boolean> {
  if (!isPushConfigured()) return false;
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return false;
  }
  return isFirebaseMessagingSupported().catch(() => false);
}

export async function enablePushForUser(
  userId: string,
): Promise<{ status: 'enabled' | 'denied' | 'unsupported' }> {
  if (
    !isPushConfigured() ||
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator)
  ) {
    return { status: 'unsupported' };
  }

  // Request permission synchronously inside the user click gesture before any async work,
  // otherwise Edge/Safari may suppress the permission prompt.
  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    return { status: 'denied' };
  }

  const instance = await getMessagingInstance();
  if (!instance) {
    return { status: 'unsupported' };
  }

  const registration = await ensureServiceWorkerRegistration();
  const token = await getToken(instance.messaging, {
    vapidKey: instance.config.vapidKey,
    serviceWorkerRegistration: registration,
  });

  if (!token) {
    throw new Error('Không thể lấy mã đăng ký thông báo đẩy từ Firebase.');
  }

  const installationId = getOrCreateInstallationId();
  await notificationApi.registerDevice({
    installationId,
    token,
    platform: 'web',
  });

  localStorage.setItem(PUSH_OPT_IN_KEY, 'true');
  localStorage.setItem(REGISTERED_USER_KEY, userId);

  return { status: 'enabled' };
}

export async function syncPushRegistrationIfGranted(userId: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  if (isPushOptedOut()) return false;

  const instance = await getMessagingInstance();
  if (!instance) return false;

  const registration = await ensureServiceWorkerRegistration();
  const token = await getToken(instance.messaging, {
    vapidKey: instance.config.vapidKey,
    serviceWorkerRegistration: registration,
  });
  if (!token) return false;

  const installationId = getOrCreateInstallationId();
  await notificationApi.registerDevice({
    installationId,
    token,
    platform: 'web',
  });

  localStorage.setItem(PUSH_OPT_IN_KEY, 'true');
  localStorage.setItem(REGISTERED_USER_KEY, userId);
  return true;
}

export async function disablePushForCurrentDevice(): Promise<void> {
  const installationId = localStorage.getItem(INSTALLATION_ID_KEY);
  if (installationId) {
    try {
      await notificationApi.revokeDevice(installationId);
    } catch {
      // Best effort: still disable locally even if server revocation fails.
    }
  }

  try {
    const instance = await getMessagingInstance();
    if (instance) {
      await deleteToken(instance.messaging);
    }
  } catch {
    // Ignore Firebase client token deletion errors.
  }

  localStorage.setItem(PUSH_OPT_IN_KEY, 'false');
  localStorage.removeItem(REGISTERED_USER_KEY);
}

/**
 * Called during logout (while the access token is still valid) so the browser stops
 * receiving push notifications for the signed-out account on shared devices.
 */
export async function revokePushOnLogout(): Promise<void> {
  const installationId = localStorage.getItem(INSTALLATION_ID_KEY);
  const registeredUser = localStorage.getItem(REGISTERED_USER_KEY);
  if (!installationId || !registeredUser) {
    return;
  }

  try {
    await notificationApi.revokeDevice(installationId);
  } catch {
    // Never block logout on push revocation failures.
  } finally {
    localStorage.removeItem(REGISTERED_USER_KEY);
  }
}

export async function subscribeForegroundPushMessages(
  onPayload: (payload: ForegroundPushPayload) => void,
): Promise<() => void> {
  const cleanups: Array<() => void> = [];

  const handleSwMessage = (event: MessageEvent) => {
    const msg = event.data as
      | {
          type?: string;
          payload?: {
            title?: string;
            body?: string;
            actionPath?: string;
            data?: { notificationId?: string; actionPath?: string };
          };
        }
      | undefined;

    if (msg?.type === 'UGTM_PUSH_FOREGROUND' && msg.payload) {
      onPayload({
        title: msg.payload.title || 'Thông báo UGTM',
        body: msg.payload.body || '',
        actionPath: msg.payload.actionPath ?? msg.payload.data?.actionPath,
        notificationId: msg.payload.data?.notificationId,
      });
    }
  };

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    cleanups.push(() => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    });
  }

  const instance = await getMessagingInstance();
  if (instance) {
    const unsubscribeFcm = onMessage(instance.messaging, (message) => {
      const title = message.notification?.title ?? message.data?.title ?? 'Thông báo UGTM';
      const body = message.notification?.body ?? message.data?.body ?? '';
      onPayload({
        title,
        body,
        actionPath: message.data?.actionPath,
        notificationId: message.data?.notificationId,
      });
    });
    cleanups.push(unsubscribeFcm);
  }

  return () => {
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
}
