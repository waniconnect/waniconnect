import { Injectable, Logger } from '@nestjs/common';
import {
	S3Client,
	PutObjectCommand,
	HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { logoDevUsageTracker } from './logo-dev-usage';

export type CompanySearchResult = {
	name: string;
	domain: string;
	/** Preview URL for autocomplete (img.logo.dev). Persist S3 URL after mirror. */
	logoUrl: string;
};

export type CompanySearchResponse = {
	results: CompanySearchResult[];
	limited: boolean;
	message: string | null;
};

export type CompanyMirrorResult = {
	domain: string;
	logoUrl: string;
	cached: boolean;
};

@Injectable()
export class CompaniesService {
	private readonly logger = new Logger(CompaniesService.name);
	private readonly s3: S3Client;
	private readonly bucket: string;
	private readonly publicBaseUrl: string;

	constructor() {
		this.s3 = new S3Client({
			region: process.env.AWS_REGION ?? 'ap-south-1',
			requestChecksumCalculation: 'WHEN_REQUIRED',
			responseChecksumValidation: 'WHEN_REQUIRED',
		});
		this.bucket = process.env.S3_BUCKET_NAME ?? '';
		this.publicBaseUrl = (process.env.S3_PUBLIC_BASE_URL ?? '').replace(/\/$/, '');
	}

	private get secretKey(): string {
		return process.env.LOGO_DEV_SECRET_KEY?.trim() || '';
	}

	private get publishableKey(): string {
		return process.env.LOGO_DEV_PUBLISHABLE_KEY?.trim() || '';
	}

	/**
	 * Proxy Logo.dev brand search. Includes img.logo.dev preview URLs for the dropdown.
	 * After the user picks a company, POST /companies/mirror copies the logo to S3 for profile views.
	 */
	async search(query: string, limit = 6, clientIp = 'unknown'): Promise<CompanySearchResponse> {
		const q = String(query || '').trim();
		if (q.length < 3) {
			return { results: [], limited: false, message: null };
		}

		const gate = logoDevUsageTracker.canSearch(clientIp);
		if (!gate.allowed) {
			this.logger.warn(`Company search limited (${gate.reason}) ip=${clientIp}`);
			return {
				results: [],
				limited: true,
				message: gate.message || 'Company search temporarily unavailable.',
			};
		}

		const secret = this.secretKey;
		if (!secret) {
			this.logger.warn('LOGO_DEV_SECRET_KEY is unset — company search returns no results.');
			return { results: [], limited: true, message: 'Company search is not configured.' };
		}

		const url = new URL('https://api.logo.dev/search');
		url.searchParams.set('q', q);
		// Live API accepts strategy=suggest | match (typeahead currently 400s).
		url.searchParams.set('strategy', 'suggest');

		let upstream: Response;
		try {
			upstream = await fetch(url.toString(), {
				method: 'GET',
				headers: {
					Authorization: `Bearer ${secret}`,
					Accept: 'application/json',
				},
			});
		} catch (err) {
			this.logger.warn(`Logo.dev search network error: ${(err as Error)?.message || err}`);
			return { results: [], limited: false, message: null };
		}

		logoDevUsageTracker.recordSearch(clientIp);

		if (!upstream.ok) {
			this.logger.warn(`Logo.dev search HTTP ${upstream.status}`);
			if (upstream.status === 429) {
				return {
					results: [],
					limited: true,
					message: 'Company search temporarily unavailable. Please type the company name.',
				};
			}
			return { results: [], limited: false, message: null };
		}

		let raw: unknown;
		try {
			raw = await upstream.json();
		} catch {
			return { results: [], limited: false, message: null };
		}

		const list = Array.isArray(raw) ? raw : [];
		const results = list
			.slice(0, Math.max(1, Math.min(limit, 10)))
			.map((row) => this.normalizeSearchRow(row))
			.filter((row): row is CompanySearchResult => Boolean(row));

		return { results, limited: false, message: null };
	}

	/**
	 * Resolve a logo URL safe for profile persistence and public profile views.
	 * Returns existing hosted (non-logo.dev) URLs as-is; otherwise prefers S3 cache,
	 * optionally mirroring from Logo.dev once.
	 */
	async resolvePersistedLogoUrl(
		domainRaw: string,
		currentLogoUrl = '',
		clientIp = 'unknown',
		options?: { allowMirror?: boolean },
	): Promise<string> {
		const current = String(currentLogoUrl || '').trim();
		if (current && !/logo\.dev/i.test(current)) {
			return current;
		}

		const domain = this.sanitizeDomain(domainRaw);
		if (!domain) {
			return '';
		}

		const existing = await this.findExistingLogoUrl(domain);
		if (existing) {
			return existing;
		}

		if (options?.allowMirror === false) {
			return '';
		}

		const mirrored = await this.mirrorLogo(domain, clientIp, current);
		return mirrored?.logoUrl || '';
	}

	/**
	 * Fetch logo once from Logo.dev (or reuse S3 object) and store under company-logos/{domain}.
	 * Profile views must use the returned S3 URL only.
	 */
	async mirrorLogo(
		domainRaw: string,
		clientIp = 'unknown',
		preferredLogoUrl = '',
	): Promise<CompanyMirrorResult | null> {
		const domain = this.sanitizeDomain(domainRaw);
		if (!domain) return null;

		if (!this.publicBaseUrl || !this.bucket) {
			this.logger.warn('S3 not configured — cannot mirror company logo.');
			return null;
		}

		const existingUrl = await this.findExistingLogoUrl(domain);
		if (existingUrl) {
			return { domain, logoUrl: existingUrl, cached: true };
		}

		const gate = logoDevUsageTracker.canMirror(clientIp);
		if (!gate.allowed) {
			this.logger.warn(`Company logo mirror limited (${gate.reason}) ip=${clientIp}`);
			return null;
		}

		const fetchUrl = this.buildLogoFetchUrl(domain, preferredLogoUrl);
		if (!fetchUrl) return null;

		let buffer: Buffer;
		let contentType = 'image/webp';
		try {
			const res = await fetch(fetchUrl, { method: 'GET', headers: { Accept: 'image/*' } });
			if (!res.ok) {
				this.logger.warn(`Logo fetch HTTP ${res.status} for ${domain}`);
				return null;
			}
			const ct = res.headers.get('content-type') || '';
			if (ct.includes('png')) contentType = 'image/png';
			else if (ct.includes('jpeg') || ct.includes('jpg')) contentType = 'image/jpeg';
			else if (ct.includes('svg')) contentType = 'image/svg+xml';
			else if (ct.includes('webp')) contentType = 'image/webp';
			const ab = await res.arrayBuffer();
			buffer = Buffer.from(ab);
			if (!buffer.length || buffer.length > 512 * 1024) {
				this.logger.warn(`Logo body invalid size for ${domain}: ${buffer.length}`);
				return null;
			}
		} catch (err) {
			this.logger.warn(`Logo fetch failed for ${domain}: ${(err as Error)?.message || err}`);
			return null;
		}

		logoDevUsageTracker.recordMirror(clientIp);

		const key = this.storageKey(domain);
		const ext = contentType.includes('png')
			? 'png'
			: contentType.includes('jpeg') || contentType.includes('jpg')
				? 'jpg'
				: contentType.includes('svg')
					? 'svg'
					: 'webp';
		const finalKey = key.replace(/\.webp$/i, `.${ext}`);
		const finalPublic = `${this.publicBaseUrl}/${finalKey}`;

		try {
			await this.s3.send(
				new PutObjectCommand({
					Bucket: this.bucket,
					Key: finalKey,
					Body: buffer,
					ContentType: contentType,
					CacheControl: 'public, max-age=31536000, immutable',
				}),
			);
		} catch (err) {
			this.logger.warn(`S3 PutObject failed for ${domain}: ${(err as Error)?.message || err}`);
			return null;
		}

		return { domain, logoUrl: finalPublic, cached: false };
	}

	private normalizeSearchRow(row: unknown): CompanySearchResult | null {
		if (!row || typeof row !== 'object') return null;
		const rec = row as Record<string, unknown>;
		const name = String(rec.name || '').trim();
		const domain = this.sanitizeDomain(String(rec.domain || ''));
		if (!name || !domain) return null;

		const pk = this.publishableKey;
		let logoUrl = String(rec.logo_url || rec.logoUrl || '').trim();
		if (!logoUrl && pk) {
			logoUrl = `https://img.logo.dev/${encodeURIComponent(domain)}?token=${pk}`;
		}
		logoUrl = this.withImageParams(logoUrl);

		return { name, domain, logoUrl };
	}

	sanitizeDomain(domain: string): string {
		return String(domain || '')
			.trim()
			.toLowerCase()
			.replace(/^https?:\/\//, '')
			.replace(/^www\./, '')
			.split('/')[0]
			.replace(/[^a-z0-9.-]/g, '')
			.slice(0, 180);
	}

	private storageKey(domain: string): string {
		// IAM for waniconnect-media-service only allows PutObject under profile-photos/*
		return `profile-photos/company-logos/${domain}.webp`;
	}

	private async findExistingLogoUrl(domain: string): Promise<string | null> {
		if (!this.bucket || !this.publicBaseUrl) return null;
		const prefixes = [
			`profile-photos/company-logos/${domain}`,
			// Legacy path (denied by current IAM — kept for HeadObject if policy is widened later)
			`company-logos/${domain}`,
		];
		for (const prefix of prefixes) {
			for (const ext of ['webp', 'png', 'jpg', 'svg']) {
				const key = `${prefix}.${ext}`;
				try {
					await this.s3.send(
						new HeadObjectCommand({
							Bucket: this.bucket,
							Key: key,
						}),
					);
					return `${this.publicBaseUrl}/${key}`;
				} catch {
					// try next
				}
			}
		}
		return null;
	}

	private buildLogoFetchUrl(domain: string, preferredLogoUrl: string): string {
		const preferred = String(preferredLogoUrl || '').trim();
		if (preferred.startsWith('https://img.logo.dev/') || preferred.startsWith('https://api.logo.dev/')) {
			return this.withImageParams(preferred);
		}
		const pk = this.publishableKey;
		if (!pk) {
			this.logger.warn('LOGO_DEV_PUBLISHABLE_KEY unset — cannot build logo CDN URL.');
			return '';
		}
		return this.withImageParams(
			`https://img.logo.dev/${encodeURIComponent(domain)}?token=${pk}`,
		);
	}

	private withImageParams(logoUrl: string): string {
		if (!logoUrl) return '';
		try {
			const u = new URL(logoUrl);
			const pk = this.publishableKey;
			if (pk && !u.searchParams.get('token')) {
				u.searchParams.set('token', pk);
			}
			if (!u.searchParams.get('format')) u.searchParams.set('format', 'webp');
			if (!u.searchParams.get('retina')) u.searchParams.set('retina', 'true');
			if (!u.searchParams.get('size')) u.searchParams.set('size', '128');
			return u.toString();
		} catch {
			return logoUrl;
		}
	}
}
