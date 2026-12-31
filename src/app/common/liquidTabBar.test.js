import {
  clearTabLensMemory,
  clampLensX,
  enlargedLensWidth,
  lensFollowingPointer,
  measureTabElement,
  nearestTabIndex,
  nextTabBarCompact,
  readTabLensMemory,
  stepLiquidLens,
  tabBubbleTint,
  writeTabLensMemory,
} from './liquidTabBar';

describe('liquid tab bar scroll motion', () => {
  test('stays expanded at the top of a list', () => {
    expect(nextTabBarCompact(true, 0, 40)).toBe(false);
    expect(nextTabBarCompact(false, 6, 20)).toBe(false);
  });

  test('shrinks when the user scrolls down', () => {
    expect(nextTabBarCompact(false, 80, 16)).toBe(true);
  });

  test('expands again when the user scrolls up', () => {
    expect(nextTabBarCompact(true, 80, -16)).toBe(false);
  });

  test('ignores tiny scroll jitter', () => {
    expect(nextTabBarCompact(true, 80, 3)).toBe(true);
    expect(nextTabBarCompact(false, 80, -2)).toBe(false);
  });
});

describe('liquid tab bar selection bubble', () => {
  beforeEach(() => {
    clearTabLensMemory();
  });

  test('remembers the bubble so a remount does not restart from the left', () => {
    writeTabLensMemory({ x: 214, w: 62, ready: true });
    expect(readTabLensMemory()).toEqual({ x: 214, w: 62, ready: true });
  });

  test('springs from the current bubble toward the new tab', () => {
    let next = { x: 220, w: 60 };
    next = stepLiquidLens(next, { x: 40, w: 60 });
    expect(next.x).toBeLessThan(220);
    expect(next.w).toBeGreaterThan(60);
    for (let i = 0; i < 3; i += 1) next = stepLiquidLens(next, { x: 40, w: 60 });
    expect(next.x).toBeGreaterThan(40);
    expect(next.w).toBeGreaterThan(70);
  });

  test('keeps a dropped frame from jumping the bubble', () => {
    const short = stepLiquidLens({ x: 220, w: 60 }, { x: 40, w: 60 }, 16);
    const dropped = stepLiquidLens({ x: 220, w: 60 }, { x: 40, w: 60 }, 32);
    expect(dropped.x).toBeLessThan(short.x);
    expect(dropped.x).toBeGreaterThan(40);
  });

  test('grows the bubble while the finger slides between tabs', () => {
    expect(enlargedLensWidth(64, 360)).toBe(110);
    expect(enlargedLensWidth(64, 80)).toBe(72);
  });

  test('settles on the destination tab', () => {
    const next = stepLiquidLens({ x: 40.2, w: 60.1, vx: 0, vw: 0 }, { x: 40, w: 60 });
    expect(next).toEqual({ x: 40, w: 60, vx: 0, vw: 0, ready: true, done: true });
  });

  test('carries speed into the next tab instead of restarting at rest', () => {
    const first = stepLiquidLens({ x: 40, w: 60 }, { x: 220, w: 60 }, 16);
    const carried = stepLiquidLens(first, { x: 300, w: 60 }, 16);
    const restarted = stepLiquidLens({ x: first.x, w: first.w }, { x: 300, w: 60 }, 16);
    expect(carried.x).toBeGreaterThan(restarted.x);
  });

  test('tints the bubble from the screen background', () => {
    expect(tabBubbleTint('rgb(0, 0, 0)', true)).toBe('#262626');
    expect(tabBubbleTint('rgb(247, 243, 238)', false)).toBe('rgb(232, 224, 214)');
  });

  test('follows the finger and stays inside the bar', () => {
    const pill = { left: 10, width: 360 };
    const mid = lensFollowingPointer(pill, 190, 64);
    expect(mid.x).toBeGreaterThan(100);
    expect(mid.x).toBeLessThan(180);
    expect(lensFollowingPointer(pill, 12, 64).x).toBe(3);
    expect(clampLensX(400, 360, 64)).toBe(293);
  });

  test('measures the tab layout box without the magnify scale', () => {
    const pill = { };
    const tab = { offsetLeft: 80, offsetWidth: 72 };
    expect(measureTabElement(pill, tab)).toEqual({ x: 84, w: 64, ready: true });
  });

  test('picks the tab under the finger', () => {
    expect(nearestTabIndex([40, 110, 180, 250, 320], 168)).toBe(2);
    expect(nearestTabIndex([40, 110, 180, 250, 320], 20)).toBe(0);
  });
});
