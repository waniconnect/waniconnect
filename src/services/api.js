import axios from 'axios';
import { resolveApiBaseUrl } from '../config/devBackend';
import {
  COOKIE_SESSION_SENTINEL,
  CSRF_HEADER_NAME,
  persistBrowserAccessToken,
  readCsrfToken,
  useCookieHttpAuth,
} from '../config/authTransport';
import { buildDeviceProofHeaders } from './deviceGate';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';

/** Default cap so a wedged proxy/upstream cannot leave pages on skeleton forever. */
export const API_REQUEST_TIMEOUT_MS = 30_000;

/** Long-running ops (biodata OCR/Gemini, large uploads) — override per request. */
export const API_LONG_REQUEST_TIMEOUT_MS = 180_000;

const cookieHttpAuth = useCookieHttpAuth();

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: { 'Content-Type': 'application/json' },
  timeout: API_REQUEST_TIMEOUT_MS,
  withCredentials: cookieHttpAuth,
});

const AUTH_ROUTES = [
  '/auth/login',
  '/auth/admin/login',
  '/auth/staff/login',
  '/auth/signup/self',
  '/auth/signup/creator',
  '/auth/signup/vendor',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/otp/send',
  '/auth/otp/verify',
  '/auth/community/login',
  '/auth/logout',
  '/auth/refresh',
];

let refreshInFlight = null;

function clearAuthAndRedirect() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('profileId');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('profileId');

  const path = window.location.pathname || '';
  const target = path.startsWith('/admin')
    ? '/admin/login'
    : path.startsWith('/staff')
      ? '/staff/login'
      : path.startsWith('/community')
        ? '/community/login'
        : '/login';

  if (path !== target) {
    window.location.replace(target);
  }
}

function getForcedLogoutMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === 'string' && serverMessage.trim()) {
    return serverMessage;
  }
  return 'Your session has ended. Please sign in again.';
}

function getForbiddenCode(error) {
  const payload = error?.response?.data;
  if (payload?.code) return payload.code;
  if (typeof payload?.message === 'object' && payload.message?.code) {
    return payload.message.code;
  }
  return null;
}

function applyCsrfHeader(config) {
  if (!cookieHttpAuth) return;
  const method = String(config.method || 'get').toLowerCase();
  if (method === 'get' || method === 'head' || method === 'options') return;
  const csrf = readCsrfToken();
  if (csrf) {
    config.headers[CSRF_HEADER_NAME] = csrf;
  }
}

function persistRefreshedAccessToken(accessToken) {
  if (!persistBrowserAccessToken()) return;
  if (typeof accessToken !== 'string' || !accessToken) return;
  if (sessionStorage.getItem('user')) {
    sessionStorage.setItem('token', accessToken);
  } else {
    localStorage.setItem('token', accessToken);
  }
}

async function refreshAccessSession() {
  if (!refreshInFlight) {
    refreshInFlight = api
      .post('/auth/refresh')
      .then((res) => {
        persistRefreshedAccessToken(res?.data?.accessToken);
        return res;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

api.interceptors.request.use(async (config) => {
  if (!cookieHttpAuth) {
    const token = sessionStorage.getItem('token') || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } else {
    applyCsrfHeader(config);
  }

  const deviceHeaders = await buildDeviceProofHeaders();
  Object.entries(deviceHeaders).forEach(([key, value]) => {
    if (value) config.headers[key] = value;
  });

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthRoute = AUTH_ROUTES.some((route) => requestUrl.includes(route));
    const config = error?.config;

    if (
      cookieHttpAuth &&
      status === 403 &&
      getForbiddenCode(error) === 'CSRF_INVALID' &&
      config &&
      !config.__csrfRetried
    ) {
      try {
        await api.get('/auth/csrf');
        config.__csrfRetried = true;
        applyCsrfHeader(config);
        return api.request(config);
      } catch {
        // fall through
      }
    }

    if (
      cookieHttpAuth &&
      status === 401 &&
      !isAuthRoute &&
      config &&
      !config.__authRefreshRetried
    ) {
      try {
        await refreshAccessSession();
        config.__authRefreshRetried = true;
        applyCsrfHeader(config);
        return api.request(config);
      } catch {
        // fall through to forced logout
      }
    }

    if (status === 401 && !isAuthRoute) {
      if (cookieHttpAuth) {
        try {
          await api.post('/auth/logout');
        } catch {
          // ignore
        }
      }
      sessionStorage.setItem(FORCED_LOGOUT_MESSAGE_KEY, getForcedLogoutMessage(error));
      clearAuthAndRedirect();
    }

    const forbiddenCode = getForbiddenCode(error);
    if (status === 403 && forbiddenCode === 'MOBILE_DEVICE_REQUIRED') {
      return Promise.reject(error);
    }

    return Promise.reject(error);
  },
);

export { COOKIE_SESSION_SENTINEL };
export default api;
