import api from './api';

export async function toggleBlock(profileId) {
  const res = await api.post(`/blocks/profile/${profileId}/toggle`);
  return res.data;
}

export async function getBlockStatus(profileId) {
  const res = await api.get(`/blocks/profile/${profileId}/status`);
  return res.data;
}
