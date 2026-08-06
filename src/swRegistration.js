const SW_URL = `${process.env.PUBLIC_URL || ''}/sw.js`;
const AUTO_UPDATE_DELAY_MS = 1500;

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

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(SW_URL, { scope: '/' })
      .then((registration) => {
        console.log('[SW] Registered successfully, scope:', registration.scope);

        const activateWaitingWorker = () => {
          if (!registration.waiting) return;
          // Force fast activation so users do not stay on stale cached bundles.
          window.setTimeout(() => {
            registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
          }, AUTO_UPDATE_DELAY_MS);
        };

        // Handle the case where a worker is already waiting before listeners attach.
        activateWaitingWorker();

        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state !== 'installed') return;

            if (!navigator.serviceWorker.controller) {
              console.log('[SW] Content cached for offline use.');
              config?.onSuccess?.(registration);
              return;
            }

            console.log('[SW] New content available; refresh to update.');
            activateWaitingWorker();
            config?.onUpdate?.(registration);
          });
        });

        // Re-check updates whenever user returns to app.
        const recheck = () => registration.update().catch(() => {});
        window.addEventListener('focus', recheck);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') recheck();
        });
      })
      .catch((error) => {
        console.error('[SW] Registration failed:', error);
      });

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  });
}

export function unregister() {
  if (!('serviceWorker' in navigator)) return;
  unregisterAllServiceWorkers().catch(() => {
    // ignore
  });
}
