import { useEffect } from 'react';

/**
 * Legacy helper: the static HTML boot splash was removed.
 * Kept so existing screens that call useDismissBootSplash() stay safe.
 */
export function dismissBootSplash() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.remove('boot-pwa-splash');
  const el = document.getElementById('wani-boot-splash');
  if (el?.parentNode) el.parentNode.removeChild(el);
}

/** Call from the first meaningful screen (clears leftover class from older shells). */
export function useDismissBootSplash() {
  useEffect(() => {
    dismissBootSplash();
  }, []);
}
