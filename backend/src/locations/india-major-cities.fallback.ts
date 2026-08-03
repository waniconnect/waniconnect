import { INDIA_MAJOR_CITIES_FALLBACK } from './india-major-cities.data';

export type FallbackCityResult = {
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

function normalize(text: string): string {
	return String(text || '')
		.normalize('NFKC')
		.replace(/[()[\]{}]/g, ' ')
		.replace(/[./]/g, ' ')
		.replace(/\s+/g, ' ')
		.trim()
		.toLowerCase();
}

export function searchFallbackCities(
	query: string,
	opts: { limit?: number; countryIso?: string } = {},
): FallbackCityResult[] {
	const q = normalize(query);
	if (q.length < 2 || !INDIA_MAJOR_CITIES_FALLBACK.length) return [];

	const limit = Math.min(Math.max(opts.limit ?? 20, 1), 50);
	const countryIso = String(opts.countryIso || '')
		.trim()
		.toUpperCase()
		.slice(0, 2);

	const scored = INDIA_MAJOR_CITIES_FALLBACK
		.filter((row) => !countryIso || row.countryIso === countryIso)
		.map((row) => {
			const name = normalize(row.city);
			const state = normalize(row.state);
			let score = 0;
			if (name === q) score = 300 + (row.population || 0) / 1e6;
			else if (name.startsWith(q)) score = 200 + (row.population || 0) / 1e6;
			else if (name.includes(q) || state.startsWith(q)) score = 100 + (row.population || 0) / 1e6;
			else return null;
			return { row, score };
		})
		.filter(Boolean) as Array<{ row: (typeof INDIA_MAJOR_CITIES_FALLBACK)[0]; score: number }>;

	scored.sort((a, b) => b.score - a.score);

	const seen = new Set<string>();
	const out: FallbackCityResult[] = [];
	for (const { row } of scored) {
		const key = `${row.city}|${row.state}|${row.countryIso}`.toLowerCase();
		if (seen.has(key)) continue;
		seen.add(key);
		out.push({
			id: `fallback:${key}`,
			city: row.city,
			district: '',
			state: row.state,
			country: row.country,
			countryIso: row.countryIso,
			latitude: row.latitude,
			longitude: row.longitude,
			population: row.population || 0,
			label: [row.city, row.state, row.country].filter(Boolean).join(', '),
			isIndia: row.countryIso === 'IN',
		});
		if (out.length >= limit) break;
	}
	return out;
}

export function fallbackCatalogSize(): number {
	return INDIA_MAJOR_CITIES_FALLBACK.length;
}
