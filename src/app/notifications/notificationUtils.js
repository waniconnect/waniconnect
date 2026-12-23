import {
  BadgeCheck,
  Bell,
  Eye,
  Handshake,
  Heart,
  MessageCircle,
  Pencil,
  Sparkles,
  Star,
  UserPlus,
  UserX,
  Users,
} from 'lucide-react';
import { buildProfilePath, slugifyProfileName } from '../profile/profileNavPath';

/** @deprecated Prefer buildProfilePath for in-app navigation */
export function toProfileSlug(name) {
  return slugifyProfileName(name);
}

export { buildProfilePath };

export const NOTIF_BRAND = {
  maroon: '#6B1428',
  maroonSoft: '#8B2540',
  gold: '#B8860B',
  cream: '#FBF7F2',
  ink: '#4A0D1C',
};

function isDeniedInterestNotification(notificationOrType, titleOverride = '', messageOverride = '') {
  if (notificationOrType && typeof notificationOrType === 'object') {
    const title = String(notificationOrType.title || '').toLowerCase();
    const message = String(notificationOrType.message || '').toLowerCase();
    return (
      (notificationOrType.type === 'INTEREST_RECEIVED' || notificationOrType.type === 'INTEREST_DECLINED')
      && (title.includes('interest denied')
        || title.includes('interest declined')
        || message.includes('denied your interest')
        || message.includes('declined your interest'))
    );
  }

  const title = String(titleOverride || '').toLowerCase();
  const message = String(messageOverride || '').toLowerCase();
  return (
    (notificationOrType === 'INTEREST_RECEIVED' || notificationOrType === 'INTEREST_DECLINED')
    && (title.includes('interest denied')
      || title.includes('interest declined')
      || message.includes('denied your interest')
      || message.includes('declined your interest'))
  );
}

/** Stable category used for filters, icons, and copy. */
export function getNotificationCategory(notificationOrType, titleOverride = '', messageOverride = '') {
  if (isDeniedInterestNotification(notificationOrType, titleOverride, messageOverride)) {
    return 'interest_denied';
  }

  const type = typeof notificationOrType === 'object' ? notificationOrType.type : notificationOrType;
  switch (type) {
    case 'PROFILE_SHORTLISTED':
      return 'shortlist';
    case 'PROFILE_VIEWED':
      return 'profile_view';
    case 'INTEREST_RECEIVED':
      return 'interest';
    case 'INTEREST_DECLINED':
      return 'interest_denied';
    case 'MUTUAL_MATCH':
      return 'mutual_match';
    case 'CHAT_MESSAGE':
      return 'message';
    case 'CHAT_MESSAGE_FLAGGED':
      return 'message_flagged';
    case 'AADHAAR_APPROVED':
      return 'aadhaar_approved';
    case 'AADHAAR_REJECTED':
      return 'aadhaar_rejected';
    case 'CANDIDATE_JOINED':
      return 'candidate_joined';
    case 'EDIT_PERMISSION_REQUEST':
      return 'edit_permission';
    case 'ADOPT_REQUEST':
      return 'adopt';
    case 'INTRO_PROPOSAL':
      return 'intro';
    case 'INTRO_UPDATE':
      return 'intro_update';
    case 'VENDOR_ENQUIRY':
    case 'VENDOR_ENQUIRY_REPLY':
      return 'vendor_enquiry';
    case 'VENDOR_LISTING_REVIEW':
      return 'vendor_listing';
    default:
      return 'general';
  }
}

