import { Bell, MessageCircle, Star, UserPlus, UserX } from 'lucide-react';
import { buildProfilePath, slugifyProfileName } from '../profile/profileNavPath';

/** @deprecated Prefer buildProfilePath for in-app navigation */
export function toProfileSlug(name) {
  return slugifyProfileName(name);
}

export { buildProfilePath };

function isDeniedInterestNotification(notificationOrType, titleOverride = '', messageOverride = '') {
  if (notificationOrType && typeof notificationOrType === 'object') {
    const title = String(notificationOrType.title || '').toLowerCase();
    const message = String(notificationOrType.message || '').toLowerCase();
    return notificationOrType.type === 'INTEREST_RECEIVED' && (title.includes('interest denied') || message.includes('denied your interest'));
  }

  const title = String(titleOverride || '').toLowerCase();
  const message = String(messageOverride || '').toLowerCase();
  return notificationOrType === 'INTEREST_RECEIVED' && (title.includes('interest denied') || message.includes('denied your interest'));
}

export function getNotificationVisual(notificationOrType, titleOverride = '', messageOverride = '') {
  if (isDeniedInterestNotification(notificationOrType, titleOverride, messageOverride)) {
    return { icon: UserX, color: '#B91C1C' };
  }

  const type = typeof notificationOrType === 'object' ? notificationOrType.type : notificationOrType;
  switch (type) {
    case 'PROFILE_SHORTLISTED':
      return { icon: Star, color: '#F59E0B' };
    case 'INTEREST_RECEIVED':
      return { icon: UserPlus, color: '#6C5CE7' };
    case 'CHAT_MESSAGE':
      return { icon: MessageCircle, color: '#2563EB' };
    default:
      return { icon: Bell, color: '#6C5CE7' };
  }
}

export function formatRelativeTime(value) {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return '';

  const diffMs = timestamp - Date.now();
  const minutes = Math.round(diffMs / 60000);
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (Math.abs(minutes) < 60) {
    return formatter.format(minutes, 'minute');
  }

  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) {
    return formatter.format(hours, 'hour');
  }

  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) {
    return formatter.format(days, 'day');
  }

  const weeks = Math.round(days / 7);
  if (Math.abs(weeks) < 5) {
    return formatter.format(weeks, 'week');
  }

  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) {
    return formatter.format(months, 'month');
  }

  const years = Math.round(days / 365);
  return formatter.format(years, 'year');
}

export function groupNotificationsByDate(items) {
  const groups = new Map();

  items.forEach((item) => {
    const date = new Date(item.createdAt);
    const label = getDateGroupLabel(date);
    if (!groups.has(label)) {
      groups.set(label, []);
    }
    groups.get(label).push(item);
  });

  return Array.from(groups.entries()).map(([date, groupItems]) => ({
    date,
    items: groupItems,
  }));
}

function getDateGroupLabel(date) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday.getTime() - startOfDate.getTime()) / 86400000);

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return 'Earlier';
}