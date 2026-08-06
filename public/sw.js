/* global importScripts, workbox */
/**
 * Service worker: caching (production hosts) + Web Push (all hosts).
 * Localhost no longer self-unregisters — that broke push testing when SW was opted in.
 */
const isLocalDevHost =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  /^\d{1,3}(\.\d{1,3}){3}$/.test(self.location.hostname);
/**
 * Bump when changing runtime caching behavior to evict old app-shell caches.
 * This helps TWA users who stay on old cached bundles.
 */
const CACHE_VERSION = '2026-08-06-v1';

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
  const targetPath = payload.url || '/notifications';
  const options = {
    body: payload.body || '',
    data: {
      url: targetPath,
      type: payload.type || 'GENERAL',
      timestamp: payload.timestamp || Date.now(),
    },
    badge: '/icons/icon-96x96.png',
    icon: '/app_logo.png',
    tag: payload.type ? `wani-${payload.type}` : 'wani-general',
    renotify: true,
    silent: payload.playSound === false,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const rawUrl = event.notification?.data?.url || '/notifications';
  let targetUrl = '/notifications';
  try {
    targetUrl = new URL(rawUrl, self.location.origin).href;
  } catch {
    targetUrl = `${self.location.origin}/notifications`;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          if ('navigate' in client) {
            return client.navigate(targetUrl).then((navigated) => (navigated || client).focus());
          }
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
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Workbox caching only on non-local hosts (avoid trapping local CRA behind stale caches).
if (!isLocalDevHost) {
importScripts('https://storage.googleapis.com/workbox-cdn/releases/7.3.0/workbox-sw.js');

workbox.setConfig({ debug: false });

const { precacheAndRoute, matchPrecache } = workbox.precaching;
const { registerRoute, NavigationRoute, setCatchHandler } = workbox.routing;
const { StaleWhileRevalidate, CacheFirst, NetworkFirst } = workbox.strategies;
const { ExpirationPlugin } = workbox.expiration;
const { CacheableResponsePlugin } = workbox.cacheableResponse;

precacheAndRoute([
  { url: '/offline.html', revision: '2' },
  { url: '/index.html', revision: '2' },
]);

// App JS/CSS should favor freshness (especially in TWA) over stale-first UX.
registerRoute(
  ({ request }) =>
    request.destination === 'script' || request.destination === 'style',
  new NetworkFirst({
    cacheName: `static-resources-${CACHE_VERSION}`,
    networkTimeoutSeconds: 4,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 7 * 24 * 60 * 60 }),
    ],
  })
);

registerRoute(
  ({ request }) => request.destination === 'font',
  new CacheFirst({
    cacheName: `fonts-${CACHE_VERSION}`,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * 24 * 60 * 60 }),
    ],
  })
);

registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst({
    cacheName: `images-${CACHE_VERSION}`,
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
    cacheName: `api-data-${CACHE_VERSION}`,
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
    cacheName: `api-general-${CACHE_VERSION}`,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 12 * 60 * 60 }),
    ],
  })
);

const navigationHandler = new NetworkFirst({
  cacheName: `navigation-${CACHE_VERSION}`,
  networkTimeoutSeconds: 4,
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

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      const keepNames = new Set([
        `static-resources-${CACHE_VERSION}`,
        `fonts-${CACHE_VERSION}`,
        `images-${CACHE_VERSION}`,
        `api-data-${CACHE_VERSION}`,
        `api-general-${CACHE_VERSION}`,
        `navigation-${CACHE_VERSION}`,
      ]);
      return Promise.all(
        cacheNames
          .filter((name) => (
            !keepNames.has(name)
            && !name.startsWith('workbox-precache')
          ))
          .map((name) => caches.delete(name))
      );
    })
  );
});
}
