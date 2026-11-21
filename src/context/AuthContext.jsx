import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { forceDisconnectSockets } from '../config/socket';
import {
  COOKIE_SESSION_SENTINEL,
  persistBrowserAccessToken,
  useCookieHttpAuth,
} from '../config/authTransport';
import { clearChatCaches } from '../app/chat/chatMessageCache';
import { clearPushAuthSession, syncPushAuthSession } from '../services/pushAuthSession';
import { logoutSession } from '../services/authService';
import { getMySettings } from '../services/settingsService';
import { unsubscribeFromPush } from '../services/pushNotificationsService';

const AuthContext = createContext(null);

function parseStoredUser(value) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function getStoredAuthSnapshot() {
  const sessionUser = parseStoredUser(sessionStorage.getItem('user'));
  if (sessionUser) {
    const rawToken = sessionStorage.getItem('token');
    return {
      token: persistBrowserAccessToken()
        ? rawToken
        : (sessionUser ? COOKIE_SESSION_SENTINEL : null),
      user: sessionUser,
      profileId: sessionStorage.getItem('profileId') || null,
      mode: 'session',
    };
  }

  const localUser = parseStoredUser(localStorage.getItem('user'));
  const rawToken = localStorage.getItem('token');
  return {
    token: persistBrowserAccessToken()
      ? rawToken
      : (localUser ? COOKIE_SESSION_SENTINEL : null),
    user: localUser,
    profileId: localStorage.getItem('profileId') || null,
    mode: 'local',
  };
}

function clearAuthStorage() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem('profileId');
  sessionStorage.removeItem('token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('profileId');
}

function persistUserSnapshot(userData) {
  const mode = getStoredAuthSnapshot().mode;
  const storage = mode === 'session' ? sessionStorage : localStorage;
  storage.setItem('user', JSON.stringify(userData));
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredAuthSnapshot().token);
  const [user, setUser] = useState(() => getStoredAuthSnapshot().user);
  const [profileId, setProfileId] = useState(() => getStoredAuthSnapshot().profileId);
  const verificationSyncKeyRef = useRef(null);

  useEffect(() => {
    // Phase 6: drop any legacy JWT left in web storage when cookie HTTP auth is on.
    if (!persistBrowserAccessToken()) {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
    }
  }, []);

  /**
   * Call after a successful signup or login.
   * @param {string} accessToken  JWT returned by the backend (may be empty in cookie mode)
   * @param {object} userData     Safe user object (no passwordHash)
   * @param {string} [pid]        profileId returned by the signup endpoints
   */
  function login(accessToken, userData, pid, options = {}) {
    const mode = options.persist === 'session' ? 'session' : 'local';
    const storage = mode === 'session' ? sessionStorage : localStorage;
    const otherStorage = mode === 'session' ? localStorage : sessionStorage;

    otherStorage.removeItem('token');
    otherStorage.removeItem('user');
    otherStorage.removeItem('profileId');

    if (persistBrowserAccessToken() && accessToken) {
      storage.setItem('token', accessToken);
      setToken(accessToken);
    } else {
      storage.removeItem('token');
      setToken(userData ? COOKIE_SESSION_SENTINEL : null);
    }

    storage.setItem('user', JSON.stringify(userData));
    if (pid) {
      storage.setItem('profileId', pid);
      setProfileId(pid);
    } else {
      storage.removeItem('profileId');
      setProfileId(null);
    }

    setUser(userData);
    void syncPushAuthSession();
  }

  /** Merge fields into the cached auth user (e.g. after email/phone verify). */
  const updateUser = useCallback((patch) => {
    if (!patch || typeof patch !== 'object') return;
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      persistUserSnapshot(next);
      return next;
    });
  }, []);

  function logout() {
    forceDisconnectSockets();
    clearChatCaches();
    void (async () => {
      try {
        await unsubscribeFromPush();
      } catch {
        /* ignore — still proceed with logout */
      }
      if (useCookieHttpAuth()) {
        try {
          await logoutSession();
        } catch {
          /* ignore */
        }
      }
      clearAuthStorage();
      await clearPushAuthSession();
      setToken(null);
      setUser(null);
      setProfileId(null);
    })();
  }

  useEffect(() => {
    void syncPushAuthSession();
  }, [token, profileId]);

  // Self-heal stale emailVerified/phoneVerified left in localStorage after link/OTP verify.
  useEffect(() => {
    if (!user?.id) return undefined;
    if (user.emailVerified && user.phoneVerified) return undefined;
    const syncKey = `${user.id}:${Boolean(user.emailVerified)}:${Boolean(user.phoneVerified)}`;
    if (verificationSyncKeyRef.current === syncKey) return undefined;
    verificationSyncKeyRef.current = syncKey;

    let cancelled = false;
    (async () => {
      try {
        const data = await getMySettings();
        if (cancelled || !data?.account) return;
        updateUser({
          emailVerified: Boolean(data.account.emailVerified),
          phoneVerified: Boolean(data.account.phoneVerified),
          ...(data.account.email ? { email: data.account.email } : {}),
          ...(data.account.phone ? { phone: data.account.phone } : {}),
          ...(data.account.phoneCountryCode
            ? { phoneCountryCode: data.account.phoneCountryCode }
            : {}),
        });
      } catch {
        /* ignore — keep cached user */
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id, user?.emailVerified, user?.phoneVerified, updateUser]);

  useEffect(() => {
    const onPageHide = () => {
      const snapshot = getStoredAuthSnapshot();
      if (snapshot?.user?.role === 'ADMIN') {
        forceDisconnectSockets();
        if (useCookieHttpAuth()) {
          void logoutSession().catch(() => {});
        }
        clearAuthStorage();
        void clearPushAuthSession();
      }
    };

    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  const isAuthenticated = useCookieHttpAuth() ? !!user : !!token;

  return (
    <AuthContext.Provider value={{ token, user, profileId, login, updateUser, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  return useContext(AuthContext);
}
