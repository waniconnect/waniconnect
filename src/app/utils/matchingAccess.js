import toast from 'react-hot-toast';

/**
 * @returns {boolean} true when the error was a matching-fields soft-block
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
    navigate(photoOnly ? '/profile/me/edit?step=2' : '/profile/me/edit?step=1');
  }
  return true;
}
