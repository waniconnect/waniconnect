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

  return window.location.origin;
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

    console.log('[SOCKET AUTH TOKEN]', token);
    const socket = io(SOCKET_URL, {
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
    };

    const onDisconnect = (reason) => {
      console.log('[SOCKET DISCONNECTED]', reason);
    };

    const onConnectError = (err) => {
      console.log('[SOCKET CONNECT ERROR]', err);
    };

    const onAnyEvent = (event, ...args) => {
      console.log('[SOCKET EVENT]', event, args);
    };

    const handleNotification = (payload) => {
      callbackRef.current?.(payload);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('notification:new', handleNotification);
    socket.onAny(onAnyEvent);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('notification:new', handleNotification);
      socket.offAny(onAnyEvent);
      socket.disconnect();
    };
  }, [enabled, token]);
}
