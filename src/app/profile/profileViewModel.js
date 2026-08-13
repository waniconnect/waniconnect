import { profileValueLabel } from './profileValueLabel';
import { isSelfieVerificationEnabled } from '../../config/aadhaarFeature';

/**
 * Phase 1 — shared Profile View trust / privacy / interaction helpers.
 *
 * Single source of truth for:
 * - photo visibility (Settings: ALL | CANDIDATES)
 * - presence / last-seen gating
 * - contact-verification badge semantics
 * - interaction API status → UI flags
 *
 * Primary photo is always visible to anyone who can see the profile.
 * Extra photos: ALL = candidates + creators; CANDIDATES = candidates only.
 */

export const PHOTO_VISIBILITY = Object.freeze({
  ALL: 'ALL',
  CANDIDATES: 'CANDIDATES',
  /** @deprecated legacy — normalized to CANDIDATES */
  MATCHES: 'MATCHES',
  /** @deprecated legacy — normalized to ALL */
  NONE: 'NONE',
});

export const INTEREST_ARM_MS = 4000;

const PROFILE_FOR_RELATION_FALLBACK = Object.freeze({
  SON: 'Parent',
  DAUGHTER: 'Parent',
  BROTHER: 'Sibling',
  SISTER: 'Sibling',
  OTHER: 'Family',
});

function cleanManagementText(value) {
  if (value == null) return '';
  const text = String(value).trim();
  return text;
}

/**
 * Who manages this profile for the public trust line.
 * - Self only → "Managed by Self"
 * - Candidate + creator both linked → "Candidate + Mother · both can manage"
 * - Creator-only (candidate not claimed yet) → "Family · Mother"
 */
function localizedRelation(relation, t) {
  if (!relation) return relation;
  if (!t) return relation;
  return profileValueLabel(t, 'creatorRelation', relation, { empty: relation })
    || profileValueLabel(t, 'profileForFallback', relation, { empty: relation })
    || relation;
}

export function deriveProfileManagement(profile, t = null) {
  const profileForKey = String(profile?.profileFor || '').trim().toUpperCase();
  const candidateUserId = profile?.candidateUserId ? String(profile.candidateUserId) : '';
  const createdByUserId = profile?.createdByUserId ? String(profile.createdByUserId) : '';
  const hasDistinctCreator = Boolean(
    createdByUserId
    && (
      !candidateUserId
      || createdByUserId !== candidateUserId
    ),
  );
  // Same login owns creator + candidate → self-managed, even if profileFor was
  // left as SON/DAUGHTER after family was removed (or other stale data).
  const isSelf = !hasDistinctCreator;

  const candidateFirst =
    cleanManagementText(profile?.candidateFirstName)
    || cleanManagementText(String(profile?.candidateFullName || '').split(/\s+/)[0]);
  const candidateLabel = candidateFirst || (t ? t('profileView.management.candidateLabel') : 'The candidate');

  if (isSelf) {
    return {
      label: t ? t('profileView.management.managedBySelf') : 'Managed by Self',
      title: t ? t('profileView.management.selfTitle') : 'This profile is managed by the candidate on their own WaniConnect account.',
      isSelf: true,
      relation: null,
      bothCanManage: false,
      candidateHasLogin: true,
    };
  }

  const rawRelation =
    cleanManagementText(profile?.creatorRelation)
    || (profileForKey === 'OTHER' ? cleanManagementText(profile?.profileForOther) : '')
    || PROFILE_FOR_RELATION_FALLBACK[profileForKey]
    || 'Family';
  const relation = localizedRelation(rawRelation, t);

  const bothCanManage = Boolean(candidateUserId && hasDistinctCreator);

  if (bothCanManage) {
    return {
      label: t
        ? t('profileView.management.bothCanManage', { relation })
        : `Candidate + ${relation} · both can manage`,
      title: t
        ? t('profileView.management.bothCanManageTitle', { candidate: candidateLabel, relation })
        : `${candidateLabel} has their own WaniConnect login. ${relation} is linked as family manager.`,
      isSelf: false,
      relation,
      bothCanManage: true,
      candidateHasLogin: true,
    };
  }

  // Creator-only: candidate invite not accepted yet.
  return {
    label: t
      ? t('profileView.management.familyRelation', { relation })
      : `Family · ${relation}`,
    title: t
      ? t('profileView.management.familyOnlyTitle', { relation, candidate: candidateLabel })
      : `Only family is handling this profile right now (${relation}). ${candidateLabel} hasn’t accepted their invite on WaniConnect yet.`,
    isSelf: false,
    relation,
    bothCanManage: false,
    candidateHasLogin: false,
  };
}

