import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuthContext } from './AuthContext';
import { getMySettings } from '../services/settingsService';
import { acquireAppSocket, releaseAppSocket } from '../config/socket';

const PresenceContext = createContext(null);
const SOCKET_HOLDER_ID = 'presence';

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
    const socket = acquireAppSocket(SOCKET_HOLDER_ID, token);
    if (!socket) {
      return undefined;
    }

    const onConnect = () => {
      if (mounted) {
        setSocketConnected(true);
      }
    };

    const onDisconnect = () => {
      if (mounted) {
        setSocketConnected(false);
      }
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

    if (socket.connected) {
      onConnect();
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('chat:presence', onPresence);

    return () => {
      mounted = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('chat:presence', onPresence);
      releaseAppSocket(SOCKET_HOLDER_ID);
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
