import { ProfileFor, ProfileVerificationStatus } from '../prisma/client';

export const AADHAAR_BROWSE_LIMIT_CODE = 'AADHAAR_BROWSE_LIMIT_REACHED';
export const DEFAULT_AADHAAR_BROWSE_LIMIT = 7;

export function isAadhaarBrowseGateEnabled(): boolean {
  return String(process.env.AADHAAR_BROWSE_GATE_ENABLED || '').trim().toLowerCase() === 'true';
}

export function getAadhaarBrowseLimit(): number {
  const raw = Number(process.env.AADHAAR_BROWSE_LIMIT);
  if (Number.isFinite(raw) && raw > 0) return Math.floor(raw);
  return DEFAULT_AADHAAR_BROWSE_LIMIT;
}

/** Unlock browsing after masked Aadhaar upload (not only after admin approval). */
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
  unlocked?: boolean;
  verificationStatus?: string | null;
}) {
  const possessive = relationPossessiveLabel(input.profileFor, input.profileForOther);
  const isSelf = String(input.profileFor || 'SELF').toUpperCase() === 'SELF';
  const whose = isSelf ? 'your masked Aadhaar' : `${possessive} masked Aadhaar`;
  const status = String(input.verificationStatus || '').toUpperCase();

  if (input.unlocked || status === 'PENDING_REVIEW') {
    return {
      title: 'Verification submitted',
      body: `Thanks — ${whose} is with our team for review. You can keep browsing while we verify. After approval the file is deleted; it is only used to keep genuine profiles on WaniConnect.`,
    };
  }
  if (status === 'APPROVED') {
    return {
      title: 'Profile verified',
      body: 'Your Aadhaar verification is complete. Browse freely.',
    };
  }
  if (status === 'REJECTED') {
    return {
      title: 'Verification needs a new upload',
      body: `Please re-upload ${whose} (last 4 digits visible). Once uploaded, browsing unlocks again while admin reviews.`,
    };
  }

  return {
    title: 'Upload masked Aadhaar to see more',
    body: `To see more profiles and help maintain privacy on this platform, we ask you to upload ${whose} card. It is not stored long-term — once an admin approves, the Aadhaar is deleted. This is only for verification so we can keep genuine profiles on WaniConnect.`,
  };
}
