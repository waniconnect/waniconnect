import {
  listIndiaCityNames,
  resolveLocationTextApi,
  searchLocationCities,
} from '../../services/locationsService';

export function normalizeLocationQuery(text) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[./]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Ranked city suggestions from PostgreSQL (GeoNames import).
 * @returns {Promise<Array>}
 */
export async function searchCities(query, { limit = 20, countryIso, popularOnly = false, signal } = {}) {
  return searchLocationCities(query, { limit, countryIso, popularOnly, signal });
}

/**
 * Resolve free-text place names (biodata OCR) via Nest /locations/resolve.
 */
export async function resolveLocationText(rawText, { signal } = {}) {
  return resolveLocationTextApi(rawText, { signal });
}

/** Unique India city names (high-population subset) for filter search-add. */
export async function getIndiaCityNames({ signal, limit } = {}) {
  return listIndiaCityNames({ signal, limit });
}
