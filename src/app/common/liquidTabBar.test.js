import { nextTabBarCompact } from './liquidTabBar';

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
