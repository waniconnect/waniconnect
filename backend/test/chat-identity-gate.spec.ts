import {
  getChatIdentityPhase,
  isChatIdentityGateEnabled,
  isChatIdentityUnlocked,
} from '../src/chat/chat-identity-gate';

describe('chat identity gate (selfie Trusted Member)', () => {
  const originalMaster = process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED;
  const originalSelfie = process.env.SELFIE_VERIFICATION_ENABLED;
  const originalChat = process.env.CHAT_IDENTITY_GATE_ENABLED;

  afterEach(() => {
    process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED = originalMaster;
    process.env.SELFIE_VERIFICATION_ENABLED = originalSelfie;
    process.env.CHAT_IDENTITY_GATE_ENABLED = originalChat;
  });

  it('is on by default when selfie master flag is unset', () => {
    delete process.env.SELFIE_VERIFICATION_ENABLED;
    delete process.env.AADHAAR_IDENTITY_VERIFICATION_ENABLED;
    delete process.env.CHAT_IDENTITY_GATE_ENABLED;
    expect(isChatIdentityGateEnabled()).toBe(true);
    expect(isChatIdentityUnlocked('DOCUMENT_PENDING')).toBe(false);
    expect(getChatIdentityPhase(10)).toBe('blocked');
  });

  it('blocks after day 7 when master flag is on', () => {
    process.env.SELFIE_VERIFICATION_ENABLED = 'true';
    process.env.CHAT_IDENTITY_GATE_ENABLED = 'true';
    expect(isChatIdentityGateEnabled()).toBe(true);
    expect(isChatIdentityUnlocked('DOCUMENT_PENDING')).toBe(false);
    expect(isChatIdentityUnlocked('PENDING_REVIEW')).toBe(true);
    expect(getChatIdentityPhase(7)).toBe('blocked');
    expect(getChatIdentityPhase(3)).toBe('soft');
  });

  it('is off when selfie verification is disabled', () => {
    process.env.SELFIE_VERIFICATION_ENABLED = 'false';
    delete process.env.CHAT_IDENTITY_GATE_ENABLED;
    expect(isChatIdentityGateEnabled()).toBe(false);
    expect(isChatIdentityUnlocked('DOCUMENT_PENDING')).toBe(true);
  });
});
