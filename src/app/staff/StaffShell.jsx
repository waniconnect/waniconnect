import { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import {
  History,
  LogOut,
  Menu,
  Search,
  Store,
  UserPlus,
  UserRound,
  X,
} from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
import { resolvePortalEnvironment } from '../auth/portalLogin';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

export const STAFF_NAV = [
  { to: '/staff', label: 'Bulk Signup', icon: UserPlus, end: true },
  { to: '/staff/lookup', label: 'User Lookup', icon: Search },
  { to: '/staff/history', label: 'Submission History', icon: History },
  { to: '/staff/account', label: 'My Account', icon: UserRound },
  { to: '/staff/vendors', label: 'Vendors', icon: Store },
];

const ENV_BADGE_CLASS = {
  muted: 'bg-[#E8DDD4] text-[#6B5344] dark:bg-muted dark:text-muted-foreground',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200',
  maroon: 'bg-[#6B142812] text-[#6B1428] dark:bg-[#E8D5A324] dark:text-[#E8D5A3]',
};

export function StaffShell() {
  const navigate = useNavigate();
  const { user, logout } = useAuthContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const displayName = user?.fullName || user?.name || 'Staff';
  const initials = displayName
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const environment = useMemo(
    () => resolvePortalEnvironment(typeof window !== 'undefined' ? window.location.hostname : ''),
    [],
  );

  const handleLogout = () => {
    logout();
    navigate('/staff/login', { replace: true });
  };

  const nav = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {STAFF_NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#6B1428] text-white shadow-sm'
                : 'text-[#4B5563] hover:bg-[#FDF8F3] hover:text-[#1A1A1A] dark:text-muted-foreground dark:hover:bg-muted dark:hover:text-foreground'
            }`
          }
        >
          <item.icon className="h-4.5 w-4.5 shrink-0" />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F5F7] text-[#1A1A1A] dark:bg-background dark:text-foreground">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white dark:border-card dark:bg-background lg:flex">
        <div className="flex h-[60px] items-center gap-3 border-b border-[#E5E7EB] px-4 dark:border-card">
          <img src={brandLogoMark} alt="" className="h-8 w-8 object-contain" width={32} height={32} />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-bold">वाणी Connect</p>
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              Staff workspace
            </p>
          </div>
        </div>
        {nav}
        <div className="border-t border-[#E5E7EB] p-3 dark:border-card">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col bg-white shadow-xl dark:bg-background">
            <div className="flex h-[60px] items-center justify-between border-b border-[#E5E7EB] px-4 dark:border-card">
              <span className="font-semibold">Staff menu</span>
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 hover:bg-[#F3F4F6] dark:hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav}
            <div className="border-t border-[#E5E7EB] p-3 dark:border-card">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 dark:border-card dark:bg-background sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="rounded-xl p-2 hover:bg-[#F3F4F6] dark:hover:bg-muted lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="truncate text-sm text-muted-foreground lg:hidden">Staff workspace</p>
            <span
              className={`hidden sm:inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${ENV_BADGE_CLASS[environment.tone] || ENV_BADGE_CLASS.muted}`}
            >
              {environment.label}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <DarkModeToggle />
            <div className="hidden items-center gap-2 sm:flex">
              <HeaderUserAvatar initials={initials} />
              <div className="leading-tight">
                <p className="text-sm font-semibold">{displayName}</p>
                <p className="text-xs text-[#7A5C20] dark:text-muted-foreground">{formatUserRoleLabel(user?.role)}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
