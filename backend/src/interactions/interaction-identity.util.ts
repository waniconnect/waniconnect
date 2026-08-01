/**
 * Resolve which user accounts "represent" a viewed profile for interest matching.
 * Uses candidate + creator ids, and claimed profiles/users sharing email/phone.
 */

export type InterestSenderKind = 'candidate' | 'family';

export function normalizeProfilePhone(value?: string | null): string {
	if (!value) return '';
	const digits = String(value).replace(/\D/g, '');
	if (!digits) return '';
	// Strip leading zeros / country-ish prefixes for loose matching within India mobiles.
	const trimmed = digits.replace(/^0+/, '');
	if (trimmed.length >= 10) return trimmed.slice(-10);
	return trimmed;
}

export function normalizeProfileEmail(value?: string | null): string {
	return String(value || '')
		.trim()
		.toLowerCase();
}

export function collectDirectProfileUserIds(profile: {
	candidateUserId?: string | null;
	createdByUserId?: string | null;
}): string[] {
	return [
		...new Set(
			[profile.candidateUserId, profile.createdByUserId].filter(
				(id): id is string => Boolean(id),
			),
		),
	];
}

export function normalizeCandidateFullName(value?: string | null): string {
	return String(value || '')
		.trim()
		.toLowerCase()
		.replace(/\s+/g, ' ');
}

/** Who clicked Interest — CREATOR accounts act as family managers. */
export function interestSenderKindFromRole(
	role?: string | null,
): InterestSenderKind {
	return role === 'CREATOR' ? 'family' : 'candidate';
}

/**
 * Among interest rows that belong to a profile's candidate/creator users,
 * pick the most recent (handles claimed profiles where either may have clicked).
 */
export function pickLatestInterestForProfile<
	T extends { actorUserId: string; updatedAt: Date },
>(
	rows: T[],
	profile: { candidateUserId?: string | null; createdByUserId?: string | null },
): T | null {
	const ids = new Set(collectDirectProfileUserIds(profile));
	const matches = rows.filter((row) => ids.has(row.actorUserId));
	if (!matches.length) return null;
	return matches.reduce((latest, row) =>
		row.updatedAt.getTime() > latest.updatedAt.getTime() ? row : latest,
	);
}
