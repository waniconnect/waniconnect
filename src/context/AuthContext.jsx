import { createContext, useContext, useEffect, useState } from 'react';
import { forceDisconnectSockets } from '../config/socket';
import { clearChatCaches } from '../app/chat/chatMessageCache';
import { clearPushAuthSession, syncPushAuthSession } from '../services/pushAuthSession';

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
  const sessionToken = sessionStorage.getItem('token');
  if (sessionToken) {
    return {
      token: sessionToken,
      user: parseStoredUser(sessionStorage.getItem('user')),
      profileId: sessionStorage.getItem('profileId') || null,
      mode: 'session',
    };
  }

  const localToken = localStorage.getItem('token');
  return {
    token: localToken || null,
    user: parseStoredUser(localStorage.getItem('user')),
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

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredAuthSnapshot().token);
  const [user, setUser] = useState(() => getStoredAuthSnapshot().user);
  const [profileId, setProfileId] = useState(() => getStoredAuthSnapshot().profileId);

  /**
   * Call after a successful signup or login.
   * @param {string} accessToken  JWT returned by the backend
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

    storage.setItem('token', accessToken);
    storage.setItem('user', JSON.stringify(userData));
    if (pid) {
      storage.setItem('profileId', pid);
      setProfileId(pid);
    } else {
      storage.removeItem('profileId');
      setProfileId(null);
    }

    setToken(accessToken);
    setUser(userData);
    void syncPushAuthSession({
      token: accessToken,
      profileId: pid || null,
    });
  }

  function logout() {
    // Cut sockets before clearing auth so peers get chat:presence offline immediately.
    forceDisconnectSockets();
    clearChatCaches();
    clearAuthStorage();
    void clearPushAuthSession();
    setToken(null);
    setUser(null);
    setProfileId(null);
  }

  useEffect(() => {
    void syncPushAuthSession({
      token: token || null,
      profileId: profileId || null,
    });
  }, [token, profileId]);

  useEffect(() => {
    // Do NOT force-disconnect sockets on pagehide — mobile app-switch / bfcache
    // would kill presence + notification sockets and cause reconnect + refetch storms.
    // Only clear admin sessions on unload (security); sockets die with logout().
    const onPageHide = () => {
      const snapshot = getStoredAuthSnapshot();
      if (snapshot?.user?.role === 'ADMIN') {
        forceDisconnectSockets();
        clearAuthStorage();
        void clearPushAuthSession();
      }
    };

    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, profileId, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  return useContext(AuthContext);
}
