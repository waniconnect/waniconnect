import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, Settings, User } from 'lucide-react';
import { COMMUNITY_NAV_ITEMS } from './CommunitySidebar';
import { useCommunityLayout } from './communityLayoutContext';
import { useAuthContext } from '../../context/AuthContext';
import {
  LanguageToggle,
  formatUserRoleLabel,
  HeaderUserAvatar,
  HEADER_ROLE_CLASS,
} from '../common/navbar';
import { DarkModeToggle } from '../components/DarkModeToggle';

const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';

const ROUTE_META = {
  '/community': { title: 'Dashboard', subtitle: 'Stats, referrals, team & intros' },
  '/community/match': { title: 'Match Workspace', subtitle: 'Compare profiles · suggest intros' },
  '/community/pipeline': { title: 'CRM Pipeline', subtitle: 'Stages · assignments · follow-ups' },
};

function resolveRouteMeta(pathname) {
  if (pathname.startsWith('/community/profile')) {
    return { title: 'Referral Profile', subtitle: 'View biodata · notes · CRM status' };
  }
  return ROUTE_META[pathname] || { title: 'Community CRM', subtitle: 'Partner network portal' };
}

function CommunityNavbarUtils() {
  return (
    <div className="flex items-center gap-2">
      <DarkModeToggle />
      <LanguageToggle />
    </div>
  );
}

export function CommunityTopNavbar({ onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const { headerMeta, groupName } = useCommunityLayout();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  const routeMeta = resolveRouteMeta(location.pathname);
  const title = headerMeta?.title || routeMeta.title;
  const subtitle = headerMeta?.subtitle || routeMeta.subtitle;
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
      className={`bg-white dark:bg-[#1c1f2e] border-b ${shellBorder} px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0`}
    >
      <div className="min-w-0">
        <h1 className={`${textHeading} font-semibold text-base sm:text-xl leading-tight truncate`}>
          {title}
        </h1>
        <p className={`${textBody} text-xs sm:text-sm hidden sm:block truncate`}>
          {groupName ? `${groupName} · ${subtitle}` : subtitle}
        </p>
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
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f] transition-colors"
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
    </header>
  );
}

export function CommunityMobileNavbar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-[#1c1f2e] border-t border-[#E5E7EB] dark:border-[#2d3148] safe-area-pb">
      <div className="flex items-center">
        {COMMUNITY_NAV_ITEMS.map((item) => {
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
              className={`flex-1 flex flex-col items-center justify-center pt-2 pb-3 gap-1 relative transition-colors ${
                active ? 'text-[#6B1428] dark:text-[#E8D5A3]' : 'text-[#9CA3AF] dark:text-[#6b7280]'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-[#6B1428] dark:bg-[#C4A052] rounded-full" />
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