/**
 * Label for who viewed a profile (visitors feed / activity).
 * Family creator views → "{First Last}'s family".
 */
export function formatProfileViewerWho(visitor = {}) {
  if (visitor.viewedBy === 'family' || visitor.viewedByKind === 'family') {
    const custom = cleanManagementText(visitor.viewedByLabel);
    if (custom) return custom;
    const name = cleanManagementText(visitor.name) || 'Someone';
    return `${name}'s family`;
  }
  return cleanManagementText(visitor.name) || 'Someone';
}

export function formatProfileViewedActivity(visitor = {}) {
  return `${formatProfileViewerWho(visitor)} viewed your profile`;
}

export function normalizePhotoVisibility(value) {
  const raw = String(value || '').trim().toUpperCase();
  if (raw === PHOTO_VISIBILITY.ALL || raw === 'ALL') return PHOTO_VISIBILITY.ALL;
  // Legacy values from older clients / cached payloads.
  if (raw === 'NONE') return PHOTO_VISIBILITY.ALL;
  if (raw === 'MATCHES' || raw === 'CANDIDATES') return PHOTO_VISIBILITY.CANDIDATES;
  return PHOTO_VISIBILITY.CANDIDATES;
}

/**
 * Whether the viewer has an interaction-based match (liked / shortlisted / interest).
 * Kept for interest UI; photo visibility no longer depends on this.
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
 * Primary photo is always visible to anyone who can see the profile.
 * Backend still strips extra photos for creators when visibility is CANDIDATES.
 * @param {{
 *   photoVisibility?: string,
 *   isOwnProfile?: boolean,
 *   viewerRole?: string,
 * }} opts
 */
export function canShowProfilePhotos(opts = {}) {
  if (opts.isOwnProfile) return true;
  return true;
}

/**
 * Extra (non-primary) photos: everyone vs candidates only.
 * @param {{
 *   photoVisibility?: string,
 *   isOwnProfile?: boolean,
 *   viewerRole?: string,
 * }} opts
 */
export function canShowExtraPhotos(opts = {}) {
  if (opts.isOwnProfile) return true;
  const visibility = normalizePhotoVisibility(opts.photoVisibility);
  if (visibility === PHOTO_VISIBILITY.ALL) return true;
  return String(opts.viewerRole || '').toUpperCase() === 'CANDIDATE';}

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

