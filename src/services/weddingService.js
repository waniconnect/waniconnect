import api from './api';

export async function getWeddingPlan() {
  const res = await api.get('/wedding/plan');
  return res.data;
}

export async function startWeddingPlan(data) {
  const res = await api.post('/wedding/plan', data);
  return res.data;
}

export async function updateWeddingPlan(data) {
  const res = await api.patch('/wedding/plan', data);
  return res.data;
}

export async function updateWeddingProgram(key, data) {
  const res = await api.patch(`/wedding/programs/${key}`, data);
  return res.data;
}

export async function toggleWeddingItem(id, done) {
  const res = await api.patch(`/wedding/items/${id}`, { done });
  return res.data;
}

export async function updateWeddingItem(id, data) {
  const res = await api.patch(`/wedding/items/${id}`, data);
  return res.data;
}

export async function addWeddingItem(data) {
  const res = await api.post('/wedding/items', data);
  return res.data;
}

export async function deleteWeddingItem(id) {
  const res = await api.delete(`/wedding/items/${id}`);
  return res.data;
}

export async function addWeddingGuest(data) {
  const res = await api.post('/wedding/guests', data);
  return res.data;
}

export async function toggleWeddingGuest(id) {
  const res = await api.patch(`/wedding/guests/${id}`);
  return res.data;
}

export async function addWeddingBudget(data) {
  const res = await api.post('/wedding/budget', data);
  return res.data;
}
