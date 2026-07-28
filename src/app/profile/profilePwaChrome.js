/** Bottom tab nav height (matches AppNavbar mobile). Kept for shared consumers. */
export const PROFILE_PWA_TAB_NAV_HEIGHT = '3.75rem';

/** Fixed action dock height above the home indicator. */
export const PROFILE_PWA_DOCK_HEIGHT = '4.25rem';

/**
 * Total bottom inset for scrollable profile content on compact PWA.
 * Profile view is immersive (no tab bar), so only dock + safe area.
 */
export const PROFILE_PWA_SCROLL_BOTTOM = `calc(${PROFILE_PWA_DOCK_HEIGHT} + env(safe-area-inset-bottom))`;

/** `bottom` offset for the fixed dock (flush above home indicator). */
export const PROFILE_PWA_DOCK_BOTTOM = `env(safe-area-inset-bottom, 0px)`;
