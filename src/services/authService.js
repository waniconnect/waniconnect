import api from './api';

export async function signupSelf(data) {
  const res = await api.post('/auth/signup/self', data);
  return res.data; // { accessToken, user }
}

export async function signupCreator(data) {
  const res = await api.post('/auth/signup/creator', data);
  return res.data; // { accessToken, user }
}

export async function signupVendorAccount(data) {
  const res = await api.post('/auth/signup/vendor', data);
  return res.data;
}

/** Early check — only reveals conflicts after OTP proof is attached. */
export async function checkSignupContactAvailability({
  email,
  phone,
  phoneCountryCode,
  emailProof,
  phoneProof,
}) {
  const res = await api.post('/auth/signup/check-contact', {
    email,
    phone,
    phoneCountryCode,
    emailProof,
    phoneProof,
  });
  return res.data;
}

export async function login(data) {
  const res = await api.post('/auth/login', data);
  return res.data;
}

export async function sendWhatsAppLoginOtp(phone, phoneCountryCode) {
  const res = await api.post('/auth/login/whatsapp/send', {
    phone,
    phoneCountryCode,
  });
  return res.data;
}

export async function verifyWhatsAppLoginOtp(phone, phoneCountryCode, code) {
  const res = await api.post('/auth/login/whatsapp/verify', {
    phone,
    phoneCountryCode,
    code,
  });
  return res.data;
}

export async function sendEmailLoginOtp(email) {
  const res = await api.post('/auth/login/email/send', {
    email,
  });
  return res.data;
}

export async function verifyEmailLoginOtp(email, code) {
  const res = await api.post('/auth/login/email/verify', { email, code });
  return res.data;
}

export async function adminLogin(data) {
  const res = await api.post('/auth/admin/login', data);
  return res.data;
}

export async function staffLogin(data) {
  const res = await api.post('/auth/staff/login', data);
  return res.data;
}

export async function communityManagerLogin(data) {
  const res = await api.post('/auth/community/login', data);
  return res.data;
}

/** Clears HttpOnly access + CSRF cookies (Phase 2+). Safe to call when logged out. */
export async function logoutSession() {
  const res = await api.post('/auth/logout');
  return res.data;
}

/** Phase 7: list active device sessions. */
export async function listAuthSessions() {
  const res = await api.get('/auth/sessions');
  return res.data;
}

export async function revokeAuthSession(sessionId) {
  const res = await api.post(`/auth/sessions/${encodeURIComponent(sessionId)}/revoke`);
  return res.data;
}

export async function revokeOtherAuthSessions() {
  const res = await api.post('/auth/sessions/revoke-others');
  return res.data;
}

/**
 * Step 1 of forgot-password: sends a PASSWORD_RESET OTP to the given email or phone.
 * Always returns { success: true } to avoid user enumeration.
 */
export async function forgotPassword(identifier, options = {}) {
  const res = await api.post('/auth/forgot-password', {
    identifier,
    ...options,
  });
  return res.data;
}

/**
 * Step 2 of forgot-password: verifies the OTP and sets the new password atomically.
 */
export async function resetPassword(identifier, code, newPassword, options = {}) {
  const res = await api.post('/auth/reset-password', {
    identifier,
    code,
    newPassword,
    ...options,
  });
  return res.data;
}

export async function sendEmailOtp(email) {
  const res = await api.post('/auth/otp/send', {
    email,
    purpose: 'EMAIL_VERIFY',
  });
  return res.data;
}

export async function verifyEmailOtp(email, code) {
  const res = await api.post('/auth/otp/verify', { email, code, purpose: 'EMAIL_VERIFY' });
  return res.data;
}

/** Confirm post-signup email ownership via secure link token. */
export async function verifyEmailLink(token) {
  const res = await api.post('/auth/email/verify', { token });
  return res.data;
}

/** Logged-in resend of the 7-day email verification link. */
export async function resendEmailVerification() {
  const res = await api.post('/auth/email/verification/resend');
  return res.data;
}

export async function sendPhoneOtp(phone, phoneCountryCode, phoneCountryIso) {
  const res = await api.post('/auth/otp/send', {
    phone,
    phoneCountryCode,
    ...(phoneCountryIso ? { phoneCountryIso } : {}),
    purpose: 'PHONE_VERIFY',
  });
  return res.data;
}

/** Sends email + WhatsApp OTP in one request (dual-channel). */
export async function sendSignupContactOtps({
  email,
  phone,
  phoneCountryCode,
}) {
  const res = await api.post('/auth/otp/send', {
    email,
    phone,
    phoneCountryCode,
    purpose: 'SIGNUP_VERIFY',
  });
  return res.data;
}

export async function verifyPhoneOtp(phone, phoneCountryCode, code, phoneCountryIso) {
  const res = await api.post('/auth/otp/verify', {
    phone,
    phoneCountryCode,
    ...(phoneCountryIso ? { phoneCountryIso } : {}),
    code,
    purpose: 'PHONE_VERIFY',
  });
  return res.data;
}
