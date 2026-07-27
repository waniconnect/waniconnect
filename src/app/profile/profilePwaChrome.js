/** Bottom tab nav height (matches AppNavbar mobile). */
export const PROFILE_PWA_TAB_NAV_HEIGHT = '3.75rem';

/** Fixed action dock height above tab nav. */
export const PROFILE_PWA_DOCK_HEIGHT = '4.25rem';

/** Total bottom inset for scrollable profile content on compact PWA. */
export const PROFILE_PWA_SCROLL_BOTTOM = `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + ${PROFILE_PWA_DOCK_HEIGHT} + env(safe-area-inset-bottom))`;

/** `bottom` offset for the fixed dock (sits directly above tab bar). */
export const PROFILE_PWA_DOCK_BOTTOM = `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom))`;
