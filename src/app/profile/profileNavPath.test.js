import {
  buildProfilePath,
  decodeProfileIdToken,
  encodeProfileIdToken,
  extractProfileIdFromSlugParam,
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
});
