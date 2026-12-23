import api from './api';

export async function signupVendor(data) {
  const res = await api.post('/auth/signup/vendor', data);
  return res.data;
}

export async function getVendorCategories() {
  const res = await api.get('/vendors/categories');
  return res.data;
}

export async function getVendorInvite(token) {
  const res = await api.get(`/vendors/invite/${token}`);
  return res.data;
}

export async function listVendors(params) {
  const res = await api.get('/vendors', { params });
  return res.data;
}

export async function getVendor(id) {
  const res = await api.get(`/vendors/${id}`);
  return res.data;
}

export async function enquireVendor(id, data) {
  const res = await api.post(`/vendors/${id}/enquire`, data);
  return res.data;
}

export async function getMyVendorEnquiries() {
  const res = await api.get('/vendors/enquiries/mine');
  return res.data;
}

export async function replyVendorEnquiry(id, body) {
  const res = await api.post(`/vendors/enquiries/${id}/reply`, { body });
  return res.data;
}

export async function getVendorDashboard() {
  const res = await api.get('/vendors/me/dashboard');
  return res.data;
}

export async function updateVendorProfile(data) {
  const res = await api.patch('/vendors/me', data);
  return res.data;
}

export async function submitVendorListing() {
  const res = await api.post('/vendors/me/submit');
  return res.data;
}

export async function presignVendorPhoto(contentType, fileSizeBytes) {
  const res = await api.post('/vendors/me/photos/presign', { contentType, fileSizeBytes });
  return res.data;
}

export async function addVendorPhoto(data) {
  const res = await api.post('/vendors/me/photos', data);
  return res.data;
}

export async function addVendorPackage(data) {
  const res = await api.post('/vendors/me/packages', data);
  return res.data;
}

export async function createVendorInvite(data) {
  const res = await api.post('/vendors/invites', data || {});
  return res.data;
}

export async function reviewVendor(id, data) {
  const res = await api.post(`/vendors/${id}/reviews`, data);
  return res.data;
}

export async function replyVendorReview(id, reply) {
  const res = await api.post(`/vendors/reviews/${id}/reply`, { reply });
  return res.data;
}

export async function toggleVendorShortlist(id) {
  const res = await api.post(`/vendors/${id}/shortlist`);
  return res.data;
}

export async function getVendorShortlist() {
  const res = await api.get('/vendors/shortlist/mine');
  return res.data;
}

export async function getAdminVendorQueue() {
  const res = await api.get('/vendors/admin/queue');
  return res.data;
}

export async function decideAdminVendor(id, status, reviewNote) {
  const res = await api.post(`/vendors/admin/${id}/decide`, { status, reviewNote });
  return res.data;
}
