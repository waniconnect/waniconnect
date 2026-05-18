import api from './api';

export async function reportProfile(profileId, reason, reporterEmail) {
  const res = await api.post(`/reports/profile/${profileId}`, { reason, reporterEmail });
  return res.data;
}
