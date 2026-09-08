import api from './api';
import { SW_URL } from '../config/swUrl';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

function getNativeBridge() {
  if (typeof window === 'undefined') return null;
  const bridge = window.WaniAndroidBridge;
  if (!bridge || typeof bridge.isNativePushAvailable !== 'function') {
    return null;
  }
  try {
    return bridge.isNativePushAvailable() ? bridge : null;
  } catch {
    return null;
  }
}

function isAndroidWebViewWithoutFcm() {
  if (typeof window === 'undefined') return false;
  const bridge = window.WaniAndroidBridge;
  if (!bridge || typeof bridge.isWebViewShell !== 'function') {
    return false;
  }
  try {
    return bridge.isWebViewShell() && !bridge.isNativePushAvailable();
  } catch {
    return false;
  }
}

export function isNativePushAvailable() {
  return Boolean(getNativeBridge());
}

function isWebPushSupported() {
  if (isAndroidWebViewWithoutFcm()) {
    return false;
  }
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function isPushSupported() {
  return isNativePushAvailable() || isWebPushSupported();
}

export async function getPushConfig() {
  const res = await api.get('/notifications/push/public-key');
  return res.data;
}

async function waitForNativePushRegistration(maxAttempts = 8, delayMs = 750) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const serverStatus = await getServerPushStatus();
    if (Number(serverStatus?.nativeTokenCount || 0) > 0) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return false;
}

async function getServerPushStatus() {
  try {
    const res = await api.get('/notifications/push/status');
    return {
      enabled: Boolean(res.data?.enabled),
      subscribed: Boolean(res.data?.subscribed),
      subscriptionCount: Number(res.data?.subscriptionCount || 0),
      nativeTokenCount: Number(res.data?.nativeTokenCount || 0),
      fcmEnabled: Boolean(res.data?.fcmEnabled),
      webEnabled: Boolean(res.data?.webEnabled),
    };
  } catch {
    return null;
  }
}

/** Register Play Store / WebView FCM token using the WebView cookie session + CSRF. */
export async function registerNativeFcmToken(token) {
  const trimmed = String(token || '').trim();
  if (!trimmed) {
    return { ok: false };
  }

  await api.post('/notifications/push/fcm/register', {
    token: trimmed,
    platform: 'android',
    userAgent: navigator.userAgent,
  });

  const bridge = getNativeBridge();
  if (bridge && typeof bridge.onNativePushRegistered === 'function') {
    try {
      bridge.onNativePushRegistered(true);
    } catch {
      /* ignore */
    }
  }

  return { ok: true };
}

/** Pull cached native token (if any) and register with the backend. */
export async function syncNativeFcmTokenFromBridge() {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.getCachedFcmToken !== 'function') {
    return { ok: false, reason: 'no_bridge' };
  }
  try {
    const token = bridge.getCachedFcmToken();
    if (!token) {
      return { ok: false, reason: 'no_token' };
    }
    await registerNativeFcmToken(token);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

function getNativePushPermission() {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.getNativePushPermission !== 'function') {
    return 'unsupported';
  }
  try {
    return bridge.getNativePushPermission() || 'default';
  } catch {
    return 'default';
  }
}

async function getServiceWorkerRegistration() {
  let registration = await navigator.serviceWorker.getRegistration(SW_URL);
  if (!registration) {
    registration = await navigator.serviceWorker.getRegistration('/');
  }
  if (!registration) {
    registration = await navigator.serviceWorker.register(SW_URL, { scope: '/' });
  }
  await navigator.serviceWorker.ready;
  return registration;
}

/**
 * @returns {Promise<{
 *   status: 'unsupported'|'server_disabled'|'denied'|'subscribed'|'prompt'|'default',
 *   supported: boolean,
 *   subscribed: boolean,
 *   permission: string,
 *   serverEnabled: boolean,
 *   serverSynced: boolean,
 *   native: boolean,
 * }>}
 */
