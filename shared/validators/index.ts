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
