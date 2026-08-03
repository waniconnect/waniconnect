import api from './api';
import { searchLocalMajorCities } from '../app/utils/indiaMajorCitiesSearch';

/**
 * City autocomplete against PostgreSQL GeoNames catalog (Nest /locations/*).
 * Falls back to a bundled major-city list when the catalog is empty or the API errors.
 */

export async function searchLocationCities(query, { signal, limit = 20, countryIso, popularOnly = false } = {}) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  try {
    const { data } = await api.get('/locations/cities', {
      params: {
        q,
        limit,
        ...(countryIso ? { countryIso } : {}),
        ...(popularOnly ? { popularOnly: 'true' } : {}),
      },
      signal,
    });
    const results = Array.isArray(data?.results) ? data.results : [];
    if (results.length > 0) return results;
    return searchLocalMajorCities(q, { limit, countryIso });
  } catch (err) {
    if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || signal?.aborted) {
      throw err;
    }
    return searchLocalMajorCities(q, { limit, countryIso });
  }
}

export async function listLocationCountries({ signal } = {}) {
  const { data } = await api.get('/locations/countries', { signal });
  return Array.isArray(data?.results) ? data.results : [];
}

export async function listIndiaCityNames({ signal, limit = 8000 } = {}) {
  const { data } = await api.get('/locations/india-cities', {
    params: { limit },
    signal,
  });
  return Array.isArray(data?.results) ? data.results : [];
}

export async function resolveLocationTextApi(text, { signal } = {}) {
  const { data } = await api.post('/locations/resolve', { text: String(text || '') }, { signal });
  return data || { confidence: 'none', match: null, candidates: [] };
}
