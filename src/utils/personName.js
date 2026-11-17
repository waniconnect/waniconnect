/** Mirror of backend person-name.util — English first/last (≥2 letters). */

export const PERSON_NAME_PART_PATTERN = /^[A-Za-z][A-Za-z'\\-]{1,49}$/;

export const PERSON_NAME_PART_MESSAGE =
  'Use a real English name (at least 2 letters; letters, hyphen, or apostrophe only).';

export const PERSON_NAME_PAIR_MESSAGE =
  'First and last name look invalid. Enter a real first and last name.';

export function normalizePersonNamePart(value) {
  return String(value ?? '').trim();
}

export function isValidPersonNamePart(value) {
  return PERSON_NAME_PART_PATTERN.test(normalizePersonNamePart(value));
}

export function isJunkIdenticalNamePair(firstName, lastName) {
  const first = normalizePersonNamePart(firstName).toLowerCase();
  const last = normalizePersonNamePart(lastName).toLowerCase();
  if (!first || !last || first !== last) return false;
  if (first.length <= 3) return true;
  if (/^([a-z])\1+$/i.test(first)) return true;
  return false;
}

/** @returns {string} empty if OK, else error message */
export function personNamePartError(value) {
  if (!normalizePersonNamePart(value)) return '';
  if (!isValidPersonNamePart(value)) return PERSON_NAME_PART_MESSAGE;
  return '';
}

/** @returns {string} empty if OK, else error message */
export function personNamePairError(firstName, lastName) {
  const firstErr = personNamePartError(firstName);
  if (firstErr) return firstErr;
  const lastErr = personNamePartError(lastName);
  if (lastErr) return lastErr;
  if (
    normalizePersonNamePart(firstName)
    && normalizePersonNamePart(lastName)
    && isJunkIdenticalNamePair(firstName, lastName)
  ) {
    return PERSON_NAME_PAIR_MESSAGE;
  }
  return '';
}
