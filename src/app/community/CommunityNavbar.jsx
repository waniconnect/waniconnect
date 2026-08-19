import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, Menu, Settings, User } from 'lucide-react';
import { resolvePartnerRouteMeta } from './communityPartnerNav';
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

function CommunityNavbarUtils() {
  return (
    <div className="flex items-center gap-2">
      <LanguageToggle />
      <DarkModeToggle />
    </div>
  );
}

export function CommunityTopNavbar({ onLogout, online = true, onMenuClick }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const { headerMeta, groupName } = useCommunityLayout();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const title = headerMeta?.title || resolvePartnerRouteMeta(location.pathname);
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
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden w-10 h-10 flex items-center justify-center rounded-xl border border-border hover:bg-muted/40 shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className={`${textHeading} font-semibold text-base sm:text-xl leading-tight truncate`}>
              {title}
            </h1>
            {groupName && location.pathname === '/community' ? (
              <p className="text-[11px] text-muted-foreground truncate hidden sm:block">{groupName}</p>
            ) : null}
          </div>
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
                        navigate('/community/settings');
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                    >
                      <Settings className={`w-4 h-4 ${textBody}`} />
                      Settings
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
