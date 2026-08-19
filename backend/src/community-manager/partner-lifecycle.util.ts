import { CrmReferralStatus } from '../prisma/client';

export type PartnerLifecycleStage =
	| 'IMPORTED'
	| 'CONTACTED'
	| 'INVITED'
	| 'CLAIMED'
	| 'PROFILE_COMPLETED'
	| 'VERIFIED'
	| 'ACTIVE'
	| 'MATCHED'
	| 'SUCCESS_CLOSED';

export const PARTNER_LIFECYCLE_ORDER: PartnerLifecycleStage[] = [
	'IMPORTED',
	'CONTACTED',
	'INVITED',
	'CLAIMED',
	'PROFILE_COMPLETED',
	'VERIFIED',
	'ACTIVE',
	'MATCHED',
	'SUCCESS_CLOSED',
];

export const PARTNER_LIFECYCLE_LABELS: Record<PartnerLifecycleStage, string> = {
	IMPORTED: 'Imported',
	CONTACTED: 'Contacted',
	INVITED: 'Invited',
	CLAIMED: 'Claimed',
	PROFILE_COMPLETED: 'Profile completed',
	VERIFIED: 'Verified',
	ACTIVE: 'Active',
	MATCHED: 'Matched',
	SUCCESS_CLOSED: 'Success / closed',
};

export function educationSummary(profile?: {
	educations?: Array<{ degree?: string | null; field?: string | null; degreeType?: string | null; level?: string | null }> | null;
} | null): string | null {
	const ed = profile?.educations?.[0];
	if (!ed) return null;
	const degree = ed.degree || ed.degreeType || ed.level;
	const field = ed.field;
	return [degree, field].filter(Boolean).join(' · ') || null;
}

export function computePartnerLifecycle(input: {
	partnerLifecycleStage?: PartnerLifecycleStage | null;
	crmStatus?: CrmReferralStatus | string | null;
	emailVerified?: boolean;
	phoneVerified?: boolean;
	hasProfile?: boolean;
	completion?: number;
	verificationStatus?: string | null;
	hasConnectedIntro?: boolean;
}): PartnerLifecycleStage {
	if (input.partnerLifecycleStage) {
		return input.partnerLifecycleStage;
	}
	if (input.hasConnectedIntro || input.crmStatus === CrmReferralStatus.CLOSED) {
		return input.crmStatus === CrmReferralStatus.CLOSED
			? 'SUCCESS_CLOSED'
			: 'MATCHED';
	}
	if (
		input.crmStatus === CrmReferralStatus.READY_TO_MATCH
		&& (input.verificationStatus === 'APPROVED' || (input.completion ?? 0) >= 80)
	) {
		return 'ACTIVE';
	}
	if (input.verificationStatus === 'APPROVED') {
		return 'VERIFIED';
	}
	if ((input.completion ?? 0) >= 80) {
		return 'PROFILE_COMPLETED';
	}
	if (input.hasProfile) {
		return 'CLAIMED';
	}
	if (input.emailVerified || input.phoneVerified) {
		return 'INVITED';
	}
	if (input.crmStatus === CrmReferralStatus.CONTACTED) {
		return 'CONTACTED';
	}
	return 'IMPORTED';
}

export function buildWaniConnectStatus(input: {
	hasProfile?: boolean;
	emailVerified?: boolean;
	phoneVerified?: boolean;
	verificationStatus?: string | null;
	completion?: number;
	crmStatus?: string | null;
}) {
	return {
		profileCreated: Boolean(input.hasProfile),
		contactVerified: Boolean(input.emailVerified || input.phoneVerified),
		profileVerified: input.verificationStatus === 'APPROVED',
		availableForMatchmaking:
			(input.completion ?? 0) >= 80
			&& input.verificationStatus === 'APPROVED'
			&& input.crmStatus !== 'ON_HOLD'
			&& input.crmStatus !== 'CLOSED',
	};
}

export type CompatibilityCheck = {
	key: string;
	label: string;
	ok: boolean;
	detail?: string;
};

export function computeMatchCompatibility(
	a: {
		age?: number | null;
		gender?: string | null;
		currentCity?: string | null;
		currentState?: string | null;
		completion?: number | null;
		maritalStatus?: string | null;
		educationSummary?: string | null;
	},
	b: {
		age?: number | null;
		gender?: string | null;
		currentCity?: string | null;
		currentState?: string | null;
		completion?: number | null;
		maritalStatus?: string | null;
		educationSummary?: string | null;
	},
): { score: number; checks: CompatibilityCheck[] } {
	const checks: CompatibilityCheck[] = [];
	let score = 0;

	const oppositeGender = Boolean(
		a.gender && b.gender && a.gender !== b.gender,
	);
	checks.push({
		key: 'gender',
		label: 'Gender',
		ok: oppositeGender,
	});
	if (oppositeGender) score += 10;

	if (a.age != null && b.age != null) {
		const diff = Math.abs(a.age - b.age);
		const ok = diff <= 6;
		checks.push({
			key: 'age',
			label: 'Age',
			ok,
			detail: `${a.age} & ${b.age}`,
		});
		if (ok) score += 25;
		else if (diff <= 10) score += 12;
	}

	const aEd = Boolean(a.educationSummary);
	const bEd = Boolean(b.educationSummary);
	checks.push({
		key: 'education',
		label: 'Education',
		ok: aEd && bEd,
		detail: [a.educationSummary, b.educationSummary].filter(Boolean).join(' / ') || undefined,
	});
	if (aEd && bEd) score += 20;

	if (a.currentCity || b.currentCity) {
		const sameCity = Boolean(
			a.currentCity && b.currentCity && a.currentCity === b.currentCity,
		);
		const sameState = Boolean(
			a.currentState && b.currentState && a.currentState === b.currentState,
		);
		const ok = sameCity || sameState;
		checks.push({
			key: 'location',
			label: 'Location',
			ok,
			detail: [a.currentCity, b.currentCity].filter(Boolean).join(' / ') || undefined,
		});
		if (sameCity) score += 20;
		else if (sameState) score += 12;
		else score += 5;
	}

	if (a.maritalStatus && b.maritalStatus) {
		const ok = a.maritalStatus === b.maritalStatus;
		checks.push({
			key: 'marital',
			label: 'Marital status',
			ok,
			detail: `${a.maritalStatus} / ${b.maritalStatus}`,
		});
		if (ok) score += 10;
	}

	const bothReady = (a.completion ?? 0) >= 80 && (b.completion ?? 0) >= 80;
	checks.push({
		key: 'preferences',
		label: 'Preferences',
		ok: bothReady,
		detail: bothReady ? 'Both profiles complete' : 'Profiles need more detail',
	});
	if (bothReady) score += 25;
	else if ((a.completion ?? 0) >= 60 && (b.completion ?? 0) >= 60) score += 10;

	return { score: Math.min(100, score), checks };
}
