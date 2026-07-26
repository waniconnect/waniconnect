import api from './api';

export async function validateInviteToken(token) {
  const res = await api.get(`/invite/${token}`);
  return res.data;
}

export async function sendInviteOtp(token, channel = 'EMAIL') {
  const res = await api.post('/invite/otp/send', { token, channel });
  return res.data;
}

export async function verifyInviteOtp(token, code, channel = 'EMAIL') {
  const res = await api.post('/invite/otp/verify', { token, code, channel });
  return res.data;
}

export async function acceptInvite(payload) {
  const res = await api.post('/invite/accept', payload);
  return res.data;
}

/** Creator: upsert + email invite (requires verification unlock). */
export async function sendInvite(payload) {
  const res = await api.post('/invite/send', payload);
  return res.data;
}

/** Creator: resend invite for their unclaimed profile (no verification gate). */
export async function resendMyInvite(profileId) {
  const res = await api.post('/invite/resend', profileId ? { profileId } : {});
  return res.data;
}
