/**
 * Master switch for selfie identity verification (Trusted Member / Verified badge 4th check).
 *
 * ON by default (same product behaviour as the old Aadhaar gates, but selfie proof).
 * To disable:
 *   SELFIE_VERIFICATION_ENABLED=false
 *   (legacy alias) AADHAAR_IDENTITY_VERIFICATION_ENABLED=false
 *
 * Frontend twin: REACT_APP_SELFIE_VERIFICATION_ENABLED
 * Optional browse soft-limit: ON by default with selfie; set SELFIE_BROWSE_GATE_ENABLED=false
 * (or legacy AADHAAR_BROWSE_GATE_ENABLED=false) to disable.
 *
 * When off: no chat send-block, no browse gate, upload APIs refuse new uploads,
 * and the green Verified badge uses email + phone + profile completion only.
 */
function envFlagOn(raw: string | undefined, defaultOn: boolean): boolean {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value) return defaultOn;
  return value !== 'false' && value !== '0' && value !== 'off';
}

export function isSelfieVerificationEnabled(): boolean {
  // Prefer SELFIE_*; fall back to legacy AADHAAR_* for existing envs.
  if (process.env.SELFIE_VERIFICATION_ENABLED !== undefined) {
    return envFlagOn(process.env.SELFIE_VERIFICATION_ENABLED, true);
  }
  if (process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED !== undefined) {
    return envFlagOn(process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED, true);
  }
  return true;
}

/** @deprecated Use isSelfieVerificationEnabled — kept for call sites not yet renamed. */
export function isAadhaarIdentityVerificationEnabled(): boolean {
  return isSelfieVerificationEnabled();
}
