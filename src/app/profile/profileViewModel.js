/**
 * Phase 1 — shared Profile View trust / privacy / interaction helpers.
 *
 * Single source of truth for:
 * - photo visibility (Settings: ALL | MATCHES | NONE)
 * - presence / last-seen gating
 * - contact-verification badge semantics
 * - interaction API status → UI flags
 *
 * Product rule for MATCHES photo unlock (aligned Search + Profile + Home):
 * liked OR shortlisted OR interestSent OR mutual interest.
 * Settings copy "Matches Only" means engaged matches in this matrimony sense.
 */

export const PHOTO_VISIBILITY = Object.freeze({
  ALL: 'ALL',
  MATCHES: 'MATCHES',
  NONE: 'NONE',
});

export const INTEREST_ARM_MS = 4000;

export function normalizePhotoVisibility(value) {
  const raw = String(value || '').trim().toUpperCase();
  if (raw === PHOTO_VISIBILITY.ALL) return PHOTO_VISIBILITY.ALL;
  if (raw === PHOTO_VISIBILITY.NONE) return PHOTO_VISIBILITY.NONE;
  return PHOTO_VISIBILITY.MATCHES;
}

/**
 * Whether the viewer has unlocked MATCHES-gated photos for this profile.
 * @param {{
 *   liked?: boolean,
 *   shortlisted?: boolean,
 *   interestSent?: boolean,
 *   interestReceived?: boolean,
 * }} interactions
 */
export function isPhotoUnlockMatch(interactions = {}) {
  const liked = Boolean(interactions.liked);
  const shortlisted = Boolean(interactions.shortlisted);
  const interestSent = Boolean(interactions.interestSent);
  const interestReceived = Boolean(interactions.interestReceived);
  const mutualInterest = interestSent && interestReceived;
  return liked || shortlisted || interestSent || mutualInterest;
}

/**
 * @param {{
 *   photoVisibility?: string,
 *   isOwnProfile?: boolean,
 *   isMatch?: boolean,
 *   liked?: boolean,
 *   shortlisted?: boolean,
 *   interestSent?: boolean,
 *   interestReceived?: boolean,
 * }} opts
 */
export function canShowProfilePhotos(opts = {}) {
  if (opts.isOwnProfile) return true;

  const visibility = normalizePhotoVisibility(opts.photoVisibility);
  if (visibility === PHOTO_VISIBILITY.ALL) return true;
  if (visibility === PHOTO_VISIBILITY.NONE) return false;

  const isMatch = opts.isMatch != null
    ? Boolean(opts.isMatch)
    : isPhotoUnlockMatch(opts);
  return isMatch;
}

/** Resolve photoVisibility from a full profile (candidate or creator settings). */
export function resolveProfilePhotoVisibility(profile) {
  return normalizePhotoVisibility(
    profile?.candidateUser?.settings?.photoVisibility
    || profile?.createdByUser?.settings?.photoVisibility
    || profile?.photoVisibility,
  );
}

/**
 * @param {{
 *   showOnlineStatus?: boolean|null,
 *   lastSeenAt?: string|Date|null,
 *   online?: boolean|null,
 * }} input
 */
export function resolvePresencePrivacy(input = {}) {
  // Missing nested setting → do not expose activity (same as ProfileView derive).
  const allow = input.showOnlineStatus == null ? false : Boolean(input.showOnlineStatus);
  const rawLastSeenAt = input.lastSeenAt || null;
  return {
    showOnlineStatus: allow,
    lastSeenAt: allow ? rawLastSeenAt : null,
    online: allow ? (input.online ?? null) : null,
  };
}

export function resolveOwnerShowOnlineStatus(profile) {
  const nested = profile?.candidateUser?.settings?.showOnlineStatus
    ?? profile?.createdByUser?.settings?.showOnlineStatus;
  if (nested != null) return Boolean(nested);
  if (profile?.showLastSeen != null) return Boolean(profile.showLastSeen);
  if (profile?.showOnlineStatus != null) return Boolean(profile.showOnlineStatus);
  return false;
}

