/**
 * In-memory Logo.dev usage tracker (single Nest replica).
 *
 * Feature flag: LOGO_DEV_RATE_LIMITS_ENABLED
 * - false: no per-IP or monthly caps (search + mirror still work)
 * - true: soft caps under Community plan (500k) with headroom at ~450k
 *
 * Budget model when enabled (defaults):
 * - Monthly search cap: 100_000
 * - Monthly mirror (logo fetch→S3) cap: 20_000
 * - Combined worst case ≈ 120k << 450k soft / 500k hard
 * - Per IP: 20 searches/hour, 40/day; 10 mirrors/day
 *
 * COMPANY_SEARCH_ENABLED=false still turns search/mirror off entirely.
 *
 * Autocomplete never loads img.logo.dev (0 display credits while typing).
 * Profile views use S3 only (0 Logo.dev after mirror).
 */

export type UsageDecision = {
	allowed: boolean;
	reason?: 'monthly_search' | 'monthly_mirror' | 'ip_hour' | 'ip_day' | 'ip_mirror_day' | 'disabled';
	message?: string;
	monthKey: string;
	searchesUsed: number;
	mirrorsUsed: number;
};

function monthKey(d = new Date()): string {
	const y = d.getUTCFullYear();
	const m = String(d.getUTCMonth() + 1).padStart(2, '0');
	return `${y}-${m}`;
}

function hourKey(d = new Date()): string {
	return `${monthKey(d)}-${d.getUTCDate()}-${d.getUTCHours()}`;
}

function dayKey(d = new Date()): string {
	return `${monthKey(d)}-${d.getUTCDate()}`;
}

function envFlagTrue(name: string, defaultTrue = true): boolean {
	const raw = process.env[name];
	if (raw == null || raw === '') return defaultTrue;
	return !['0', 'false', 'no', 'off'].includes(String(raw).trim().toLowerCase());
}

type IpBucket = {
	hourKey: string;
	hourCount: number;
	dayKey: string;
	dayCount: number;
	mirrorDayKey: string;
	mirrorDayCount: number;
};

const FALLBACK_MESSAGE =
	'Company search is temporarily limited. Please type the company name instead.';

export class LogoDevUsageTracker {
	private currentMonth = monthKey();
	private searchesUsed = 0;
	private mirrorsUsed = 0;
	private readonly byIp = new Map<string, IpBucket>();

	private get monthlySearchCap(): number {
		return Number(process.env.LOGO_DEV_MONTHLY_SEARCH_CAP || 100_000);
	}

	private get monthlyMirrorCap(): number {
		return Number(process.env.LOGO_DEV_MONTHLY_MIRROR_CAP || 20_000);
	}

	private get perIpHour(): number {
		return Number(process.env.LOGO_DEV_SEARCH_PER_IP_HOUR || 20);
	}

	private get perIpDay(): number {
		return Number(process.env.LOGO_DEV_SEARCH_PER_IP_DAY || 40);
	}

	private get perIpMirrorDay(): number {
		return Number(process.env.LOGO_DEV_MIRROR_PER_IP_DAY || 10);
	}

	/** Master switch for company search/mirror feature. */
	private get searchEnabled(): boolean {
		return envFlagTrue('COMPANY_SEARCH_ENABLED', true);
	}

	/**
	 * Rate-limit feature flag.
	 * false → skip all monthly/IP caps (unlimited while Logo.dev keys work).
	 * true  → enforce LOGO_DEV_*_CAP / PER_IP_* limits.
	 * Default false so local/test can exercise search freely until you flip it on.
	 */
	private get rateLimitsEnabled(): boolean {
		return envFlagTrue('LOGO_DEV_RATE_LIMITS_ENABLED', false);
	}

	private rollMonth(): void {
		const key = monthKey();
		if (key !== this.currentMonth) {
			this.currentMonth = key;
			this.searchesUsed = 0;
			this.mirrorsUsed = 0;
			this.byIp.clear();
		}
	}

