/* global importScripts, workbox */
const isLocalDevHost =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  /^\d{1,3}(\.\d{1,3}){3}$/.test(self.location.hostname);

if (isLocalDevHost) {
  self.addEventListener('install', () => {
    self.skipWaiting();
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      (async () => {
        const registrations = await self.registration.unregister();
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
        const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        await Promise.all(clientsList.map((client) => client.navigate(client.url)));
        return registrations;
      })()
    );
  });
} else {
importScripts('https://storage.googleapis.com/workbox-cdn/releases/7.3.0/workbox-sw.js');

workbox.setConfig({ debug: false });

const { precacheAndRoute, matchPrecache } = workbox.precaching;
const { registerRoute, NavigationRoute, setCatchHandler } = workbox.routing;
const { StaleWhileRevalidate, CacheFirst, NetworkFirst } = workbox.strategies;
const { ExpirationPlugin } = workbox.expiration;
const { CacheableResponsePlugin } = workbox.cacheableResponse;

// Precache offline page + SPA shell so deep links never become a false "You're Offline".
precacheAndRoute([
  { url: '/offline.html', revision: '2' },
  { url: '/index.html', revision: '2' },
]);

registerRoute(
  ({ request }) =>
    request.destination === 'script' || request.destination === 'style',
  new StaleWhileRevalidate({
    cacheName: 'static-resources',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 7 * 24 * 60 * 60 }),
    ],
  })
);

registerRoute(
  ({ request }) => request.destination === 'font',
  new CacheFirst({
    cacheName: 'fonts',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 }),
    ],
  })
);

registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: 'images',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 }),
    ],
  })
);

registerRoute(
  ({ url }) =>
    url.pathname.startsWith('/api/profile') ||
    url.pathname.startsWith('/api/search') ||
    url.pathname.startsWith('/api/notifications'),
  new NetworkFirst({
    cacheName: 'api-data',
    networkTimeoutSeconds: 5,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 50, maxAgeSeconds: 24 * 60 * 60 }),
    ],
  })
);

registerRoute(
  ({ url }) =>
    url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/api/auth') &&
    !url.pathname.startsWith('/api/chat'),
  new StaleWhileRevalidate({
    cacheName: 'api-general',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 12 * 60 * 60 }),
    ],
  })
);

/**
 * SPA navigations: prefer network, then app shell (index.html).
 * Never treat admin/staff/community consoles as PWA offline routes.
 */
const navigationHandler = new NetworkFirst({
  cacheName: 'navigation',
  networkTimeoutSeconds: 8,
  plugins: [
    new CacheableResponsePlugin({ statuses: [0, 200] }),
  ],
});

const navigationRoute = new NavigationRoute(navigationHandler, {
  denylist: [
    /\/api\//,
    /\/sw\.js$/,
    /\/offline\.html$/,
    /\/admin(?:\/|$)/,
    /\/staff(?:\/|$)/,
    /\/community(?:\/|$)/,
  ],
});
registerRoute(navigationRoute);

setCatchHandler(async ({ event }) => {
  if (event.request.destination === 'document') {
    const url = new URL(event.request.url);
    // Desktop consoles must never be replaced by the offline marketing page.
    if (
      url.pathname.startsWith('/admin')
      || url.pathname.startsWith('/staff')
      || url.pathname.startsWith('/community')
    ) {
      try {
        return await fetch(event.request);
      } catch {
        const shell = await matchPrecache('/index.html');
        if (shell) return shell;
      }
    }
    const shell = (await matchPrecache('/index.html'))
      || (await caches.match('/index.html'))
      || (await caches.match('/'));
    if (shell) return shell;
    return matchPrecache('/offline.html');
  }
  return Response.error();
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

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
    badge: '/icons/icon-96x96.png',
    icon: '/app_logo.png',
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
    })
  );
});

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches.keys().then((cacheNames) => {
        const keepPrefixes = ['static-resources', 'fonts', 'images', 'api-data', 'api-general', 'navigation', 'workbox-precache'];
        return Promise.all(
          cacheNames
            .filter((name) => !keepPrefixes.some((prefix) => name.startsWith(prefix)))
            .map((name) => caches.delete(name))
        );
      }),
    ])
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
}
