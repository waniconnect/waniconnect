import {
  LayoutDashboard,
  Users,
  Heart,
  ClipboardList,
  MessageCircle,
  Building2,
  BarChart3,
  Settings,
} from 'lucide-react';

/**
 * Community Partner CRM navigation (partner workspace — not admin control plane).
 * Maps to existing routes where possible; dedicated pages for partner workflows.
 */
export const COMMUNITY_PARTNER_PRODUCT_LABEL = 'Community Partner CRM';
export const COMMUNITY_PARTNER_ROLE_LABEL = 'Community Manager';

export const COMMUNITY_PARTNER_NAV = [
  {
    type: 'link',
    icon: LayoutDashboard,
    label: 'Dashboard',
    path: '/community',
    match: (pathname) => pathname === '/community',
  },
  {
    type: 'group',
    icon: Users,
    label: 'Profiles',
    match: (pathname, search) =>
      pathname.startsWith('/community/profiles')
      || (pathname === '/community' && search?.includes('view=profiles')),
    children: [
      { label: 'All Profiles', path: '/community/profiles' },
      { label: 'Add Profile', path: '/community/profiles?action=add', feature: 'manualAdd' },
      { label: 'Pending Action', path: '/community/profiles?bucket=pending' },
      { label: 'Incomplete', path: '/community/profiles?bucket=incomplete' },
      { label: 'Active', path: '/community/profiles?bucket=active' },
      { label: 'Matched', path: '/community/profiles?bucket=matched' },
    ],
  },
  {
    type: 'group',
    icon: Heart,
    label: 'Matchmaking',
    match: (pathname) =>
      pathname.startsWith('/community/match')
      || pathname.startsWith('/community/intros'),
    children: [
      { label: 'Suggested Matches', path: '/community/match' },
      { label: 'Introductions', path: '/community/intros' },
      { label: 'Successful Matches', path: '/community/intros?status=connected' },
    ],
  },
  {
    type: 'link',
    icon: ClipboardList,
    label: 'Follow-ups',
    path: '/community/follow-ups',
    match: (pathname) => pathname.startsWith('/community/follow-ups'),
  },
  {
    type: 'group',
    icon: MessageCircle,
    label: 'WhatsApp',
    match: (pathname) => pathname.startsWith('/community/whatsapp'),
    children: [
      { label: 'Invite Members', path: '/community/whatsapp?tool=invite' },
      { label: 'Share Profiles', path: '/community/whatsapp?tool=profile' },
      { label: 'Share Matches', path: '/community/whatsapp?tool=match' },
    ],
  },
  {
    type: 'group',
    icon: Building2,
    label: 'Community',
    match: (pathname) => pathname.startsWith('/community/settings'),
    children: [
      { label: 'Community Profile', path: '/community/settings/community' },
      { label: 'Team', path: '/community/settings/team' },
      { label: 'Invite Link', path: '/community/settings/invite' },
    ],
  },
  {
    type: 'link',
    icon: BarChart3,
    label: 'Analytics',
    path: '/community/analytics',
    feature: 'analytics',
    match: (pathname) => pathname.startsWith('/community/analytics'),
  },
  {
    type: 'link',
    icon: Settings,
    label: 'Settings',
    path: '/community/settings',
    match: (pathname) => pathname === '/community/settings',
  },
];

function childVisible(child, features) {
  if (!child.feature) return true;
  if (child.feature === 'analytics') return features?.analytics !== false;
  if (child.feature === 'manualAdd') return features?.manualAdd !== false;
  return true;
}

export function filterCommunityPartnerNav(items, features) {
  return items
    .map((item) => {
      if (item.type === 'group') {
        const children = (item.children || []).filter((c) => childVisible(c, features));
        if (children.length === 0) return null;
        return { ...item, children };
      }
      if (item.feature === 'analytics' && features?.analytics === false) return null;
      return item;
    })
    .filter(Boolean);
}

export function isPartnerNavActive(item, pathname, search = '') {
  if (typeof item.match === 'function') {
    return item.match(pathname, search);
  }
  return pathname === item.path;
}

export function resolvePartnerRouteMeta(pathname) {
  if (pathname === '/community') return 'Dashboard';
  if (pathname.startsWith('/community/profiles')) return 'Profiles';
  if (pathname.startsWith('/community/match')) return 'Suggested Matches';
  if (pathname.startsWith('/community/intros')) return 'Introductions';
  if (pathname.startsWith('/community/follow-ups')) return 'Follow-ups';
  if (pathname.startsWith('/community/whatsapp')) return 'WhatsApp Tools';
  if (pathname.startsWith('/community/settings/community')) return 'Community Profile';
  if (pathname.startsWith('/community/settings/team')) return 'Team';
  if (pathname.startsWith('/community/settings/invite')) return 'Invite Link';
  if (pathname.startsWith('/community/settings')) return 'Settings';
  if (pathname.startsWith('/community/analytics')) return 'Community Performance';
  if (pathname.startsWith('/community/pipeline')) return 'Profile Lifecycle';
  if (pathname.startsWith('/community/profile')) return 'Profile';
  return COMMUNITY_PARTNER_PRODUCT_LABEL;
}
