import { useCallback, useEffect, useRef, useState } from 'react';
import { getTurnstileConfig } from '../../services/turnstileService';

const BUILD_SITE_KEY = (process.env.REACT_APP_TURNSTILE_SITE_KEY || '').trim();
const SCRIPT_ID = 'cf-turnstile-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise = null;
let configPromise = null;

function loadTurnstileScript() {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.turnstile));
      existing.addEventListener('error', () => reject(new Error('Turnstile script failed to load')));
      if (window.turnstile) resolve(window.turnstile);
      return;
    }
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.turnstile);
    script.onerror = () => reject(new Error('Turnstile script failed to load'));
    document.head.appendChild(script);
  });

  return scriptPromise;
}

function loadTurnstileConfig() {
  if (configPromise) return configPromise;
  configPromise = Promise.resolve()
    .then(() => {
      if (typeof getTurnstileConfig !== 'function') {
        throw new Error('Turnstile config helper unavailable');
      }
      return getTurnstileConfig();
    })
    .then((data) => {
      const apiSiteKey = (data?.siteKey || '').trim();
      const siteKey = apiSiteKey || BUILD_SITE_KEY;
      if (data && typeof data.enabled === 'boolean') {
        return {
          enabled: Boolean(data.enabled && siteKey),
          siteKey: data.enabled ? siteKey : '',
        };
      }
      return { enabled: Boolean(siteKey), siteKey };
    })
    .catch(() => ({
      enabled: Boolean(BUILD_SITE_KEY),
      siteKey: BUILD_SITE_KEY,
    }));
  return configPromise;
}

/**
 * Cloudflare Turnstile widget — site key comes from GET /auth/turnstile/config
 * (backend TURNSTILE_SITE_KEY), with optional REACT_APP_TURNSTILE_SITE_KEY fallback.
 */
export function TurnstileWidget({
  siteKey,
  onToken,
  className = '',
  resetSignal = 0,
}) {
  const hostRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!siteKey || !hostRef.current) return undefined;
    let cancelled = false;

    loadTurnstileScript()
      .then((turnstile) => {
        if (cancelled || !turnstile || !hostRef.current) return;
        if (widgetIdRef.current != null) {
          try {
            turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
          widgetIdRef.current = null;
        }
        hostRef.current.innerHTML = '';
        widgetIdRef.current = turnstile.render(hostRef.current, {
          sitekey: siteKey,
          theme: 'light',
          action: 'turnstile-spin-v2',
          callback: (token) => onTokenRef.current?.(token || ''),
          'expired-callback': () => onTokenRef.current?.(''),
          'error-callback': (code) => {
            const codeStr = String(code || '');
            // 110200 = domain not on widget Hostname Management
            if (codeStr.includes('110200') && typeof window !== 'undefined') {
              // eslint-disable-next-line no-console
              console.warn(
                `[Turnstile] Domain not authorized (110200). Open this app as http://localhost:3000 `
                + `(not a LAN IP). In Cloudflare → Turnstile → WaniConnect Auth → Hostname Management, `
                + `ensure localhost and 127.0.0.1 are listed. Current host: ${window.location.hostname}`,
              );
            }
            onTokenRef.current?.('');
          },
        });
      })
      .catch(() => {
        onTokenRef.current?.('');
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current != null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, resetSignal]);

  if (!siteKey) return null;

  return (
    <div
      className={`flex justify-center min-h-[65px] ${className}`.trim()}
      ref={hostRef}
      data-testid="turnstile-widget"
    />
  );
}

/**
 * Captcha state for login / OTP / forgot-password screens.
 */
export function useTurnstileCaptcha() {
  const [config, setConfig] = useState({
    loading: true,
    enabled: false,
    siteKey: '',
  });
  const [token, setToken] = useState('');
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadTurnstileConfig().then((next) => {
      if (cancelled) return;
      setConfig({
        loading: false,
        enabled: Boolean(next.enabled && next.siteKey),
        siteKey: next.siteKey || '',
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onToken = useCallback((next) => {
    setToken(typeof next === 'string' ? next : '');
  }, []);

  const reset = useCallback(() => {
    setToken('');
    setResetSignal((n) => n + 1);
  }, []);

  const takeTokenOrError = useCallback(() => {
    if (config.loading) {
      return {
        ok: false,
        message: 'Security check is still loading. Please wait a moment.',
      };
    }
    if (!config.enabled) return { ok: true, token: undefined };
    if (!token.trim()) {
      return {
        ok: false,
        message: 'Please complete the security check and try again.',
      };
    }
    return { ok: true, token: token.trim() };
  }, [config.enabled, config.loading, token]);

  const enabled = !config.loading && config.enabled;

  const widget = enabled ? (
    <TurnstileWidget
      siteKey={config.siteKey}
      onToken={onToken}
      resetSignal={resetSignal}
    />
  ) : null;

  return {
    enabled,
    loading: config.loading,
    token,
    widget,
    reset,
    takeTokenOrError,
  };
}
