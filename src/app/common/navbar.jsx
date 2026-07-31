import { useNavigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuthContext } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { getMobileTabBarForRole, isMobileNavActive } from './navConfig';
import { navigateAppTab } from './navigateAppTab';
import { DiscoverTabIcon, DISCOVER_IG_LABEL_CLASS } from './DiscoverTabIcon';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

/** Matches Home header avatar (maroon + gold ring). */
export const HEADER_AVATAR_GRADIENT = 'linear-gradient(135deg, #6B1428, #8B2540)';
export const HEADER_ROLE_CLASS = 'text-xs text-[#7A5C20] dark:text-muted-foreground';

const ROLE_LABELS = {
  admin: 'Admin',
  staff: 'Staff',
  creator: 'Creator',
  candidate: 'Candidate',
  community_manager: 'Community Manager',
};

export function formatUserRoleLabel(role) {
  const key = String(role || 'CANDIDATE').toLowerCase();
  if (ROLE_LABELS[key]) return ROLE_LABELS[key];
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function HeaderUserAvatar({ initials, className = 'w-8 h-8 text-sm' }) {
  return (
    <div
      className={`${className} rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 ring-2 ring-[#E8D5A3] dark:ring-[#C4A052]/40`}
      style={{ background: HEADER_AVATAR_GRADIENT }}
    >
      {initials}
    </div>
  );
}

/** Brand logo for page headers (replaces generic heart icon). */
export function BrandNavMark({ className = 'h-7 w-7', onClick }) {
  const img = (
    <img
      src={brandLogoMark}
      alt="वाणी Connect"
      className={`object-contain ${className}`}
      width={28}
      height={28}
      decoding="async"
    />
  );
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex items-center justify-center w-9 h-9 rounded-xl flex-shrink-0 bg-[#FDF8F3] dark:bg-muted border border-[#E8D5A340] dark:border-border hover:opacity-90 transition-opacity shadow-sm"
      >
        {img}
      </button>
    );
  }
  return img;
}

/** Logo mark + wordmark — LandingPage fonts with clear brand two-tone. */
export function BrandNavLockup({ onClick, className = '' }) {
  const { darkMode } = useTheme();
  const brandFont = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const brandFontDevanagari = "'Noto Serif Devanagari', serif";
  // Light: maroon + gold (reads on cream). Dark: soft gold + cream (reads on navy).
  const titleColor = darkMode ? '#E8D5A3' : '#6B1428';
  const connectColor = darkMode ? '#FFFCF8' : '#B8860B';

  const content = (
    <>
      <img
        src={brandLogoMark}
        alt=""
        role="presentation"
        className="h-11 w-11 object-contain shrink-0"
        width={44}
        height={44}
        decoding="async"
      />
      <span className="whitespace-nowrap font-semibold leading-none text-[1.7rem] translate-y-[2px]">
        <span style={{ fontFamily: brandFontDevanagari, color: titleColor }}>वाणी</span>
        <span className="ml-[0.28em]" style={{ fontFamily: brandFont, color: connectColor }}>
          Connect
        </span>
      </span>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 min-w-0 hover:opacity-90 transition-opacity ${className}`}
        aria-label="वाणी Connect home"
      >
        {content}
      </button>
    );
  }

  return (
    <div className={`inline-flex items-center gap-1.5 min-w-0 ${className}`} aria-label="वाणी Connect">
      {content}
    </div>
  );
}

export function LanguageToggle() {
  const { i18n } = useTranslation();
  const isMarathi = i18n.language === 'mr';

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(isMarathi ? 'en' : 'mr')}
      title="Switch language"
      className="flex items-center rounded-full border border-[#E5E7EB] dark:border-border overflow-hidden text-xs font-medium h-10 flex-shrink-0"
    >
      <span className={`px-2.5 h-full flex items-center transition-colors ${!isMarathi ? 'bg-[#6B1428] text-white' : 'text-[#7A5C20] dark:text-muted-foreground hover:text-[#4A0D1C] dark:hover:text-foreground'}`}>
        EN
      </span>
      <span className={`px-2.5 h-full flex items-center transition-colors ${isMarathi ? 'bg-[#6B1428] text-white' : 'text-[#7A5C20] dark:text-muted-foreground hover:text-[#4A0D1C] dark:hover:text-foreground'}`}>
        मराठी
      </span>
    </button>
  );
}

/** Shared right-side header actions row (Home / Matches / Discover / Messages). */
export const HEADER_ACTIONS_CLASS = 'flex items-center gap-0.5 shrink-0';

/** Shared page-title header shell (Matches / Discover / Messages list). */
export const PAGE_HEADER_SHELL_CLASS = 'px-4 pt-[max(0.35rem,env(safe-area-inset-top))] pb-3';
export const PAGE_HEADER_ROW_CLASS = 'flex items-start justify-between gap-3 pt-3';

export function NavbarUtils() {
  return (
    <div className={HEADER_ACTIONS_CLASS}>
      <LanguageToggle />
      <NotificationsPopup />
      <DarkModeToggle bare />
    </div>
  );
}

/** Minimal header utils for edit screens — notifications + dark mode only, no language. */
export function EditHeaderUtils() {
  return (
    <div className={HEADER_ACTIONS_CLASS}>
      <NotificationsPopup />
      <DarkModeToggle bare />
    </div>
  );
}

function userInitial(user) {
  const name = String(user?.fullName || user?.name || '').trim();
  if (!name) return 'P';
  return name.charAt(0).toUpperCase();
}

/** Tab label under profile avatar — role name (Candidate / Creator). */
function profileTabRoleLabel(role) {
  return formatUserRoleLabel(role);
}

function ProfileTabButton({ item, active, onClick, user, role }) {
  const initial = userInitial(user);
  const label = profileTabRoleLabel(role);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={`${item.label}, ${label}`}
      className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 touch-manipulation select-none transition-colors active:scale-[0.97] py-1.5 ${
        active ? 'text-[#6B1428] dark:text-[#E8D5A3]' : 'text-[#8B7355] dark:text-muted-foreground'
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-11 h-8">
        <span
          className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold leading-none transition-colors ${
            active
              ? 'text-white ring-2 ring-[#6B1428] dark:ring-[#E8D5A3]'
              : 'text-[#6B5344] dark:text-muted-foreground bg-[#E8DDD4] dark:bg-elevated ring-1 ring-[#C4B5A5] dark:ring-border'
          }`}
          style={active ? { background: HEADER_AVATAR_GRADIENT } : undefined}
        >
          {initial}
        </span>
      </span>
      <span className={`text-[10px] leading-none truncate max-w-full px-0.5 ${active ? 'font-bold' : 'font-medium'}`}>
        {label}
      </span>
    </button>
  );
}

