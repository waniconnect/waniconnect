// Shared validators — identical logic used in frontend (JS) and backend DTOs (TS)

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PASSWORD_REGEX = /^(?=(?:.*[A-Za-z]){6,})(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export const phoneDigits = (value) => (value || '').replace(/\D/g, '');
export const isValidPhone = (value) => phoneDigits(value).length === 10;
export const isValidEmail = (value) => EMAIL_REGEX.test((value || '').trim());
export const isValidPassword = (value) => PASSWORD_REGEX.test(value || '');

export const dobMaxForGender = (gender) => {
  const minAge = gender === 'Female' ? 18 : 21;
  const now = new Date();
  const d = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
  return d.toISOString().split('T')[0];
};

/** Returns true when DOB meets matrimony min age (Female 18+, otherwise 21+). */
export const isDobEligibleForGender = (dob, gender) => {
  if (!dob) return false;
  const raw = dob instanceof Date ? dob.toISOString().slice(0, 10) : String(dob).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  return raw <= dobMaxForGender(gender || 'Male');
};
