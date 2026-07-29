import {
  buildProfilePath,
  decodeProfileIdToken,
  encodeProfileIdToken,
  extractProfileIdFromSlugParam,
  resolveSelectedProfileId,
  slugifyProfileName,
} from './profileNavPath';

describe('profileNavPath (Phase 6 deep links)', () => {
  it('slugifies names safely', () => {
    expect(slugifyProfileName('Atharva Wani')).toBe('atharva-wani');
    expect(slugifyProfileName('')).toBe('profile');
  });

  it('round-trips profile id tokens', () => {
    const id = 'clxyz123abc';
    const token = encodeProfileIdToken(id);
    expect(token).toBeTruthy();
    expect(decodeProfileIdToken(token)).toBe(id);
  });

  it('builds refresh-safe paths with embedded id', () => {
    const path = buildProfilePath('Priya Sharma', 'pid_42');
    expect(path).toMatch(/^\/profile\/priya-sharma~/);
    expect(extractProfileIdFromSlugParam(path.replace('/profile/', ''))).toBe('pid_42');
  });

  it('extracts bare ids and empty view', () => {
    expect(extractProfileIdFromSlugParam('view')).toBe('');
    expect(extractProfileIdFromSlugParam('cuid_only')).toBe('cuid_only');
  });

  it('prefers URL-embedded id over stale location.state', () => {
    const path = buildProfilePath('Atharva Wani', 'profile_from_url');
    const slug = path.replace('/profile/', '');
    expect(
      resolveSelectedProfileId({
        routeSlug: slug,
        stateProfileId: 'stale_from_notification',
        fallbackId: 'ctx_fallback',
      }),
    ).toBe('profile_from_url');
  });

  it('falls back to state then ctx when URL has no id', () => {
    expect(
      resolveSelectedProfileId({
        routeSlug: 'atharva-wani',
        stateProfileId: 'from_state',
        fallbackId: 'ctx',
      }),
    ).toBe('from_state');
    expect(
      resolveSelectedProfileId({
        routeSlug: 'view',
        stateProfileId: '',
        fallbackId: 'ctx',
      }),
    ).toBe('ctx');
  });
});
