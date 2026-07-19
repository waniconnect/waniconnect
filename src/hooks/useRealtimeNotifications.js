import { useEffect, useRef } from 'react';
import { acquireNotificationsSocket, releaseNotificationsSocket } from '../config/socket';

let holderSeq = 0;

/**
 * Subscribes to live `notification:new` events on the /notifications namespace.
 * Uses a shared Socket.IO connection so popup + page don't open competing sockets.
 */
export function useRealtimeNotifications({ token, enabled = true, onNotification }) {
  const callbackRef = useRef(onNotification);
  const holderIdRef = useRef(`notifications-${++holderSeq}`);

  useEffect(() => {
    callbackRef.current = onNotification;
  }, [onNotification]);

  useEffect(() => {
    if (!enabled || !token) {
      return undefined;
    }

    const holderId = holderIdRef.current;
    const socket = acquireNotificationsSocket(holderId, token);
    if (!socket) {
      return undefined;
    }

    const handleNotification = (payload) => {
      callbackRef.current?.(payload);
    };

    socket.on('notification:new', handleNotification);

    return () => {
      socket.off('notification:new', handleNotification);
      releaseNotificationsSocket(holderId);
    };
  }, [enabled, token]);
}
