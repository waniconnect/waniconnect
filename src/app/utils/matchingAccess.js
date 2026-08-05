import toast from 'react-hot-toast';

/** Nest often nests ForbiddenException payloads under `message`. */
export function getApiErrorMessage(error, fallback = 'Something went wrong') {
  const data = error?.response?.data;
  const raw = data?.message;
  if (typeof raw === 'string' && raw.trim()) return raw;
  if (raw && typeof raw === 'object') {
    if (typeof raw.message === 'string' && raw.message.trim()) return raw.message;
  }
  if (typeof data?.error === 'string' && data.error.trim()) return data.error;
  if (typeof error?.message === 'string' && error.message.trim()) return error.message;
  return fallback;
}

export const PHOTO_REQUIRED_FOR_MORE_INTEREST = 'PHOTO_REQUIRED_FOR_MORE_INTEREST';
export const PHOTO_INTEREST_REDIRECT_PATH = '/profile/me/edit?step=2&tab=photos';

function extractInterestGatePayload(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object') return null;
  const nested = data.message && typeof data.message === 'object' ? data.message : null;
  const code = data.code || nested?.code || null;
  const redirectPath = data.redirectPath || nested?.redirectPath || PHOTO_INTEREST_REDIRECT_PATH;
  const message = typeof data.message === 'string'
    ? data.message
    : (typeof nested?.message === 'string' ? nested.message : null);
  return { code, redirectPath, message };
}

/**
 * After 3 INTEREST sends without a profile photo, BE returns this code.
 * Redirects to Edit Profile → Photos.
 */
export function handlePhotoRequiredForInterestError(error, navigate) {
  const payload = extractInterestGatePayload(error);
  if (!payload || payload.code !== PHOTO_REQUIRED_FOR_MORE_INTEREST) return false;
  toast.error(
    payload.message
      || 'Add a profile photo to send interest to more people.',
    { position: 'top-center', duration: 4500 },
  );
  if (typeof navigate === 'function') {
    navigate(payload.redirectPath || PHOTO_INTEREST_REDIRECT_PATH);
  }
  return true;
}

/**
 * Profile-essentials lock is removed. Also handles photo-interest quota.
 */
export function handleMatchingFieldsRequiredError(error, navigate) {
  return handlePhotoRequiredForInterestError(error, navigate);
}
