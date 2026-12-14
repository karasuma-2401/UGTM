/* eslint-disable no-restricted-globals */

function normalizeSafeActionPath(rawPath) {
  if (typeof rawPath !== 'string') return '/dashboard';
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/dashboard';
  return trimmed;
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { notification: { title: 'Thông báo UGTM', body: event.data.text() } };
  }

  const notification = payload.notification || {};
  const data = payload.data || {};
  const title = notification.title || data.title || 'Thông báo UGTM';
  const body = notification.body || data.body || '';
  const actionPath = normalizeSafeActionPath(data.actionPath);
  const tag = data.notificationId || notification.tag || 'ugtm-notification';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        const hasVisibleClient = windowClients.some(
          (client) => client.visibilityState === 'visible' && client.focused,
        );

        // When the user is actively viewing an open UGTM tab, forward the payload to the tab
        // so it can display an in-app toast and refresh the bell badge without duplicating OS popups.
        if (hasVisibleClient) {
          for (const client of windowClients) {
            client.postMessage({
              type: 'UGTM_PUSH_FOREGROUND',
              payload: { title, body, actionPath, data },
            });
          }
          return;
        }

        return self.registration.showNotification(title, {
          body,
          icon: '/favicon.svg',
          badge: '/favicon.svg',
          tag,
          data: { actionPath, notificationId: data.notificationId },
        });
      }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const actionPath = normalizeSafeActionPath(event.notification.data?.actionPath);
  const targetUrl = new URL(actionPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if (client.url.startsWith(self.location.origin) && 'focus' in client) {
            return client.focus().then(() => {
              if ('navigate' in client) {
                return client.navigate(targetUrl);
              }
              return undefined;
            });
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
