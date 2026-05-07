import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = `${process.env.REACT_APP_API_URL || `http://${window.location.hostname}:4000`}/notifications`;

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
      auth: { token },
      transports: ['websocket'],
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
