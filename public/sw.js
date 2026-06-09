self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = {
      title: 'Wani Connect',
      body: event.data.text(),
      url: '/notifications',
    };
  }

  const title = payload.title || 'Wani Connect';
  const options = {
    body: payload.body || '',
    data: {
      url: payload.url || '/notifications',
      type: payload.type || 'GENERAL',
      timestamp: payload.timestamp || Date.now(),
    },
    badge: '/brand-favicon.png',
    icon: '/brand-favicon.png',
    silent: payload.playSound === false,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/notifications';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }

      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }

      return undefined;
    }),
  );
});
