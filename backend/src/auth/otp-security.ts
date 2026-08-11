import { createHash, timingSafeEqual } from 'crypto';
import { hashSync } from 'bcryptjs';

const OTP_PEPPER = () => {
	const pepper = process.env.OTP_PEPPER || process.env.JWT_SECRET;
	if (!pepper) {
		throw new Error('OTP_PEPPER or JWT_SECRET must be set — refusing hardcoded OTP pepper');
	}
	// Production requires dedicated OTP_PEPPER (enforced in env.validation.ts).
	return pepper;
};

/** Precomputed bcrypt hash so missing-user logins still pay bcrypt cost. */
export const LOGIN_TIMING_DUMMY_HASH = hashSync('__wani_login_timing_dummy__', 10);

export const OTP_MAX_ATTEMPTS = 5;
export const SIGNUP_PROOF_TTL = '45m';
export const SIGNUP_PROOF_TTL_MS = 45 * 60 * 1000;

export function hashOtpCode(code: string): string {
	return createHash('sha256')
		.update(`${OTP_PEPPER()}:${String(code || '').trim()}`)
		.digest('hex');
}

export function otpCodesMatch(submittedCode: string, storedHash: string): boolean {
	const a = Buffer.from(hashOtpCode(submittedCode), 'utf8');
	const b = Buffer.from(String(storedHash || ''), 'utf8');
	if (a.length !== b.length) return false;
	return timingSafeEqual(a, b);
}

export type SignupProofPayload = {
	typ: 'signup_email' | 'signup_phone';
	otpId: string;
	email?: string;
	phone?: string;
	phoneCountryCode?: string;
};
