import api from './api';

export function normalizeUsernameInput(raw) {
  return String(raw || '').trim().replace(/^@+/, '').toLowerCase();
}

/** Client format check for Save — uniqueness is only confirmed by the API. */
export function getUsernameFormatError(normalized) {
  if (normalized.length < 5 || normalized.length > 20) return 'format';
  if (!/^[a-z][a-z0-9._]*$/.test(normalized)) return 'format';
  if (normalized.endsWith('.') || normalized.endsWith('_')) return 'format';
  if (normalized.includes('..') || normalized.includes('__')) return 'format';
  return null;
}

export async function getMyUsername() {
  const res = await api.get('/username/me');
  return res.data;
}

export async function setMyUsername(username) {
  const res = await api.patch('/username/me', { username });
  return res.data;
}

export async function setUsernameSearchable(usernameSearchable) {
  const res = await api.patch('/username/me/searchable', { usernameSearchable });
  return res.data;
}

export async function lookupUsername(username) {
  const res = await api.post('/username/lookup', { username });
  return res.data;
}
