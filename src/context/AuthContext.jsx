import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [profileId, setProfileId] = useState(() => localStorage.getItem('profileId') || null);

  /**
   * Call after a successful signup or login.
   * @param {string} accessToken  JWT returned by the backend
   * @param {object} userData     Safe user object (no passwordHash)
   * @param {string} [pid]        profileId returned by the signup endpoints
   */
  function login(accessToken, userData, pid) {
    localStorage.setItem('token', accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    if (pid) {
      localStorage.setItem('profileId', pid);
      setProfileId(pid);
    }
    setToken(accessToken);
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('profileId');
    setToken(null);
    setUser(null);
    setProfileId(null);
  }

  return (
    <AuthContext.Provider value={{ token, user, profileId, login, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  return useContext(AuthContext);
}
