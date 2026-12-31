/** Scroll distance, in px, before the floating bar reacts. */
export const TAB_BAR_SCROLL_DELTA = 8;

/** Near the top, the bar always returns to its full size. */
export const TAB_BAR_TOP_RESET = 10;

/** Finger travel before a press becomes a tab-bar drag. */
export const TAB_BAR_DRAG_THRESHOLD = 7;

/** Resting bubble grows by this factor while the finger is sliding. */
export const TAB_LENS_DRAG_SCALE = 1.72;

let tabLensMemory = null;

const LENS_STIFFNESS_X = 320;
const LENS_DAMPING_X = 32;
const LENS_STIFFNESS_W = 240;
const LENS_DAMPING_W = 28;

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

/** Full motion snapshot so a remount can keep the bubble's speed. */
export function readTabLensMotion() {
  if (!tabLensMemory?.ready) return null;
  return {
    x: tabLensMemory.x,
    w: tabLensMemory.w,
    vx: Number(tabLensMemory.vx) || 0,
    vw: Number(tabLensMemory.vw) || 0,
    traveling: Boolean(tabLensMemory.traveling),
    ready: true,
  };
}

export function writeTabLensMemory(lens) {
  if (!lens?.ready) return;
  tabLensMemory = {
    x: lens.x,
    w: lens.w,
    vx: Number(lens.vx) || 0,
    vw: Number(lens.vw) || 0,
    traveling: Boolean(lens.traveling),
    ready: true,
  };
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

/** Layout box of a tab, ignoring the temporary magnify scale. */
export function measureTabElement(pill, tab) {
  if (!pill || !tab) return null;
  const inset = 4;
  return {
    x: tab.offsetLeft + inset,
    w: Math.max(36, tab.offsetWidth - inset * 2),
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

function springStep(position, velocity, target, dt, stiffness, damping) {
  const accel = -stiffness * (position - target) - damping * velocity;
  const nextVelocity = velocity + accel * dt;
  return {
    position: position + nextVelocity * dt,
    velocity: nextVelocity,
  };
}

/**
 * One liquid step toward the target tab.
 * A velocity-aware spring keeps fast taps and remounts from restarting at rest.
 * The bubble widens while it travels, then settles on the destination width.
 */
export function stepLiquidLens(current, target, dt = 16) {
  const fromX = Number(current?.x) || 0;
  const fromW = Number(current?.w) || target.w;
  const vx = Number(current?.vx) || 0;
  const vw = Number(current?.vw) || 0;
  const dx = target.x - fromX;
  const distance = Math.abs(dx);
  const frame = Math.min(32, Math.max(8, Number(dt) || 16)) / 1000;
  const stretch = Math.min(target.w * 0.78, distance * 0.7);
  const goalW = target.w + stretch;
  const nextX = springStep(fromX, vx, target.x, frame, LENS_STIFFNESS_X, LENS_DAMPING_X);
  const nextW = springStep(fromW, vw, goalW, frame, LENS_STIFFNESS_W, LENS_DAMPING_W);
  const settled = distance < 0.55
    && Math.abs(nextX.velocity) < 12
    && Math.abs(target.w - nextW.position) < 0.55
    && Math.abs(nextW.velocity) < 12;
  if (settled) {
    return { x: target.x, w: target.w, vx: 0, vw: 0, ready: true, done: true };
  }
  return {
    x: nextX.position,
    w: Math.max(28, nextW.position),
    vx: nextX.velocity,
    vw: nextW.velocity,
    ready: true,
    done: false,
  };
}

/** Slightly lift the screen color so the selected bubble stays readable. */
export function tabBubbleTint(background, dark = false) {
  if (dark) return '#262626';
  const match = String(background || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!match) return '#E8E0D6';
  const lift = (channel, amount) => Math.max(0, Math.min(255, Number(channel) - amount));
  return `rgb(${lift(match[1], 15)}, ${lift(match[2], 19)}, ${lift(match[3], 24)})`;
}
