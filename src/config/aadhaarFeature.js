/**
 * Master switch for selfie identity verification (Trusted Member / Verified badge 4th check).
 *
 * ON by default. To disable:
 *   REACT_APP_SELFIE_VERIFICATION_ENABLED=false
 *   (legacy) REACT_APP_AADHAAR_IDENTITY_VERIFICATION_ENABLED=false
 *
 * Backend twin: SELFIE_VERIFICATION_ENABLED (or legacy AADHAAR_IDENTITY_VERIFICATION_ENABLED)
 */
function envFlagOn(raw, defaultOn) {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value) return defaultOn;
  return value !== 'false' && value !== '0' && value !== 'off';
}

export function isSelfieVerificationEnabled() {
  if (process.env.REACT_APP_SELFIE_VERIFICATION_ENABLED !== undefined) {
    return envFlagOn(process.env.REACT_APP_SELFIE_VERIFICATION_ENABLED, true);
  }
  if (process.env.REACT_APP_AADHAAR_IDENTITY_VERIFICATION_ENABLED !== undefined) {
    return envFlagOn(process.env.REACT_APP_AADHAAR_IDENTITY_VERIFICATION_ENABLED, true);
  }
  return true;
}

/** @deprecated Use isSelfieVerificationEnabled */
export function isAadhaarIdentityVerificationEnabled() {
  return isSelfieVerificationEnabled();
}
