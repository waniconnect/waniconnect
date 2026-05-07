import api from './api';

export async function getHomeDashboard() {
  const res = await api.get('/dashboard/home');
  return res.data;
}
