import {
  createDeviceProof,
  isAlwaysDesktopAllowedPath,
  isMobilePhoneUserAgent,
  peekJwtRole,
  verifyDeviceProof,
} from '../src/security/mobile-device.util';

describe('mobile-device.util', () => {
  const secret = 'test-device-gate-secret';

  it('accepts iPhone and Android phone UAs', () => {
    expect(isMobilePhoneUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(true);
    expect(
      isMobilePhoneUserAgent(
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Mobile Safari/537.36',
      ),
    ).toBe(true);
  });

  it('rejects desktop and iPad UAs', () => {
    expect(
      isMobilePhoneUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0',
      ),
    ).toBe(false);
    expect(isMobilePhoneUserAgent('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe(false);
  });

  it('allows desktop console and public paths', () => {
    expect(isAlwaysDesktopAllowedPath('/api/admin/users')).toBe(true);
    expect(isAlwaysDesktopAllowedPath('/api/auth/signup/self')).toBe(false);
    expect(isAlwaysDesktopAllowedPath('/api/share-profile/public/a/b')).toBe(true);
    expect(isAlwaysDesktopAllowedPath('/api/notifications/push-avatar/abc')).toBe(true);
    expect(isAlwaysDesktopAllowedPath('/api/invite/accept')).toBe(true);
  });

  it('creates and verifies device proofs bound to UA class', () => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)';
    const proof = createDeviceProof(ua, secret, 1_700_000_000_000);
    expect(verifyDeviceProof(proof, ua, secret, 1_700_000_000_000)).toBe(true);
    // Same class, different full UA still verifies.
    expect(
      verifyDeviceProof(
        proof,
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15',
        secret,
        1_700_000_000_000,
      ),
    ).toBe(true);
    expect(verifyDeviceProof(proof, 'different-ua', secret, 1_700_000_000_000)).toBe(false);
    expect(verifyDeviceProof(proof, ua, secret, 1_700_000_000_000 + 6 * 60 * 1000)).toBe(false);
  });

  it('still accepts legacy raw-UA proofs', () => {
    const ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)';
    const { createHmac } = require('crypto');
    const ts = '1700000000000';
    const sig = createHmac('sha256', secret).update(`${ts}.${ua}`).digest('hex');
    expect(verifyDeviceProof(`${ts}.${sig}`, ua, secret, 1_700_000_000_000)).toBe(true);
  });

  it('peeks JWT role without verifying signature', () => {
    const payload = Buffer.from(JSON.stringify({ sub: 'u1', role: 'ADMIN' })).toString('base64url');
    const token = `hdr.${payload}.sig`;
    expect(peekJwtRole(`Bearer ${token}`)).toBe('ADMIN');
  });
});
