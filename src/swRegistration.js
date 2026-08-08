import { SW_URL } from './config/swUrl';

const RELOAD_GUARD_KEY = 'wani_sw_reload_ts';
/** Avoid reload storms after deploys (felt like a second slow open). */
const RELOAD_GUARD_MS = 60_000;
const BOOT_MS = typeof performance !== 'undefined' ? performance.now() : 0;

function isLocalhost() {
  return Boolean(
    window.location.hostname === 'localhost' ||
    window.location.hostname === '[::1]' ||
    /^127(?:\.\d+){0,2}\.\d+$/.test(window.location.hostname)
  );
}

function shouldDisableServiceWorkerInDev() {
  const devOverride = process.env.REACT_APP_ENABLE_SW_DEV;
  if (devOverride === 'true') return false;
  return process.env.NODE_ENV === 'development';
}

function unregisterAllServiceWorkers() {
  if (!('serviceWorker' in navigator)) return Promise.resolve();
  return navigator.serviceWorker.getRegistrations().then((registrations) => (
    Promise.all(registrations.map((registration) => registration.unregister()))
  ));
}

function canAutoReload() {
  try {
    // Never reload in the first few seconds of this document — let first paint finish.
    if (typeof performance !== 'undefined' && performance.now() - BOOT_MS < 8_000) {
      return false;
    }
    const last = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) || 0);
    if (last && Date.now() - last < RELOAD_GUARD_MS) return false;
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

function activateWaitingWorker(registration) {
  if (!registration?.waiting) return;
  registration.waiting.postMessage({ type: 'SKIP_WAITING' });
}

/**
 * Register SW as early as possible and force activate + one reload when a
 * newer worker is waiting — so TWA cold opens do not stay on an old controller.
 */
export function register(config) {
  if (!('serviceWorker' in navigator)) return;

  // In normal local development, a stale SW can trap the app behind offline/cache
  // state and cause misleading network failures. Keep SW off unless explicitly opted in.
  if (shouldDisableServiceWorkerInDev()) {
    unregisterAllServiceWorkers()
      .then(() => {
        console.log('[SW] Disabled in development. Existing registrations were removed.');
      })
      .catch((error) => {
        console.warn('[SW] Failed to unregister development service workers:', error);
      });
    return;
  }

  const isSecure = window.location.protocol === 'https:' || isLocalhost();
  if (!isSecure) {
    console.warn(
      '[SW] Service worker requires HTTPS. PWA features disabled.\n' +
      'Run with HTTPS=true or use the start-lan.ps1 script for LAN testing.'
    );
    return;
  }

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    if (!canAutoReload()) return;
    refreshing = true;
    console.log('[SW] New controller active — reloading to apply latest shell.');
    window.location.reload();
  });

  const boot = () => {
    navigator.serviceWorker
      .register(SW_URL, { scope: '/', updateViaCache: 'none' })
      .then(async (registration) => {
        console.log('[SW] Registered successfully, scope:', registration.scope);

        // If a worker is already waiting (common after deploy), activate now.
        activateWaitingWorker(registration);

        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state !== 'installed') return;

            if (!navigator.serviceWorker.controller) {
              console.log('[SW] Content ready for offline use.');
              config?.onSuccess?.(registration);
              return;
            }

            console.log('[SW] New content installed — activating.');
            activateWaitingWorker(registration);
            config?.onUpdate?.(registration);
          });
        });

        // Immediate update check on every open (TWA cold start).
        try {
          await registration.update();
          activateWaitingWorker(registration);
        } catch {
          // ignore network blips
        }

        const recheck = () => {
          registration.update()
            .then(() => activateWaitingWorker(registration))
            .catch(() => {});
        };
        window.addEventListener('focus', recheck);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') recheck();
        });
        // Also recheck when mobile browsers fire pageshow from bfcache.
        window.addEventListener('pageshow', (event) => {
          if (event.persisted) recheck();
        });
      })
      .catch((error) => {
        console.error('[SW] Registration failed:', error);
      });
  };

  // Do not wait for full window load — register ASAP so update races finish sooner.
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot, { once: true });
}

export function unregister() {
  if (!('serviceWorker' in navigator)) return;
  unregisterAllServiceWorkers().catch(() => {
    // ignore
  });
}
