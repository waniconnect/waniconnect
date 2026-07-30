import { noteHistoryEvent, setHistoryNavSource } from './historyDebug';

/**
 * Navigation model (tabbed PWA):
 * - Bottom-bar tabs: replace onto the tab root; record active tab.
 * - Chat threads: replace onto /chat/:id (never push on top of /chat).
 * - Content drill-ins (other profiles, …): push with returnTo so browser Back
 *   returns to the page you came from.
 * - Utility screens (Notifications today; Settings later): REPLACE the tip and
 *   store returnTo for in-app Back — do not push (avoids Safari peek under tabs).
 * - Leaving a non-tab tip via the tab bar: pop push-drill-ins if needed, then
 *   replace onto the destination tab.
 * - AppHistoryGuard only syncs wani.activeTab — it must not rewrite history.
 */

/** Routes opened with replace + returnTo (native-like utilities, not content). */
const UTILITY_REPLACE_PATHS = new Set([
  '/notifications',
]);

const APP_SHELL_TAB_PATHS = new Set([
  '/home',
  '/matches',
  '/network',
  '/search',
  '/chat',
  '/profile/me/view',
]);

const PRIMARY_TAB_PATHS = new Set([
  ...APP_SHELL_TAB_PATHS,
  '/settings',
]);

const ACTIVE_TAB_KEY = 'wani.activeTab';

export function normalizeAppPath(path = '') {
  const clean = String(path).split('?')[0].split('#')[0];
  if (!clean || clean === '/') return '/home';
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
}

export function isAppShellTab(path) {
  return APP_SHELL_TAB_PATHS.has(normalizeAppPath(path));
}

export function isChatThreadPath(path) {
  return /^\/chat\/[^/]+$/.test(normalizeAppPath(path));
}

export function isPrimaryTabPath(path) {
  return PRIMARY_TAB_PATHS.has(normalizeAppPath(path));
}

export function isUtilityReplacePath(path) {
  return UTILITY_REPLACE_PATHS.has(normalizeAppPath(path));
}

export function isDrillInPath(path) {
  const normalized = normalizeAppPath(path);
  if (!normalized || isAppShellTab(normalized)) return false;
  if (isChatThreadPath(normalized)) return false;
  if (
    normalized.startsWith('/admin')
    || normalized.startsWith('/staff')
    || normalized.startsWith('/community')
    || normalized === '/login'
    || normalized === '/welcome'
    || normalized === '/signup'
    || normalized === '/forgot-password'
  ) {
    return false;
  }
  return true;
}

export function getHistoryIdx() {
  if (typeof window === 'undefined') return 0;
  const idx = window.history.state?.idx;
  if (typeof idx === 'number') return idx;
  try {
    const navIdx = window.navigation?.currentEntry?.index;
    if (typeof navIdx === 'number') return navIdx;
  } catch {
    // ignore
  }
  return 0;
}

export function canNavigateBack() {
  if (getHistoryIdx() > 0) return true;
  try {
    if (typeof window.navigation?.canGoBack === 'boolean') {
      return window.navigation.canGoBack;
    }
  } catch {
    // ignore
  }
  return false;
}

export function getActiveTab() {
  try {
    const stored = sessionStorage.getItem(ACTIVE_TAB_KEY);
    if (stored && isAppShellTab(stored)) return normalizeAppPath(stored);
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    const path = normalizeAppPath(window.location.pathname);
    if (isAppShellTab(path)) return path;
    if (isChatThreadPath(path)) return '/chat';
  }
  return '/home';
}

export function setActiveTab(path) {
  const normalized = normalizeAppPath(path);
  const tab = isChatThreadPath(normalized) ? '/chat' : normalized;
  if (!isAppShellTab(tab)) return;
  try {
    sessionStorage.setItem(ACTIVE_TAB_KEY, tab);
  } catch {
    // ignore
  }
}

export function shellReturnPath(pathname = '') {
  const normalized = normalizeAppPath(pathname);
  if (isAppShellTab(normalized)) return normalized;
  if (isChatThreadPath(normalized)) return normalized; // keep conversation URL
  if (normalized === '/settings' || normalized === '/notifications') {
    return '/profile/me/view';
  }
  if (normalized === '/profile/me/edit' || normalized === '/profile/verification') {
    return '/profile/me/view';
  }
  if (normalized.startsWith('/profile/')) return '/home';
  return getActiveTab();
}

const TAB_LOCATION_STATE = { __waniTab: true, __waniTabRoot: true };

function tagNav(source) {
  setHistoryNavSource(source);
  noteHistoryEvent('app-nav', { appSource: source });
}

