import { resolveIsFullyVerified } from '../src/profile/profile-verified.util';

describe('resolveIsFullyVerified', () => {
  const originalSelfie = process.env.SELFIE_VERIFICATION_ENABLED;
  const originalLegacy = process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED;

  afterEach(() => {
    process.env.SELFIE_VERIFICATION_ENABLED = originalSelfie;
    process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED = originalLegacy;
  });

  it('requires selfie APPROVED when selfie verification is on (default)', () => {
    process.env.SELFIE_VERIFICATION_ENABLED = 'true';
    delete process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED;
    expect(resolveIsFullyVerified({
      emailVerified: true,
      phoneVerified: true,
      profileCompletionScore: 100,
      verificationStatus: 'DOCUMENT_PENDING',
    })).toBe(false);
    expect(resolveIsFullyVerified({
      emailVerified: true,
      phoneVerified: true,
      profileCompletionScore: 100,
      verificationStatus: 'APPROVED',
    })).toBe(true);
  });

  it('does not require selfie when feature flag is off', () => {
    process.env.SELFIE_VERIFICATION_ENABLED = 'false';
    expect(resolveIsFullyVerified({
      emailVerified: true,
      phoneVerified: true,
      profileCompletionScore: 100,
      verificationStatus: 'DOCUMENT_PENDING',
    })).toBe(true);
  });
});
