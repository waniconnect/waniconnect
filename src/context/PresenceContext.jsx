import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuthContext } from './AuthContext';
import { getMySettings } from '../services/settingsService';

const PresenceContext = createContext(null);
const SOCKET_URL = process.env.REACT_APP_API_URL || `http://${window.location.hostname}:4000`;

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
    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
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
