/** Bottom tab nav height (matches AppNavbar mobile). Kept for shared consumers. */
export const PROFILE_PWA_TAB_NAV_HEIGHT = '4.15rem';

/** Fixed action dock height above the home indicator. */
export const PROFILE_PWA_DOCK_HEIGHT = '4.25rem';

/**
 * Total bottom inset for scrollable profile content on compact PWA.
 * Immersive viewing (other profiles): action dock + safe area.
 * Own preview (`/profile/me/view`): tab bar + safe area (see ProfileViewScreen).
 */
export const PROFILE_PWA_SCROLL_BOTTOM = `calc(${PROFILE_PWA_DOCK_HEIGHT} + env(safe-area-inset-bottom))`;

/** `bottom` offset for the fixed dock (flush above home indicator). */
export const PROFILE_PWA_DOCK_BOTTOM = `env(safe-area-inset-bottom, 0px)`;
