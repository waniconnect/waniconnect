/**
 * Navigation model (tabbed PWA):
 * - Bottom-bar tabs: push between shell tabs so Android/TWA Back returns to the
 *   previous tab; replace when leaving a chat thread so `/chat/:id` is not stacked.
 * - Chat threads: replace onto /chat/:id (never push on top of /chat).
 * - Drill-ins (Settings, notifications, profiles, …): push with returnTo so
 *   header / system back returns to the page you came from.
 * - Leaving a drill-in via the tab bar: pop drill-in frame(s), replace onto
 *   the tab, then discard forward history so abandoned Settings/Notifications
 *   are not reachable by Safari gestures from the new tip.
 * - AppHistoryGuard only syncs wani.activeTab — it must not rewrite history.
 */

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
  if (isChatThreadPath(normalized)) return normalized;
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

/**
 * await navigate(-1) does not wait for POP in React Router — wait for popstate
 * before REPLACE so we do not replace while still on Settings/Notifications.
 */
function waitForHistoryPop(navigate) {
  if (typeof window === 'undefined') {
    navigate(-1);
    return Promise.resolve({ timedOut: true });
  }
  const beforePath = window.location.pathname;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (extra = {}) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener('popstate', onPop);
      resolve({
        pathname: normalizeAppPath(window.location.pathname),
        ...extra,
      });
    };
    const onPop = () => {
      window.queueMicrotask(() => finish({ via: 'popstate' }));
    };
    window.addEventListener('popstate', onPop);
    const timer = window.setTimeout(() => {
      finish({
        timedOut: true,
        pathUnchanged: window.location.pathname === beforePath,
      });
    }, 600);
    navigate(-1);
  });
}

/**
 * Context-aware exit: POP drill-ins, REPLACE destination tab, then discard
 * forward so abandoned Settings/Notifications cannot be gestured into.
 */
async function leaveDrillInForTab(navigate, to) {
  let popped = 0;
  for (let i = 0; i < 8; i += 1) {
    const current = normalizeAppPath(
      typeof window !== 'undefined' ? window.location.pathname : '',
    );
    if (!isDrillInPath(current)) break;
    if (getHistoryIdx() <= 0) break;
    // eslint-disable-next-line no-await-in-loop
    await waitForHistoryPop(navigate);
    popped += 1;
  }

  setActiveTab(to);
  const landed = normalizeAppPath(
    typeof window !== 'undefined' ? window.location.pathname : '',
  );
  if (landed !== to) {
    navigate(to, { replace: true, state: TAB_LOCATION_STATE });
  }

  await Promise.resolve();

  let canGoForward = false;
  try {
    canGoForward = window.navigation?.canGoForward === true;
  } catch {
    // ignore
  }
  if (popped > 0 || canGoForward) {
    // WebKit: same-URL push may not clear forward — transient hash then clean replace.
    navigate(
      { pathname: to, hash: '#wani-discard' },
      { replace: false, state: { ...TAB_LOCATION_STATE, __waniDiscardForward: true } },
    );
    await Promise.resolve();
    navigate(to, { replace: true, state: TAB_LOCATION_STATE });
  }
}

/** Bottom bar / sidebar — move onto tab root and remember it. */
export function navigateAppTab(navigate, path, opts = {}) {
  const to = normalizeAppPath(path);
  const from = normalizeAppPath(opts.pathname || (typeof window !== 'undefined' ? window.location.pathname : ''));

  setActiveTab(to);
  if (to === from) {
    // Already on this tab — soft-refresh (Instagram/YouTube re-tap pattern).
    emitTabRefocus(to);
    return;
  }

  const afterArrive = () => {
    // Soft-refresh destination like Discover does on every open.
    if (typeof window !== 'undefined') {
      window.queueMicrotask(() => emitTabRefocus(to));
    }
  };

  if (isDrillInPath(from)) {
    void leaveDrillInForTab(navigate, to).then(afterArrive);
    return;
  }

  // Leaving an open chat thread must REPLACE so `/chat/:id` is not left under
  // the next tab (Safari/Android edge-swipe would otherwise resurface Messages).
  if (isChatThreadPath(from)) {
    navigate(to, { replace: true, state: TAB_LOCATION_STATE });
    afterArrive();
    return;
  }

  // Shell tab → shell tab: PUSH so Android/TWA system Back returns to the
  // previous tab (e.g. Home → Messages → Back → Home) instead of exiting.
  if (isAppShellTab(from) && isAppShellTab(to)) {
    navigate(to, { replace: false, state: TAB_LOCATION_STATE });
    afterArrive();
    return;
  }

  navigate(to, { replace: true, state: TAB_LOCATION_STATE });
  afterArrive();
}

/** Same-tab re-tap (Instagram-style): ask the active screen to soft-refresh. */
export const TAB_REFOCUS_EVENT = 'wani:tab-refocus';

export function emitTabRefocus(path) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(TAB_REFOCUS_EVENT, {
      detail: { path: normalizeAppPath(path) },
    }));
  } catch {
    // ignore
  }
}

export function navigateDrillIn(navigate, to, opts = {}) {
  const fromPath = opts.fromPath
    || (typeof window !== 'undefined' ? window.location.pathname : '/home');
  const returnTo = opts.returnTo || shellReturnPath(fromPath);
  navigate(to, {
    replace: opts.replace === true,
    state: {
      ...(opts.state && typeof opts.state === 'object' ? opts.state : {}),
      returnTo,
      __waniDrill: true,
    },
  });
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
