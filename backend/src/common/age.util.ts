import { BadRequestException } from '@nestjs/common';

/** Female candidates: 18+; male / unspecified: 21+ (matrimony / IT Act norms). */
export function dobMaxIsoForGender(gender?: string | null): string {
	const minAge = String(gender || '').toLowerCase() === 'female' ? 18 : 21;
	const now = new Date();
	const d = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
	return d.toISOString().slice(0, 10);
}

export function isDobEligibleForGender(dob: Date | string | null | undefined, gender?: string | null): boolean {
	if (!dob) return false;
	const raw = dob instanceof Date ? dob.toISOString().slice(0, 10) : String(dob).slice(0, 10);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
	return raw <= dobMaxIsoForGender(gender);
}

export function assertEligibleDob(dob: Date | null | undefined, gender?: string | null): void {
	if (!dob) return;
	if (!isDobEligibleForGender(dob, gender)) {
		const minAge = String(gender || '').toLowerCase() === 'female' ? 18 : 21;
		throw new BadRequestException(
			`Candidates must be at least ${minAge} years old to create a matrimony profile.`,
		);
	}
}
