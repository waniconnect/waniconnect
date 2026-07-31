import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type LocationCityResult = {
	id: string;
	city: string;
	district: string;
	state: string;
	country: string;
	countryIso: string;
	latitude: number;
	longitude: number;
	population: number;
	label: string;
	isIndia: boolean;
};

@Injectable()
export class LocationsService {
	private readonly logger = new Logger(LocationsService.name);

	constructor(private readonly prisma: PrismaService) {}

	private normalizeQuery(text: string): string {
		return String(text || '')
			.normalize('NFKC')
			.replace(/[()[\]{}]/g, ' ')
			.replace(/[./]/g, ' ')
			.replace(/\s+/g, ' ')
			.trim()
			.toLowerCase();
	}

	private toResult(row: {
		id: string;
		name: string;
		district: string | null;
		latitude: number;
		longitude: number;
		population: number;
		state: { name: string } | null;
		country: { name: string; isoCode: string };
	}): LocationCityResult {
		const state = row.state?.name || '';
		const country = row.country?.name || '';
		const district = row.district || '';
		const label = [row.name, state, country].filter(Boolean).join(', ');
		return {
			id: row.id,
			city: row.name,
			district,
			state,
			country,
			countryIso: row.country?.isoCode || '',
			latitude: row.latitude,
			longitude: row.longitude,
			population: row.population,
			label,
			isIndia: row.country?.isoCode === 'IN',
		};
	}

	async searchCities(
		query: string,
		opts: { limit?: number; countryIso?: string; popularOnly?: boolean } = {},
	): Promise<LocationCityResult[]> {
		const q = this.normalizeQuery(query);
		if (q.length < 2) return [];

		const limit = Math.min(Math.max(opts.limit ?? 20, 1), 50);
		const countryIso = String(opts.countryIso || '')
			.trim()
			.toUpperCase()
			.slice(0, 2);

		const popularFilter = opts.popularOnly
			? {
					OR: [
						{ population: { gte: 50_000 } },
						{
							featureCode: {
								in: ['PPLA', 'PPLA2', 'PPLA3', 'PPLA4', 'PPLC'],
							},
						},
					],
				}
			: {};

		const countryFilter = countryIso
			? { country: { isoCode: countryIso } }
			: {};

		const baseWhere = {
			...countryFilter,
			...popularFilter,
		};

		const include = {
			state: { select: { name: true } },
			country: { select: { name: true, isoCode: true } },
		} as const;

		const [exact, prefix, contains] = await Promise.all([
			this.prisma.geoCity.findMany({
				where: { searchName: q, ...baseWhere },
				include,
				orderBy: [{ population: 'desc' }, { name: 'asc' }],
				take: limit,
			}),
			this.prisma.geoCity.findMany({
				where: {
					searchName: { startsWith: q },
					NOT: { searchName: q },
					...baseWhere,
				},
				include,
				orderBy: [{ population: 'desc' }, { name: 'asc' }],
				take: limit,
			}),
			this.prisma.geoCity.findMany({
				where: {
					searchName: { contains: q },
					NOT: [
						{ searchName: q },
						{ searchName: { startsWith: q } },
					],
					...baseWhere,
				},
				include,
				orderBy: [{ population: 'desc' }, { name: 'asc' }],
				take: limit,
			}),
		]);

		const seen = new Set<string>();
		const merged: LocationCityResult[] = [];

		const pushRanked = (rows: typeof exact) => {
			const india = rows.filter((r) => r.country.isoCode === 'IN');
			const rest = rows.filter((r) => r.country.isoCode !== 'IN');
			for (const row of [...india, ...rest]) {
				if (seen.has(row.id)) continue;
				seen.add(row.id);
				merged.push(this.toResult(row));
				if (merged.length >= limit) return true;
			}
			return false;
		};

		if (pushRanked(exact)) return merged;
		if (pushRanked(prefix)) return merged;
		pushRanked(contains);
		return merged;
	}

	async listCountries(): Promise<Array<{ name: string; isoCode: string }>> {
		const rows = await this.prisma.geoCountry.findMany({
			select: { name: true, isoCode: true },
			orderBy: { name: 'asc' },
		});
		return rows;
	}

	async indiaCityNames(limit = 8000): Promise<string[]> {
		const take = Math.min(Math.max(limit, 100), 20000);
		const rows = await this.prisma.geoCity.findMany({
			where: { country: { isoCode: 'IN' }, population: { gte: 5000 } },
			select: { name: true },
			distinct: ['name'],
			orderBy: [{ population: 'desc' }, { name: 'asc' }],
			take,
		});
		return rows.map((r) => r.name);
	}

	/**
	 * Resolve free-text (biodata OCR) to a canonical city row.
	 */
	async resolveText(rawText: string): Promise<{
		confidence: 'high' | 'low' | 'none';
		match: LocationCityResult | null;
		candidates: LocationCityResult[];
	}> {
		const text = String(rawText || '').trim();
		if (text.length < 2) {
			return { confidence: 'none', match: null, candidates: [] };
		}

		const parts = text.split(',').map((p) => p.trim()).filter(Boolean);
		const cityHint = parts[0] || text;
		const stateHint = this.normalizeQuery(parts[1] || '');
		const countryHint = this.normalizeQuery(parts[2] || '');

		let candidates = await this.searchCities(cityHint, { limit: 30 });

		if (candidates.length > 1 && stateHint) {
			const byState = candidates.filter((c) => {
				const s = c.state.toLowerCase();
				return s === stateHint || s.includes(stateHint) || stateHint.includes(s);
			});
			if (byState.length) candidates = byState;
		}

		if (candidates.length > 1 && countryHint) {
			const byCountry = candidates.filter((c) => {
				const co = c.country.toLowerCase();
				return co === countryHint || co.includes(countryHint) || countryHint.includes(co);
			});
			if (byCountry.length) candidates = byCountry;
		}

		if (candidates.length > 1) {
			const india = candidates.filter((c) => c.isIndia);
			if (india.length === 1) candidates = india;
			else if (india.length > 1) candidates = india;
		}

		if (candidates.length === 1) {
			return { confidence: 'high', match: candidates[0], candidates };
		}
		if (candidates.length > 1) {
			return {
				confidence: 'low',
				match: null,
				candidates: candidates.slice(0, 8),
			};
		}
		return { confidence: 'none', match: null, candidates: [] };
	}

	async catalogReady(): Promise<{ ready: boolean; cities: number }> {
		try {
			const cities = await this.prisma.geoCity.count();
			return { ready: cities > 0, cities };
		} catch (err) {
			this.logger.warn(`catalogReady failed: ${(err as Error)?.message || err}`);
			return { ready: false, cities: 0 };
		}
	}
}
