/**
 * Resolve which user accounts "represent" a viewed profile for interest matching.
 * Uses candidate + creator ids, and claimed profiles/users sharing email/phone.
 */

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
