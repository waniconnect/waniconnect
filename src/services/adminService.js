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
