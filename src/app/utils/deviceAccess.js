/**
 * Device access helpers for Wani Connect (PWA-first).
 *
 * Option 3 (+ anti-emulation):
 * - Mobile User-Agent (Android phone / iPhone)
 * - Touch support
 * - Phone-like viewport short side
 * - Reject Chrome DevTools “device toolbar” spoofing (platform mismatch + outer vs inner width)
 *
 * Full app experience: Android phones, iPhones, or already-installed standalone PWA.
 */

const PHONE_SHORT_SIDE_MAX_PX = 550;
/** Browser chrome wider than the viewport by this much ⇒ desktop / DevTools device mode. */
const OUTER_INNER_GAP_PX = 140;

export function isInStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches
    || window.navigator.standalone === true
  );
}

export function hasTouchCapability() {
  if (typeof window === 'undefined') return false;
  return ('ontouchstart' in window) || (Number(navigator.maxTouchPoints) || 0) > 0;
}

export function isIPhone() {
  if (typeof navigator === 'undefined') return false;
  return /iPhone/i.test(navigator.userAgent || '') && !window.MSStream;
}

/** Android phones (UA includes both Android and Mobile; tablets usually omit Mobile). */
export function isAndroidPhone() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android/i.test(ua) && /Mobile/i.test(ua);
}

/**
 * DevTools (and many UA switchers) change userAgent but leave navigator.platform
 * as the host desktop OS (Win32 / MacIntel / Linux x86_64).
 */
export function hasDesktopPlatformWithMobileUa() {
  if (typeof navigator === 'undefined') return false;
  const platform = String(navigator.platform || '');
  const ua = navigator.userAgent || '';

  if (/iPhone/i.test(ua)) {
    // Real iPhone: platform is typically "iPhone" (sometimes empty on newer iOS).
    if (!platform) return false;
    if (/iPhone|iPod/i.test(platform)) return false;
    return /Win|Mac|Linux|FreeBSD|CrOS|Android/i.test(platform);
  }

  if (/Android/i.test(ua) && /Mobile/i.test(ua)) {
    // Real Android phones: "Linux armv8l", "Linux aarch64", etc. — not desktop CPU arches.
    if (/Win32|Win64|MacIntel|MacPPC|Mac68K|CrOS/i.test(platform)) return true;
    if (/Linux x86_64|Linux i686|Linux x86_32|Linux amd64/i.test(platform)) return true;
  }

  return false;
}

/**
 * Chrome device toolbar keeps a wide desktop browser window while the
 * emulated viewport is narrow (outerWidth ≫ innerWidth).
 */
export function looksLikeDesktopViewportEmulation() {
  if (typeof window === 'undefined') return false;
  const inner = Number(window.innerWidth) || 0;
  const outer = Number(window.outerWidth) || 0;
  // Do not rely on absolute outerWidth:
  // on some real Android/TWA environments outerWidth can be high due to
  // device-pixel reporting differences even when viewport is phone-sized.
  if (outer > 0 && inner > 0 && outer >= inner + OUTER_INNER_GAP_PX) return true;
  return false;
}

/** Option 3 screen-size signal: phone short side stays compact. */
export function hasPhoneSizedViewport() {
  if (typeof window === 'undefined') return false;
  const shortSide = Math.min(
    Number(window.innerWidth) || 0,
    Number(window.innerHeight) || 0,
  );
  if (shortSide <= 0) return false;
  return shortSide <= PHONE_SHORT_SIDE_MAX_PX;
}

/**
 * True when the browser should get the full candidate/creator app experience.
 * Standalone PWA always passes (user already installed on a real device).
 */
export function isAllowedMobileAppDevice() {
  if (typeof window === 'undefined') return false;
  if (isInStandaloneMode()) return true;
  if (!(isIPhone() || isAndroidPhone())) return false;
  if (!hasTouchCapability()) return false;
  if (hasDesktopPlatformWithMobileUa()) return false;
  if (looksLikeDesktopViewportEmulation()) return false;
  if (!hasPhoneSizedViewport()) return false;
  return true;
}

export function isDesktopWebAccess() {
  return !isAllowedMobileAppDevice();
}
