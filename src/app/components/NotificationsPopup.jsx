import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Bell } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { navigateDrillIn } from '../common/navigateAppTab';
import { getMyNotifications } from '../../services/notificationsService';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications';

/** Bell control: opens the full Notifications page (no intermediate overlay). */
export function NotificationsPopup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useAuthContext();
  const [unreadCount, setUnreadCount] = useState(0);
  const refreshTimerRef = useRef(null);

  const loadUnreadCount = useCallback(async () => {
    try {
      const data = await getMyNotifications(100);
      const nextItems = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
          ? data.items
          : [];
      setUnreadCount(
        Number.isFinite(data?.unreadCount)
          ? data.unreadCount
          : nextItems.filter((notification) => notification.unread).length,
      );
    } catch {
      // Keep last known count on transient failures.
    }
  }, []);

  useEffect(() => {
    void loadUnreadCount();
  }, [loadUnreadCount]);

  useEffect(() => () => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
  }, []);

  const handleRealtimeNotification = useCallback(() => {
    setUnreadCount((prev) => prev + 1);
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = setTimeout(() => {
      void loadUnreadCount();
    }, 150);
  }, [loadUnreadCount]);

  useRealtimeNotifications({
    token,
    enabled: Boolean(token),
    onNotification: handleRealtimeNotification,
  });

  const openNotifications = () => {
    navigateDrillIn(navigate, '/notifications', { fromPath: location.pathname });
  };

  return (
    <button
      type="button"
      onClick={openNotifications}
      className="relative w-10 h-10 rounded-full flex items-center justify-center transition-colors text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10"
      aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
    >
      <Bell className="w-7 h-7" strokeWidth={1.7} />
      {unreadCount > 0 && (
        <span className="absolute top-0 right-0 min-w-[17px] h-[17px] px-1 bg-[#6B1428] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none ring-2 ring-[#FBF7F2] dark:ring-background">
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>
  );
}
