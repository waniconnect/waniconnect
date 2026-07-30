/**
 * TEMPORARY history instrumentation for PWA edge-swipe debugging.
 * Enable: localStorage.setItem('wani.historyDebug', '1') then reload.
 * Disable: localStorage.removeItem('wani.historyDebug'); reload.
 *
 * Exposes:
 *   window.__waniHistoryLog   — ring buffer of events
 *   window.__waniHistoryDump() — pretty-print to console
 *   window.__waniNavSource(tag) — mark next history mutation's source
 */

const MAX = 200;
const log = [];
let pendingSource = 'unknown';
let installed = false;

function enabled() {
  try {
    if (localStorage.getItem('wani.historyDebug') === '1'
      || localStorage.getItem('wani.historyDebug') === 'true') {
      return true;
    }
  } catch {
    // ignore
  }
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('waniHistDebug') === '1') {
      localStorage.setItem('wani.historyDebug', '1');
      return true;
    }
    if (window.location.hash === '#wani-hist-debug') {
      localStorage.setItem('wani.historyDebug', '1');
      return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function snap(extra = {}) {
  let navIndex;
  let canGoBack;
  let canGoForward;
  try {
    navIndex = window.navigation?.currentEntry?.index;
    canGoBack = window.navigation?.canGoBack;
    canGoForward = window.navigation?.canGoForward;
  } catch {
    // ignore
  }
  return {
    t: Date.now(),
    href: typeof window !== 'undefined' ? window.location.href : '',
    pathname: typeof window !== 'undefined' ? window.location.pathname : '',
    search: typeof window !== 'undefined' ? window.location.search : '',
    historyLength: typeof window !== 'undefined' ? window.history.length : 0,
    historyState: typeof window !== 'undefined' ? window.history.state : null,
    navIndex,
    canGoBack,
    canGoForward,
    source: pendingSource,
    ...extra,
  };
}

function pushLog(entry) {
  log.push(entry);
  if (log.length > MAX) log.shift();
  // eslint-disable-next-line no-console
  console.log(
    `%c[wani-hist] ${entry.kind}`,
    'color:#6B1428;font-weight:bold',
    entry,
  );
}

export function setHistoryNavSource(source) {
  pendingSource = source || 'unknown';
}

export function noteHistoryEvent(kind, extra = {}) {
  if (!enabled()) return;
  pushLog(snap({ kind, ...extra }));
}

export function installHistoryDebug() {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.__waniHistoryLog = log;
  window.__waniHistoryDump = () => {
    // eslint-disable-next-line no-console
    console.table(log.map((e) => ({
      kind: e.kind,
      path: `${e.pathname}${e.search || ''}`,
      len: e.historyLength,
      idx: e.historyState?.idx,
      source: e.source,
      urlArg: e.urlArg,
    })));
    return log.slice();
  };
  window.__waniHistoryCopy = async () => {
    const summary = log.map((e) => ({
      kind: e.kind,
      path: `${e.pathname}${e.search || ''}`,
      len: e.historyLength,
      idx: e.historyState?.idx ?? e.navIndex ?? e.idx,
      source: e.source,
      urlArg: e.urlArg,
      appSource: e.appSource,
      navigationType: e.navigationType,
      prevPath: e.prevPath,
      canGoBack: e.canGoBack,
      canGoForward: e.canGoForward,
      // leaveDrillInForTab instrumentation
      entryPath: e.entryPath,
      destination: e.destination,
      idxBeforePop: e.idxBeforePop,
      beforeIdx: e.beforeIdx,
      beforePath: e.beforePath,
      popTarget: e.popTarget,
      via: e.via,
      timedOut: e.timedOut,
      pathUnchanged: e.pathUnchanged,
      reason: e.reason,
      finalPathname: e.finalPathname,
      finalIdx: e.finalIdx,
      loop: e.loop,
    }));
    const text = JSON.stringify(summary, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, chars: text.length, via: 'clipboard' };
    } catch {
      // iOS Safari often blocks clipboard without a direct tap — fall through.
    }
    return { ok: false, text, chars: text.length, via: 'manual' };
  };
  window.__waniNavSource = setHistoryNavSource;

  if (!enabled()) {
    // eslint-disable-next-line no-console
    console.info(
      '[wani-hist] disabled. Enable with localStorage.setItem("wani.historyDebug","1"); location.reload()',
    );
    return;
  }

  // eslint-disable-next-line no-console
  console.info('[wani-hist] ENABLED — logging pushState / replaceState / go / popstate');

  const origPush = window.history.pushState.bind(window.history);
  const origReplace = window.history.replaceState.bind(window.history);
  const origGo = window.history.go.bind(window.history);

  window.history.pushState = function patchedPushState(state, title, url) {
    const stack = new Error('pushState stack').stack;
    pushLog(snap({
      kind: 'pushState',
      urlArg: url == null ? null : String(url),
      stateArg: state,
      stack,
    }));
    const result = origPush(state, title, url);
    pushLog(snap({ kind: 'pushState:after', urlArg: url == null ? null : String(url) }));
    pendingSource = 'unknown';
    return result;
  };

  window.history.replaceState = function patchedReplaceState(state, title, url) {
    const stack = new Error('replaceState stack').stack;
    pushLog(snap({
      kind: 'replaceState',
      urlArg: url == null ? null : String(url),
      stateArg: state,
      stack,
    }));
    const result = origReplace(state, title, url);
    pushLog(snap({ kind: 'replaceState:after', urlArg: url == null ? null : String(url) }));
    pendingSource = 'unknown';
    return result;
  };

  window.history.go = function patchedGo(delta) {
    const stack = new Error('history.go stack').stack;
    pushLog(snap({
      kind: 'history.go',
      delta,
      stack,
    }));
    return origGo(delta);
  };

  window.addEventListener('popstate', (event) => {
    pushLog(snap({
      kind: 'popstate',
      source: pendingSource === 'unknown' ? 'browser-gesture-or-back' : pendingSource,
      popState: event.state,
    }));
    pendingSource = 'unknown';
  });

  pushLog(snap({ kind: 'install' }));
  if (document.body) mountHistoryDebugHud();
  else document.addEventListener('DOMContentLoaded', mountHistoryDebugHud, { once: true });
}

