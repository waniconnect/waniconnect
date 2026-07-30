import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  CheckCheck,
  Trash2,
  ChevronRight,
  Settings,
  X,
} from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useAuthContext } from '../../context/AuthContext';
import { navigateDrillIn, navigateUtility } from '../common/navigateAppTab';
import {
  deleteNotification,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationsService';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications';
import {
  formatRelativeTime,
  getNotificationActionLabel,
  getNotificationVisual,
  groupNotificationsByDate,
  resolveNotificationDestination,
} from '../notifications/notificationUtils';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surface = 'bg-card';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-[#9A8470] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';

function useIsCompact() {
  const [compact, setCompact] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : true
  ));

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 639px)');
    const onChange = () => setCompact(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return compact;
}

export function NotificationsPopup() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, user } = useAuthContext();
  const compact = useIsCompact();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const containerRef = useRef(null);
  const refreshTimerRef = useRef(null);

  const totalUnread = Number.isFinite(unreadCount)
    ? unreadCount
    : items.filter((notification) => notification.unread).length;
  const unreadItems = useMemo(() => items.filter((item) => item.unread), [items]);
  const groups = useMemo(() => groupNotificationsByDate(unreadItems.slice(0, 12)), [unreadItems]);
  const isCreator = user?.role === 'CREATOR';

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError('');
      const data = await getMyNotifications(100);
      const nextItems = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
          ? data.items
          : [];

      setItems(nextItems);
      setUnreadCount(
        Number.isFinite(data?.unreadCount)
          ? data.unreadCount
          : nextItems.filter((notification) => notification.unread).length,
      );
    } catch {
      if (!silent) {
        setError('Unable to load notifications right now.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    function onClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return undefined;
    void loadNotifications({ silent: false });
    return undefined;
  }, [open, loadNotifications]);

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
      void loadNotifications({ silent: true });
    }, 150);
  }, [loadNotifications]);

  useRealtimeNotifications({
    token,
    enabled: Boolean(token),
    onNotification: handleRealtimeNotification,
  });

  const markAllRead = async () => {
    await markAllNotificationsRead();
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
    setUnreadCount(0);
  };

  const markRead = async (id) => {
    await markNotificationRead(id);
    setItems((prev) => prev.map((item) => (
      item.id === id ? { ...item, unread: false } : item
    )));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const dismiss = async (id) => {
    await deleteNotification(id);
    setItems((prev) => {
      const removed = prev.find((item) => item.id === id);
      if (removed?.unread) setUnreadCount((count) => Math.max(0, count - 1));
      return prev.filter((item) => item.id !== id);
    });
  };

  const openNotificationAction = async (notification) => {
    if (notification.unread) {
      await markRead(notification.id);
    }

    setOpen(false);
    const dest = resolveNotificationDestination(notification, { isCreator });
    navigate(dest.path, dest.state ? { state: dest.state } : undefined);
  };

  const openFullPage = () => {
    setOpen(false);
    navigateUtility(navigate, '/notifications', { fromPath: location.pathname });
  };

  const openSettings = () => {
    setOpen(false);
    navigateDrillIn(navigate, '/settings', { fromPath: location.pathname });
  };

  const onBellClick = () => {
    if (compact) {
      navigateUtility(navigate, '/notifications', { fromPath: location.pathname });
      return;
    }
    setOpen((value) => !value);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={onBellClick}
        className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
          open
            ? 'bg-black/[0.06] dark:bg-white/10 text-[#4A0D1C] dark:text-[#E8D5A3]'
            : 'text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10'
        }`}
        aria-label={totalUnread > 0 ? `Notifications, ${totalUnread} unread` : 'Notifications'}
      >
        <Bell className="w-7 h-7" strokeWidth={1.7} />
        {totalUnread > 0 && (
          <span className="absolute top-0 right-0 min-w-[17px] h-[17px] px-1 bg-[#6B1428] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none ring-2 ring-[#FBF7F2] dark:ring-background">
            {totalUnread > 9 ? '9+' : totalUnread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && !compact && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className={`absolute right-0 top-11 w-[min(380px,calc(100vw-1rem))] ${surface} rounded-2xl shadow-[0px_16px_48px_rgba(74,13,28,0.14)] border ${shellBorder} overflow-hidden z-50`}
          >
            <div className={`flex items-center justify-between px-4 py-3 border-b ${shellBorder}`}>
              <div className="flex items-center gap-2 min-w-0">
                <h3 className={`text-sm font-semibold ${textHeading}`}>Alerts</h3>
                {totalUnread > 0 && (
                  <span className="bg-[#6B1428] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-0.5">
                {totalUnread > 0 && (
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    title="Mark all as read"
                    className={`p-1.5 rounded-lg transition-colors ${textMuted} hover:text-[#6B1428] hover:bg-[#6B142812] dark:hover:text-[#E8D5A3] dark:hover:bg-[#E8D5A325]`}
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={openSettings}
                  title="Notification settings"
                  className={`p-1.5 rounded-lg transition-colors ${textMuted} hover:text-[#6B1428] hover:bg-[#6B142812] dark:hover:text-[#E8D5A3] dark:hover:bg-[#E8D5A325]`}
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className={`p-1.5 rounded-lg transition-colors ${textMuted} ${hoverRow}`}
                  aria-label="Close notifications"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto" style={{ maxHeight: 420 }}>
              {loading ? (
                <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                  <p className={`text-sm font-medium ${textHeading}`}>Loading alerts…</p>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                  <p className={`text-sm font-medium ${textHeading}`}>Unable to load alerts</p>
                  <p className={`text-xs ${textMuted} mt-1`}>Please try again in a moment.</p>
                </div>
              ) : unreadItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                  <div className="w-12 h-12 bg-[#6B142812] dark:bg-[#E8D5A325] rounded-full flex items-center justify-center mb-3">
                    <Bell className={`w-6 h-6 ${textBrand}`} />
                  </div>
                  <p className={`text-sm font-medium ${textHeading}`}>All caught up</p>
                  <p className={`text-xs ${textMuted} mt-1`}>
                    New interests and messages will appear here.
                  </p>
                </div>
              ) : (
                <div className="py-1">
                  {groups.map((group) => (
                    <div key={group.date}>
                      <p className={`text-[10px] font-semibold ${textMuted} uppercase tracking-wider px-4 pt-3 pb-1`}>
                        {group.date}
                      </p>
                      {group.items.map((n) => {
                        const visual = getNotificationVisual(n);
                        const Icon = visual.icon;
                        return (
                          <div
                            key={n.id}
                            className={`flex items-start gap-3 px-3 py-2.5 ${hoverRow} group border-l-2`}
                            style={{ borderLeftColor: visual.color }}
                          >
                            <button
                              type="button"
                              onClick={() => void openNotificationAction(n)}
                              className="flex flex-1 items-start gap-3 min-w-0 text-left"
                            >
                              <div className="relative flex-shrink-0 mt-0.5">
                                {n.actor?.photo ? (
                                  <>
                                    <ImageWithFallback
                                      src={n.actor.photo}
                                      alt=""
                                      className="w-10 h-10 rounded-full object-cover"
                                    />
                                    <div
                                      className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border-2 border-white dark:border-card"
                                      style={{ backgroundColor: visual.color }}
                                    >
                                      <Icon className="w-2 h-2 text-white" />
                                    </div>
                                  </>
                                ) : (
                                  <div
                                    className="w-10 h-10 rounded-full flex items-center justify-center"
                                    style={{ backgroundColor: `${visual.color}18` }}
                                  >
                                    <Icon className="w-5 h-5" style={{ color: visual.color }} />
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2 mb-0.5">
                                  <p className={`text-xs font-semibold ${textHeading} leading-snug`}>
                                    {n.title}
                                  </p>
                                  <span className={`text-[10px] ${textMuted} flex-shrink-0`}>
                                    {formatRelativeTime(n.createdAt)}
                                  </span>
                                </div>
                                <p className={`text-xs ${textBody} leading-relaxed line-clamp-2`}>
                                  {n.message}
                                </p>
                                <span className={`mt-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold ${textBrand}`}>
                                  {getNotificationActionLabel(n, { isCreator })}
                                  <ChevronRight className="w-3 h-3" />
                                </span>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => void dismiss(n.id)}
                              className={`p-1.5 rounded-md transition-colors ${textMuted} hover:text-[#EF4444] hover:bg-[#FEF2F2] opacity-0 group-hover:opacity-100`}
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`border-t ${shellBorder} px-3 py-2.5`}>
              <button
                type="button"
                onClick={openFullPage}
                className={`w-full min-h-[40px] rounded-xl text-sm font-semibold ${textBrand} bg-[#6B142812] dark:bg-[#E8D5A325] hover:opacity-90 transition-opacity`}
              >
                View all alerts
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
