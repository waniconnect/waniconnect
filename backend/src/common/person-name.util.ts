import { BadRequestException } from '@nestjs/common';

export type PersonNameParts = {
	firstName: string;
	lastName: string;
	fullName: string;
};

/** One name part: 2–50 chars, Latin letters; optional apostrophe/hyphen. */
export const PERSON_NAME_PART_PATTERN = /^[A-Za-z][A-Za-z'\\-]{1,49}$/;

export const PERSON_NAME_PART_MESSAGE =
	'Use a real English name (at least 2 letters; letters, hyphen, or apostrophe only).';

export const PERSON_NAME_PAIR_MESSAGE =
	'First and last name look invalid. Enter a real first and last name.';

export function normalizePersonNamePart(value: unknown): string {
	return String(value ?? '').trim();
}

export function isValidPersonNamePart(value: unknown): boolean {
	return PERSON_NAME_PART_PATTERN.test(normalizePersonNamePart(value));
}

/** Reject tiny identical pairs (e.g. Yy/Yy) and repeated-letter junk. */
export function isJunkIdenticalNamePair(
	firstName: unknown,
	lastName: unknown,
): boolean {
	const first = normalizePersonNamePart(firstName).toLowerCase();
	const last = normalizePersonNamePart(lastName).toLowerCase();
	if (!first || !last || first !== last) return false;
	if (first.length <= 3) return true;
	if (/^([a-z])\1+$/i.test(first)) return true;
	return false;
}

export function assertPersonNamePair(
	firstName: unknown,
	lastName: unknown,
	label = 'Person',
): PersonNameParts {
	const first = normalizePersonNamePart(firstName);
	const last = normalizePersonNamePart(lastName);
	if (!isValidPersonNamePart(first) || !isValidPersonNamePart(last)) {
		throw new BadRequestException(
			`${label}: ${PERSON_NAME_PART_MESSAGE}`,
		);
	}
	if (isJunkIdenticalNamePair(first, last)) {
		throw new BadRequestException(
			`${label}: ${PERSON_NAME_PAIR_MESSAGE}`,
		);
	}
	return {
		firstName: first,
		lastName: last,
		fullName: `${first} ${last}`,
	};
}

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
 * Legacy single full-name is still accepted and split on first space,
 * then validated (English, ≥2 letters each, no junk pairs like Yy/Yy).
 */
export function resolvePersonNameParts(input: {
	firstName?: string | null;
	lastName?: string | null;
	fullName?: string | null;
	label?: string;
}): PersonNameParts {
	const label = input.label || 'Person';
	const first = String(input.firstName || '').trim();
	const last = String(input.lastName || '').trim();
	if (first && last) {
		return assertPersonNamePair(first, last, label);
	}

	const legacy = String(input.fullName || '').trim().replace(/\s+/g, ' ');
	if (legacy) {
		const spaceIdx = legacy.indexOf(' ');
		if (spaceIdx === -1) {
			throw new BadRequestException(
				`${label} first name and last name are required`,
			);
		}
		return assertPersonNamePair(
			legacy.slice(0, spaceIdx),
			legacy.slice(spaceIdx + 1).trim(),
			label,
		);
	}

	throw new BadRequestException(
		`${label} first name and last name are required`,
	);
}
