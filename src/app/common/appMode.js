const MODE_KEY = 'waniAppMode';

export const APP_MODE_MATRIMONY = 'matrimony';
export const APP_MODE_WEDDING = 'wedding';

export function readStoredAppMode() {
  try {
    const value = sessionStorage.getItem(MODE_KEY);
    return value === APP_MODE_WEDDING ? APP_MODE_WEDDING : APP_MODE_MATRIMONY;
  } catch {
    return APP_MODE_MATRIMONY;
  }
}

export function writeStoredAppMode(mode) {
  try {
    sessionStorage.setItem(MODE_KEY, mode === APP_MODE_WEDDING ? APP_MODE_WEDDING : APP_MODE_MATRIMONY);
  } catch {
    /* ignore quota / private mode */
  }
}

export function isWeddingPath(pathname = '') {
  return pathname === '/wedding' || pathname.startsWith('/wedding/');
}

export function isMatrimonyPath(pathname = '') {
  return (
    pathname === '/home'
    || pathname === '/'
    || pathname.startsWith('/search')
    || pathname.startsWith('/matches')
    || pathname.startsWith('/network')
    || pathname.startsWith('/chat')
  );
}

/** Wedding mode follows /wedding routes; profile/settings keep the last mode. */
export function resolveAppMode(pathname = '') {
  if (isWeddingPath(pathname)) {
    writeStoredAppMode(APP_MODE_WEDDING);
    return APP_MODE_WEDDING;
  }
  if (isMatrimonyPath(pathname)) {
    writeStoredAppMode(APP_MODE_MATRIMONY);
    return APP_MODE_MATRIMONY;
  }
  return readStoredAppMode();
}
