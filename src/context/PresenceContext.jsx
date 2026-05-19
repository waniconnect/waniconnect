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

  return window.location.origin;
}

const SOCKET_ORIGIN = resolveSocketOrigin();

function normalizeUserId(userId) {
  if (userId === null || userId === undefined) {
    return null;
  }
  return String(userId);
}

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
    console.log('[SOCKET AUTH TOKEN]', token);
    const socket = io(SOCKET_ORIGIN, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    const onConnect = () => {
      console.log('[SOCKET CONNECTED]', {
        socketId: socket.id,
        connected: socket.connected,
      });
      if (mounted) {
        setSocketConnected(true);
      }
    };

    const onDisconnect = (reason) => {
      console.log('[SOCKET DISCONNECTED]', reason);
      if (mounted) {
        setSocketConnected(false);
      }
    };

    const onConnectError = (err) => {
      console.log('[SOCKET CONNECT ERROR]', err);
    };

    const onAnyEvent = (event, ...args) => {
      console.log('[SOCKET EVENT]', event, args);
    };

    const onPresence = (presence) => {
      const normalizedUserId = normalizeUserId(presence?.userId);
      if (mounted && normalizedUserId) {
        setOnlineUsers((prev) => {
          return {
            ...prev,
            [normalizedUserId]: Boolean(presence.online),
          };
        });
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('chat:presence', onPresence);
    socket.onAny(onAnyEvent);

    return () => {
      mounted = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('chat:presence', onPresence);
      socket.offAny(onAnyEvent);
      socket.disconnect();
    };
  }, [token, user?.role]);

  const getOnlineStatus = useCallback(
    (userId) => {
      const normalizedUserId = normalizeUserId(userId);
      if (!normalizedUserId) {
        return null;
      }
      return onlineUsers[normalizedUserId] ?? null;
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
