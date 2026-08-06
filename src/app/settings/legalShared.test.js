import { getLegalPublicUrl, LEGAL_PUBLIC_ORIGIN, LEGAL_PATHS } from './legalShared';

describe('legal public URLs', () => {
  const originalLocation = window.location;

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: originalLocation,
    });
  });

  it('maps known route keys', () => {
    expect(LEGAL_PATHS.privacy).toBe('/privacy');
    expect(LEGAL_PATHS.terms).toBe('/terms');
    expect(LEGAL_PATHS.usage).toBe('/usage');
    expect(LEGAL_PATHS.deleteAccount).toBe('/delete-account');
  });

  it('uses the public origin outside localhost', () => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { hostname: 'waniconnect.com', origin: 'https://waniconnect.com' },
    });
    expect(getLegalPublicUrl('privacy')).toBe(`${LEGAL_PUBLIC_ORIGIN}/privacy`);
    expect(getLegalPublicUrl('terms')).toBe(`${LEGAL_PUBLIC_ORIGIN}/terms`);
    expect(getLegalPublicUrl('/usage')).toBe(`${LEGAL_PUBLIC_ORIGIN}/usage`);
  });

  it('keeps the current origin on localhost for local preview', () => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { hostname: 'localhost', origin: 'http://localhost:3000' },
    });
    expect(getLegalPublicUrl('privacy')).toBe('http://localhost:3000/privacy');
  });
});
