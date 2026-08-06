import { useEffect } from 'react';

/**
 * Removes the static HTML boot splash painted in index.html before React loads.
 * Keeps the TWA/PWA handoff seamless (native splash → HTML splash → first route).
 */
export function dismissBootSplash() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('wani-boot-splash');
  if (!el) {
    document.documentElement.classList.remove('boot-pwa-splash');
    return;
  }
  if (el.dataset.dismissing === '1') return;
  el.dataset.dismissing = '1';
  el.classList.add('wani-boot-splash--hide');
  window.setTimeout(() => {
    document.documentElement.classList.remove('boot-pwa-splash');
    el.remove();
  }, 220);
}

/** Call from the first meaningful screen so the boot splash leaves after paint. */
export function useDismissBootSplash() {
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      dismissBootSplash();
    });
    return () => window.cancelAnimationFrame(id);
  }, []);
}
