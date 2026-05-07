import api from './api';

export async function validateInviteToken(token) {
  const res = await api.get(`/invite/${token}`);
  return res.data;
}

export async function sendInviteOtp(token) {
  const res = await api.post('/invite/otp/send', { token });
  return res.data;
}

export async function verifyInviteOtp(token, code) {
  const res = await api.post('/invite/otp/verify', { token, code });
  return res.data;
}

export async function acceptInvite(payload) {
  const res = await api.post('/invite/accept', payload);
  return res.data;
}
