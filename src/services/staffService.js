import api from './api';

export async function bulkSignupByStaff(items) {
  const res = await api.post('/staff/bulk-signup', { items });
  return res.data;
}
