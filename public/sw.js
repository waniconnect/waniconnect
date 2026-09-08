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

/** Keep in sync with src/config/swUrl.js (SW_CACHE_VERSION). */
const CACHE_VERSION = '2026-09-08-v11';

/** Full-color brand mark (left/site identity + large-icon fallback). */
const BRAND_ICON_PATH = '/app_logo.png';
/** Android status-bar badge must be white-on-transparent (never opaque color). */
const BRAND_BADGE_PATH = '/icons/notification-badge-96.png';
const WANI_CLIENT_HEADER = 'X-Wani-Client';
const WANI_CLIENT_VALUE = 'waniconnect-pwa';
const MAX_STACKED_CHAT_MESSAGES = 5;
const PUSH_AUTH_DB = 'wani-push-auth';
const PUSH_AUTH_STORE = 'session';
const PUSH_AUTH_KEY = 'current';
const CHAT_STACK_DB = 'wani-chat-push-stack';
const CHAT_STACK_STORE = 'conversations';

/** Serialize chat notification updates so rapid pushes cannot race-replace each other. */
const chatNotifyQueues = new Map();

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

function resolveConversationId(payload) {
  const direct = String(payload?.conversationId || '').trim();
  if (direct) return direct;
  try {
    const u = new URL(String(payload?.url || ''), self.location.origin);
    const match = u.pathname.match(/^\/chat\/([^/]+)\/?$/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  } catch {
    /* ignore */
  }
  return '';
}

function isChatPush(payload) {
  return String(payload?.type || '') === 'CHAT_MESSAGE' || Boolean(resolveConversationId(payload));
}

function enqueueChatNotify(conversationId, task) {
  const key = conversationId || '_chat';
  const prev = chatNotifyQueues.get(key) || Promise.resolve();
  const next = prev.then(task, task);
  chatNotifyQueues.set(
    key,
    next.catch(() => {}).then(() => {
      if (chatNotifyQueues.get(key) === next) chatNotifyQueues.delete(key);
    }),
  );
  return next;
}

function openDb(name, store) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(store)) {
        db.createObjectStore(store);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('indexedDB open failed'));
  });
}

async function idbGet(dbName, storeName, key) {
  const db = await openDb(dbName, storeName);
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('indexedDB read failed'));
    });
  } finally {
    db.close();
  }
}

async function idbPut(dbName, storeName, key, value) {
  const db = await openDb(dbName, storeName);
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('indexedDB write failed'));
    });
  } finally {
    db.close();
  }
}

async function idbDelete(dbName, storeName, key) {
  const db = await openDb(dbName, storeName);
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('indexedDB delete failed'));
    });
  } finally {
    db.close();
  }
}

async function readPushAuthSession() {
  try {
    return await idbGet(PUSH_AUTH_DB, PUSH_AUTH_STORE, PUSH_AUTH_KEY);
  } catch {
    return null;
  }
}

async function readChatStack(conversationId) {
  try {
    const row = await idbGet(CHAT_STACK_DB, CHAT_STACK_STORE, conversationId);
    return Array.isArray(row?.messages) ? row.messages : [];
  } catch {
    return [];
  }
}

async function writeChatStack(conversationId, messages) {
  try {
    await idbPut(CHAT_STACK_DB, CHAT_STACK_STORE, conversationId, {
      messages,
      updatedAt: Date.now(),
    });
  } catch {
    /* ignore */
  }
}

async function clearChatStack(conversationId) {
  if (!conversationId) return;
  try {
    await idbDelete(CHAT_STACK_DB, CHAT_STACK_STORE, conversationId);
  } catch {
    /* ignore */
  }
}

function normalizeMessageRows(rows) {
  return (Array.isArray(rows) ? rows : [])
    .map((row) => ({
      id: row?.id ? String(row.id) : null,
      text: String(row?.text || '').trim(),
      timestamp: Number(row?.timestamp) || Date.now(),
    }))
    .filter((row) => row.text);
}

