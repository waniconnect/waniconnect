import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, Settings, User } from 'lucide-react';
import { COMMUNITY_NAV_ITEMS } from './CommunitySidebar';
import { filterCommunityNavItems } from '../../config/communityCrmFeatures';
import { useCommunityLayout } from './communityLayoutContext';
import { useAuthContext } from '../../context/AuthContext';
import {
  LanguageToggle,
  formatUserRoleLabel,
  HeaderUserAvatar,
  HEADER_ROLE_CLASS,
} from '../common/navbar';
import { DarkModeToggle } from '../components/DarkModeToggle';

const shellBorder = 'border-border';
const textHeading = 'text-foreground';
const textBody = 'text-muted-foreground';
const surfaceCard = `bg-card border ${shellBorder}`;
const hoverRow = 'hover:bg-muted/40 dark:hover:bg-muted';

const ROUTE_META = {
  '/community': { title: 'Dashboard' },
  '/community/match': { title: 'Match Workspace' },
  '/community/pipeline': { title: 'CRM Pipeline' },
  '/community/analytics': { title: 'Analytics' },
};

function resolveRouteMeta(pathname) {
  if (pathname.startsWith('/community/profile')) {
    return { title: 'Referral Profile' };
  }
  return ROUTE_META[pathname] || { title: 'Community CRM' };
}

function CommunityNavbarUtils() {
  return (
    <div className="flex items-center gap-2">
      <LanguageToggle />
      <DarkModeToggle />
    </div>
  );
}

export function CommunityTopNavbar({ onLogout, online = true }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const { headerMeta } = useCommunityLayout();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const routeMeta = resolveRouteMeta(location.pathname);
  const title = headerMeta?.title || routeMeta.title;
  const roleLabel = formatUserRoleLabel(user?.role);
  const avatarInitials = (user?.fullName || user?.email || 'CM')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    const onDocClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 bg-card/95 backdrop-blur-md border-b ${shellBorder} px-4 sm:px-6 shrink-0 pt-[env(safe-area-inset-top)]`}
    >
      {!online && (
        <div className="py-1.5 -mx-4 sm:-mx-6 px-4 sm:px-6 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
          You&apos;re offline. Changes will sync when connection returns.
        </div>
      )}
      <div className="h-[57px] box-border flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className={`${textHeading} font-semibold text-base sm:text-xl leading-tight truncate`}>
          {title}
        </h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <CommunityNavbarUtils />
        <div className={`hidden sm:flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
          >
            <HeaderUserAvatar initials={avatarInitials} />
            <div className="text-left leading-tight max-w-[140px]">
              <p className={`text-sm font-semibold ${textHeading} truncate`}>
                {user?.fullName || user?.email || 'Manager'}
              </p>
              <p className={`text-xs ${HEADER_ROLE_CLASS} truncate`}>{roleLabel}</p>
            </div>
          </button>
          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className={`absolute right-0 top-full mt-2 w-52 ${surfaceCard} rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40`}
              >
                <div className={`px-4 py-3 border-b ${shellBorder}`}>
                  <p className={`text-sm font-semibold ${textHeading} truncate`}>
                    {user?.fullName || 'Community Manager'}
                  </p>
                  <p className={`text-xs ${textBody} truncate`}>{user?.email || 'No email'}</p>
                </div>
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/community');
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                  >
                    <User className={`w-4 h-4 ${textBody}`} />
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigate('/community#referrals');
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                  >
                    <Settings className={`w-4 h-4 ${textBody}`} />
                    Referrals list
                  </button>
                </div>
                <div className={`border-t ${shellBorder} py-1`}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onLogout?.();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Log Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </div>
    </header>
  );
}

export function CommunityMobileNavbar({ features }) {
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = filterCommunityNavItems(COMMUNITY_NAV_ITEMS, features);

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border safe-area-pb">
      <div className="flex items-center">
        {navItems.map((item) => {
          const active = item.match(location.pathname);
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => {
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
              }}
              className={`flex-1 flex flex-col items-center justify-center pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] gap-1 relative transition-colors min-h-[56px] ${
                active
                  ? 'text-brand dark:text-brand-muted'
                  : 'text-muted-foreground'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-brand dark:bg-brand-muted rounded-full" />
              )}
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