/** On-device controls — iPhone has no easy console on Windows. */
function mountHistoryDebugHud() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('wani-hist-hud')) return;

  const hud = document.createElement('div');
  hud.id = 'wani-hist-hud';
  Object.assign(hud.style, {
    position: 'fixed',
    right: '8px',
    bottom: 'calc(72px + env(safe-area-inset-bottom, 0px))',
    zIndex: '2147483646',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontFamily: 'system-ui, sans-serif',
    fontSize: '11px',
  });

  const mkBtn = (label) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    Object.assign(btn.style, {
      border: 'none',
      borderRadius: '999px',
      padding: '8px 12px',
      background: '#6B1428',
      color: '#fff',
      fontWeight: '600',
      boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
      cursor: 'pointer',
    });
    return btn;
  };

  const status = document.createElement('div');
  Object.assign(status.style, {
    background: 'rgba(0,0,0,0.7)',
    color: '#fff',
    borderRadius: '8px',
    padding: '4px 8px',
    maxWidth: '160px',
  });
  status.textContent = `hist ${log.length}`;

  let panel = null;
  let showingPanel = false;
  const copyBtn = mkBtn('Copy hist');
  copyBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (showingPanel && panel) {
      panel.style.display = 'none';
      showingPanel = false;
      copyBtn.textContent = 'Copy hist';
      status.textContent = `hist ${log.length}`;
      return;
    }
    const result = await window.__waniHistoryCopy();
    if (result.ok) {
      copyBtn.textContent = 'Copied!';
      status.textContent = `copied ${result.chars} chars`;
      window.setTimeout(() => { copyBtn.textContent = 'Copy hist'; }, 1500);
      return;
    }
    if (!panel) {
      panel = document.createElement('textarea');
      panel.id = 'wani-hist-panel';
      panel.readOnly = true;
      Object.assign(panel.style, {
        position: 'fixed',
        left: '8px',
        right: '8px',
        top: 'calc(48px + env(safe-area-inset-top, 0px))',
        height: '50vh',
        zIndex: '2147483647',
        fontSize: '10px',
        padding: '8px',
        borderRadius: '12px',
        border: '2px solid #6B1428',
        background: '#fff',
      });
      document.body.appendChild(panel);
    }
    panel.value = result.text;
    panel.style.display = 'block';
    panel.focus();
    panel.setSelectionRange(0, panel.value.length);
    showingPanel = true;
    status.textContent = 'Long-press → Copy';
    copyBtn.textContent = 'Hide text';
  });

  const clearBtn = mkBtn('Clear hist');
  clearBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    log.length = 0;
    pushLog(snap({ kind: 'cleared' }));
    status.textContent = 'hist 0';
  });

  hud.appendChild(status);
  hud.appendChild(copyBtn);
  hud.appendChild(clearBtn);
  document.body.appendChild(hud);

  window.setInterval(() => {
    if (copyBtn.textContent === 'Copy hist') {
      status.textContent = `hist ${log.length}`;
    }
  }, 500);
}
