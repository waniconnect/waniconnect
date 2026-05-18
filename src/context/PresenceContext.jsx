import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuthContext } from './AuthContext';
import { getMySettings } from '../services/settingsService';

const PresenceContext = createContext(null);

function resolveSocketOrigin() {
  if (process.env.REACT_APP_SOCKET_URL) {
    return process.env.REACT_APP_SOCKET_URL;
  }

  if (process.env.REACT_APP_API_URL) {
    try {
      const parsed = new URL(process.env.REACT_APP_API_URL, window.location.origin);
      parsed.pathname = '';
      parsed.search = '';
      parsed.hash = '';
      return parsed.toString().replace(/\/$/, '');
    } catch {
      // Fall through to local default.
    }
  }

  return `http://${window.location.hostname}:4000`;
}

const SOCKET_ORIGIN = resolveSocketOrigin();

export function PresenceProvider({ children }) {
  const { token, user } = useAuthContext();
  const [onlineUsers, setOnlineUsers] = useState({});
  const [socketConnected, setSocketConnected] = useState(false);
  const [showOnlineStatus, setShowOnlineStatus] = useState(true);

  // Load user's showOnlineStatus setting on mount
  useEffect(() => {
    if (!token) return;

    let cancelled = false;

    (async () => {
      try {
        const settings = await getMySettings();
        if (!cancelled) {
          setShowOnlineStatus(settings?.preferences?.showOnlineStatus !== false);
        }
      } catch {
        // Default to true if settings fetch fails
        if (!cancelled) {
          setShowOnlineStatus(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    // Only connect if authenticated and is a candidate
    if (!token || user?.role !== 'CANDIDATE') {
      return undefined;
    }

    let mounted = true;
    const socket = io(SOCKET_ORIGIN, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    socket.on('connect', () => {
      if (mounted) {
        setSocketConnected(true);
      }
    });

    socket.on('disconnect', () => {
      if (mounted) {
        setSocketConnected(false);
      }
    });

    socket.on('chat:presence', (presence) => {
      if (mounted && presence?.userId) {
        setOnlineUsers((prev) => ({
          ...prev,
          [presence.userId]: Boolean(presence.online),
        }));
      }
    });

    return () => {
      mounted = false;
      socket.disconnect();
    };
  }, [token, user?.role]);

  const getOnlineStatus = useCallback(
    (userId) => {
      return onlineUsers[userId] ?? null;
    },
    [onlineUsers]
  );

  const value = {
    onlineUsers,
    socketConnected,
    showOnlineStatus,
    setShowOnlineStatus,
    getOnlineStatus,
  };

  return (
    <PresenceContext.Provider value={value}>
      {children}
    </PresenceContext.Provider>
  );
}

export function usePresence() {
  const context = useContext(PresenceContext);
  if (!context) {
    throw new Error('usePresence must be used within PresenceProvider');
  }
  return context;
}
