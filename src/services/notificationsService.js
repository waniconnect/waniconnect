import api from './api';

export async function getMyNotifications(limit) {
  const params = limit ? { limit } : undefined;
  const res = await api.get('/notifications', { params });
  return res.data;
}

export async function getUnreadNotificationCount() {
  const res = await api.get('/notifications/unread-count');
  return res.data;
}

export async function markNotificationRead(notificationId) {
  const res = await api.patch(`/notifications/${notificationId}/read`);
  return res.data;
}

export async function markAllNotificationsRead() {
  const res = await api.patch('/notifications/read-all');
  return res.data;
}

export async function deleteNotification(notificationId) {
  const res = await api.delete(`/notifications/${notificationId}`);
  return res.data;
}