	private ipBucket(ip: string): IpBucket {
		const now = new Date();
		const hk = hourKey(now);
		const dk = dayKey(now);
		let bucket = this.byIp.get(ip);
		if (!bucket) {
			bucket = {
				hourKey: hk,
				hourCount: 0,
				dayKey: dk,
				dayCount: 0,
				mirrorDayKey: dk,
				mirrorDayCount: 0,
			};
			this.byIp.set(ip, bucket);
			return bucket;
		}
		if (bucket.hourKey !== hk) {
			bucket.hourKey = hk;
			bucket.hourCount = 0;
		}
		if (bucket.dayKey !== dk) {
			bucket.dayKey = dk;
			bucket.dayCount = 0;
		}
		if (bucket.mirrorDayKey !== dk) {
			bucket.mirrorDayKey = dk;
			bucket.mirrorDayCount = 0;
		}
		return bucket;
	}

	snapshot(): { monthKey: string; searchesUsed: number; mirrorsUsed: number } {
		this.rollMonth();
		return {
			monthKey: this.currentMonth,
			searchesUsed: this.searchesUsed,
			mirrorsUsed: this.mirrorsUsed,
		};
	}

	canSearch(ip: string): UsageDecision {
		this.rollMonth();
		const base = {
			monthKey: this.currentMonth,
			searchesUsed: this.searchesUsed,
			mirrorsUsed: this.mirrorsUsed,
		};
		if (!this.searchEnabled) {
			return { allowed: false, reason: 'disabled', message: FALLBACK_MESSAGE, ...base };
		}
		// Feature flag off: no rate limits.
		if (!this.rateLimitsEnabled) {
			return { allowed: true, ...base };
		}
		if (this.searchesUsed >= this.monthlySearchCap) {
			return {
				allowed: false,
				reason: 'monthly_search',
				message: FALLBACK_MESSAGE,
				...base,
			};
		}
		const bucket = this.ipBucket(ip || 'unknown');
		if (bucket.hourCount >= this.perIpHour) {
			return {
				allowed: false,
				reason: 'ip_hour',
				message: FALLBACK_MESSAGE,
				...base,
			};
		}
		if (bucket.dayCount >= this.perIpDay) {
			return {
				allowed: false,
				reason: 'ip_day',
				message: FALLBACK_MESSAGE,
				...base,
			};
		}
		return { allowed: true, ...base };
	}

	recordSearch(ip: string): void {
		if (!this.rateLimitsEnabled) return;
		this.rollMonth();
		this.searchesUsed += 1;
		const bucket = this.ipBucket(ip || 'unknown');
		bucket.hourCount += 1;
		bucket.dayCount += 1;
	}

	canMirror(ip: string): UsageDecision {
		this.rollMonth();
		const base = {
			monthKey: this.currentMonth,
			searchesUsed: this.searchesUsed,
			mirrorsUsed: this.mirrorsUsed,
		};
		if (!this.searchEnabled) {
			return { allowed: false, reason: 'disabled', message: FALLBACK_MESSAGE, ...base };
		}
		if (!this.rateLimitsEnabled) {
			return { allowed: true, ...base };
		}
		if (this.mirrorsUsed >= this.monthlyMirrorCap) {
			return {
				allowed: false,
				reason: 'monthly_mirror',
				message: FALLBACK_MESSAGE,
				...base,
			};
		}
		const bucket = this.ipBucket(ip || 'unknown');
		if (bucket.mirrorDayCount >= this.perIpMirrorDay) {
			return {
				allowed: false,
				reason: 'ip_mirror_day',
				message: FALLBACK_MESSAGE,
				...base,
			};
		}
		return { allowed: true, ...base };
	}

	recordMirror(ip: string): void {
		if (!this.rateLimitsEnabled) return;
		this.rollMonth();
		this.mirrorsUsed += 1;
		const bucket = this.ipBucket(ip || 'unknown');
		bucket.mirrorDayCount += 1;
	}

	/** Test helper */
	resetForTests(): void {
		this.currentMonth = monthKey();
		this.searchesUsed = 0;
		this.mirrorsUsed = 0;
		this.byIp.clear();
	}
}

export const logoDevUsageTracker = new LogoDevUsageTracker();