export async function getPushDeliveryStatus() {
  const nativeBridge = getNativeBridge();
  if (nativeBridge) {
    const serverStatus = await getServerPushStatus();
    const serverEnabled = Boolean(serverStatus?.enabled || serverStatus?.fcmEnabled);
    const permission = getNativePushPermission();
    const serverSynced = Boolean(
      serverStatus?.subscribed || Number(serverStatus?.nativeTokenCount || 0) > 0,
    );

    let status = 'default';
    if (!serverEnabled) status = 'server_disabled';
    else if (permission === 'denied') status = 'denied';
    else if (serverSynced && permission === 'granted') status = 'subscribed';
    else if (permission === 'granted') status = 'prompt';
    else status = 'default';

    return {
      status,
      supported: true,
      subscribed: serverSynced && permission === 'granted',
      permission,
      serverEnabled,
      serverSynced,
      native: true,
    };
  }

  if (isAndroidWebViewWithoutFcm()) {
    return {
      status: 'server_disabled',
      supported: false,
      subscribed: false,
      permission: 'unsupported',
      serverEnabled: false,
      serverSynced: false,
      native: true,
    };
  }

  if (!isWebPushSupported()) {
    return {
      status: 'unsupported',
      supported: false,
      subscribed: false,
      permission: 'unsupported',
      serverEnabled: false,
      serverSynced: false,
      native: false,
    };
  }

  let serverEnabled = false;
  try {
    const pushConfig = await getPushConfig();
    serverEnabled = Boolean(pushConfig?.enabled && pushConfig?.publicKey);
  } catch {
    serverEnabled = false;
  }

  const permission = Notification.permission;
  const registration = await navigator.serviceWorker.getRegistration(SW_URL)
    || await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager?.getSubscription();
  const browserSubscribed = Boolean(subscription);
  const serverStatus = await getServerPushStatus();
  const serverSynced = Boolean(serverStatus?.subscribed);

  let status = 'default';
  if (!serverEnabled) status = 'server_disabled';
  else if (permission === 'denied') status = 'denied';
  else if (browserSubscribed && serverSynced) status = 'subscribed';
  else if (permission === 'granted') status = 'prompt';
  else status = 'default';

  return {
    status,
    supported: true,
    subscribed: browserSubscribed && serverSynced,
    permission,
    serverEnabled,
    serverSynced,
    native: false,
  };
}

/** @deprecated Prefer getPushDeliveryStatus — kept for older call sites */
export async function getPushSubscriptionState() {
  const status = await getPushDeliveryStatus();
  return {
    supported: status.supported,
    subscribed: status.subscribed,
    permission: status.permission,
    status: status.status,
    serverEnabled: status.serverEnabled,
    serverSynced: status.serverSynced,
  };
}

function sanitizePushSubscriptionPayload(subscription) {
  const json = typeof subscription?.toJSON === 'function'
    ? subscription.toJSON()
    : subscription;
  return {
    endpoint: json?.endpoint,
    keys: {
      p256dh: json?.keys?.p256dh,
      auth: json?.keys?.auth,
    },
  };
}

async function dropLocalSubscription(subscription) {
  if (!subscription) return;
  try {
    await subscription.unsubscribe();
  } catch {
    /* ignore */
  }
}

export async function subscribeToPush() {
  const nativeBridge = getNativeBridge();
  if (nativeBridge) {
    const serverStatus = await getServerPushStatus();
    if (!serverStatus?.enabled && !serverStatus?.fcmEnabled) {
      const error = new Error('Push notifications are not configured on the server yet.');
      error.code = 'PUSH_NOT_CONFIGURED';
      throw error;
    }

    if (typeof nativeBridge.requestNativePush === 'function') {
      nativeBridge.requestNativePush();
    }

    await syncNativeFcmTokenFromBridge();

    const registered = await waitForNativePushRegistration();
    if (!registered) {
      const error = new Error(
        'Native push registration did not complete. Open Settings → Notifications and try again.',
      );
      error.code = 'PUSH_NATIVE_REGISTER_TIMEOUT';
      throw error;
    }

    return { subscribed: true, permission: getNativePushPermission() };
  }

  if (!isWebPushSupported()) {
    const error = new Error('Push notifications are not supported on this browser.');
    error.code = 'PUSH_UNSUPPORTED';
    throw error;
  }

  const pushConfig = await getPushConfig();
  if (!pushConfig?.enabled || !pushConfig?.publicKey) {
    const error = new Error('Push notifications are not configured on the server yet.');
    error.code = 'PUSH_NOT_CONFIGURED';
    throw error;
  }

  let permission = Notification.permission;

  if (permission === 'denied') {
    const error = new Error('Notifications are blocked in your browser settings for this site.');
    error.code = 'PUSH_PERMISSION_DENIED';
    throw error;
  }

  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission === 'denied') {
    const error = new Error('Notifications are blocked in your browser settings for this site.');
    error.code = 'PUSH_PERMISSION_DENIED';
    throw error;
  }

  if (permission !== 'granted') {
    const error = new Error('Notification prompt was dismissed. Please allow notifications to enable push.');
    error.code = 'PUSH_PERMISSION_DEFAULT';
    throw error;
  }

  const registration = await getServiceWorkerRegistration();
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(pushConfig.publicKey),
    });
  }

  try {
    await api.post('/notifications/push/subscribe', {
      subscription: sanitizePushSubscriptionPayload(subscription),
      userAgent: navigator.userAgent,
    });
  } catch (error) {
    await dropLocalSubscription(subscription);
    throw error;
  }

  return { subscribed: true, permission };
}

