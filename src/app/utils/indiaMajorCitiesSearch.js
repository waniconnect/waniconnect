/**
 * Client-side city search when /locations API returns empty (catalog not imported).
 * Keep in sync with backend/src/locations/india-major-cities.data.ts
 */
import { INDIA_MAJOR_CITIES_FALLBACK } from './indiaMajorCitiesFallback.js';

function normalize(text) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[./]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function searchLocalMajorCities(query, { limit = 20, countryIso = '' } = {}) {
  const q = normalize(query);
  if (q.length < 2) return [];
  const iso = String(countryIso || '').trim().toUpperCase().slice(0, 2);
  const take = Math.min(Math.max(limit, 1), 50);
  const rows = Array.isArray(INDIA_MAJOR_CITIES_FALLBACK) ? INDIA_MAJOR_CITIES_FALLBACK : [];

  const scored = rows
    .filter((row) => !iso || row.countryIso === iso)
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
    .filter(Boolean);

  scored.sort((a, b) => b.score - a.score);

  const seen = new Set();
  const out = [];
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
    if (out.length >= take) break;
  }
  return out;
}
