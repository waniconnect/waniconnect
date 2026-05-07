import api from './api';

export async function getKundaliMatchForProfile(profileId) {
  const res = await api.get(`/kundali/match/profile/${profileId}`);
  return res.data;
}
