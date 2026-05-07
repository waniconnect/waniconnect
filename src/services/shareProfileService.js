import api from './api';

export async function createSharedProfileLink(profileId) {
  const res = await api.post(`/share-profile/link/${profileId}`);
  return res.data;
}

export async function getSharedProfile(slug, code) {
  const res = await api.get(`/share-profile/public/${slug}/${code}`);
  return res.data;
}
