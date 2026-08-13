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

export async function requestEmailChange(email) {
  const res = await api.post('/settings/contact/email/request', { email });
  return res.data;
}

export async function requestPhoneChange(phone, phoneCountryCode = '91') {
  const res = await api.post('/settings/contact/phone/request', { phone, phoneCountryCode });
  return res.data;
}

export async function confirmPhoneChange(phone, code, phoneCountryCode = '91') {
  const res = await api.post('/settings/contact/phone/confirm', {
    phone,
    code,
    phoneCountryCode,
  });
  return res.data;
}

/** Sends a verify-email inbox link (no OTP). */
export async function requestEmailVerify() {
  const res = await api.post('/settings/contact/email/verify/request');
  return res.data;
}

export async function requestPhoneVerify() {
  const res = await api.post('/settings/contact/phone/verify/request');
  return res.data;
}

export async function confirmPhoneVerify(code) {
  const res = await api.post('/settings/contact/phone/verify/confirm', { code });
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

export async function setSettingsPaused(paused, durationDays = null) {
  const payload = { paused };
  if (paused && durationDays) {
    payload.durationDays = durationDays;
  }
  const res = await api.patch('/settings/pause', payload);
  return res.data;
}

export async function deleteMyAccount(payload = {}) {
  const res = await api.delete('/settings/account', { data: payload });
  return res.data;
}

export async function exportMyData() {
  const res = await api.get('/settings/export');
  return res.data;
}

export async function withdrawConsent(reason) {
  const res = await api.post('/settings/consent/withdraw', reason ? { reason } : {});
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
