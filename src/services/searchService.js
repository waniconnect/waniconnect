import api from './api';

function normalizeParams(params = {}) {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (Array.isArray(v)) {
      if (v.length === 0) return;
      out[k] = v.join(',');
      return;
    }
    out[k] = v;
  });
  return out;
}

export async function searchProfiles(params = {}) {
  const res = await api.get('/search', { params: normalizeParams(params) });
  return res.data;
}

export async function getRecommendedMatches(params = {}) {
  const res = await api.get('/search/matches', { params: normalizeParams(params) });
  return res.data;
}