export function getNotificationVisual(notificationOrType, titleOverride = '', messageOverride = '') {
  const category = getNotificationCategory(notificationOrType, titleOverride, messageOverride);

  switch (category) {
    case 'shortlist':
      return { icon: Star, color: NOTIF_BRAND.gold, label: 'Shortlist' };
    case 'profile_view':
      return { icon: Eye, color: NOTIF_BRAND.maroonSoft, label: 'Profile view' };
    case 'interest':
      return { icon: Heart, color: NOTIF_BRAND.maroon, label: 'Interest' };
    case 'interest_denied':
      return { icon: UserX, color: '#B91C1C', label: 'Declined' };
    case 'mutual_match':
      return { icon: Sparkles, color: NOTIF_BRAND.gold, label: 'Match' };
    case 'message':
      return { icon: MessageCircle, color: NOTIF_BRAND.maroonSoft, label: 'Message' };
    case 'message_flagged':
      return { icon: MessageCircle, color: '#B91C1C', label: 'Flagged' };
    case 'aadhaar_approved':
      return { icon: BadgeCheck, color: '#15803D', label: 'Verified' };
    case 'aadhaar_rejected':
      return { icon: BadgeCheck, color: '#B91C1C', label: 'Verification' };
    case 'candidate_joined':
      return { icon: UserPlus, color: NOTIF_BRAND.maroon, label: 'Joined' };
    case 'edit_permission':
      return { icon: Pencil, color: NOTIF_BRAND.gold, label: 'Profile edit' };
    case 'adopt':
      return { icon: Users, color: NOTIF_BRAND.maroon, label: 'Community' };
    case 'intro':
      return { icon: Handshake, color: NOTIF_BRAND.maroon, label: 'Introduction' };
    case 'intro_update':
      return { icon: UserPlus, color: NOTIF_BRAND.maroonSoft, label: 'Intro update' };
    case 'vendor_enquiry':
      return { icon: MessageCircle, color: NOTIF_BRAND.gold, label: 'Wedding enquiry' };
    case 'vendor_listing':
      return { icon: BadgeCheck, color: NOTIF_BRAND.maroon, label: 'Listing review' };
    default:
      return { icon: Bell, color: NOTIF_BRAND.maroon, label: 'Alert' };
  }
}

/** Resolve where tapping a notification should go. */
export function resolveNotificationDestination(notification, { isCreator = false } = {}) {
  const action = notification?.action;
  const category = getNotificationCategory(notification);

  if (action?.kind === 'conversation' && action.conversationId) {
    // Creators use Messages for Cr↔Cr threads (same deep-link as candidates).
    return { path: `/chat/${action.conversationId}`, state: null };
  }

  if (action?.kind === 'verification' || category === 'aadhaar_approved' || category === 'aadhaar_rejected') {
    return { path: '/profile/verification', state: null };
  }

  if (action?.kind === 'settings' || ['edit_permission', 'adopt', 'intro'].includes(category)) {
    return { path: '/settings', state: null };
  }

  if (action?.kind === 'profile' && action.profileId) {
    return {
      path: buildProfilePath(action.profileName, action.profileId),
      state: { profileId: action.profileId },
    };
  }

  if (action?.kind === 'search') {
    return { path: '/search', state: null };
  }

  if (category === 'intro_update' && notification?.actor?.profileId) {
    return {
      path: buildProfilePath(notification.actor.name, notification.actor.profileId),
      state: { profileId: notification.actor.profileId },
    };
  }

  if (category === 'candidate_joined') {
    return { path: '/home', state: null };
  }

  if (category === 'vendor_enquiry') {
    return { path: '/wedding/inbox', state: null };
  }

  if (category === 'vendor_listing') {
    return { path: '/business/dashboard', state: null };
  }

  if (category === 'mutual_match') {
    return { path: '/matches', state: null };
  }

  return { path: '/notifications', state: null };
}

export function getNotificationActionLabel(notification, { isCreator = false } = {}) {
  if (notification?.action?.label) return notification.action.label;

  const category = getNotificationCategory(notification);
  if (category === 'message') return isCreator ? 'View' : 'Open chat';
  if (['edit_permission', 'adopt', 'intro'].includes(category)) return 'Review';
  if (category === 'aadhaar_approved' || category === 'aadhaar_rejected') return 'Open verification';
  if (category === 'mutual_match') return 'View matches';
  if (category === 'candidate_joined') return 'Open home';
  if (
    category === 'interest'
    || category === 'shortlist'
    || category === 'intro_update'
    || category === 'profile_view'
  ) {
    return 'View profile';
  }
  if (category === 'interest_denied') return 'View profile';
  return 'Open';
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
