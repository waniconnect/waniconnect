import { noteHistoryEvent, setHistoryNavSource } from './historyDebug';

/**
 * Navigation model (tabbed PWA):
 * - Bottom-bar tabs: replace onto the tab root; record active tab.
 * - Chat threads: replace onto /chat/:id (never push on top of /chat — that
 *   left Messages under every later tab and made edge-swipe land on /chat).
 * - Drill-ins (Settings, notifications, profiles, …): push with returnTo so
 *   edge-swipe / system back returns to the page you came from.
 * - Leaving a drill-in via the tab bar: pop drill-in frame(s), then go to the
 *   tab (so Settings/notifications are not the edge-swipe neighbour of a tab).
 * - Back from a drill-in: go to returnTo when set (keeps /chat/:id, ?section=).
 * - Tab roots stay correct by construction (replace between tabs; push only for
 *   drill-ins). AppHistoryGuard only syncs wani.activeTab — it must not rewrite history.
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

function histSnap(label, extra = {}) {
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
  const idx = getHistoryIdx();
  let canGoForward;
  try {
    canGoForward = window.navigation?.canGoForward;
  } catch {
    // ignore
  }
  noteHistoryEvent(`leaveDrillIn:${label}`, {
    appSource: `leaveDrillIn:${label}`,
    entryPath: normalizeAppPath(pathname),
    idx,
    canGoForward,
    ...extra,
  });
  return { pathname: normalizeAppPath(pathname), idx, canGoForward };
}

/**
 * await navigate(-1) does NOT wait for the POP to finish in React Router —
 * it returns immediately. We must wait for popstate (or pathname change)
 * before REPLACE, or REPLACE runs while still on Settings.
 */
function waitForHistoryPop(navigate) {
  if (typeof window === 'undefined') {
    navigate(-1);
    return Promise.resolve({ timedOut: true });
  }
  const beforePath = window.location.pathname;
  const beforeIdx = getHistoryIdx();
  return new Promise((resolve) => {
    let settled = false;
    const finish = (extra = {}) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      window.removeEventListener('popstate', onPop);
      resolve({
        pathname: normalizeAppPath(window.location.pathname),
        idx: getHistoryIdx(),
        beforePath: normalizeAppPath(beforePath),
        beforeIdx,
        ...extra,
      });
    };
    const onPop = () => {
      // Let React Router apply the POP location before we read pathname.
      window.queueMicrotask(() => finish({ via: 'popstate' }));
    };
    window.addEventListener('popstate', onPop);
    const timer = window.setTimeout(() => {
      finish({
        timedOut: true,
        via: 'timeout',
        pathUnchanged: window.location.pathname === beforePath,
      });
    }, 600);
    setHistoryNavSource('leaveDrillInForTab:navigate(-1)');
    navigate(-1);
  });
}

/**
 * Leave Settings/notifications/etc. for a bottom-tab root (context-aware exit):
 * 1) POP drill-in frame(s) and wait until POP completes (header Back still uses
 *    real history while the drill-in is open — open stays PUSH).
 * 2) REPLACE onto the destination tab.
 * 3) PUSH the same tab once to drop the abandoned drill-in from *forward*
 *    history. Product rule: after an intentional tab-bar leave, Settings /
 *    Notifications must not be reachable by browser gestures from the new tip.
 *    (Only pushState truncates forward; may leave a same-URL duplicate under
 *    the tip — same screen, not a foreign drill-in.)
 */
