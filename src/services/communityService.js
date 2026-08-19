import api from './api';

export async function getCommunityAnalytics(params = {}) {
  const res = await api.get('/community/analytics', { params });
  return res.data;
}

export async function getCommunityCrmFeatures() {
  const res = await api.get('/community/crm-features');
  return res.data;
}

export async function createManualReferral(data) {
  const res = await api.post('/community/referrals/manual', data);
  return res.data;
}

export async function getCommunityDashboard() {
  const res = await api.get('/community/dashboard');
  return res.data;
}

export async function getCommunityReferrals(params = {}) {
  const res = await api.get('/community/referrals', { params });
  return res.data;
}

export async function getReferralProfile(profileId) {
  const res = await api.get(`/community/referrals/${profileId}`);
  return res.data;
}

export async function getReferralLink() {
  const res = await api.get('/community/link');
  return res.data;
}

export async function getNetworkPeers() {
  const res = await api.get('/community/network/peers');
  return res.data;
}

export async function addReferralNote(profileId, body) {
  const res = await api.post(`/community/referrals/${profileId}/notes`, { body });
  return res.data;
}

export async function updateReferralCrmStatus(profileId, crmStatus) {
  const res = await api.patch(`/community/referrals/${profileId}/crm-status`, { crmStatus });
  return res.data;
}

export async function updateBulkReferralCrmStatus(userIds, crmStatus) {
  const res = await api.post('/community/referrals/crm-status/bulk', { userIds, crmStatus });
  return res.data;
}

export async function getCommunityTeam() {
  const res = await api.get('/community/team');
  return res.data;
}

export async function addCommunityTeamMember(data) {
  const res = await api.post('/community/team', data);
  return res.data;
}

export async function removeCommunityTeamMember(memberId) {
  const res = await api.delete(`/community/team/${memberId}`);
  return res.data;
}

export async function requestAdopt(profileId) {
  const res = await api.post(`/community/adopt/${profileId}`);
  return res.data;
}

export async function getPendingAdoptRequests() {
  const res = await api.get('/community/adopt/pending');
  return res.data;
}

export async function respondToAdopt(requestId, approve) {
  const res = await api.patch(`/community/adopt/${requestId}/respond`, { approve });
  return res.data;
}

export async function listIntros() {
  const res = await api.get('/community/intros');
  return res.data;
}

export async function createIntro(data) {
  const res = await api.post('/community/intros', data);
  return res.data;
}

export async function getPendingIntros() {
  const res = await api.get('/community/intros/pending');
  return res.data;
}

export async function respondToIntro(introId, approve) {
  const res = await api.patch(`/community/intros/${introId}/respond`, { approve });
  return res.data;
}

export async function listSuggestedMatches(params = {}) {
  const res = await api.get('/community/match/suggested', { params });
  return res.data;
}

export async function getProfileShareLink(profileId) {
  const res = await api.get(`/community/share/profile/${profileId}`);
  return res.data;
}

export async function getCommunityProfileSettings() {
  const res = await api.get('/community/community-profile');
  return res.data;
}

export async function updateCommunityProfileSettings(data) {
  const res = await api.patch('/community/community-profile', data);
  return res.data;
}

export async function listReadyToMatch(params = {}) {
  const res = await api.get('/community/match/ready', { params });
  return res.data;
}

export async function compareProfiles(profileAId, profileBId) {
  const res = await api.get('/community/match/compare', {
    params: { profileAId, profileBId },
  });
  return res.data;
}

export async function getCommunityPipeline() {
  const res = await api.get('/community/pipeline');
  return res.data;
}

export async function assignCommunityReferral(data) {
  const res = await api.post('/community/pipeline/assign', data);
  return res.data;
}

export async function getCommunityAuditLogs(params = {}) {
  const res = await api.get('/community/audit-logs', { params });
  return res.data;
}

export async function escalateCommunityReferral(profileId, payload = {}) {
  const res = await api.post(`/community/referrals/${profileId}/escalate`, payload);
  return res.data;
}

export async function requestEditPermission(profileId) {
  const res = await api.post(`/community/edit-permission/${profileId}`);
  return res.data;
}

export async function getPendingEditPermissions() {
  const res = await api.get('/community/edit-permissions/pending');
  return res.data;
}

export async function respondToEditPermission(permissionId, approve) {
  const res = await api.patch(`/community/edit-permission/${permissionId}/respond`, { approve });
  return res.data;
}

export async function validateReferralSlug(slug) {
  const res = await api.get(`/community/join/${slug}`);
  return res.data;
}

export async function referralSignup(slug, data) {
  const res = await api.post(`/community/join/${slug}/signup`, data);
  return res.data;
}

export async function communityManagerLogin(data) {
  const res = await api.post('/auth/community/login', data);
  return res.data;
}
