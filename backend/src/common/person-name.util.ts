import { BadRequestException } from '@nestjs/common';

export type PersonNameParts = {
	firstName: string;
	lastName: string;
	fullName: string;
};

/** Display name from separate first/last, falling back to legacy fullName. */
export function formatPersonDisplayName(
	input: {
		firstName?: string | null;
		lastName?: string | null;
		fullName?: string | null;
	},
	fallback = 'Unnamed User',
): string {
	const first = String(input.firstName || '').trim();
	const last = String(input.lastName || '').trim();
	const joined = [first, last].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
	if (joined) return joined;
	const legacy = String(input.fullName || '').trim().replace(/\s+/g, ' ');
	return legacy || fallback;
}

/**
 * Prefer explicit first/last from Candidate/Creator signup.
 * Legacy single full-name is still accepted and split on first space.
 */
export function resolvePersonNameParts(input: {
	firstName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
	label?: string;
}): PersonNameParts {
	const first = String(input.firstName || '').trim();
	const last = String(input.lastName || '').trim();
	if (first && last) {
		return {
			firstName: first,
			lastName: last,
			fullName: `${first} ${last}`.replace(/\s+/g, ' ').trim(),
		};
	}

	const legacy = String(input.fullName || '').trim().replace(/\s+/g, ' ');
	if (legacy) {
		const spaceIdx = legacy.indexOf(' ');
		if (spaceIdx === -1) {
			return { firstName: legacy, lastName: '', fullName: legacy };
		}
		return {
			firstName: legacy.slice(0, spaceIdx),
			lastName: legacy.slice(spaceIdx + 1).trim(),
			fullName: legacy,
		};
	}

	throw new BadRequestException(
		`${input.label || 'Person'} first name and last name are required`,
	);
}