export function formatLastSeenLabel(value, t = null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) {
    return t ? t('profileView.presence.lastSeenJustNow') : 'Last seen just now';
  }
  if (mins < 60) {
    return t
      ? t('profileView.presence.lastSeenMins', { mins })
      : `Last seen ${mins}m ago`;
  }

  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return t
      ? t('profileView.presence.lastSeenHours', { hours })
      : `Last seen ${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return t
      ? t('profileView.presence.lastSeenDays', { days })
      : `Last seen ${days}d ago`;
  }

  const dateLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return t
    ? t('profileView.presence.lastSeenDate', { date: dateLabel })
    : `Last seen ${dateLabel}`;
}

export function formatPresenceLabel({ online, lastSeenAt } = {}, t = null) {
  if (online) return t ? t('profileView.presence.activeNow') : 'Active now';
  return formatLastSeenLabel(lastSeenAt, t);
}

/** Compact PWA chip: `10m ago` / `Active` (no "Last seen" prefix). */
export function formatCompactPresenceLabel({ online, lastSeenAt } = {}, t = null) {
  if (online) return t ? t('profileView.presence.active') : 'Active';
  if (!lastSeenAt) return '';
  const date = new Date(lastSeenAt);
  if (Number.isNaN(date.getTime())) return '';

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) return t ? t('profileView.presence.justNow') : 'Just now';
  if (mins < 60) return `${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Short management label for compact trust meta line.
 * Self → "Managed by Self"; dual accounts → "Candidate + Mother · both can manage".
 */
export function formatCompactManagementLabel(profileManagement, t = null) {
  if (!profileManagement) {
    return t ? t('profileView.management.managedBySelf') : 'Managed by Self';
  }
  if (profileManagement.isSelf) {
    return t ? t('profileView.management.managedBySelf') : 'Managed by Self';
  }
  const label = String(profileManagement.label || '').trim();
  if (label) return label;
  const relation = String(profileManagement.relation || '').trim();
  if (profileManagement.bothCanManage && relation) {
    return t
      ? t('profileView.management.bothCanManage', { relation })
      : `Candidate + ${relation} · both can manage`;
  }
  if (relation) {
    return t
      ? t('profileView.management.familyRelation', { relation })
      : `Family · ${relation}`;
  }
  return t ? t('profileView.management.familyBothFallback') : 'Family · both can manage';
}

/**
 * Dot-separated trust meta: `Candidate + Mother · both can manage · Via Ladshakhiya Wani`.
 */
export function buildCompactTrustMetaLine({ profileManagement, managedByCommunity } = {}, t = null) {
  const parts = [formatCompactManagementLabel(profileManagement, t)];
  const community = String(managedByCommunity || '').trim();
  if (community) {
    parts.push(t ? t('profileView.management.viaCommunity', { community }) : `Via ${community}`);
  }
  return parts.join(' · ');
}

/**
 * Full profile verification (green badge):
 * - 100% profile completion
 * - phone OTP verified
 * - email verified (inbox link)
 * - selfie verification approved by admin (when SELFIE_VERIFICATION is ON — default)
 *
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
  const selfieFeatureOn = isSelfieVerificationEnabled();
  const selfieApproved = !selfieFeatureOn || verificationStatus === 'APPROVED';
  const verified = profileCompletionScore >= 100 && phoneVerified && emailVerified && selfieApproved;

  const unmetVerificationChecks = [];
  if (profileCompletionScore < 100) {
    unmetVerificationChecks.push('Profile completion is not 100%');
  }
  if (!phoneVerified) unmetVerificationChecks.push('Phone is not OTP verified');
  if (!emailVerified) unmetVerificationChecks.push('Email is not verified');
  if (selfieFeatureOn && !selfieApproved) {
    if (verificationStatus === 'PENDING_REVIEW') {
      unmetVerificationChecks.push('Selfie verification is under admin review');
    } else if (verificationStatus === 'REJECTED') {
      unmetVerificationChecks.push('Selfie needs re-upload and approval');
    } else if (verificationStatus === 'ON_HOLD') {
      unmetVerificationChecks.push('Selfie verification is on hold');
    } else {
      unmetVerificationChecks.push('Selfie verification is not admin approved');
    }
  }

  const badgeLabel = verified
    ? 'Verified'
    : (input.isOwnProfile ? 'Verify Profile' : 'Verification pending');

  const hintTitle = verified
    ? 'Fully verified'
    : 'Still needed for full verification';

  const verificationHint = verified
    ? (selfieFeatureOn
      ? 'Fully verified: profile is 100% complete, phone is OTP verified, email is verified, and selfie verification has been approved.'
      : 'Fully verified: profile is 100% complete, phone is OTP verified, and email is verified.')
    : `Verification pending: ${unmetVerificationChecks.join('; ')}. Full verification checks completion, phone OTP, and email${selfieFeatureOn ? ', and selfie approval' : ''}.`;

  return {
    verified,
    phoneVerified,
    emailVerified,
    profileCompletionScore,
    verificationStatus,
    selfieApproved,
    selfieRequired: selfieFeatureOn,
    // Legacy aliases used by checklist UI until Phase 2 rename.
    aadhaarApproved: selfieApproved,
    aadhaarRequired: selfieFeatureOn,
    unmetVerificationChecks,
    badgeLabel,
    hintTitle,
    verificationHint,
    meaning: selfieFeatureOn
      ? 'Verified profile = 100% profile completion + phone OTP + verified email + selfie approved by admin.'
      : 'Verified profile = 100% profile completion + phone OTP + verified email.',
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
  if (result.interestReceivedFrom === 'family' || result.interestReceivedFrom === 'candidate') {
    mapped.interestReceivedFrom = result.interestReceivedFrom;
  } else if (result.interestReceived === false) {
    mapped.interestReceivedFrom = null;
  }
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
  if (Object.prototype.hasOwnProperty.call(mapped, 'interestReceivedFrom')) {
    setters.setInterestReceivedFrom?.(mapped.interestReceivedFrom);
  }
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
  setters.setInterestReceivedFrom?.(null);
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
  setters.setInterestReceivedFrom?.(null);
  setters.setDenied?.(false);
  setters.setInterestDenied?.(false);
  setters.setHidden?.(false);
  setters.setBlocked?.(false);
}
