import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  LayoutDashboard,
  Heart,
  Columns3,
  Menu,
  Link2,
  UsersRound,
} from 'lucide-react';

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
    icon: UsersRound,
    label: 'Referrals',
    path: '/community#referrals',
    subtitle: 'Mine · network · all',
    match: (pathname) => pathname.startsWith('/community/profile'),
  },
];

export function CommunitySidebar({ groupName = '' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
      className="flex flex-col h-full bg-white dark:bg-[#1c1f2e] border-r border-[#E5E7EB] dark:border-[#2d3148]"
      style={{ width: sidebarOpen ? 256 : 60, transition: 'width 0.25s ease' }}
    >
      <button
        type="button"
        onClick={() => setSidebarOpen((v) => !v)}
        className="flex items-center gap-3 px-5 h-[57px] box-border border-b border-[#E5E7EB] dark:border-[#2d3148] w-full shrink-0 hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors text-left"
      >
        <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
          {sidebarOpen ? (
            <Menu className="w-5 h-5 text-[#6B7280] dark:text-[#8b8fa8]" />
          ) : (
            <img src={brandLogoMark} alt="" className="w-7 h-7 object-contain" width={28} height={28} decoding="async" />
          )}
        </div>
        {sidebarOpen && (
          <div className="min-w-0">
            <span className="font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] text-lg whitespace-nowrap block">
              वाणी Connect
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#6B1428] dark:text-[#C4A052]">
              Community CRM
            </span>
          </div>
        )}
      </button>

      <nav className="flex-1 py-4 overflow-y-auto">
        {COMMUNITY_NAV_ITEMS.map((item) => {
          const active = item.match(location.pathname);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => goTo(item)}
              className={`relative w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#6B142812] dark:bg-[#6B142830] text-[#6B1428] dark:text-[#E8D5A3]'
                  : 'text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3]'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#6B1428] dark:bg-[#C4A052] rounded-r-full" />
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
        <div className="shrink-0 border-t border-[#E5E7EB] dark:border-[#2d3148] px-5 py-4">
          <div className="flex items-start gap-2">
            <Link2 className="w-4 h-4 text-[#6B1428] dark:text-[#C4A052] mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#4A0D1C] dark:text-[#e8e9f3] truncate">
                {groupName || 'Your community'}
              </p>
              <p className="text-[11px] text-[#7A5C20] dark:text-[#8b8fa8] mt-0.5 leading-snug">
                Referrals stay attributed to the originating community.
              </p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
