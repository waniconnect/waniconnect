import {
  clearTabLensMemory,
  clampLensX,
  enlargedLensWidth,
  lensFollowingPointer,
  nearestTabIndex,
  nextTabBarCompact,
  readTabLensMemory,
  stepLiquidLens,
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
    const next = stepLiquidLens({ x: 220, w: 60 }, { x: 40, w: 60 });
    expect(next.x).toBeLessThan(220);
    expect(next.x).toBeGreaterThan(40);
    expect(next.w).toBeGreaterThan(72);
  });

  test('grows the bubble while the finger slides between tabs', () => {
    expect(enlargedLensWidth(64, 360)).toBe(110);
    expect(enlargedLensWidth(64, 80)).toBe(72);
  });

  test('settles on the destination tab', () => {
    const next = stepLiquidLens({ x: 40.2, w: 60.1 }, { x: 40, w: 60 });
    expect(next).toEqual({ x: 40, w: 60, ready: true, done: true });
  });

  test('follows the finger and stays inside the bar', () => {
    const pill = { left: 10, width: 360 };
    const mid = lensFollowingPointer(pill, 190, 64);
    expect(mid.x).toBeGreaterThan(100);
    expect(mid.x).toBeLessThan(180);
    expect(lensFollowingPointer(pill, 12, 64).x).toBe(3);
    expect(clampLensX(400, 360, 64)).toBe(293);
  });

  test('picks the tab under the finger', () => {
    expect(nearestTabIndex([40, 110, 180, 250, 320], 168)).toBe(2);
    expect(nearestTabIndex([40, 110, 180, 250, 320], 20)).toBe(0);
  });
});
