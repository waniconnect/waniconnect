/** Scroll distance, in px, before the floating bar reacts. */
export const TAB_BAR_SCROLL_DELTA = 8;

/** Near the top, the bar always returns to its full size. */
export const TAB_BAR_TOP_RESET = 10;

/** Finger travel before a press becomes a tab-bar drag. */
export const TAB_BAR_DRAG_THRESHOLD = 7;

/** Resting bubble grows by this factor while the finger is sliding. */
export const TAB_LENS_DRAG_SCALE = 1.72;

let tabLensMemory = null;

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

/** Keep the selection bubble where it was when the tab screen remounts. */
export function readTabLensMemory() {
  if (!tabLensMemory?.ready) return null;
  return { x: tabLensMemory.x, w: tabLensMemory.w, ready: true };
}

export function writeTabLensMemory(lens) {
  if (!lens?.ready) return;
  tabLensMemory = { x: lens.x, w: lens.w, ready: true };
}

export function clearTabLensMemory() {
  tabLensMemory = null;
}

export function measureTabLens(pillBox, tabBox) {
  const inset = 4;
  return {
    x: tabBox.left - pillBox.left + inset,
    w: Math.max(36, tabBox.width - inset * 2),
    ready: true,
  };
}

export function clampLensX(x, pillWidth, lensWidth) {
  const min = 3;
  const max = Math.max(min, pillWidth - lensWidth - 3);
  return Math.min(max, Math.max(min, x));
}

/** Grow the resting bubble so it spans toward the neighbouring tab while sliding. */
export function enlargedLensWidth(restWidth, pillWidth) {
  const rest = Math.max(36, Number(restWidth) || 0);
  const cap = Math.max(rest, (Number(pillWidth) || rest) - 8);
  return Math.min(cap, Math.round(rest * TAB_LENS_DRAG_SCALE));
}

/** Place the bubble under the finger while dragging. */
export function lensFollowingPointer(pillBox, clientX, lensWidth) {
  const width = Math.max(36, lensWidth || 0);
  const x = clampLensX(clientX - pillBox.left - width / 2, pillBox.width, width);
  return { x, w: width, ready: true };
}

export function nearestTabIndex(centers, clientX) {
  if (!centers?.length) return 0;
  let best = 0;
  let bestDist = Infinity;
  centers.forEach((center, index) => {
    const dist = Math.abs(center - clientX);
    if (dist < bestDist) {
      bestDist = dist;
      best = index;
    }
  });
  return best;
}

/**
 * One liquid step toward the target tab.
 * The bubble widens while it travels, then settles on the destination width.
 */
export function stepLiquidLens(current, target) {
  const fromX = Number(current?.x) || 0;
  const fromW = Number(current?.w) || target.w;
  const dx = target.x - fromX;
  const distance = Math.abs(dx);
  const stretch = Math.min(Math.max(42, target.w * 0.95), distance * 0.88);
  const nextX = fromX + dx * 0.24;
  const nextW = fromW + (target.w + stretch - fromW) * 0.28;
  const settled = distance < 0.45 && Math.abs(target.w - nextW) < 0.45;
  if (settled) return { x: target.x, w: target.w, ready: true, done: true };
  return { x: nextX, w: nextW, ready: true, done: false };
}
