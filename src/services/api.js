import axios from 'axios';
import { resolveApiBaseUrl } from '../config/devBackend';
import { buildDeviceProofHeaders } from './deviceGate';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';

/** Default cap so a wedged proxy/upstream cannot leave pages on skeleton forever. */
export const API_REQUEST_TIMEOUT_MS = 30_000;

/** Long-running ops (biodata OCR/Gemini, large uploads) — override per request. */
export const API_LONG_REQUEST_TIMEOUT_MS = 180_000;

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  headers: { 'Content-Type': 'application/json' },
  timeout: API_REQUEST_TIMEOUT_MS,
});

const AUTH_ROUTES = [
  '/auth/login',
  '/auth/admin/login',
  '/auth/staff/login',
  '/auth/signup/self',
  '/auth/signup/creator',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/otp/send',
  '/auth/otp/verify',
  '/auth/community/login',
];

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

api.interceptors.request.use(async (config) => {
  const token = sessionStorage.getItem('token') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const deviceHeaders = await buildDeviceProofHeaders();
  Object.entries(deviceHeaders).forEach(([key, value]) => {
    if (value) config.headers[key] = value;
  });

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthRoute = AUTH_ROUTES.some((route) => requestUrl.includes(route));

    if (status === 401 && !isAuthRoute) {
      sessionStorage.setItem(FORCED_LOGOUT_MESSAGE_KEY, getForcedLogoutMessage(error));
      clearAuthAndRedirect();
    }
    const forbiddenPayload = error?.response?.data;
    const forbiddenCode = forbiddenPayload?.code
      || (typeof forbiddenPayload?.message === 'object' ? forbiddenPayload.message?.code : null);
    // Soft Aadhaar browse limit is handled in Discover / Profile View UI — do not
    // hard-redirect the whole app. Legacy PROFILE_VERIFICATION_REQUIRED no longer gates routes.

    if (status === 403 && forbiddenCode === 'MOBILE_DEVICE_REQUIRED') {
      const path = window.location.pathname || '';
      if (
        !path.startsWith('/welcome')
        && !path.startsWith('/signup')
        && path !== '/'
      ) {
        // Stay put on gate screens; otherwise bounce to marketing.
        if (!path.startsWith('/login')) {
          window.location.replace('/welcome');
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