/**
 * Leave Settings/notifications/etc. for a bottom-tab root.
 *
 * Proven by history dump (Candidate → Settings → Matches):
 * 1) navigateDrillIn pushState creates /settings on top of Candidate.
 * 2) Popping Settings then PUSH Matches left Candidate under Matches, so
 *    edge-swipe from Matches revealed another bottom tab.
 * 3) After pop, REPLACE the revealed shell with the destination tab instead.
 * 4) Do NOT push again to "truncate" forward — that stacked /home on /home.
 *    Forward into a dismissed drill-in is left to the browser (no post-POP bounce).
 */
async function leaveDrillInForTab(navigate, to) {
  tagNav(`leaveDrillInForTab:start→${to}`);
  for (let i = 0; i < 8; i += 1) {
    const current = normalizeAppPath(
      typeof window !== 'undefined' ? window.location.pathname : '',
    );
    if (!isDrillInPath(current)) break;
    // Only pop within React Router's session stack (idx), not the full browser
    // back stack — otherwise we can exit the PWA when Settings replaced idx 0.
    if (getHistoryIdx() <= 0) break;
    tagNav(`leaveDrillInForTab:pop(${current})`);
    // eslint-disable-next-line no-await-in-loop
    await navigate(-1);
  }

  setActiveTab(to);
  const landed = normalizeAppPath(
    typeof window !== 'undefined' ? window.location.pathname : '',
  );
  // Always replace (never push onto Candidate/Home/…). Push was what made
  // Matches←Candidate an edge-swipe pair after leaving Settings.
  tagNav(`leaveDrillInForTab:replace(${landed}→${to})`);
  navigate(to, { replace: true, state: TAB_LOCATION_STATE });
}

/** Bottom bar / sidebar — replace onto tab root and remember it. */
export function navigateAppTab(navigate, path, opts = {}) {
  const to = normalizeAppPath(path);
  const from = normalizeAppPath(opts.pathname || (typeof window !== 'undefined' ? window.location.pathname : ''));

  setActiveTab(to);
  if (to === from) return;

  // Utility replace screens (Notifications): just replace the tip — they were
  // never pushed, so popping would walk into unrelated earlier history.
  if (isUtilityReplacePath(from)) {
    tagNav(`navigateAppTab:utility→tab(${from}→${to})`);
    navigate(to, { replace: true, state: TAB_LOCATION_STATE });
    return;
  }

  if (isDrillInPath(from)) {
    tagNav(`navigateAppTab:drill→tab(${from}→${to})`);
    void leaveDrillInForTab(navigate, to);
    return;
  }

  tagNav(`navigateAppTab:replace(${from}→${to})`);
  navigate(to, { replace: true, state: TAB_LOCATION_STATE });
}

/**
 * Content drill-in (other profiles, etc.): push by default so browser Back works.
 * Pass replace:true only when the caller opts in.
 */
export function navigateDrillIn(navigate, to, opts = {}) {
  const fromPath = opts.fromPath
    || (typeof window !== 'undefined' ? window.location.pathname : '/home');
  const returnTo = opts.returnTo || shellReturnPath(fromPath);
  const useReplace = opts.replace === true || isUtilityReplacePath(to);
  tagNav(`navigateDrillIn:${fromPath}→${to}:replace=${useReplace}`);
  navigate(to, {
    replace: useReplace,
    state: {
      ...(opts.state && typeof opts.state === 'object' ? opts.state : {}),
      returnTo,
      __waniDrill: true,
      ...(useReplace ? { __waniUtility: true } : {}),
    },
  });
}

/**
 * Native-like utility screen: always REPLACE the current tip and stash returnTo
 * for the in-app Back button (not browser edge-swipe).
 */
export function navigateUtility(navigate, to, opts = {}) {
  navigateDrillIn(navigate, to, { ...opts, replace: true });
}

/**
 * Leave a drill-in. When returnTo is known (chat thread, matches section),
 * go there with replace so we never skip the conversation for the list.
 */
export function navigateBack(navigate, {
  fallback = '/home',
  returnTo,
} = {}) {
  const target = typeof returnTo === 'string' && returnTo.trim() ? returnTo.trim() : '';
  if (target) {
    const pathOnly = normalizeAppPath(target);
    const hasQuery = target.includes('?');
    if (isAppShellTab(pathOnly) && !hasQuery) {
      navigateAppTab(navigate, pathOnly);
      return;
    }
    navigate(target, { replace: true });
    if (isChatThreadPath(pathOnly)) setActiveTab('/chat');
    return;
  }

  if (canNavigateBack()) {
    navigate(-1);
    return;
  }

  navigateAppTab(navigate, normalizeAppPath(fallback));
}
