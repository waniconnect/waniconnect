import api from './api';

export async function listFilterPresets() {
  const res = await api.get('/search/filter-presets');
  return res.data;
}

export async function createFilterPreset(name, filters) {
  const res = await api.post('/search/filter-presets', { name, filters });
  return res.data;
}

export async function renameFilterPreset(id, name) {
  const res = await api.patch(`/search/filter-presets/${id}`, { name });
  return res.data;
}

export async function deleteFilterPreset(id) {
  const res = await api.delete(`/search/filter-presets/${id}`);
  return res.data;
}