async function leaveDrillInForTab(navigate, to) {
  histSnap('entry', { destination: to });
  tagNav(`leaveDrillInForTab:start→${to}`);

  let popped = 0;
  for (let i = 0; i < 8; i += 1) {
    const current = normalizeAppPath(
      typeof window !== 'undefined' ? window.location.pathname : '',
    );
    if (!isDrillInPath(current)) {
      histSnap('pop-loop-break', { reason: 'not-drill-in', current, loop: i });
      break;
    }
    // Only pop within React Router's session stack (idx), not the full browser
    // back stack — otherwise we can exit the PWA when Settings replaced idx 0.
    const idxBeforePop = getHistoryIdx();
    if (idxBeforePop <= 0) {
      histSnap('pop-loop-break', { reason: 'idx-le-0', current, idxBeforePop, loop: i });
      break;
    }

    histSnap('before-pop', {
      popTarget: current,
      idxBeforePop,
      destination: to,
      loop: i,
    });
    tagNav(`leaveDrillInForTab:pop(${current})`);

    // eslint-disable-next-line no-await-in-loop
    const popResult = await waitForHistoryPop(navigate);
    popped += 1;
    histSnap('pop-complete', {
      destination: to,
      loop: i,
      ...popResult,
    });
  }

  setActiveTab(to);
  const landed = histSnap('before-replace', { destination: to, popped });
  if (landed.pathname !== to) {
    tagNav(`leaveDrillInForTab:replace(${landed.pathname}→${to})`);
    navigate(to, { replace: true, state: TAB_LOCATION_STATE });
  } else {
    tagNav(`leaveDrillInForTab:replace-skip(already ${to})`);
  }

  await Promise.resolve();

  // Product rule: after intentional tab-bar leave, abandoned Settings /
  // Notifications must not be reachable by Safari gestures. pop+replace leaves
  // them in *forward*; only a new history entry truncates forward. A same-URL
  // push is unreliable on WebKit — bump with a transient hash, then replace
  // clean so the tip URL stays the tab root.
  let canGoForward = false;
  try {
    canGoForward = window.navigation?.canGoForward === true;
  } catch {
    // ignore
  }
  // iOS often has no Navigation API; if we popped a drill-in, assume forward junk.
  if (popped > 0 || canGoForward) {
    histSnap('before-discard-forward', { destination: to, popped, canGoForward });
    tagNav(`leaveDrillInForTab:discard-forward→${to}`);
    navigate(
      { pathname: to, hash: '#wani-discard' },
      { replace: false, state: { ...TAB_LOCATION_STATE, __waniDiscardForward: true } },
    );
    await Promise.resolve();
    navigate(to, { replace: true, state: TAB_LOCATION_STATE });
    await Promise.resolve();
  }

  let canGoForwardAfter = false;
  try {
    canGoForwardAfter = window.navigation?.canGoForward === true;
  } catch {
    // ignore
  }
  histSnap('after-replace', {
    destination: to,
    popped,
    canGoForwardAfter,
    finalPathname: normalizeAppPath(
      typeof window !== 'undefined' ? window.location.pathname : '',
    ),
    finalIdx: getHistoryIdx(),
  });
}

/** Bottom bar / sidebar — replace onto tab root and remember it. */
export function navigateAppTab(navigate, path, opts = {}) {
  const to = normalizeAppPath(path);
  const from = normalizeAppPath(opts.pathname || (typeof window !== 'undefined' ? window.location.pathname : ''));

  setActiveTab(to);
  if (to === from) return;

  if (isDrillInPath(from)) {
    tagNav(`navigateAppTab:drill→tab(${from}→${to})`);
    void leaveDrillInForTab(navigate, to);
    return;
  }

  tagNav(`navigateAppTab:replace(${from}→${to})`);
  navigate(to, { replace: true, state: TAB_LOCATION_STATE });
}

export function navigateDrillIn(navigate, to, opts = {}) {
  const fromPath = opts.fromPath
    || (typeof window !== 'undefined' ? window.location.pathname : '/home');
  const returnTo = opts.returnTo || shellReturnPath(fromPath);
  // Always push unless the caller opts in — replace would wipe Home/Candidate
  // and kill edge-swipe back from Notifications/Settings.
  tagNav(`navigateDrillIn:${fromPath}→${to}:replace=${opts.replace === true}`);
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
