/**
 * Thin signup analytics helper.
 * No PII (email, phone, name, OTP, DOB, biodata, selfie).
 * Safe no-op until a provider is wired; also logs in development.
 */

const ALLOWED_EVENTS = new Set([
  'signup_started',
  'signup_profile_type_selected',
  'signup_screen_viewed',
  'signup_screen_completed',
  'signup_validation_failed',
  'signup_duplicate_contact_blocked',
  'signup_otp_sent',
  'signup_otp_verified',
  'signup_account_created',
  'signup_continue_later',
  'signup_biodata_uploaded',
  'signup_biodata_skipped',
  'signup_selfie_uploaded',
  'signup_aadhaar_uploaded', // legacy alias
  'signup_photo_added',
  'signup_completed',
  'invite_sent',
  'invite_accepted',
  'referral_slug_detected',
  'referral_slug_validated',
  'signup_completed_with_referral',
]);

const PII_KEYS = new Set([
  'email', 'phone', 'name', 'fullName', 'otp', 'code', 'password',
  'dob', 'dateOfBirth', 'aadhaar', 'selfie', 'biodata', 'token',
]);

const SAFE_REFERRAL_KEYS = new Set(['referralSlug', 'referralValid', 'signupType', 'profileFor', 'screen', 'phase', 'channel']);

function sanitizeProps(props = {}) {
  const out = {};
  Object.entries(props || {}).forEach(([key, value]) => {
    if (PII_KEYS.has(key)) return;
    if (!SAFE_REFERRAL_KEYS.has(key) && key.toLowerCase().includes('email')) return;
    if (!SAFE_REFERRAL_KEYS.has(key) && key.toLowerCase().includes('phone')) return;
    if (value == null) return;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value;
    }
  });
  return out;
}

export function trackSignupEvent(eventName, props = {}) {
  if (!ALLOWED_EVENTS.has(eventName)) {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.warn(`[signupAnalytics] Unknown event: ${eventName}`);
    }
    return;
  }

  const payload = {
    event: eventName,
    ...sanitizeProps(props),
    ts: new Date().toISOString(),
  };

  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.info('[signupAnalytics]', payload);
  }

  try {
    if (typeof window !== 'undefined' && Array.isArray(window.dataLayer)) {
      window.dataLayer.push(payload);
    }
  } catch {
    // ignore provider failures
  }
}
