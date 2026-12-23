import {
  Bell,
  Gem,
  Home,
  MessageCircle,
  Users,
} from 'lucide-react';

/**
 * Mobile PWA tab bar — Discover centered.
 * Candidates: Home · Matches · Discover · Messages · Candidate (5).
 * Creators: Home · Matches · Discover · Messages · Creator (5; Cr↔Cr chat).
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
    {
      key: 'wedding',
      icon: Gem,
      label: 'Wedding',
      path: '/wedding',
      roles: ['CREATOR', 'CANDIDATE'],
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
      /** YouTube-style tab: circle initial + role label (Candidate / Creator). */
      profileTab: true,
      roles: ['STAFF', 'CREATOR', 'CANDIDATE'],
    },
  ],
};

export function getMobileTabBarForRole(role) {
  const r = role || 'CANDIDATE';
  const allow = (item) => item.roles.includes(r);

  const left = MOBILE_TAB_BAR.left.filter(allow);
  const center = allow(MOBILE_TAB_BAR.center) ? MOBILE_TAB_BAR.center : null;
  const right = MOBILE_TAB_BAR.right.filter(allow);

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
  if (path === '/wedding') return pathname.startsWith('/wedding');
  return pathname === path;
}
