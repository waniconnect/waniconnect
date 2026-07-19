import api from './api';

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

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getPushConfig() {
  const res = await api.get('/notifications/push/public-key');
  return res.data;
}

export async function subscribeToPush() {
  if (!isPushSupported()) {
    const error = new Error('Push notifications are not supported on this browser.');
    error.code = 'PUSH_UNSUPPORTED';
    throw error;
  }

  const pushConfig = await getPushConfig();
  if (!pushConfig?.enabled || !pushConfig?.publicKey) {
    const error = new Error('Push notifications are not configured on server.');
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

  let registration = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!registration) {
    registration = await navigator.serviceWorker.register('/sw.js');
  }
  await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(pushConfig.publicKey),
    });
  }

  await api.post('/notifications/push/subscribe', {
    subscription,
    userAgent: navigator.userAgent,
  });

  return { subscribed: true, permission };
}

export async function unsubscribeFromPush() {
  if (!isPushSupported()) {
    return { subscribed: false };
  }

  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();

  if (!subscription) {
    return { subscribed: false };
  }

  await api.delete('/notifications/push/unsubscribe', {
    data: { endpoint: subscription.endpoint },
  });

  await subscription.unsubscribe();
  return { subscribed: false };
}

export async function getPushSubscriptionState() {
  if (!isPushSupported()) {
    return {
      supported: false,
      subscribed: false,
      permission: 'unsupported',
    };
  }

  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = await registration?.pushManager.getSubscription();

  return {
    supported: true,
    subscribed: Boolean(subscription),
    permission: Notification.permission,
  };
}
