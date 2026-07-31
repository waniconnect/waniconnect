import api from './api';

/**
 * Company search via Nest proxy (Logo.dev secret stays on the server / .env).
 * When limited is true, fall back to free-text company input.
 * @returns {{ results: Array<{ name: string, domain: string, logoUrl: string }>, limited: boolean, message: string|null }}
 */
export async function searchCompanies(query, { signal, limit = 6 } = {}) {
  const q = String(query || '').trim();
  if (q.length < 3) {
    return { results: [], limited: false, message: null };
  }
  const { data } = await api.get('/companies/search', {
    params: { q, limit },
    signal,
  });
  return {
    results: Array.isArray(data?.results) ? data.results : [],
    limited: Boolean(data?.limited),
    message: data?.message || null,
  };
}

/**
 * Mirror a Logo.dev logo into our S3 once (deduped by domain).
 * Returns hosted logoUrl or '' when limited / unavailable.
 */
export async function mirrorCompanyLogo({ domain, name = '', logoUrl = '' } = {}) {
  const d = String(domain || '').trim();
  if (!d) return { domain: '', logoUrl: '', limited: true };
  const { data } = await api.post('/companies/mirror', {
    domain: d,
    name: String(name || '').trim() || undefined,
    logoUrl: String(logoUrl || '').trim() || undefined,
  });
  return {
    domain: data?.domain || d,
    logoUrl: data?.logoUrl || '',
    cached: Boolean(data?.cached),
    limited: Boolean(data?.limited),
  };
}
