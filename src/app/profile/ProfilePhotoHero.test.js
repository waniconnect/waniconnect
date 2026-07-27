import { ProfilePhotoHero } from './ProfilePhotoHero';

describe('ProfilePhotoHero Phase 2', () => {
  it('exports a photo hero component', () => {
    expect(typeof ProfilePhotoHero).toBe('function');
  });

  it('documents Tal dating-card chrome in source', () => {
    const src = ProfilePhotoHero.toString();
    expect(src).toMatch(/datingCard/);
    expect(src).toMatch(/onShare/);
    expect(src).toMatch(/onBack/);
    expect(src).toMatch(/Swipe for more photos/);
  });
});
