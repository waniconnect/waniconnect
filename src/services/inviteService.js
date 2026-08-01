import api from './api';

export async function validateInviteToken(token) {
  const res = await api.get(`/invite/${token}`);
  return res.data;
}

/** EMAIL → sends verify-email link; WHATSAPP → sends OTP. */
export async function sendInviteOtp(token, channel = 'EMAIL') {
  const res = await api.post('/invite/otp/send', { token, channel });
  return res.data;
}

/** WhatsApp OTP only. Email uses verifyInviteEmailLink. */
export async function verifyInviteOtp(token, code, channel = 'WHATSAPP') {
  const res = await api.post('/invite/otp/verify', { token, code, channel });
  return res.data;
}

/** Confirm invite email from the Verify email link token. */
export async function verifyInviteEmailLink(token) {
  const res = await api.post('/invite/email/verify', { token });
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

/** Candidate: family manager invite status for Settings. */
export async function getFamilyAccess() {
  const res = await api.get('/invite/family');
  return res.data;
}

/** Candidate: invite one creator (relation + email + phone). */
export async function inviteCreator(payload) {
  const res = await api.post('/invite/family', payload);
  return res.data;
}

/** Candidate: cancel pending creator invite. */
export async function cancelCreatorInvite() {
  const res = await api.post('/invite/family/cancel');
  return res.data;
}

/** Candidate: hard-delete linked creator login. */
export async function removeCreator() {
  const res = await api.post('/invite/family/remove-creator');
  return res.data;
}
