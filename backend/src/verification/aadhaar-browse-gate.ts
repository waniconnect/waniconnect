import { ProfileFor, ProfileVerificationStatus } from '../prisma/client';
import { isSelfieVerificationEnabled } from './aadhaar-feature';

export const AADHAAR_BROWSE_LIMIT_CODE = 'AADHAAR_BROWSE_LIMIT_REACHED';
export const DEFAULT_AADHAAR_BROWSE_LIMIT = 4;

function browseEnvOn(raw: string | undefined, defaultOn: boolean): boolean {
  const value = String(raw ?? '').trim().toLowerCase();
  if (!value) return defaultOn;
  return value !== 'false' && value !== '0' && value !== 'off';
}

export function isAadhaarBrowseGateEnabled(): boolean {
  // Selfie master flag must be on; browse soft-limit defaults ON with selfie.
  if (!isSelfieVerificationEnabled()) return false;
  if (process.env.SELFIE_BROWSE_GATE_ENABLED !== undefined) {
    return browseEnvOn(process.env.SELFIE_BROWSE_GATE_ENABLED, true);
  }
  if (process.env.AADHAAR_BROWSE_GATE_ENABLED !== undefined) {
    return browseEnvOn(process.env.AADHAAR_BROWSE_GATE_ENABLED, true);
  }
  return true;
}

export function getAadhaarBrowseLimit(): number {
  const raw = Number(process.env.AADHAAR_BROWSE_LIMIT);
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return DEFAULT_AADHAAR_BROWSE_LIMIT;
}

/** Unlock browsing after selfie upload (not only after admin approval). */
export function isAadhaarBrowseUnlocked(
  verificationStatus: ProfileVerificationStatus | string | null | undefined,
): boolean {
  const status = String(verificationStatus || '').toUpperCase();
  return status === 'PENDING_REVIEW' || status === 'APPROVED';
}

export function relationPossessiveLabel(
  profileFor: ProfileFor | string | null | undefined,
  profileForOther?: string | null,
): string {
  switch (String(profileFor || '').toUpperCase()) {
    case 'SON':
      return "your son's";
    case 'DAUGHTER':
      return "your daughter's";
    case 'BROTHER':
      return "your brother's";
    case 'SISTER':
      return "your sister's";
    case 'OTHER': {
      const other = String(profileForOther || '').trim();
      return other ? `${other}'s` : "your candidate's";
    }
    case 'SELF':
    default:
      return 'your';
  }
}

export function aadhaarBrowseCopy(input: {
  profileFor?: ProfileFor | string | null;
  profileForOther?: string | null;
  /** @deprecated Ignored for copy — status alone decides submitted vs upload prompt. */
  unlocked?: boolean;
  verificationStatus?: string | null;
}) {
  const possessive = relationPossessiveLabel(input.profileFor, input.profileForOther);
  const isSelf = String(input.profileFor || 'SELF').toUpperCase() === 'SELF';
  const whose = isSelf ? 'your selfie' : `${possessive} selfie`;
  const status = String(input.verificationStatus || '').toUpperCase();

  // Only show "submitted" when a document is actually awaiting review — never because
  // browse is unlocked (e.g. gate disabled) without an upload.
  if (status === 'PENDING_REVIEW') {
    return {
      title: 'Verification submitted',
      body: `Thanks — ${whose} is with our team for review. After approval the file is deleted; it is only used to keep genuine profiles on WaniConnect.`,
    };
  }
  if (status === 'APPROVED') {
    return {
      title: 'Profile verified',
      body: 'Your selfie verification is complete. You have the Verified badge and can chat freely.',
    };
  }
  if (status === 'REJECTED') {
    return {
      title: 'Verification needs a new upload',
      body: `Please re-upload a clear ${whose}. Once approved you get the Verified badge and can continue chatting.`,
    };
  }

  return {
    title: 'Upload a selfie to verify',
    body: `Upload ${whose} to get the Verified badge and unlock chatting. Other features stay available meanwhile. The file is deleted after approval — it is only used to keep genuine profiles on WaniConnect.`,
  };
}
