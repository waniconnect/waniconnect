import {
  aadhaarBrowseCopy,
  getAadhaarBrowseLimit,
  isAadhaarBrowseGateEnabled,
  isAadhaarBrowseUnlocked,
  relationPossessiveLabel,
} from '../src/verification/aadhaar-browse-gate';

describe('aadhaar browse gate helpers', () => {
  const originalEnabled = process.env.AADHAAR_BROWSE_GATE_ENABLED;
  const originalSelfieBrowse = process.env.SELFIE_BROWSE_GATE_ENABLED;
  const originalLimit = process.env.AADHAAR_BROWSE_LIMIT;
  const originalMaster = process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED;
  const originalSelfie = process.env.SELFIE_VERIFICATION_ENABLED;

  afterEach(() => {
    process.env.AADHAAR_BROWSE_GATE_ENABLED = originalEnabled;
    process.env.SELFIE_BROWSE_GATE_ENABLED = originalSelfieBrowse;
    process.env.AADHAAR_BROWSE_LIMIT = originalLimit;
    process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED = originalMaster;
    process.env.SELFIE_VERIFICATION_ENABLED = originalSelfie;
  });

  it('defaults on when selfie verification is on', () => {
    delete process.env.AADHAAR_BROWSE_GATE_ENABLED;
    delete process.env.SELFIE_BROWSE_GATE_ENABLED;
    process.env.SELFIE_VERIFICATION_ENABLED = 'true';
    delete process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED;
    expect(isAadhaarBrowseGateEnabled()).toBe(true);
    expect(getAadhaarBrowseLimit()).toBe(7);

    process.env.AADHAAR_BROWSE_GATE_ENABLED = 'false';
    expect(isAadhaarBrowseGateEnabled()).toBe(false);

    process.env.AADHAAR_BROWSE_GATE_ENABLED = 'true';
    process.env.SELFIE_VERIFICATION_ENABLED = 'false';
    expect(isAadhaarBrowseGateEnabled()).toBe(false);
  });

  it('unlocks on upload (pending review) and approval', () => {
    expect(isAadhaarBrowseUnlocked('PENDING_REVIEW')).toBe(true);
    expect(isAadhaarBrowseUnlocked('APPROVED')).toBe(true);
    expect(isAadhaarBrowseUnlocked('DOCUMENT_PENDING')).toBe(false);
    expect(isAadhaarBrowseUnlocked('REJECTED')).toBe(false);
  });

  it('builds creator relation copy', () => {
    expect(relationPossessiveLabel('DAUGHTER')).toBe("your daughter's");
    const copy = aadhaarBrowseCopy({ profileFor: 'SON' });
    expect(copy.body).toContain("your son's selfie");
    expect(copy.body).toContain('deleted');
  });

  it('never shows Verification submitted unless status is PENDING_REVIEW', () => {
    expect(aadhaarBrowseCopy({
      profileFor: 'SELF',
      unlocked: true,
      verificationStatus: 'DOCUMENT_PENDING',
    }).title).not.toMatch(/submitted/i);

    expect(aadhaarBrowseCopy({
      profileFor: 'SELF',
      unlocked: true,
      verificationStatus: 'PENDING_REVIEW',
    }).title).toBe('Verification submitted');
  });
});
