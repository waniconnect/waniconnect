import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getMyProfile } from '../../services/profileService';
import { useNavigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuthContext } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { getMobileTabBarForRole, isMobileNavActive } from './navConfig';
import { APP_MODE_WEDDING, resolveAppMode } from './appMode';
import { navigateAppTab } from './navigateAppTab';
import { DiscoverTabIcon, DISCOVER_IG_LABEL_CLASS } from './DiscoverTabIcon';
import {
  TAB_BAR_DRAG_THRESHOLD,
  enlargedLensWidth,
  lensFollowingPointer,
  measureTabElement,
  nearestTabIndex,
  nextTabBarCompact,
  prefersReducedTabBarMotion,
  readTabLensMemory,
  readTabLensMotion,
  stepLiquidLens,
  tabBubbleTint,
  writeTabLensMemory,
} from './liquidTabBar';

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

/** Compact language control — shows the language you'll switch to. */
export function LanguageToggle({ light = false } = {}) {
  const { i18n } = useTranslation();
  const isMarathi = String(i18n.language || 'en').startsWith('mr');
  const nextIsMarathi = !isMarathi;
  const nextLabel = nextIsMarathi ? 'मराठी' : 'English';

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(isMarathi ? 'en' : 'mr')}
      title={`Switch to ${nextLabel}`}
      aria-label={`Switch to ${nextLabel}`}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
        light
          ? 'text-white hover:bg-white/15'
          : 'text-[#4A0D1C] hover:bg-black/[0.06] dark:text-[#E8D5A3] dark:hover:bg-white/10'
      }`}
    >
      <span
        className={`leading-none select-none ${
          nextIsMarathi ? 'text-[1.4rem]' : 'text-[15px] tracking-[0.06em]'
        }`}
        style={{
          fontWeight: 900,
          WebkitTextStroke: '0.55px currentColor',
          paintOrder: 'stroke fill',
          ...(nextIsMarathi
            ? { fontFamily: "'Noto Serif Devanagari', 'Noto Sans Devanagari', serif" }
            : { fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }),
        }}
      >
        {nextIsMarathi ? 'म' : 'EN'}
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

function primaryProfilePhotoUrl(profile) {
  const photos = Array.isArray(profile?.photos) ? profile.photos : [];
  const primary = photos.find((photo) => photo?.isPrimary && String(photo?.url || '').trim())
    || photos.find((photo) => String(photo?.url || '').trim());
  return String(primary?.url || '').trim();
}

/** Tab label under profile avatar — role name (Candidate / Creator). */
/** YouTube-style tab contrast: near-black / white active, mid-gray inactive. */
const TAB_ACTIVE_CLASS = 'text-[#111111] dark:text-white';
const TAB_INACTIVE_CLASS = 'text-[#8E8E93] dark:text-[#8E8E93]';

function profileTabRoleLabel(role) {
  return formatUserRoleLabel(role);
}

function ProfileTabButton({ item, active, selected = active, onClick, user, role, photoUrl = '', weddingMode = false }) {
  const initial = userInitial(user);
  const label = profileTabRoleLabel(role);
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = Boolean(photoUrl) && !photoFailed;

  return (
    <button
      type="button"
      data-wani-tab=""
      onClick={onClick}
      aria-current={selected ? 'page' : undefined}
      aria-label={`${item.label}, ${label}`}
      className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-[2px] touch-manipulation select-none transition-colors py-1 ${
        active ? (weddingMode ? 'text-[#6B1428] dark:text-[#E8D5A3]' : TAB_ACTIVE_CLASS) : TAB_INACTIVE_CLASS
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-11 h-7">
        {showPhoto ? (
          <img
            src={photoUrl}
            alt=""
            className={`w-[26px] h-[26px] rounded-full object-cover ${active ? 'ring-[1.5px] ring-white/90' : ''}`}
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <span
            className={`w-[26px] h-[26px] rounded-full inline-flex items-center justify-center text-[11px] font-bold leading-none transition-colors ${
              active
                ? `text-white ring-[1.5px] ${weddingMode ? 'ring-[#6B1428]' : 'ring-white/90'}`
                : 'text-[#8E8E93] dark:text-[#8E8E93] bg-[#E5E5EA] dark:bg-[#3A3A3C]'
            }`}
            style={active ? { background: HEADER_AVATAR_GRADIENT } : undefined}
          >
            {initial}
          </span>
        )}
      </span>
      <span className={`wani-tab-label text-[11px] leading-none truncate max-w-full px-0.5 ${active ? 'font-medium' : 'font-normal'}`}>
        {label}
      </span>
    </button>
  );
}

function DiscoverTabButton({ item, active, selected = active, onClick }) {
  return (
    <button
      type="button"
      data-wani-tab=""
      onClick={onClick}
      aria-current={selected ? 'page' : undefined}
      aria-label={item.label}
      className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-[2px] touch-manipulation select-none transition-colors py-1 ${
        active ? TAB_ACTIVE_CLASS : TAB_INACTIVE_CLASS
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-11 h-7 shrink-0">
        <DiscoverTabIcon active={active} variant="tab" className="!w-[26px] !h-[26px]" />
      </span>
      <span
        className={`wani-tab-label text-[11px] leading-none truncate max-w-full px-0.5 ${
          active
            ? `font-medium tracking-tight ${DISCOVER_IG_LABEL_CLASS}`
            : 'font-normal'
        }`}
      >
        {item.label}
      </span>
    </button>
  );
}

/**
 * Tab icons share one geometry for idle (outline) and active (filled),
 * so selection only changes weight/fill — not the silhouette.
 */
function HomeTabIcon({ active = false, className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {active ? (
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12.03 2.72a1.35 1.35 0 0 0-1.76 0L2.85 9.55c-.5.42-.18 1.2.47 1.2H5v8.75A1.5 1.5 0 0 0 6.5 21h11A1.5 1.5 0 0 0 19 19.5V10.75h1.68c.65 0 .97-.78.47-1.2l-7.42-6.83zM9.5 14.5h5V21h-5z"
        />
      ) : (
        <>
          <path
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.32 10.75 12.03 2.72l8.71 8.03"
          />
          <path
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M5 10.75V19.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V10.75"
          />
          <path
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.5 21v-6.5h5V21"
          />
        </>
      )}
    </svg>
  );
}

function StrokeTabIcon({ active = false, className = '', children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        strokeWidth={active ? 2.15 : 1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </g>
    </svg>
  );
}

function PlanTabIcon({ active = false, className = '' }) {
  return (
    <StrokeTabIcon active={active} className={className}>
      <path d="M8 4h8a2 2 0 0 1 2 2v14l-6-3-6 3V6a2 2 0 0 1 2-2z" />
      <path d="M9 9h6" />
      <path d="M9 12.5h4" />
    </StrokeTabIcon>
  );
}

function FindTabIcon({ active = false, className = '' }) {
  return (
    <StrokeTabIcon active={active} className={className}>
      <circle cx="11" cy="11" r="6.25" />
      <path d="M16 16.5 20 20.5" />
    </StrokeTabIcon>
  );
}

function InboxTabIcon({ active = false, className = '' }) {
  return (
    <StrokeTabIcon active={active} className={className}>
      <path d="M4.5 7.5h15v10.5a1.5 1.5 0 0 1-1.5 1.5h-12a1.5 1.5 0 0 1-1.5-1.5V7.5z" />
      <path d="M4.5 7.5 12 13l7.5-5.5" />
    </StrokeTabIcon>
  );
}

const TAB_ICONS = {
  home: HomeTabIcon,
  weddingHome: HomeTabIcon,
  weddingPlan: PlanTabIcon,
  weddingFind: FindTabIcon,
  weddingInbox: InboxTabIcon,
};

function TabButton({ item, active, selected = active, onClick, weddingMode = false }) {
  const { t } = useTranslation();
  const Icon = item.icon;
  const label = t(`nav.${item.key}`, { defaultValue: item.label });
  const CustomIcon = TAB_ICONS[item.key];
  const activeClass = weddingMode ? 'text-[#6B1428] dark:text-[#E8D5A3]' : TAB_ACTIVE_CLASS;

  return (
    <button
      type="button"
      data-wani-tab=""
      onClick={onClick}
      aria-current={selected ? 'page' : undefined}
      aria-label={item.label}
      className={`relative flex-1 min-w-0 flex flex-col items-center justify-center gap-[2px] touch-manipulation select-none transition-colors py-1 ${
        active ? activeClass : TAB_INACTIVE_CLASS
      }`}
    >
      <span className="relative inline-flex items-center justify-center w-11 h-7">
        {CustomIcon ? (
          <CustomIcon active={active} className="w-[25px] h-[25px]" />
        ) : (
          <Icon
            className="w-[25px] h-[25px]"
            strokeWidth={active ? 2.15 : 1.7}
            fill="none"
            aria-hidden="true"
          />
        )}
        {item.badge ? (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-white/80 dark:ring-black/50">
            {item.badge}
          </span>
        ) : null}
      </span>

      <span className={`wani-tab-label text-[11px] leading-none truncate max-w-full px-0.5 ${active ? 'font-medium' : 'font-normal'}`}>
        {label}
      </span>
    </button>
  );
}

/** True when an immersive full-screen chat thread is open (`/chat/:id`). */
export function isChatThreadRoute(pathname = '') {
  return /^\/chat\/[^/]+/.test(pathname);
}

/**
 * Mobile PWA tab bar — in-flow flex child (not `position: fixed`).
 * Parent must be a column `.wani-app-shell` so cream `paddingBottom` reaches the
 * home indicator on iOS standalone (where 100dvh alone leaves a bottom gap).
 * The visible bar is a floating liquid-glass capsule; the dock stays in flow so
 * page scroll areas and snap heights do not change.
 */
export function AppNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const role = user?.role || 'CANDIDATE';
  const weddingMode = resolveAppMode(location.pathname) === APP_MODE_WEDDING;
  const { left, center, right } = getMobileTabBarForRole(role, weddingMode ? APP_MODE_WEDDING : undefined);
  const pillRef = useRef(null);
  const lensElRef = useRef(null);
  const scrollTops = useRef(new WeakMap());
  const lensRef = useRef(readTabLensMotion() || { x: 0, w: 0, vx: 0, vw: 0, traveling: false, ready: false });
  const targetRef = useRef(null);
  const rafRef = useRef(0);
  const springAtRef = useRef(0);
  const travelingRef = useRef(Boolean(readTabLensMotion()?.traveling));
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const pendingIndexRef = useRef(null);
  const lensReadyRef = useRef(Boolean(readTabLensMemory()?.ready));
  const [compact, setCompact] = useState(false);
  const [instantSize, setInstantSize] = useState(false);
  const [lensReady, setLensReady] = useState(() => Boolean(readTabLensMemory()?.ready));
  const [lensMoving, setLensMoving] = useState(() => Boolean(readTabLensMotion()?.traveling));
  const [dragging, setDragging] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(null);
  const hideBar = isChatThreadRoute(location.pathname);
  const tabs = [...left, ...(center ? [center] : []), ...right];
  const [tabPhotoUrl, setTabPhotoUrl] = useState(() => {
    try {
      return sessionStorage.getItem('wani.tabPhoto') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (!user?.id) return undefined;
    let cancelled = false;
    getMyProfile()
      .then((profile) => {
        if (cancelled) return;
        const ownProfile = !profile?.candidateUserId || profile.candidateUserId === user.id || role === 'CANDIDATE';
        const url = ownProfile ? primaryProfilePhotoUrl(profile) : '';
        setTabPhotoUrl(url);
        try {
          if (url) sessionStorage.setItem('wani.tabPhoto', url);
          else sessionStorage.removeItem('wani.tabPhoto');
        } catch {
          // Ignore storage failures; the tab can still show the photo for this session.
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id, role]);

  const paintLens = useCallback((next) => {
    const el = lensElRef.current;
    if (!el || !next?.ready) return;
    el.style.width = `${next.w}px`;
    el.style.transform = `translate3d(${next.x}px, -50%, 0)`;
  }, []);

  const paintBarFill = useCallback(() => {
    const pill = pillRef.current;
    const lens = lensElRef.current;
    const shell = pill?.closest('.wani-app-shell');
    if (!pill || !shell) return;
    const background = window.getComputedStyle(shell).backgroundColor;
    const dark = document.documentElement.classList.contains('dark');
    pill.style.background = background;
    if (lens && !lens.classList.contains('is-moving') && !lens.classList.contains('is-dragging')) {
      lens.style.background = tabBubbleTint(background, dark);
    } else if (lens) {
      lens.style.background = '';
    }
  }, []);

  const magnifyTabsUnderLens = useCallback((next, active) => {
    const pill = pillRef.current;
    if (!pill) return;
    const tabs = pill.querySelectorAll('[data-wani-tab]');
    if (!active || !next?.ready) {
      tabs.forEach((tab) => {
        tab.style.transform = '';
      });
      return;
    }
    const left = next.x - 4;
    const right = next.x + next.w + 4;
    tabs.forEach((tab) => {
      const center = tab.offsetLeft + tab.offsetWidth / 2;
      tab.style.transform = center >= left && center <= right ? 'scale(1.12)' : '';
    });
  }, []);

  const publishLens = useCallback((next, magnify = false) => {
    lensRef.current = next;
    paintLens(next);
    writeTabLensMemory(next);
    magnifyTabsUnderLens(next, magnify);
    const ready = Boolean(next?.ready);
    if (lensReadyRef.current !== ready) {
      lensReadyRef.current = ready;
      setLensReady(ready);
    }
  }, [magnifyTabsUnderLens, paintLens]);

  const stopSpring = useCallback((keepVelocity = false) => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    travelingRef.current = false;
    springAtRef.current = 0;
    if (!keepVelocity && lensRef.current?.ready) {
      lensRef.current = { ...lensRef.current, vx: 0, vw: 0, traveling: false };
    }
  }, []);

  const setTraveling = useCallback((next) => {
    const pill = pillRef.current;
    const lens = lensElRef.current;
    pill?.classList.toggle('is-lens-live', Boolean(next) || Boolean(dragRef.current?.dragging));
    lens?.classList.toggle('is-moving', Boolean(next));
    setLensMoving((current) => (current === Boolean(next) ? current : Boolean(next)));
    paintBarFill();
  }, [paintBarFill]);

  const springTo = useCallback((target) => {
    targetRef.current = target;
    const keepVelocity = travelingRef.current || Math.abs(lensRef.current?.vx || 0) > 1;
    stopSpring(keepVelocity);
    if (!lensRef.current.ready || prefersReducedTabBarMotion()) {
      publishLens({ ...target, vx: 0, vw: 0, traveling: false, ready: true });
      setTraveling(false);
      return;
    }
    travelingRef.current = true;
    setTraveling(true);
    springAtRef.current = performance.now();
    const tick = (now) => {
      const goal = targetRef.current;
      if (!goal) return;
      const dt = springAtRef.current ? now - springAtRef.current : 16;
      springAtRef.current = now;
      const next = stepLiquidLens(lensRef.current, goal, dt);
      publishLens({
        x: next.x,
        w: next.w,
        vx: next.vx,
        vw: next.vw,
        traveling: !next.done,
        ready: true,
      }, !next.done);
      if (next.done) {
        rafRef.current = 0;
        travelingRef.current = false;
        pendingIndexRef.current = null;
        setTraveling(false);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [publishLens, setTraveling, stopSpring]);

  const measureTabAt = useCallback((index) => {
    const pill = pillRef.current;
    if (!pill) return null;
    const tab = pill.querySelectorAll('[data-wani-tab]')[index];
    return measureTabElement(pill, tab);
  }, []);

  const measureActiveLens = useCallback(() => {
    const pill = pillRef.current;
    if (!pill) return null;
    const active = pill.querySelector('[aria-current="page"]');
    return measureTabElement(pill, active);
  }, []);

  const measureTravelTarget = useCallback(() => {
    if (pendingIndexRef.current != null) {
      return measureTabAt(pendingIndexRef.current) || measureActiveLens();
    }
    return measureActiveLens();
  }, [measureActiveLens, measureTabAt]);

  useEffect(() => {
    setCompact(false);
    setPreviewIndex(null);
    setInstantSize(true);
    const frame = window.requestAnimationFrame(() => setInstantSize(false));
    return () => window.cancelAnimationFrame(frame);
  }, [location.pathname]);

  useEffect(() => {
    paintBarFill();
    const root = document.documentElement;
    const observer = new MutationObserver(() => paintBarFill());
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [location.pathname, paintBarFill]);

  useEffect(() => {
    if (hideBar) return undefined;
    const pill = pillRef.current;
    const shell = pill?.closest('.wani-app-shell');
    if (!shell) return undefined;

    const onScroll = (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      const top = target.scrollTop;
      const previous = scrollTops.current.has(target) ? scrollTops.current.get(target) : 0;
      scrollTops.current.set(target, top);
      setCompact((current) => nextTabBarCompact(current, top, top - previous));
    };

    shell.addEventListener('scroll', onScroll, true);
    return () => shell.removeEventListener('scroll', onScroll, true);
  }, [hideBar, location.pathname]);

  useLayoutEffect(() => {
    if (hideBar) return undefined;
    const pill = pillRef.current;
    if (!pill) return undefined;
    if (dragRef.current?.dragging) return undefined;

    paintLens(lensRef.current);
    paintBarFill();
    const measured = measureActiveLens();
    if (!measured) {
      publishLens({ ...lensRef.current, ready: false });
      return undefined;
    }
    pendingIndexRef.current = null;
    const motion = readTabLensMotion();
    const alreadyTraveling = travelingRef.current || motion?.traveling;
    if (alreadyTraveling && lensRef.current.ready) {
      lensRef.current = {
        ...lensRef.current,
        vx: motion?.vx ?? lensRef.current.vx ?? 0,
        vw: motion?.vw ?? lensRef.current.vw ?? 0,
        traveling: true,
        ready: true,
      };
      springTo(measured);
    } else if (
      lensRef.current.ready
      && Math.abs((lensRef.current.x || 0) - measured.x) < 0.6
      && Math.abs((lensRef.current.w || 0) - measured.w) < 0.6
    ) {
      publishLens({ ...measured, vx: 0, vw: 0, traveling: false, ready: true });
    } else {
      springTo(measured);
    }
    return () => {
      writeTabLensMemory({
        ...lensRef.current,
        traveling: travelingRef.current,
      });
      stopSpring(true);
      magnifyTabsUnderLens(lensRef.current, false);
    };
  }, [hideBar, location.pathname, role, weddingMode, magnifyTabsUnderLens, measureActiveLens, paintBarFill, paintLens, publishLens, springTo, stopSpring]);

  useLayoutEffect(() => {
    if (hideBar) return undefined;
    const pill = pillRef.current;
    if (!pill) return undefined;

    const followResize = () => {
      if (dragRef.current?.dragging) return;
      const measured = measureTravelTarget();
      if (!measured) return;
      if (travelingRef.current) {
        targetRef.current = measured;
        return;
      }
      setLensMoving(false);
      publishLens({ ...measured, vx: 0, vw: 0, traveling: false }, false);
    };

    paintBarFill();
    followResize();
    let followRaf = 0;
    const followUntil = performance.now() + 320;
    const followFrame = (now) => {
      followResize();
      if (now < followUntil) followRaf = window.requestAnimationFrame(followFrame);
    };
    followRaf = window.requestAnimationFrame(followFrame);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(followResize) : null;
    observer?.observe(pill);
    window.addEventListener('resize', followResize);
    pill.addEventListener('transitionend', followResize);
    return () => {
      if (followRaf) window.cancelAnimationFrame(followRaf);
      observer?.disconnect();
      window.removeEventListener('resize', followResize);
      pill.removeEventListener('transitionend', followResize);
    };
  }, [hideBar, location.pathname, compact, role, weddingMode, measureTravelTarget, paintBarFill, publishLens]);

  const tabCenters = () => {
    const pill = pillRef.current;
    if (!pill) return [];
    return [...pill.querySelectorAll('[data-wani-tab]')].map((tab) => {
      const box = tab.getBoundingClientRect();
      return box.left + box.width / 2;
    });
  };

  const onPointerDown = (event) => {
    if (event.button != null && event.button !== 0) return;
    suppressClickRef.current = false;
    dragRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
    };
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    const pill = pillRef.current;
    if (!drag || drag.id !== event.pointerId || !pill) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.dragging) {
      if (Math.abs(dx) < TAB_BAR_DRAG_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
      drag.dragging = true;
      drag.restW = measureActiveLens()?.w || 56;
      suppressClickRef.current = true;
      setDragging(true);
      stopSpring();
      try {
        pill.setPointerCapture(event.pointerId);
      } catch {
        // Some browsers reject capture after the pointer already moved.
      }
    }
    event.preventDefault();
    const pillBox = pill.getBoundingClientRect();
    const restW = drag.restW || lensRef.current.w || measureActiveLens()?.w || 56;
    const width = enlargedLensWidth(restW, pillBox.width);
    publishLens({
      ...lensFollowingPointer(pillBox, event.clientX, width),
      vx: 0,
      vw: 0,
      traveling: false,
    }, true);
    const nextPreview = nearestTabIndex(tabCenters(), event.clientX);
    setPreviewIndex((current) => (current === nextPreview ? current : nextPreview));
    setTraveling(true);
  };

  const finishDrag = (event) => {
    const drag = dragRef.current;
    if (!drag || (event && drag.id !== event.pointerId)) return;
    dragRef.current = null;
    if (!drag.dragging) return;
    setDragging(false);
    const index = nearestTabIndex(tabCenters(), event?.clientX ?? drag.startX);
    setPreviewIndex(index);
    const item = tabs[index];
    const measured = measureActiveLens();
    if (item && !isMobileNavActive(location.pathname, item.path)) {
      pendingIndexRef.current = index;
      navigateAppTab(navigate, item.path, { pathname: location.pathname });
      return;
    }
    if (measured) springTo(measured);
    else magnifyTabsUnderLens(lensRef.current, false);
    setPreviewIndex(null);
  };

  const onTabClick = (path, index) => {
    if (suppressClickRef.current) return;
    pendingIndexRef.current = index;
    const measured = measureTabAt(index);
    if (measured) springTo(measured);
    navigateAppTab(navigate, path, { pathname: location.pathname });
  };

  // Installed PWAs can keep this mounted across navigations; never paint under a thread.
  if (hideBar) {
    return null;
  }

  return (
    <nav
      className="wani-liquid-dock lg:hidden shrink-0 z-40"
      style={{ paddingBottom: 'max(0.7rem, env(safe-area-inset-bottom, 0px))' }}
      aria-label="Primary"
      data-wani-pwa-tabbar
      data-compact={compact ? 'true' : 'false'}
    >
      <div
        ref={pillRef}
        className={`wani-liquid-tabbar${compact ? ' is-compact' : ''}${instantSize ? ' is-instant-size' : ''}${weddingMode ? ' is-wedding' : ''}${lensMoving || dragging ? ' is-lens-live' : ''}`}
        style={{ height: compact ? '3.35rem' : PROFILE_PWA_TAB_NAV_HEIGHT }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }}
      >
        <span
          ref={lensElRef}
          className={`wani-liquid-lens${lensReady ? ' is-ready' : ''}${lensMoving ? ' is-moving' : ''}${dragging ? ' is-dragging' : ''}`}
          aria-hidden="true"
        />
        {tabs.map((item, index) => {
          const selected = isMobileNavActive(location.pathname, item.path);
          const active = previewIndex == null ? selected : previewIndex === index;
          const onClick = () => onTabClick(item.path, index);

          if (item.profileTab) {
            return (
              <ProfileTabButton
                key={item.key}
                item={item}
                active={active}
                selected={selected}
                onClick={onClick}
                user={user}
                role={role}
                photoUrl={tabPhotoUrl}
                weddingMode={weddingMode}
              />
            );
          }

          if (item.discoverTab) {
            return (
              <DiscoverTabButton
                key={item.key}
                item={item}
                active={active}
                selected={selected}
                onClick={onClick}
              />
            );
          }

          return (
            <TabButton
              key={item.key}
              item={item}
              active={active}
              selected={selected}
              weddingMode={weddingMode}
              onClick={onClick}
            />
          );
        })}
      </div>
    </nav>
  );
}
