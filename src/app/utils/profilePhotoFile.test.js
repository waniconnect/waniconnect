import {
  PROFILE_PHOTO_ACCEPT,
  contentTypeForProfilePhotoUpload,
  isProfilePhotoCandidate,
  resolveProfilePhotoContentType,
} from './profilePhotoFile';

describe('profilePhotoFile', () => {
  it('includes MIME types in accept (not extensions alone)', () => {
    expect(PROFILE_PHOTO_ACCEPT).toContain('image/*');
    expect(PROFILE_PHOTO_ACCEPT).toContain('image/jpeg');
    expect(PROFILE_PHOTO_ACCEPT).toContain('image/png');
    expect(PROFILE_PHOTO_ACCEPT).toContain('.jpg');
  });

  it('resolves normal MIME types', () => {
    expect(resolveProfilePhotoContentType({ type: 'image/jpeg', name: 'a' })).toBe('image/jpeg');
    expect(resolveProfilePhotoContentType({ type: 'image/jpg', name: 'a' })).toBe('image/jpeg');
    expect(resolveProfilePhotoContentType({ type: 'image/png', name: 'a' })).toBe('image/png');
  });

  it('falls back to filename extension when MIME is blank', () => {
    expect(resolveProfilePhotoContentType({ type: '', name: 'shot.PNG' })).toBe('image/png');
    expect(resolveProfilePhotoContentType({ type: '', name: 'shot.JPEG' })).toBe('image/jpeg');
  });

  it('treats Android blank MIME / no-extension picks as candidates', () => {
    const androidPick = { type: '', name: '1000001234', size: 120000 };
    expect(resolveProfilePhotoContentType(androidPick)).toBe('');
    expect(isProfilePhotoCandidate(androidPick)).toBe(true);
    expect(contentTypeForProfilePhotoUpload(androidPick)).toBe('image/jpeg');
  });

  it('rejects empty or non-image types', () => {
    expect(isProfilePhotoCandidate({ type: '', name: 'x', size: 0 })).toBe(false);
    expect(isProfilePhotoCandidate({ type: 'application/pdf', name: 'x.pdf', size: 10 })).toBe(false);
    expect(resolveProfilePhotoContentType({ type: 'application/pdf', name: 'x.pdf' })).toBe('');
  });
});
