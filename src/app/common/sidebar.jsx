import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  Bell, Gem, Home, MessageCircle, User, Menu, Users,
} from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { DiscoverTabIcon } from './DiscoverTabIcon';
import { navigateAppTab } from './navigateAppTab';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

/** Candidate/staff app chrome — admins use AdminShell, not this sidebar. */
export const ALL_NAV_ITEMS = [
  { icon: Home,          label: 'Home',      path: '/home',     badge: null, roles: ['STAFF', 'CREATOR', 'CANDIDATE'] },
  { icon: DiscoverTabIcon, label: 'Discover', path: '/search', badge: null, roles: ['STAFF', 'CREATOR', 'CANDIDATE'], discoverIcon: true },
  { icon: Users,         label: 'Matches',   path: '/matches',  badge: null, roles: ['STAFF', 'CREATOR', 'CANDIDATE'] },
  { icon: Gem,           label: 'Wedding',   path: '/wedding',  badge: null, roles: ['CREATOR', 'CANDIDATE'] },
  { icon: MessageCircle, label: 'Messages',  path: '/chat',     badge: 2,    roles: ['CANDIDATE', 'CREATOR'] },
  { icon: Bell,          label: 'Alerts',    path: '/notifications', badge: null, roles: ['STAFF', 'CREATOR'] },
  { icon: User,          label: 'Profile',   path: '/settings', badge: null, roles: ['STAFF', 'CREATOR', 'CANDIDATE'] },
];

export function AppSidebar() {
  const navigate    = useNavigate();
  const location    = useLocation();
  const { user }    = useAuthContext();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role || 'CANDIDATE';
  const navItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(role));

  return (
    <aside
      className="flex flex-col h-full bg-card border-r border-[#E5E7EB] dark:border-border"
      style={{ width: sidebarOpen ? 256 : 60, transition: 'width 0.25s ease' }}
    >
      {/* Toggle — height aligns with page header for seamless border */}
      <button
        onClick={() => setSidebarOpen((v) => !v)}
        className="flex items-center gap-3 px-5 h-[57px] box-border border-b border-[#E5E7EB] dark:border-border w-full shrink-0 hover:bg-[#F8F9FB] dark:hover:bg-muted transition-colors text-left"
      >
        <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
          {sidebarOpen ? (
            <Menu className="w-5 h-5 text-muted-foreground" />
          ) : (
            <img src={brandLogoMark} alt="" className="w-7 h-7 object-contain" width={28} height={28} decoding="async" />
          )}
        </div>
        {sidebarOpen && (
          <span className="font-semibold text-foreground text-lg whitespace-nowrap">
            वाणी Connect
          </span>
        )}
      </button>

      {/* Nav items */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const isChat = item.path.startsWith('/chat');
          const active = isChat
            ? location.pathname.startsWith('/chat')
            : item.path === '/search'
              ? location.pathname.startsWith('/search')
              : item.path === '/matches'
                ? location.pathname.startsWith('/matches') || location.pathname.startsWith('/network')
                : item.path === '/notifications'
                  ? location.pathname.startsWith('/notifications')
                  : location.pathname === item.path;
          return (
            <button
              key={item.label}
              onClick={() => navigateAppTab(navigate, item.path, { pathname: location.pathname })}
              className={`relative w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#6B142812] dark:bg-[#6B142830] text-[#6B1428] dark:text-[#E8D5A3]'
                  : 'text-muted-foreground hover:bg-[#F8F9FB] dark:hover:bg-muted hover:text-[#1A1A1A] dark:hover:text-foreground'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#6B1428] dark:bg-[#C4A052] rounded-r-full" />
              )}
              {item.discoverIcon ? (
                <DiscoverTabIcon active={active} variant="sidebar" />
              ) : (
                <item.icon className="w-5 h-5 flex-shrink-0" />
              )}
              {sidebarOpen && <span className="flex-1 text-left whitespace-nowrap">{item.label}</span>}
              {sidebarOpen && item.badge && (
                <span className="bg-[#EF4444] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
