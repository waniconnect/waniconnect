import api from './api';

/**
 * City autocomplete against PostgreSQL GeoNames catalog (Nest /locations/*).
 */

export async function searchLocationCities(query, { signal, limit = 20, countryIso, popularOnly = false } = {}) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  const { data } = await api.get('/locations/cities', {
    params: {
      q,
      limit,
      ...(countryIso ? { countryIso } : {}),
      ...(popularOnly ? { popularOnly: 'true' } : {}),
    },
    signal,
  });
  return Array.isArray(data?.results) ? data.results : [];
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
