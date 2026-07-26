import api from './api';

/** Public Turnstile config (site key + enabled). Safe to call without auth. */
export async function getTurnstileConfig() {
  const res = await api.get('/auth/turnstile/config');
  return res.data;
}