/** Keep last occurrence per message id (or text+timestamp). */
function dedupeMessageRows(rows) {
  const seen = new Set();
  const out = [];
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const row = rows[i];
    const key = row.id || `${row.timestamp}|${row.text}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out.reverse();
}

async function readCsrfTokenForSw() {
  try {
    if (self.cookieStore && typeof self.cookieStore.get === 'function') {
      const entry = await self.cookieStore.get('wani_csrf');
      if (entry?.value) return String(entry.value);
    }
  } catch {
    /* Cookie Store API unavailable */
  }
  try {
    const res = await fetch(`${self.location.origin}/api/auth/csrf`, {
      method: 'GET',
      credentials: 'same-origin',
      headers: { [WANI_CLIENT_HEADER]: WANI_CLIENT_VALUE },
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data?.csrf ? String(data.csrf) : null;
  } catch {
    return null;
  }
}

async function sendChatReplyFromNotification({ conversationId, toProfileId, text }) {
  if (!toProfileId || !text) {
    throw new Error('missing reply session');
  }

  const form = new FormData();
  form.append('toProfileId', toProfileId);
  form.append('content', text);

  const headers = {
    [WANI_CLIENT_HEADER]: WANI_CLIENT_VALUE,
  };
  const csrf = await readCsrfTokenForSw();
  if (csrf) {
    headers['X-CSRF-Token'] = csrf;
  }

  const res = await fetch(`${self.location.origin}/api/chat/messages`, {
    method: 'POST',
    headers,
    body: form,
    credentials: 'same-origin',
  });

  if (!res.ok) {
    throw new Error(`reply failed (${res.status})`);
  }
  return res.json().catch(() => ({}));
}

function openAppUrl(targetUrl) {
  return clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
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
  });
}

async function showChatPushNotification(payload) {
  const conversationId = resolveConversationId(payload);
  const title = payload.title || 'WaniConnect';
  const targetPath = payload.url || (conversationId ? `/chat/${conversationId}` : '/notifications');
  const brandIcon = toAbsoluteUrl(payload.brandIcon || BRAND_ICON_PATH);
  const brandBadge = toAbsoluteUrl(BRAND_BADGE_PATH);
  const profileIcon = toAbsoluteUrl(payload.icon);
  const largeIcon = profileIcon || brandIcon;
  const timestamp = payload.timestamp || Date.now();
  const tag = conversationId ? `wani-chat-${conversationId}` : 'wani-CHAT_MESSAGE';

  return enqueueChatNotify(conversationId || tag, async () => {
    // Never merge with previous tray/IndexedDB stacks. Server already sends the
    // full unread list; merging re-appends older lines because the same text
    // gets new timestamps (Hi → Hi+How → Hi+How+Who → …).
    const fromServer = dedupeMessageRows(normalizeMessageRows(payload.messages));
    let messages;
    if (fromServer.length > 0) {
      messages = fromServer.slice(-MAX_STACKED_CHAT_MESSAGES);
    } else {
      const lines = String(payload.body || '')
        .split('\n')
        .map((text) => text.trim())
        .filter(Boolean)
        .slice(-MAX_STACKED_CHAT_MESSAGES);
      messages = lines.map((text, index) => ({
        id: null,
        text,
        timestamp: timestamp - (lines.length - 1 - index),
      }));
    }

    if (messages.length === 0) {
      messages = [{ id: null, text: 'Sent an attachment', timestamp }];
    }

    if (conversationId) {
      await writeChatStack(conversationId, messages);
    }

    await self.registration.showNotification(title, {
      body: messages.map((row) => row.text).join('\n'),
      data: {
        url: targetPath,
        type: 'CHAT_MESSAGE',
        timestamp,
        conversationId: conversationId || null,
        toProfileId: payload.senderProfileId || null,
        messages,
        swVersion: CACHE_VERSION,
      },
      badge: brandBadge,
      icon: largeIcon,
      tag,
      renotify: true,
      silent: payload.playSound === false,
      // Only Reply is ours. Chrome Android may still inject a system "Unsubscribe"
      // button next to custom actions — that cannot be disabled by sites.
      actions: [
        {
          action: 'reply',
          type: 'text',
          title: 'Reply',
          placeholder: 'Type a reply…',
        },
      ],
    });
  });
}

async function showPushNotification(payload) {
  if (isChatPush(payload)) {
    return showChatPushNotification(payload);
  }

  const title = payload.title || 'WaniConnect';
  const targetPath = payload.url || '/notifications';
  const brandIcon = toAbsoluteUrl(payload.brandIcon || BRAND_ICON_PATH);
  const brandBadge = toAbsoluteUrl(BRAND_BADGE_PATH);
  const profileIcon = toAbsoluteUrl(payload.icon);
  const largeIcon = profileIcon || brandIcon;
  const timestamp = payload.timestamp || Date.now();

  await self.registration.showNotification(title, {
    body: payload.body || '',
    data: {
      url: targetPath,
      type: payload.type || 'GENERAL',
      timestamp,
      swVersion: CACHE_VERSION,
    },
    badge: brandBadge,
    icon: largeIcon,
    tag: payload.type ? `wani-${payload.type}` : 'wani-general',
    renotify: true,
    silent: payload.playSound === false,
  });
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

  event.waitUntil(showPushNotification(payload));
});

self.addEventListener('notificationclick', (event) => {
  const data = event.notification?.data || {};
  const conversationId = data.conversationId || resolveConversationId(data);
  const rawUrl = data.url || '/notifications';
  let targetUrl = `${self.location.origin}/notifications`;
  try {
    targetUrl = new URL(rawUrl, self.location.origin).href;
  } catch {
    targetUrl = `${self.location.origin}/notifications`;
  }

  // Chrome Android injects a system "Unsubscribe" action — not ours. Never treat it as Reply.
  const action = String(event.action || '').toLowerCase();
  if (action === 'unsubscribe' || action === 'settings' || action === 'dismiss') {
    event.notification.close();
    return;
  }

  const replyText = typeof event.reply === 'string' ? event.reply.trim() : '';
  const isReplyAction = event.action === 'reply';

  if (isReplyAction && replyText && conversationId && data.toProfileId) {
    event.waitUntil(
      sendChatReplyFromNotification({
        conversationId,
        toProfileId: data.toProfileId,
        text: replyText,
      })
        .then(async () => {
          await clearChatStack(conversationId);
          event.notification.close();
        })
        .catch(async () => {
          await clearChatStack(conversationId);
          event.notification.close();
          const fallback = new URL(targetUrl);
          fallback.searchParams.set('compose', replyText);
          return openAppUrl(fallback.href);
        }),
    );
    return;
  }

  event.waitUntil(
    (async () => {
      await clearChatStack(conversationId);
      event.notification.close();
      return openAppUrl(targetUrl);
    })(),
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
// Push handlers above must keep working even when Workbox CDN is blocked by CSP.
if (!isLocalDevHost) {
try {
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
  { url: '/offline.html', revision: '2026-08-09-v8' },
]);

// Hashed CRA bundles are immutable — CacheFirst for Instagram-class repeat opens.
// HTML stays NetworkOnly so new deploys still flip the shell quickly.
registerRoute(
  ({ request, url }) =>
    (request.destination === 'script' || request.destination === 'style') &&
    url.pathname.startsWith('/static/'),
  new CacheFirst({
    cacheName: `static-resources-${CACHE_VERSION}`,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 365 * 24 * 60 * 60 }),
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

    // Drop poisoned chat stacks from older merge logic (repeated lines).
    try {
      await new Promise((resolve, reject) => {
        const req = indexedDB.deleteDatabase(CHAT_STACK_DB);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error || new Error('chat stack db delete failed'));
        req.onblocked = () => resolve();
      });
    } catch {
      /* ignore */
    }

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
} catch (workboxError) {
  console.warn('[sw] Workbox caching unavailable; push notifications still active.', workboxError);
}
}