function DiscoverTabButton({ item, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={item.label}
      className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 touch-manipulation select-none transition-colors active:scale-[0.97] py-1.5 ${
        active
          ? 'text-[#6B1428] dark:text-[#E8D5A3]'
          : 'text-[#8B7355] dark:text-muted-foreground'
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-11 h-8 shrink-0">
        <DiscoverTabIcon active={active} variant="tab" />
      </span>
      <span
        className={`text-[10px] leading-none truncate max-w-full px-0.5 ${
          active
            ? `font-bold tracking-tight ${DISCOVER_IG_LABEL_CLASS}`
            : 'font-medium text-[#8B7355] dark:text-muted-foreground'
        }`}
      >
        {item.label}
      </span>
    </button>
  );
}

function TabButton({ item, active, onClick }) {
  const Icon = item.icon;
  const label = item.label;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={item.label}
      className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 touch-manipulation select-none transition-colors active:scale-[0.97] py-1.5 ${
        active
          ? 'text-[#6B1428] dark:text-[#E8D5A3]'
          : 'text-[#8B7355] dark:text-muted-foreground'
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-11 h-8">
        <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.35 : 1.9} aria-hidden="true" />
        {item.badge ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-[#FBF7F2] dark:ring-background">
            {item.badge}
          </span>
        ) : null}
      </span>

      <span className={`text-[10px] leading-none truncate max-w-full px-0.5 ${active ? 'font-bold' : 'font-medium'}`}>
        {label}
      </span>
    </button>
  );
}

/** True when an immersive full-screen chat thread is open (`/chat/:id`). */
export function isChatThreadRoute(pathname = '') {
  return /^\/chat\/[^/]+/.test(pathname);
}

/** Mobile PWA tab bar — docked edge-to-edge like YouTube (not floating). */
export function AppNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const role = user?.role || 'CANDIDATE';
  const { left, center, right } = getMobileTabBarForRole(role);

  // Installed PWAs can keep this mounted across navigations; never paint under a thread.
  if (isChatThreadRoute(location.pathname)) {
    return null;
  }

  const tabs = [...left, ...(center ? [center] : []), ...right];

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FBF7F2] dark:bg-background"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      aria-label="Primary"
      data-wani-pwa-tabbar
    >
      <div
        className="border-t border-[#E8DDD4]/90 dark:border-border mx-auto max-w-lg flex items-stretch px-0.5"
        style={{ height: PROFILE_PWA_TAB_NAV_HEIGHT }}
      >
        {tabs.map((item) => {
          const active = isMobileNavActive(location.pathname, item.path);
          const onClick = () => navigateAppTab(navigate, item.path, { pathname: location.pathname });

          if (item.profileTab) {
            return (
              <ProfileTabButton
                key={item.key}
                item={item}
                active={active}
                onClick={onClick}
                user={user}
                role={role}
              />
            );
          }

          if (item.discoverTab) {
            return (
              <DiscoverTabButton
                key={item.key}
                item={item}
                active={active}
                onClick={onClick}
              />
            );
          }

          return (
            <TabButton
              key={item.key}
              item={item}
              active={active}
              onClick={onClick}
            />
          );
        })}
      </div>
    </nav>
  );
}
