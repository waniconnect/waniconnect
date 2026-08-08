/* global importScripts, workbox */
/**
 * Service worker: caching (production hosts) + Web Push (all hosts).
 *
 * App-shell policy (TWA-critical):
 * - Never precache index.html (hardcoded revisions trap users on old shells).
 * - HTML navigations are NetworkOnly — open app = latest HTML → latest hashed JS.
 * - Offline falls back to offline.html only when the network truly fails.
 * - Bump CACHE_VERSION on caching-policy changes to drop old runtime caches.
 */
const isLocalDevHost =
  self.location.hostname === 'localhost' ||
  self.location.hostname === '127.0.0.1' ||
  /^\d{1,3}(\.\d{1,3}){3}$/.test(self.location.hostname);

/** Bump to force eviction of prior runtime caches after a caching-policy change. */
const CACHE_VERSION = '2026-08-08-v3';

/** Full-color brand mark (left/site identity + large-icon fallback). */
const BRAND_ICON_PATH = '/app_logo.png';
/** Android status-bar badge must be white-on-transparent (never opaque color). */
const BRAND_BADGE_PATH = '/icons/notification-badge-96.png';

function toAbsoluteUrl(pathOrUrl) {
  const raw = String(pathOrUrl || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('//')) return `https:${raw}`;
  try {
    return new URL(raw.startsWith('/') ? raw : `/${raw}`, self.location.origin).href;
  } catch {
    return raw;
  }
}

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = {
      title: 'WaniConnect',
      body: event.data.text(),
      url: '/notifications',
    };
  }

  const title = payload.title || 'WaniConnect';
  const targetPath = payload.url || '/notifications';
  const brandIcon = toAbsoluteUrl(payload.brandIcon || BRAND_ICON_PATH);
  // Never use a full-color/opaque asset as badge — Android turns it into a blank square.
  const brandBadge = toAbsoluteUrl(BRAND_BADGE_PATH);
  // Android: `icon` is the large image on the right — prefer sender profile photo.
  const profileIcon = toAbsoluteUrl(payload.icon);
  const largeIcon = profileIcon || brandIcon;
  const options = {
    body: payload.body || '',
    data: {
      url: targetPath,
      type: payload.type || 'GENERAL',
      timestamp: payload.timestamp || Date.now(),
    },
    badge: brandBadge,
    icon: largeIcon,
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

self.addEventListener('install', (event) => {
  // Activate immediately so TWA cold opens do not stay on a waiting worker.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_RUNTIME_CACHES') {
    event.waitUntil(
      caches.keys().then((names) => Promise.all(names.map((name) => caches.delete(name))))
    );
  }
});

// Workbox caching only on non-local hosts (avoid trapping local CRA behind stale caches).
if (!isLocalDevHost) {
importScripts('https://storage.googleapis.com/workbox-cdn/releases/7.3.0/workbox-sw.js');

workbox.setConfig({ debug: false });

const { precacheAndRoute, matchPrecache, cleanupOutdatedCaches } = workbox.precaching;
const { registerRoute, NavigationRoute, setCatchHandler } = workbox.routing;
const { CacheFirst, NetworkFirst, NetworkOnly } = workbox.strategies;
const { ExpirationPlugin } = workbox.expiration;
const { CacheableResponsePlugin } = workbox.cacheableResponse;

cleanupOutdatedCaches();

// Only offline page — NEVER pin index.html (that caused TWA "refresh to update").
precacheAndRoute([
  { url: '/offline.html', revision: '2026-08-08-v3' },
]);

// Hashed CRA bundles: network-first so deploys win quickly; short timeout keeps UX snappy.
registerRoute(
  ({ request }) =>
    request.destination === 'script' || request.destination === 'style',
  new NetworkFirst({
    cacheName: `static-resources-${CACHE_VERSION}`,
    networkTimeoutSeconds: 3,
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

// Match/Discover feeds mutate often — never serve stale dashboard/interactions
// (StaleWhileRevalidate made Matches Shortlist/Viewed look empty after actions).
registerRoute(
  ({ url }) =>
    url.pathname.startsWith('/api/dashboard') ||
    url.pathname.startsWith('/api/interactions'),
  new NetworkOnly()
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
    !url.pathname.startsWith('/api/chat') &&
    !url.pathname.startsWith('/api/dashboard') &&
    !url.pathname.startsWith('/api/interactions'),
  new NetworkFirst({
    cacheName: `api-general-${CACHE_VERSION}`,
    networkTimeoutSeconds: 4,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 12 * 60 * 60 }),
    ],
  })
);

// HTML navigations must always hit the network so cold open picks latest shell.
const navigationHandler = new NetworkOnly({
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
    // Staff/admin surfaces: never serve a stale consumer SPA shell.
    if (
      url.pathname.startsWith('/admin')
      || url.pathname.startsWith('/staff')
      || url.pathname.startsWith('/community')
    ) {
      try {
        return await fetch(event.request);
      } catch {
        return matchPrecache('/offline.html');
      }
    }
    // Truly offline only — never return a cached index.html (that is what trapped TWA).
    return matchPrecache('/offline.html');
  }
  return Response.error();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await self.clients.claim();

    const keepNames = new Set([
      `static-resources-${CACHE_VERSION}`,
      `fonts-${CACHE_VERSION}`,
      `images-${CACHE_VERSION}`,
      `api-data-${CACHE_VERSION}`,
      `api-general-${CACHE_VERSION}`,
    ]);

    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.map((name) => {
        // Current workbox precache (offline.html only) is managed by cleanupOutdatedCaches().
        if (name.startsWith('workbox-precache')) return Promise.resolve();
        if (keepNames.has(name)) return Promise.resolve();
        // Drop legacy navigation caches and prior CACHE_VERSION buckets.
        return caches.delete(name);
      }),
    );
  })());
});
}
