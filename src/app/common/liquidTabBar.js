/** Scroll distance, in px, before the floating bar reacts. */
export const TAB_BAR_SCROLL_DELTA = 8;

/** Near the top, the bar always returns to its full size. */
export const TAB_BAR_TOP_RESET = 10;

/**
 * WhatsApp-style adaptive bar: shrink while scrolling down, expand on scroll up.
 * Returns the next compact flag. Direction noise below the delta is ignored.
 */
export function nextTabBarCompact(compact, scrollTop, delta) {
  const top = Number(scrollTop) || 0;
  const move = Number(delta) || 0;
  if (top <= TAB_BAR_TOP_RESET) return false;
  if (move >= TAB_BAR_SCROLL_DELTA) return true;
  if (move <= -TAB_BAR_SCROLL_DELTA) return false;
  return Boolean(compact);
}

export function prefersReducedTabBarMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
