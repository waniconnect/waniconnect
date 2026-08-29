/**
 * Optional privacy-friendly analytics — loads only when REACT_APP_PLAUSIBLE_DOMAIN is set at build time.
 * Set in infra env before frontend build, e.g. REACT_APP_PLAUSIBLE_DOMAIN=waniconnect.com
 */
export function initSeoAnalytics() {
  const domain = process.env.REACT_APP_PLAUSIBLE_DOMAIN?.trim();
  if (!domain || typeof document === 'undefined') return;

  const existing = document.querySelector('script[data-wani-plausible]');
  if (existing) return;

  const script = document.createElement('script');
  script.defer = true;
  script.dataset.domain = domain;
  script.dataset.waniPlausible = '1';
  script.src = 'https://plausible.io/js/script.js';
  document.head.appendChild(script);
}
