/**
 * Shared DPDP consent policy version — keep in sync with Privacy Policy last-updated.
 * Stamped into consent_records on signup / invite accept.
 */
export const CURRENT_POLICY_VERSION = '2026-08-14';

/** Core purposes recorded when the user ticks the single signup consent checkbox. */
export const SIGNUP_CONSENT_PURPOSES = [
  'ACCOUNT',
  'MATCHING_DISPLAY',
  'MESSAGING',
  'PHOTO_PUBLIC',
  'PRIVACY_POLICY',
  'TERMS',
  'USAGE_POLICY',
] as const;

export type SignupConsentPurpose = (typeof SIGNUP_CONSENT_PURPOSES)[number];

/** Prisma interactive transaction client (typed loosely to avoid client-version coupling). */
export async function recordAffirmativeConsents(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx: any,
  userId: string,
  source: string,
  policyVersion: string = CURRENT_POLICY_VERSION,
) {
  await tx.consentRecord.createMany({
    data: SIGNUP_CONSENT_PURPOSES.map((purpose: string) => ({
      userId,
      purpose,
      policyVersion,
      source,
    })),
  });
}
