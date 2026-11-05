import {
  DEFAULT_PHOTO_BROWSE_LIMIT,
  getPhotoBrowseLimit,
  isPhotoBrowseGateEnabled,
  isPhotoBrowseRole,
  isPhotoBrowseUnlocked,
  photoBrowseCopy,
} from '../src/verification/photo-browse-gate';

describe('photo browse gate helpers', () => {
  const originalEnabled = process.env.PHOTO_BROWSE_GATE_ENABLED;
  const originalLimit = process.env.PHOTO_BROWSE_LIMIT;

  afterEach(() => {
    process.env.PHOTO_BROWSE_GATE_ENABLED = originalEnabled;
    process.env.PHOTO_BROWSE_LIMIT = originalLimit;
  });

  it('defaults on with limit 2', () => {
    delete process.env.PHOTO_BROWSE_GATE_ENABLED;
    delete process.env.PHOTO_BROWSE_LIMIT;
    expect(isPhotoBrowseGateEnabled()).toBe(true);
    expect(getPhotoBrowseLimit()).toBe(DEFAULT_PHOTO_BROWSE_LIMIT);
    expect(getPhotoBrowseLimit()).toBe(2);
  });

  it('respects env off / custom limit', () => {
    process.env.PHOTO_BROWSE_GATE_ENABLED = 'false';
    expect(isPhotoBrowseGateEnabled()).toBe(false);

    process.env.PHOTO_BROWSE_GATE_ENABLED = 'true';
    process.env.PHOTO_BROWSE_LIMIT = '5';
    expect(isPhotoBrowseGateEnabled()).toBe(true);
    expect(getPhotoBrowseLimit()).toBe(5);
  });

  it('applies to candidates and creators', () => {
    expect(isPhotoBrowseRole('CANDIDATE')).toBe(true);
    expect(isPhotoBrowseRole('CREATOR')).toBe(true);
    expect(isPhotoBrowseRole('ADMIN')).toBe(false);
  });

  it('unlocks when photo count >= 1', () => {
    expect(isPhotoBrowseUnlocked(0)).toBe(false);
    expect(isPhotoBrowseUnlocked(1)).toBe(true);
    expect(isPhotoBrowseUnlocked(3)).toBe(true);
  });

  it('builds hard-block copy', () => {
    const copy = photoBrowseCopy({ limit: 2 });
    expect(copy.title).toMatch(/photo/i);
    expect(copy.body).toContain('2');
  });
});
