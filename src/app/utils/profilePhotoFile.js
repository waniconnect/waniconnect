/**
 * Profile photo pick/upload helpers.
 *
 * Android Photo Picker / WebView often returns Files with:
 * - empty or "application/octet-stream" MIME type
 * - display names without .jpg/.png (e.g. MediaStore ids)
 * Extension-only accept=".jpg,.png" then silently yields an empty FileList.
 */

export const PROFILE_PHOTO_ACCEPT =
  'image/*,image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png';

export const PROFILE_PHOTO_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Resolve a stable content-type for presign/upload.
 * @param {{ type?: string, name?: string } | null | undefined} file
 * @returns {'image/jpeg'|'image/png'|''}
 */
export function resolveProfilePhotoContentType(file) {
  const raw = String(file?.type || '')
    .toLowerCase()
    .trim();
  if (raw === 'image/jpg' || raw === 'image/pjpeg') return 'image/jpeg';
  if (raw === 'image/jpeg' || raw === 'image/png') return raw;

  const name = String(file?.name || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';

  // Android content:// picks: blank type, no extension. Caller may still
  // accept after img.onload proves it is a decodable image (default jpeg).
  if (!raw || raw === 'application/octet-stream' || raw === 'image/*') {
    return '';
  }
  return '';
}

/**
 * Whether this File should be attempted as a profile photo.
 * Allows blank MIME (common on Android) when size > 0; dimension/decode
 * checks remain the hard gate.
 */
export function isProfilePhotoCandidate(file) {
  if (!file || !(file.size > 0)) return false;
  const resolved = resolveProfilePhotoContentType(file);
  if (resolved) return true;
  const raw = String(file.type || '')
    .toLowerCase()
    .trim();
  return !raw || raw === 'application/octet-stream' || raw === 'image/*';
}

/**
 * Content-type to use for S3 presign after the image has decoded successfully.
 * Defaults blank Android picks to image/jpeg.
 */
export function contentTypeForProfilePhotoUpload(file) {
  return resolveProfilePhotoContentType(file) || 'image/jpeg';
}
