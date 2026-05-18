import api from './api';

export async function getMySettings() {
  const res = await api.get('/settings/me');
  return res.data;
}

export async function getReportedUsers() {
  const res = await api.get('/settings/reported-users');
  return res.data;
}

export async function getHiddenUsers() {
  const res = await api.get('/settings/hidden-users');
  return res.data;
}

export async function updateSettingsAccount(data) {
  const res = await api.patch('/settings/account', data);
  return res.data;
}

export async function updateSettingsPreferences(data) {
  const res = await api.patch('/settings/preferences', data);
  return res.data;
}

export async function changeSettingsPassword(data) {
  const res = await api.patch('/settings/password', data);
  return res.data;
}

export async function setSettingsPaused(paused) {
  const res = await api.patch('/settings/pause', { paused });
  return res.data;
}

export async function deleteMyAccount() {
  const res = await api.delete('/settings/account');
  return res.data;
}

export async function getPushPublicKey() {
  const res = await api.get('/notifications/push/public-key');
  return res.data;
}

export async function savePushSubscription(subscription, userAgent) {
  const res = await api.post('/notifications/push/subscribe', { subscription, userAgent });
  return res.data;
}

export async function removePushSubscription(endpoint) {
  const res = await api.delete('/notifications/push/unsubscribe', {
    data: { endpoint },
  });
  return res.data;
}
