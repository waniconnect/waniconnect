import { isSelfieVerificationEnabled } from '../verification/aadhaar-feature';
import { areParentsCompleteForFamily } from './profile-family-complete.util';

/**
 * Green “Verified” badge rules.
 * When selfie verification is ON (default): email + phone + 100% completion + selfie APPROVED.
 * When SELFIE_VERIFICATION_ENABLED=false: email + phone + 100% completion only.
 */
export function resolveIsFullyVerified(input: {
  emailVerified?: boolean | null;
  phoneVerified?: boolean | null;
  verificationStatus?: string | null;
  /** 0–100; must be 100 for Verified */
  profileCompletionScore?: number | null;
}): boolean {
  const emailVerified = Boolean(input.emailVerified);
  const phoneVerified = Boolean(input.phoneVerified);
  const completion = Number(input.profileCompletionScore) || 0;
  const selfieOk = !isSelfieVerificationEnabled()
    || String(input.verificationStatus || '').toUpperCase() === 'APPROVED';
  return emailVerified && phoneVerified && selfieOk && completion >= 100;
}

/**
 * Scalar + light relation fields needed to estimate completion on list/card queries.
 * Omits id/name/location/occupation/photos/employments commonly already selected on cards.
 */
export function profileCardVerificationSelect() {
  return {
    verificationStatus: true as const,
    candidatePhoneVerified: true as const,
    about: true as const,
    maritalStatus: true as const,
    community: true as const,
    diet: true as const,
    exercise: true as const,
    hobbies: true as const,
    employmentStatus: true as const,
    annualIncome: true as const,
    familyType: true as const,
    fatherName: true as const,
    fatherMobile: true as const,
    fatherIsDeceased: true as const,
    motherName: true as const,
    motherMobile: true as const,
    motherIsDeceased: true as const,
    educations: { select: { id: true }, take: 1 },
    businesses: { select: { id: true }, take: 1 },
    incomeSources: { select: { id: true }, take: 1 },
    siblings: { select: { id: true }, take: 1 },
    relatives: { select: { id: true }, take: 1 },
    addresses: { select: { id: true }, take: 1 },
  };
}

/** Same Verified rule as Profile GET / ProfileViewScreen, for Discover / Home / Matches cards. */
export function resolveProfileCardVerified(
  profile: (Parameters<typeof estimateProfileCompletionScore>[0] & {
    verificationStatus?: string | null;
    candidatePhoneVerified?: boolean | null;
  }) | null | undefined,
  owner?: { emailVerified?: boolean | null; phoneVerified?: boolean | null } | null,
): boolean {
  if (!profile) return false;
  return resolveIsFullyVerified({
    emailVerified: owner?.emailVerified,
    phoneVerified: owner?.phoneVerified || profile.candidatePhoneVerified,
    verificationStatus: profile.verificationStatus,
    profileCompletionScore: estimateProfileCompletionScore(profile),
  });
}

/** Lightweight completion estimate aligned with ProfileViewScreen checkpoints. */
export function estimateProfileCompletionScore(profile: {
  about?: string | null;
  currentCity?: string | null;
  maritalStatus?: string | null;
  community?: string | null;
  height?: unknown;
  diet?: string | null;
  exercise?: string | null;
  hobbies?: unknown;
  employmentStatus?: string | null;
  occupation?: string | null;
  annualIncome?: unknown;
  educations?: unknown[];
  employments?: unknown[];
  businesses?: unknown[];
  incomeSources?: unknown[];
  familyType?: string | null;
  fatherName?: string | null;
  fatherMobile?: string | null;
  fatherIsDeceased?: boolean | null;
  motherName?: string | null;
  motherMobile?: string | null;
  motherIsDeceased?: boolean | null;
  siblings?: unknown[];
  relatives?: unknown[];
  addresses?: unknown[];
  photos?: unknown[];
} | null | undefined): number {
  if (!profile) return 0;

  const aboutDone = Boolean(
    profile.about && (profile.currentCity) && (profile.maritalStatus || profile.community),
  );
  const personalDone = Boolean(
    profile.height
    || profile.diet
    || profile.exercise
    || (Array.isArray(profile.hobbies) && profile.hobbies.length > 0),
  );
  const careerDone = Boolean(
    profile.employmentStatus
    || profile.occupation
    || profile.annualIncome
    || (Array.isArray(profile.educations) && profile.educations.length > 0)
    || (Array.isArray(profile.employments) && profile.employments.length > 0)
    || (Array.isArray(profile.businesses) && profile.businesses.length > 0)
    || (Array.isArray(profile.incomeSources) && profile.incomeSources.length > 0),
  );
  // Family = both parents (name + mobile; mobile waived if deceased).
  const familyDone = areParentsCompleteForFamily(profile);

  const checkpoints = [
    aboutDone,
    Array.isArray(profile.photos) && profile.photos.length > 0,
    personalDone,
    careerDone,
    familyDone,
  ];
  const done = checkpoints.filter(Boolean).length;
  return Math.round((done / checkpoints.length) * 100);
}
