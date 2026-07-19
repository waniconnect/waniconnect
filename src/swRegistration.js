const SW_URL = `${process.env.PUBLIC_URL || ''}/sw.js`;

function isLocalhost() {
  return Boolean(
    window.location.hostname === 'localhost' ||
    window.location.hostname === '[::1]' ||
    /^127(?:\.\d+){0,2}\.\d+$/.test(window.location.hostname)
  );
}

export function register(config) {
  if (!('serviceWorker' in navigator)) return;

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
            config?.onUpdate?.(registration);
          });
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
  navigator.serviceWorker.ready.then((registration) => {
    registration.unregister();
  });
}
