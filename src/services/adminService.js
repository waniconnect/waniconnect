import api from './api';

export async function listAdminUsers() {
  const res = await api.get('/admin/users');
  return res.data;
}

export async function banAdminUser(userId) {
  const res = await api.patch(`/admin/users/${userId}/ban`);
  return res.data;
}

export async function unbanAdminUser(userId) {
  const res = await api.patch(`/admin/users/${userId}/unban`);
  return res.data;
}

export async function flagAdminUser(userId) {
  const res = await api.patch(`/admin/users/${userId}/flag`);
  return res.data;
}

export async function unflagAdminUser(userId) {
  const res = await api.patch(`/admin/users/${userId}/unflag`);
  return res.data;
}

export async function deleteAdminUser(userId) {
  const res = await api.delete(`/admin/users/${userId}`);
  return res.data;
}

export async function deleteAdminProfile(profileId) {
  const res = await api.delete(`/admin/profiles/${profileId}`);
  return res.data;
}

export async function getAdminAuditLogs() {
  const res = await api.get('/admin/audit-logs');
  return res.data;
}

export async function getAdminFlaggedMessages() {
  const res = await api.get('/admin/chat/flagged-messages');
  return res.data;
}

export async function getAdminProfileReports() {
  const res = await api.get('/admin/profile-reports');
  return res.data;
}

export async function resolveAdminProfileReport(reportId) {
  const res = await api.patch(`/admin/profile-reports/${reportId}/resolve`);
  return res.data;
}

export async function reviewAdminFlaggedMessage(messageId) {
  const res = await api.patch(`/admin/chat/messages/${messageId}/review`);
  return res.data;
}

export async function hideAdminFlaggedMessage(messageId) {
  const res = await api.patch(`/admin/chat/messages/${messageId}/hide`);
  return res.data;
}

// ──── Community managers & networks ────

export async function listCommunityManagers() {
  const res = await api.get('/admin/community-managers');
  return res.data;
}

export async function createCommunityManager(data) {
  const res = await api.post('/admin/community-managers', data);
  return res.data;
}

export async function updateCommunityManager(id, data) {
  const res = await api.patch(`/admin/community-managers/${id}`, data);
  return res.data;
}

export async function deactivateCommunityManager(id) {
  const res = await api.delete(`/admin/community-managers/${id}`);
  return res.data;
}

export async function listCommunityNetworks() {
  const res = await api.get('/admin/community-networks');
  return res.data;
}

export async function createCommunityNetwork(data) {
  const res = await api.post('/admin/community-networks', data);
  return res.data;
}

export async function updateCommunityNetwork(id, data) {
  const res = await api.patch(`/admin/community-networks/${id}`, data);
  return res.data;
}

export async function addCommunityNetworkMember(networkId, communityManagerId) {
  const res = await api.post(`/admin/community-networks/${networkId}/members`, {
    communityManagerId,
  });
  return res.data;
}

export async function removeCommunityNetworkMember(networkId, communityManagerId) {
  const res = await api.delete(
    `/admin/community-networks/${networkId}/members/${communityManagerId}`,
  );
  return res.data;
}

export async function listAllCommunityReferrals(params = {}) {
  const res = await api.get('/admin/community-referrals', { params });
  return res.data;
}

export async function getCommunityCrmMetrics() {
  const res = await api.get('/admin/community-crm-metrics');
  return res.data;
}

