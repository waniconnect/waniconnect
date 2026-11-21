/** Digits only — parent mobiles may be stored as national or with country code. */
export function parentMobileDigits(value: unknown): string {
	return String(value || '').replace(/\D/g, '');
}

/** True when a saved parent mobile looks usable (at least 10 digits). */
export function hasUsableParentMobile(mobile: unknown): boolean {
	return parentMobileDigits(mobile).length >= 10;
}

export type ParentContactInput = {
	name?: string | null;
	mobile?: string | null;
	isDeceased?: boolean | null;
};

/**
 * One parent is complete when:
 * - name is present, and
 * - mobile is present (unless marked deceased — phone not required then).
 */
export function isParentDetailsComplete(input: ParentContactInput | null | undefined): boolean {
	if (!String(input?.name || '').trim()) return false;
	if (input?.isDeceased) return true;
	return hasUsableParentMobile(input?.mobile);
}

export type ParentsProfileInput = {
	fatherName?: string | null;
	fatherMobile?: string | null;
	fatherIsDeceased?: boolean | null;
	motherName?: string | null;
	motherMobile?: string | null;
	motherIsDeceased?: boolean | null;
};

/**
 * Family section completion gate: both father and mother must be complete.
 * Deceased → name required, mobile waived.
 */
export function areParentsCompleteForFamily(
	profile: ParentsProfileInput | null | undefined,
): boolean {
	if (!profile) return false;
	return (
		isParentDetailsComplete({
			name: profile.fatherName,
			mobile: profile.fatherMobile,
			isDeceased: profile.fatherIsDeceased,
		})
		&& isParentDetailsComplete({
			name: profile.motherName,
			mobile: profile.motherMobile,
			isDeceased: profile.motherIsDeceased,
		})
	);
}
