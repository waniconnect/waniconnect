import api from './api';

export async function reportProfile(profileId, reason) {
  const res = await api.post(`/reports/profile/${profileId}`, { reason });
  return res.data;
}
