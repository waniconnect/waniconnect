import api from './api';

export async function getProfileInteractionStatus(profileId) {
  const res = await api.get(`/interactions/profile/${profileId}`);
  return res.data;
}

export async function setProfileInteraction(profileId, type, active) {
  const res = await api.patch(`/interactions/profile/${profileId}`, { type, active });
  return res.data;
}

export async function getPendingInterests() {
  const res = await api.get('/interactions/pending');
  return res.data;
}

export async function getMyMatches() {
  const res = await api.get('/interactions/matches');
  return res.data;
}
