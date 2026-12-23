import {
  Bell,
  ClipboardList,
  Gem,
  Home,
  MessageCircle,
  Store,
  Users,
} from 'lucide-react';
import { APP_MODE_WEDDING } from './appMode';

/**
 * Mobile PWA tab bar — Discover centered.
 * Matrimony (default): Home · Matches · Discover · Messages · Candidate.
 * Wedding mode (after Home Wedding chip): Home · Plan · Find · Inbox · Profile.
 */
export const MOBILE_TAB_BAR = {
  left: [
    {
      key: 'home',
      icon: Home,
      label: 'Home',
      path: '/home',
      roles: ['STAFF', 'CREATOR', 'CANDIDATE'],
    },
    {
      key: 'matches',
      icon: Users,
      label: 'Matches',
      path: '/matches',
      roles: ['STAFF', 'CREATOR', 'CANDIDATE'],
    },
  ],
  center: {
    key: 'discover',
    label: 'Discover',
    path: '/search',
    discoverTab: true,
    roles: ['STAFF', 'CREATOR', 'CANDIDATE'],
  },
  right: [
    {
      key: 'messages',
      icon: MessageCircle,
      label: 'Messages',
      path: '/chat',
      badge: null,
      roles: ['CANDIDATE', 'CREATOR'],
    },
    {
      key: 'alerts',
      icon: Bell,
      label: 'Alerts',
      path: '/notifications',
      roles: ['STAFF'],
    },
    {
      key: 'profile',
      label: 'Profile',
      path: '/profile/me/view',
      profileTab: true,
      roles: ['STAFF', 'CREATOR', 'CANDIDATE'],
    },
  ],
};

export const WEDDING_TAB_BAR = {
  left: [
    {
      key: 'weddingHome',
      icon: Home,
      label: 'Home',
      path: '/wedding',
      roles: ['CREATOR', 'CANDIDATE'],
    },
    {
      key: 'weddingPlan',
      icon: ClipboardList,
      label: 'Plan',
      path: '/wedding/plan',
      roles: ['CREATOR', 'CANDIDATE'],
    },
  ],
  center: {
    key: 'weddingFind',
    icon: Store,
    label: 'Find',
    path: '/wedding/vendors',
    roles: ['CREATOR', 'CANDIDATE'],
  },
  right: [
    {
      key: 'weddingInbox',
      icon: MessageCircle,
      label: 'Inbox',
      path: '/wedding/inbox',
      roles: ['CREATOR', 'CANDIDATE'],
    },
    {
      key: 'profile',
      label: 'Profile',
      path: '/profile/me/view',
      profileTab: true,
      roles: ['CREATOR', 'CANDIDATE'],
    },
  ],
};

export function getMobileTabBarForRole(role, mode = 'matrimony') {
  const r = role || 'CANDIDATE';
  const bar = mode === APP_MODE_WEDDING && (r === 'CREATOR' || r === 'CANDIDATE')
    ? WEDDING_TAB_BAR
    : MOBILE_TAB_BAR;
  const allow = (item) => item.roles.includes(r);

  const left = bar.left.filter(allow);
  const center = bar.center && allow(bar.center) ? bar.center : null;
  const right = bar.right.filter(allow);

  return { left, center, right };
}

export function isMobileNavActive(pathname, path) {
  if (path.startsWith('/chat')) return pathname.startsWith('/chat');
  if (path === '/search') return pathname.startsWith('/search');
  if (path === '/matches') return pathname.startsWith('/matches') || pathname.startsWith('/network');
  if (path === '/profile/me/view') return pathname.startsWith('/profile/me/view') || pathname.startsWith('/settings');
  if (path === '/settings') return pathname.startsWith('/settings');
  if (path === '/notifications') return pathname.startsWith('/notifications');
  if (path === '/home') return pathname === '/home' || pathname === '/';
  if (path === '/wedding') return pathname === '/wedding';
  if (path === '/wedding/plan') return pathname.startsWith('/wedding/plan') || pathname.startsWith('/wedding/program');
  if (path === '/wedding/vendors') {
    return pathname.startsWith('/wedding/vendors') || pathname.startsWith('/wedding/real-weddings');
  }
  if (path === '/wedding/inbox') return pathname.startsWith('/wedding/inbox');
  return pathname === path;
}

export { Gem };
