/**
 * Full “Verified” badge = all four checks.
 * Used by profile APIs so clients do not invent their own rules.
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
  const aadhaarApproved = String(input.verificationStatus || '').toUpperCase() === 'APPROVED';
  const completion = Number(input.profileCompletionScore) || 0;
  return emailVerified && phoneVerified && aadhaarApproved && completion >= 100;
}

/** Lightweight completion estimate aligned with ProfileViewScreen checkpoints. */
export function estimateProfileCompletionScore(profile: {
  about?: string | null;
  currentCity?: string | null;
  maritalStatus?: string | null;
  community?: string | null;
  height?: unknown;
  complexion?: string | null;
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
  motherName?: string | null;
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
    || profile.complexion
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
  const familyDone = Boolean(
    profile.familyType
    || profile.fatherName
    || profile.motherName
    || (Array.isArray(profile.siblings) && profile.siblings.length > 0)
    || (Array.isArray(profile.relatives) && profile.relatives.length > 0)
    || (Array.isArray(profile.addresses) && profile.addresses.length > 0),
  );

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
