import api from './api';

function downloadCsvBlob(csvText, filename) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function fetchCsv(path, params = {}, filename = 'export.csv') {
  const res = await api.get(path, {
    params,
    responseType: 'text',
    transformResponse: [(data) => data],
  });
  downloadCsvBlob(res.data, filename);
  return true;
}

export async function listAdminUsers(params = {}) {
  const res = await api.get('/admin/users', { params });
  return res.data;
}

export async function getAdminUserStats() {
  const res = await api.get('/admin/users/stats');
  return res.data;
}

export async function getAdminUserDetail(userId) {
  const res = await api.get(`/admin/users/${userId}`);
  return res.data;
}

export async function patchAdminUserNotes(userId, notes) {
  const res = await api.patch(`/admin/users/${userId}/notes`, { notes });
  return res.data;
}

export async function suspendAdminUser(userId, daysFromNow) {
  const res = await api.patch(`/admin/users/${userId}/suspend`, { daysFromNow });
  return res.data;
}

export async function unsuspendAdminUser(userId) {
  const res = await api.patch(`/admin/users/${userId}/unsuspend`);
  return res.data;
}

export async function patchAdminUserCrm(userId, status) {
  const res = await api.patch(`/admin/users/${userId}/crm`, { status });
  return res.data;
}

export async function exportAdminUsersCsv(params = {}) {
  return fetchCsv('/admin/users/export', params, 'waniconnect-users.csv');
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

export async function getAdminAuditLogs(params = {}) {
  const res = await api.get('/admin/audit-logs', { params });
  return res.data;
}

export async function exportAdminAuditLogsCsv(params = {}) {
  return fetchCsv('/admin/audit-logs/export', params, 'waniconnect-audit-logs.csv');
}

export async function getAdminFlaggedMessages() {
  const res = await api.get('/admin/chat/flagged-messages');
  return res.data;
}

export async function getAdminProfileReports(params = {}) {
  const res = await api.get('/admin/profile-reports', { params });
  return res.data;
}

export async function updateAdminProfileReport(reportId, data) {
  const res = await api.patch(`/admin/profile-reports/${reportId}`, data);
  return res.data;
}

export async function resolveAdminProfileReport(reportId, data = {}) {
  const res = await api.patch(`/admin/profile-reports/${reportId}/resolve`, data);
  return res.data;
}

export async function getAdminBugReports(params = {}) {
  const res = await api.get('/admin/bug-reports', { params });
  return res.data;
}

export async function getAdminBugReport(reportId) {
  const res = await api.get(`/admin/bug-reports/${reportId}`);
  return res.data;
}

export async function updateAdminBugReport(reportId, data) {
  const res = await api.patch(`/admin/bug-reports/${reportId}`, data);
  return res.data;
}

export async function resolveAdminBugReport(reportId, data = {}) {
  const res = await api.patch(`/admin/bug-reports/${reportId}/resolve`, data);
  return res.data;
}

export async function getAdminProductFeedback(params = {}) {
  const res = await api.get('/admin/product-feedback', { params });
  return res.data;
}

export async function updateAdminProductFeedback(feedbackId, data) {
  const res = await api.patch(`/admin/product-feedback/${feedbackId}`, data);
  return res.data;
}

export async function resolveAdminProductFeedback(feedbackId, data = {}) {
  const res = await api.patch(`/admin/product-feedback/${feedbackId}/resolve`, data);
  return res.data;
}

export async function listModerationStaff() {
  const res = await api.get('/admin/moderation/staff');
  return res.data;
}

export async function getPlatformMetrics() {
  const res = await api.get('/admin/metrics');
  return res.data;
}

export async function getReportAnalytics() {
  const res = await api.get('/admin/report-analytics');
  return res.data;
}

export async function listAdminInvites(params = {}) {
  const res = await api.get('/admin/invites', { params });
  return res.data;
}

export async function expireAdminInvite(inviteId) {
  const res = await api.patch(`/admin/invites/${inviteId}/expire`);
  return res.data;
}

export async function extendAdminInvite(inviteId, days = 7) {
  const res = await api.patch(`/admin/invites/${inviteId}/extend`, { days });
  return res.data;
}

export async function resendAdminInvite(inviteId) {
  const res = await api.post(`/admin/invites/${inviteId}/resend`);
  return res.data;
}

export async function listAdminPlayEarlyAccess(params = {}) {
  const res = await api.get('/admin/play-early-access', { params });
  return res.data;
}

export async function updateAdminPlayEarlyAccess(id, body) {
  const res = await api.patch(`/admin/play-early-access/${id}`, body);
  return res.data;
}

export async function listVerificationRetention(params = {}) {
  const res = await api.get('/admin/verification-retention', { params });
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

export async function getPendingProfileVerifications(params = {}) {
  const res = await api.get('/admin/profile-verifications', { params });
  return res.data;
}

export async function exportProfileVerificationsCsv(params = {}) {
  return fetchCsv('/admin/profile-verifications/export', params, 'waniconnect-verifications.csv');
}

export async function getProfileVerificationViewUrl(documentId) {
  const res = await api.get(`/admin/profile-verifications/${documentId}/view-url`);
  return res.data;
}

export async function decideProfileVerification(documentId, decision, reason) {
  const res = await api.patch(`/admin/profile-verifications/${documentId}/decision`, {
    decision,
    reason,
  });
  return res.data;
}

export async function bulkDecideProfileVerifications(ids, decision, reason) {
  const res = await api.post('/admin/profile-verifications/bulk-decision', {
    ids,
    decision,
    reason,
  });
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

export async function createStaffUser(data) {
  const res = await api.post('/auth/staff/create', data);
  return res.data;
}

export async function listStaffDirectory() {
  const res = await api.get('/admin/staff-directory');
  return res.data;
}

export async function getStaffActivity(userId) {
  const res = await api.get(`/admin/staff/${userId}/activity`);
  return res.data;
}

export async function resetStaffPassword(userId, temporaryPassword) {
  const res = await api.post(`/admin/users/${userId}/reset-password`, {
    temporaryPassword: temporaryPassword || undefined,
  });
  return res.data;
}

export async function listCommunityManagerTeam(communityManagerId) {
  const res = await api.get(`/admin/community-managers/${communityManagerId}/team`);
  return res.data;
}

export async function addCommunityManagerTeamMember(communityManagerId, data) {
  const res = await api.post(`/admin/community-managers/${communityManagerId}/team`, data);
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

export async function exportCommunityReferralsCsv(params = {}) {
  return fetchCsv('/admin/community-referrals/export', params, 'waniconnect-referrals.csv');
}

export async function getCommunityCrmMetrics() {
  const res = await api.get('/admin/community-crm-metrics');
  return res.data;
}

export async function getCommunityOversight(params = {}) {
  const res = await api.get('/admin/community-oversight', { params });
  return res.data;
}

export async function getAdminCommunityCrmFeatures() {
  const res = await api.get('/admin/community-crm-features');
  return res.data;
}

export async function reassignCommunityReferral(userId, communityManagerId) {
  const res = await api.patch(`/admin/community-referrals/${userId}/attribution`, {
    communityManagerId,
  });
  return res.data;
}
