/**
 * Shared Socket.IO client.
 * Dev: same-origin via CRA `/socket.io` proxy (LAN-safe). Prod: same-origin (Nginx).
 *
 * Presence uses the default namespace. When the last presence/chat holder releases
 * (or logout runs), that socket disconnects immediately so peers see offline right away.
 */

import { io } from 'socket.io-client';
import { buildSocketDeviceAuth } from '../services/deviceGate';

export function resolveSocketOrigin() {
  const configured = process.env.REACT_APP_SOCKET_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }

  if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
    return window.location.origin;
  }

  return window.location.origin;
}

function buildSocketOptions(token, deviceAuth = {}) {
  const isDev = process.env.NODE_ENV === 'development';
  return {
    path: '/socket.io',
    auth: { token, ...deviceAuth },
    // Prefer polling first in CRA/LAN proxy so presence/read receipts work even when
    // websocket upgrade through the webpack-dev-server proxy is flaky.
    transports: isDev ? ['polling', 'websocket'] : ['websocket', 'polling'],
    withCredentials: true,
    reconnection: true,
    reconnectionAttempts: 12,
    reconnectionDelay: 800,
    timeout: 15000,
    forceNew: false,
    multiplex: true,
    autoConnect: false,
  };
}

function connectWithDeviceAuth(socket, token) {
  buildSocketDeviceAuth()
    .then((deviceAuth) => {
      if (!socket) return;
      socket.auth = { token, ...deviceAuth };
      socket.io?.reconnection?.(true);
      if (!socket.connected) socket.connect();
    })
    .catch(() => {
      if (!socket) return;
      socket.auth = { token };
      socket.io?.reconnection?.(true);
      if (!socket.connected) socket.connect();
    });
}

let sharedToken = null;
let appSocket = null;
let notifSocket = null;
const appHolders = new Set();
const notifHolders = new Set();
let notifTeardownTimer = null;

function clearNotifTeardownTimer() {
  if (notifTeardownTimer) {
    clearTimeout(notifTeardownTimer);
    notifTeardownTimer = null;
  }
}

function disconnectSocket(socket) {
  if (!socket) return;
  try {
    // Stop auto-reconnect so a lingering manager cannot bring us back online after logout.
    socket.io?.reconnection?.(false);
    socket.disconnect();
  } catch {
    // ignore
  }
}

function disconnectAppSocketNow() {
  disconnectSocket(appSocket);
  appSocket = null;
}

function disconnectNotifSocketNow() {
  clearNotifTeardownTimer();
  disconnectSocket(notifSocket);
  notifSocket = null;
}

/** Hard cut — used by logout / tab close so presence flips offline instantly. */
export function forceDisconnectSockets() {
  clearNotifTeardownTimer();
  appHolders.clear();
  notifHolders.clear();
  disconnectAppSocketNow();
  disconnectNotifSocketNow();
  sharedToken = null;
}

function ensureToken(token) {
  if (sharedToken && sharedToken !== token) {
    forceDisconnectSockets();
  }
  sharedToken = token;
}

/**
 * Default namespace — chat + presence.
 */
export function acquireAppSocket(holderId, token) {
  if (!token || !holderId) return null;

  ensureToken(token);

  if (!appSocket) {
    appSocket = io(resolveSocketOrigin(), buildSocketOptions(token));
    connectWithDeviceAuth(appSocket, token);
  } else if (!appSocket.connected) {
    connectWithDeviceAuth(appSocket, token);
  }

  appHolders.add(holderId);
  return appSocket;
}

export function releaseAppSocket(holderId) {
  if (!holderId) return;
  appHolders.delete(holderId);

  // Presence must go offline immediately when no app holders remain.
  if (appHolders.size === 0) {
    disconnectAppSocketNow();
    if (notifHolders.size === 0) {
      sharedToken = null;
    }
  }
}

/**
 * /notifications namespace — live bell updates.
 */
export function acquireNotificationsSocket(holderId, token) {
  if (!token || !holderId) return null;

  clearNotifTeardownTimer();
  ensureToken(token);

  if (!notifSocket) {
    notifSocket = io(`${resolveSocketOrigin()}/notifications`, buildSocketOptions(token));
    connectWithDeviceAuth(notifSocket, token);
  } else if (!notifSocket.connected) {
    connectWithDeviceAuth(notifSocket, token);
  }

  notifHolders.add(holderId);
  return notifSocket;
}

export function releaseNotificationsSocket(holderId) {
  if (!holderId) return;
  notifHolders.delete(holderId);

  if (notifHolders.size > 0) return;

  // Tiny debounce only for notifications (HMR remount); presence is already handled above.
  clearNotifTeardownTimer();
  notifTeardownTimer = setTimeout(() => {
    notifTeardownTimer = null;
    if (notifHolders.size === 0) {
      disconnectNotifSocketNow();
      if (appHolders.size === 0) {
        sharedToken = null;
      }
    }
  }, 150);
}
