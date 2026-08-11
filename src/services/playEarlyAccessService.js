import api from './api';

/** Public waitlist for Google Play closed testing / early access. */
export async function requestPlayEarlyAccess(email, source = 'welcome_hero') {
  const res = await api.post('/play-early-access', { email, source });
  return res.data;
}
