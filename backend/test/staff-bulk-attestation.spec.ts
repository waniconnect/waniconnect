import { isStaffBulkPasswordValid } from '../src/auth/staff-bulk-attestation.util';

describe('staff bulk attestation', () => {
	it('accepts passwords of 8+ characters without public-signup complexity', () => {
		expect(isStaffBulkPasswordValid('password')).toBe(true);
		expect(isStaffBulkPasswordValid('  password  ')).toBe(true);
		expect(isStaffBulkPasswordValid('short')).toBe(false);
		expect(isStaffBulkPasswordValid('')).toBe(false);
		expect(isStaffBulkPasswordValid(null)).toBe(false);
	});
});
