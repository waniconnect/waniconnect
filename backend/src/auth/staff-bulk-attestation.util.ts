/** Staff-created members skip public OTP proofs. Password is still required. */
export const STAFF_BULK_PASSWORD_MIN_LENGTH = 8;

export function isStaffBulkPasswordValid(password?: string | null): boolean {
	return typeof password === 'string' && password.trim().length >= STAFF_BULK_PASSWORD_MIN_LENGTH;
}
