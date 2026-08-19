import api from './api';

export async function bulkSignupByStaff(items) {
  const res = await api.post('/staff/bulk-signup', { items });
  return res.data;
}

export async function getStaffAccount() {
  const res = await api.get('/staff/me');
  return res.data;
}

export async function searchStaffUsers(params = {}) {
  const res = await api.get('/staff/users', { params });
  return res.data;
}

export async function getStaffBulkHistory(params = {}) {
  const res = await api.get('/staff/bulk-history', { params });
  return res.data;
}