export function resolveOwnerLastSeenAt(profile) {
  return profile?.candidateUser?.lastSeenAt
    || profile?.createdByUser?.lastSeenAt
    || profile?.lastSeenAt
    || null;
}

/**
 * @param {{
 *   isOwnProfile?: boolean,
 *   viewerRole?: string,
 *   showLastSeen?: boolean,
 *   online?: boolean|null,
 *   lastSeenAt?: string|Date|null,
 * }} opts
 */
export function canRenderPresenceBadge(opts = {}) {
  if (opts.isOwnProfile) return false;
  if (opts.viewerRole && opts.viewerRole !== 'CANDIDATE') return false;
  if (!opts.showLastSeen) return false;
  const hasOnlineSignal = opts.online !== null && opts.online !== undefined;
  return hasOnlineSignal || Boolean(opts.lastSeenAt);
}

export function formatLastSeenLabel(value) {
  if (!value) return 'Last seen recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Last seen recently';

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) return 'Last seen just now';
  if (mins < 60) return `Last seen ${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Last seen ${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Last seen ${days}d ago`;

  return `Last seen ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

export function formatPresenceLabel({ online, lastSeenAt } = {}) {
  if (online) return 'Active now';
  return formatLastSeenLabel(lastSeenAt);
}

/** Compact PWA chip: `10m ago` / `Active` (no "Last seen" prefix). */
export function formatCompactPresenceLabel({ online, lastSeenAt } = {}) {
  if (online) return 'Active';
  if (!lastSeenAt) return 'Recently';
  const date = new Date(lastSeenAt);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Short management label for compact trust meta line.
 * Self-managed → "Managed by Self"; family-managed → "Managed by Parent", etc.
 */
export function formatCompactManagementLabel(profileManagement) {
  if (!profileManagement) return 'Managed by Self';
  if (profileManagement.isSelf) return 'Managed by Self';
  const label = String(profileManagement.label || '').trim();
  const match = /^Managed by (.+)$/i.exec(label);
  if (match?.[1]) return `Managed by ${match[1]}`;
  return label || 'Managed by family';
}

/**
 * Dot-separated trust meta: `Managed by Self · Via Ladshakhiya Wani`.
 */
export function buildCompactTrustMetaLine({ profileManagement, managedByCommunity } = {}) {
  const parts = [formatCompactManagementLabel(profileManagement)];
  const community = String(managedByCommunity || '').trim();
  if (community) parts.push(`Via ${community}`);
  return parts.join(' · ');
}

/**
 * Full profile verification:
 * - 100% profile completion
 * - phone OTP verified
 * - email OTP verified
 * - masked Aadhaar approved by admin
 * @param {{
 *   phoneVerified?: boolean,
 *   emailVerified?: boolean,
 *   profileCompletionScore?: number,
 *   verificationStatus?: string | null,
 *   isOwnProfile?: boolean,
 * }} input
 */
export function resolveProfileVerification(input = {}) {
  const phoneVerified = Boolean(input.phoneVerified);
  const emailVerified = Boolean(input.emailVerified);
  const profileCompletionScore = Number(input.profileCompletionScore) || 0;
  const verificationStatus = String(input.verificationStatus || '').toUpperCase();
  const aadhaarApproved = verificationStatus === 'APPROVED';
  const verified = profileCompletionScore >= 100 && phoneVerified && emailVerified && aadhaarApproved;

  const unmetVerificationChecks = [];
  if (profileCompletionScore < 100) {
    unmetVerificationChecks.push('Profile completion is not 100%');
  }
  if (!phoneVerified) unmetVerificationChecks.push('Phone is not OTP verified');
  if (!emailVerified) unmetVerificationChecks.push('Email is not OTP verified');
  if (!aadhaarApproved) {
    if (verificationStatus === 'PENDING_REVIEW') {
      unmetVerificationChecks.push('Masked Aadhaar is under admin review');
    } else if (verificationStatus === 'REJECTED') {
      unmetVerificationChecks.push('Masked Aadhaar needs re-upload and approval');
    } else if (verificationStatus === 'ON_HOLD') {
      unmetVerificationChecks.push('Masked Aadhaar verification is on hold');
    } else {
      unmetVerificationChecks.push('Masked Aadhaar is not admin approved');
    }
  }

  const badgeLabel = verified
    ? 'Verified'
    : (input.isOwnProfile ? 'Verify Profile' : 'Verification pending');

  const hintTitle = verified
    ? 'Fully verified'
    : 'Still needed for full verification';

  const verificationHint = verified
    ? 'Fully verified: profile is 100% complete, phone and email are OTP verified, and masked Aadhaar has been approved.'
    : `Verification pending: ${unmetVerificationChecks.join('; ')}. Full verification checks completion, contact OTPs, and masked Aadhaar approval.`;

  return {
    verified,
    phoneVerified,
    emailVerified,
    profileCompletionScore,
    verificationStatus,
    aadhaarApproved,
    unmetVerificationChecks,
    badgeLabel,
    hintTitle,
    verificationHint,
    meaning:
      'Verified profile = 100% profile completion + phone OTP + email OTP + masked Aadhaar approved by admin.',
  };
}

/**
 * Normalize interaction API payloads into UI flags.
 * Missing keys are left undefined so callers can merge selectively.
 */
export function mapInteractionStatus(result = {}) {
  const mapped = {};
  if (result.interestSent != null) mapped.interestSent = Boolean(result.interestSent);
  if (result.interestReceived != null) mapped.interestReceived = Boolean(result.interestReceived);
  if (result.liked != null) mapped.liked = Boolean(result.liked);
  if (result.shortlisted != null) mapped.shortlisted = Boolean(result.shortlisted);
  if (result.skipped != null) mapped.hidden = Boolean(result.skipped);
  if (result.hidden != null) mapped.hidden = Boolean(result.hidden);
  if (result.denied != null) mapped.denied = Boolean(result.denied);
  if (result.interestDenied != null) mapped.interestDenied = Boolean(result.interestDenied);
  return mapped;
}

/** Apply mapped flags onto a React setState bag. */
export function applyInteractionStatus(setters, result) {
  const mapped = mapInteractionStatus(result);
  if (mapped.interestSent != null) setters.setInterestSent?.(mapped.interestSent);
  if (mapped.interestReceived != null) setters.setInterestReceived?.(mapped.interestReceived);
  if (mapped.liked != null) setters.setLiked?.(mapped.liked);
  if (mapped.shortlisted != null) setters.setShortlisted?.(mapped.shortlisted);
  if (mapped.hidden != null) setters.setHidden?.(mapped.hidden);
  if (mapped.denied != null) setters.setDenied?.(mapped.denied);
  if (mapped.interestDenied != null) setters.setInterestDenied?.(mapped.interestDenied);
  return mapped;
}

export function resetInteractionFlags(setters) {
  setters.setLiked?.(false);
  setters.setShortlisted?.(false);
  setters.setInterestSent?.(false);
  setters.setInterestReceived?.(false);
  setters.setDenied?.(false);
  setters.setInterestDenied?.(false);
  setters.setHidden?.(true);
}

/** Clear CTA flags when switching profiles (do not force hidden=true). */
export function clearInteractionFlagsForProfileChange(setters) {
  setters.setLiked?.(false);
  setters.setShortlisted?.(false);
  setters.setInterestSent?.(false);
  setters.setInterestReceived?.(false);
  setters.setDenied?.(false);
  setters.setInterestDenied?.(false);
  setters.setHidden?.(false);
  setters.setBlocked?.(false);
}
