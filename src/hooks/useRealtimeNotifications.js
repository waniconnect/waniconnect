import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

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

const SOCKET_URL = `${resolveSocketOrigin()}/notifications`;

export function useRealtimeNotifications({ token, enabled = true, onNotification }) {
  const callbackRef = useRef(onNotification);

  useEffect(() => {
    callbackRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    if (!enabled || !token) {
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
      withCredentials: true,
    });

    const handleNotification = (payload) => {
      callbackRef.current?.(payload);
    };

    socket.on('notification:new', handleNotification);

    return () => {
      socket.off('notification:new', handleNotification);
      socket.disconnect();
    };
  }, [enabled, token]);
}
