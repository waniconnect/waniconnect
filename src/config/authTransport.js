/**
 * Phase 2–6 browser auth transport.
 * Cookie HTTP mode: axios uses credentials + CSRF; no Authorization Bearer on REST.
 * Socket.IO / SW also use cookies (Phases 4–5). JWT is not persisted in web storage (Phase 6).
 */

export function getAuthCookieMode() {
  const raw = String(process.env.REACT_APP_AUTH_COOKIE_MODE || 'cookie')
    .trim()
    .toLowerCase();
  if (raw === 'off' || raw === 'false' || raw === '0') return 'off';
  if (raw === 'dual') return 'dual';
  return 'cookie';
}

/** When true, REST uses HttpOnly cookie (+ CSRF); Bearer is not attached. */
export function useCookieHttpAuth() {
  const mode = getAuthCookieMode();
  return mode === 'dual' || mode === 'cookie';
}

/** Phase 6: never keep access JWT in localStorage/sessionStorage when cookie auth is on. */
export function persistBrowserAccessToken() {
  return !useCookieHttpAuth();
}

export const COOKIE_SESSION_SENTINEL = '__cookie__';

export const CSRF_COOKIE_NAME = 'wani_csrf';
export const CSRF_HEADER_NAME = 'X-CSRF-Token';

export function readCsrfToken() {
  if (typeof document === 'undefined') return null;
  const parts = String(document.cookie || '').split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(`${CSRF_COOKIE_NAME}=`)) continue;
    const value = trimmed.slice(CSRF_COOKIE_NAME.length + 1);
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return null;
}