/**
 * Quiet re-subscribe after login when the browser already granted permission.
 * Does not call Notification.requestPermission().
 */
export async function ensurePushSubscriptionIfGranted() {
  const nativeBridge = getNativeBridge();
  if (nativeBridge) {
    if (getNativePushPermission() !== 'granted') {
      return { ok: false, reason: 'not_granted' };
    }
    try {
      if (typeof nativeBridge.syncNativePush === 'function') {
        nativeBridge.syncNativePush();
      } else if (typeof nativeBridge.requestNativePush === 'function') {
        nativeBridge.requestNativePush();
      }
      await syncNativeFcmTokenFromBridge();
      return { ok: true, reason: 'subscribed' };
    } catch {
      return { ok: false, reason: 'error' };
    }
  }

  if (!isWebPushSupported()) {
    return { ok: false, reason: 'unsupported' };
  }
  if (Notification.permission !== 'granted') {
    return { ok: false, reason: 'not_granted' };
  }

  try {
    const pushConfig = await getPushConfig();
    if (!pushConfig?.enabled || !pushConfig?.publicKey) {
      return { ok: false, reason: 'server_disabled' };
    }

    const registration = await getServiceWorkerRegistration();
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(pushConfig.publicKey),
      });
    }

    await api.post('/notifications/push/subscribe', {
      subscription: sanitizePushSubscriptionPayload(subscription),
      userAgent: navigator.userAgent,
    });

    return { ok: true, reason: 'subscribed' };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export async function unsubscribeFromPush() {
  const nativeBridge = getNativeBridge();
  if (nativeBridge) {
    if (typeof nativeBridge.unregisterNativePushSync === 'function') {
      nativeBridge.unregisterNativePushSync();
    } else if (typeof nativeBridge.unregisterNativePush === 'function') {
      nativeBridge.unregisterNativePush();
    }
    return { subscribed: false };
  }

  if (!isWebPushSupported()) {
    return { subscribed: false };
  }

  const registration = await navigator.serviceWorker.getRegistration(SW_URL)
    || await navigator.serviceWorker.getRegistration('/');
  const subscription = await registration?.pushManager?.getSubscription();

  if (!subscription) {
    return { subscribed: false };
  }

  try {
    await api.delete('/notifications/push/unsubscribe', {
      data: { endpoint: subscription.endpoint },
    });
  } catch {
    // Still drop the browser subscription so the UI matches local state.
  }

  await subscription.unsubscribe();
  return { subscribed: false };
}

export function pushStatusLabel(status, t) {
  const keyByStatus = {
    subscribed: 'settings.pushStatus.subscribed',
    denied: 'settings.pushStatus.denied',
    server_disabled: 'settings.pushStatus.server_disabled',
    unsupported: 'settings.pushStatus.unsupported',
    prompt: 'settings.pushStatus.prompt',
  };
  const key = keyByStatus[status] || 'settings.pushStatus.default';
  if (typeof t === 'function') return t(key);
  const fallback = {
    'settings.pushStatus.subscribed': 'Enabled for this device',
    'settings.pushStatus.denied': 'Blocked in browser settings — allow notifications for this site to enable alerts',
    'settings.pushStatus.server_disabled': 'Push is not available on the server yet',
    'settings.pushStatus.unsupported': 'Not supported on this browser',
    'settings.pushStatus.prompt': 'Almost ready — tap Enable so alerts work when the app is closed',
    'settings.pushStatus.default': 'Not enabled yet — get alerts when the app is closed',
  };
  return fallback[key];
}

/** Android WebView shell: native code relays FCM tokens into axios-registered hooks. */
if (typeof window !== 'undefined') {
  window.__waniNativePush = {
    registerToken(token) {
      void registerNativeFcmToken(String(token || '')).catch(() => {});
    },
    syncFromNative() {
      void syncNativeFcmTokenFromBridge();
    },
  };
}
