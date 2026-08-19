import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Heart,
  Columns3,
  BarChart3,
  Menu,
  Link2,
  UsersRound,
} from 'lucide-react';

import { filterCommunityNavItems } from '../../config/communityCrmFeatures';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

export const COMMUNITY_NAV_ITEMS = [
  {
    icon: LayoutDashboard,
    label: 'Dashboard',
    path: '/community',
    subtitle: 'Overview & referrals',
    match: (pathname) => pathname === '/community',
  },
  {
    icon: Heart,
    label: 'Match',
    path: '/community/match',
    subtitle: 'Compare & intros',
    match: (pathname) => pathname.startsWith('/community/match'),
  },
  {
    icon: Columns3,
    label: 'Pipeline',
    path: '/community/pipeline',
    subtitle: 'CRM stages',
    match: (pathname) => pathname.startsWith('/community/pipeline'),
  },
  {
    icon: BarChart3,
    label: 'Analytics',
    path: '/community/analytics',
    subtitle: 'Funnel & alerts',
    feature: 'analytics',
    match: (pathname) => pathname.startsWith('/community/analytics'),
  },
  {
    icon: UsersRound,
    label: 'Referrals',
    path: '/community#referrals',
    subtitle: 'Mine · network · all',
    match: (pathname) => pathname === '/community' || pathname.startsWith('/community/profile'),
  },
];

export function CommunitySidebar({ groupName = '', features }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navItems = filterCommunityNavItems(COMMUNITY_NAV_ITEMS, features);

  const goTo = (item) => {
    if (item.path.includes('#')) {
      const [path, hash] = item.path.split('#');
      if (location.pathname === path) {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        navigate(path);
        setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
      return;
    }
    navigate(item.path);
  };

  return (
    <aside
      className="flex flex-col h-full bg-card border-r border-border"
      style={{ width: sidebarOpen ? 256 : 60, transition: 'width 0.25s ease' }}
    >
      <button
        type="button"
        onClick={() => setSidebarOpen((v) => !v)}
        className="flex items-center gap-3 px-5 h-[57px] box-border border-b border-border w-full shrink-0 hover:bg-muted/40 dark:hover:bg-muted transition-colors text-left"
      >
        <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
          {sidebarOpen ? (
            <Menu className="w-5 h-5 text-muted-foreground" />
          ) : (
            <img src={brandLogoMark} alt="" className="w-7 h-7 object-contain" width={28} height={28} decoding="async" />
          )}
        </div>
        {sidebarOpen && (
          <div className="min-w-0">
            <span className="font-semibold text-foreground text-lg whitespace-nowrap block">
              वाणी Connect
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-brand dark:text-brand-muted">
              Community CRM
            </span>
          </div>
        )}
      </button>

      <nav className="flex-1 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const active = item.match(location.pathname);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => goTo(item)}
              className={`relative w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-brand text-brand-foreground shadow-sm'
                  : 'text-muted-foreground hover:bg-muted/40 dark:hover:bg-muted hover:text-foreground'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-brand-foreground/30 rounded-r-full" />
              )}
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && (
                <span className="flex-1 text-left whitespace-nowrap">{item.label}</span>
              )}
            </button>
          );
        })}
      </nav>

      {sidebarOpen && (
        <div className="shrink-0 border-t border-border px-5 py-4">
          <div className="flex items-start gap-2">
            <Link2 className="w-4 h-4 text-brand dark:text-brand-muted mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground truncate">
                {groupName || 'Your community'}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                Referrals stay attributed to the originating community.
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
