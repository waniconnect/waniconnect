// Shared constants — used by frontend, backend DTOs, and mobile
// Roles, status enums, regex patterns defined once here

// User roles
export const ROLES = {
  ADMIN: 'ADMIN',
  CREATOR: 'CREATOR',
  CANDIDATE: 'CANDIDATE',
};

// Profile for options
export const PROFILE_FOR_OPTIONS = ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'];

// Invite status
export const INVITE_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
};
