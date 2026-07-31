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

export function isMatchingEssentialsLocked(access) {
  return Boolean(access?.enabled && !access?.complete);
}

/**
 * Legacy safety net if an old server still returns MATCHING_PROFILE_INCOMPLETE.
 * Soft: toast only — no forced hard redirect jail.
 * @returns {boolean}
 */
export function handleMatchingFieldsRequiredError(error, navigate) {
  const data = error?.response?.data;
  const code = data?.code
    || data?.message?.code
    || (typeof data?.message === 'object' ? data.message.code : null);
  const isBlocked = code === 'MATCHING_FIELDS_REQUIRED'
    || code === 'MATCHING_PROFILE_INCOMPLETE'
    || (typeof data?.message === 'string' && (
      data.message.toLowerCase().includes('profile essentials')
      || data.message.toLowerCase().includes('profile photo')
    ));

  if (!isBlocked) return false;

  const missing = data?.missingFields || data?.message?.missingFields || [];
  const photoOnly = Array.isArray(missing) && missing.length === 1 && missing[0] === 'photo';
  const nextRoute = data?.nextRoute
    || data?.message?.nextRoute
    || (photoOnly ? '/profile/me/edit?step=2' : '/profile/me/edit?step=1');

  toast.error(
    photoOnly
      ? 'Add at least one profile photo to unlock matching.'
      : 'Finish your profile essentials to unlock matching.',
    {
      position: 'top-center',
      duration: 5000,
    },
  );
  if (typeof navigate === 'function') {
    navigate(nextRoute);
  }
  return true;
}
