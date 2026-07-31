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

/**
 * Profile-essentials lock is removed. Kept as a no-op so callers stay safe.
 */
export function handleMatchingFieldsRequiredError() {
  return false;
}
