import { getMobileTabBarForRole, isMobileNavActive } from './navConfig';
import { resolveAppMode, APP_MODE_MATRIMONY, APP_MODE_WEDDING } from './appMode';

describe('wedding mode navigation', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  test('matrimony tab bar stays five tabs without Wedding', () => {
    const { left, center, right } = getMobileTabBarForRole('CANDIDATE', APP_MODE_MATRIMONY);
    const keys = [...left, center, ...right].map((item) => item.key);
    expect(keys).toEqual(['home', 'matches', 'discover', 'messages', 'profile']);
  });

  test('wedding mode swaps the bottom bar to plan and business finding', () => {
    const { left, center, right } = getMobileTabBarForRole('CANDIDATE', APP_MODE_WEDDING);
    const keys = [...left, center, ...right].map((item) => item.key);
    expect(keys).toEqual(['weddingHome', 'weddingPlan', 'weddingFind', 'weddingInbox', 'profile']);
  });

  test('wedding routes keep wedding mode and home restores matrimony', () => {
    expect(resolveAppMode('/wedding')).toBe(APP_MODE_WEDDING);
    expect(resolveAppMode('/profile/me/view')).toBe(APP_MODE_WEDDING);
    expect(resolveAppMode('/home')).toBe(APP_MODE_MATRIMONY);
  });

  test('plan tab stays active on a program screen', () => {
    expect(isMobileNavActive('/wedding/program/saakharpuda', '/wedding/plan')).toBe(true);
    expect(isMobileNavActive('/wedding', '/wedding')).toBe(true);
  });

  test('new Wani list programs keep the plan tab active', () => {
    expect(isMobileNavActive('/wedding/program/dev-deepavali', '/wedding/plan')).toBe(true);
    expect(isMobileNavActive('/wedding/program/saptapadi', '/wedding/plan')).toBe(true);
  });
});
