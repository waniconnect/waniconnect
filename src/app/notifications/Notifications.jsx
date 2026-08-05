import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  Bell,
  CheckCheck,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { navigateBack } from '../common/navigateAppTab';
import { useAuthContext } from '../../context/AuthContext';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications';
import {
  deleteNotification,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationsService';
import {
  formatRelativeTime,
  getNotificationActionLabel,
  getNotificationVisual,
  groupNotificationsByDate,
  resolveNotificationDestination,
} from './notificationUtils';

const pageBg = 'bg-[#FBF7F2] dark:bg-background';
const headerSurface = 'bg-[#FBF7F2] dark:bg-background';
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surface = 'bg-card';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-[#9A8470] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';

export function NotificationsScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuthContext();
  const returnToPath = location.state?.returnTo || '/home';
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('unread');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const refreshTimerRef = useRef(null);

  const isCreator = user?.role === 'CREATOR';

  const loadNotifications = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError('');
      const data = await getMyNotifications(100);
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setNotifications(nextItems);
      setUnreadCount(
        Number.isFinite(data?.unreadCount)
          ? data.unreadCount
          : nextItems.filter((item) => item.unread).length,
      );
    } catch (err) {
      if (!silent) {
        setError(err?.response?.data?.message || 'Failed to load notifications.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  useEffect(() => () => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
  }, []);

  const handleRealtimeNotification = useCallback(() => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => {
      void loadNotifications({ silent: true });
    }, 150);
  }, [loadNotifications]);

  useRealtimeNotifications({
    token,
    enabled: Boolean(token),
    onNotification: handleRealtimeNotification,
  });

  const visible = useMemo(() => {
    if (filter === 'unread') return notifications.filter((item) => item.unread);
    return notifications;
  }, [filter, notifications]);

  const groups = useMemo(() => groupNotificationsByDate(visible), [visible]);

  const markAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })));
    setUnreadCount(0);
  };

  const dismiss = async (id) => {
    await deleteNotification(id);
    setNotifications((prev) => {
      const removed = prev.find((item) => item.id === id);
      if (removed?.unread) setUnreadCount((count) => Math.max(0, count - 1));
      return prev.filter((item) => item.id !== id);
    });
  };

  const markRead = async (id) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((item) => (
      item.id === id ? { ...item, unread: false } : item
    )));
    setUnreadCount((count) => Math.max(0, count - 1));
  };

  const openNotificationAction = async (notification) => {
    if (notification.unread) {
      await markRead(notification.id);
    }
    const dest = resolveNotificationDestination(notification, { isCreator });
    navigate(dest.path, dest.state ? { state: dest.state } : undefined);
  };

  const goBack = () => {
    navigateBack(navigate, { returnTo: returnToPath, fallback: '/home' });
  };

  return (
    <div className={`flex h-[100dvh] max-h-[100dvh] overflow-hidden ${pageBg}`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0">
        <header className={`sticky top-0 z-30 ${headerSurface} border-b ${shellBorder} shrink-0 pt-[env(safe-area-inset-top)]`}>
          <div className="h-14 px-1 flex items-center gap-0.5">
            <button
              type="button"
              onClick={goBack}
              className="shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-foreground active:opacity-70"
              aria-label="Go back"
            >
              <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
            </button>
            <h1 className={`${textHeading} font-bold text-[1.35rem] leading-none tracking-tight`}>
              Notifications
            </h1>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className={`ml-auto mr-3 text-sm font-semibold ${textBrand} min-h-[44px] px-2`}
              >
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="px-4 pb-3 flex items-center gap-2">
            {[
              { id: 'unread', label: 'Unread', count: unreadCount },
              { id: 'all', label: 'All', count: notifications.length },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[36px] px-3.5 rounded-full text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#6B1428] text-white dark:bg-[#E8D5A3] dark:text-[#4A0D1C]'
                      : `${surface} border ${shellBorder} ${textBody}`
                  }`}
                >
                  {tab.label}
                  {tab.count > 0 ? (
                    <span className={`ml-1.5 tabular-nums ${active ? 'opacity-90' : textMuted}`}>
                      {tab.count > 99 ? '99+' : tab.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="px-4 py-6 space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`h-[88px] rounded-2xl border ${shellBorder} ${surface} animate-pulse`} />
              ))}
            </div>
          ) : error ? (
            <div className="mx-4 mt-4 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-4 py-3 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
              {error}
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4 bg-[#6B142812] dark:bg-[#E8D5A325]">
                <Bell className={`w-8 h-8 ${textBrand}`} />
              </div>
              <p className={`${textHeading} font-semibold text-base mb-1`}>
                {filter === 'unread' ? 'No unread notifications' : 'No notifications in the last 24 hours'}
              </p>
              <p className={`text-sm ${textBody} max-w-xs leading-relaxed`}>
                {filter === 'unread'
                  ? 'Interests, messages, and community requests from today will show up here.'
                  : 'Only alerts from the last 24 hours appear here. When someone sends interest or a message, it will show up.'}
              </p>
              {filter === 'unread' && notifications.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`mt-4 text-sm font-semibold ${textBrand}`}
                >
                  View all
                </button>
              ) : null}
            </div>
          ) : (
            <div className="px-3 sm:px-4 py-3 max-w-2xl mx-auto w-full space-y-5">
              {groups.map((group) => (
                <section key={group.date}>
                  <p className={`text-[11px] font-semibold uppercase tracking-wider ${textMuted} px-1 mb-2`}>
                    {group.date}
                  </p>
                  <div className={`rounded-2xl border ${shellBorder} ${surface} overflow-hidden divide-y divide-[#E8DDD4] dark:divide-border`}>
                    <AnimatePresence initial={false}>
                      {group.items.map((notification, index) => {
                        const visual = getNotificationVisual(notification);
                        const Icon = visual.icon;
                        return (
                          <motion.div
                            key={notification.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: Math.min(index * 0.03, 0.2) }}
                            className={`${notification.unread ? 'bg-[#6B142808] dark:bg-[#E8D5A308]' : ''} ${hoverRow}`}
                          >
                            <button
                              type="button"
                              onClick={() => void openNotificationAction(notification)}
                              className="w-full flex items-start gap-3 px-3.5 py-3.5 text-left"
                            >
                              <div className="relative flex-shrink-0 mt-0.5">
                                {notification.actor?.photo ? (
                                  <>
                                    <ImageWithFallback
                                      src={notification.actor.photo}
                                      alt=""
                                      className="w-12 h-12 rounded-full object-cover ring-2 ring-[#E8D5A3]/50"
                                    />
                                    <span
                                      className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-card"
                                      style={{ backgroundColor: visual.color }}
                                    >
                                      <Icon className="w-2.5 h-2.5 text-white" />
                                    </span>
                                  </>
                                ) : (
                                  <div
                                    className="w-12 h-12 rounded-full flex items-center justify-center"
                                    style={{ backgroundColor: `${visual.color}18` }}
                                  >
                                    <Icon className="w-5 h-5" style={{ color: visual.color }} />
                                  </div>
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <span
                                      className="inline-block text-[10px] font-bold uppercase tracking-wide mb-0.5"
                                      style={{ color: visual.color }}
                                    >
                                      {visual.label}
                                    </span>
                                    <p className={`text-sm font-semibold leading-snug ${textHeading}`}>
                                      {notification.title}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 flex-shrink-0 pt-0.5">
                                    <span className={`text-[11px] ${textMuted} whitespace-nowrap`}>
                                      {formatRelativeTime(notification.createdAt)}
                                    </span>
                                    {notification.unread ? (
                                      <span className="w-2 h-2 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]" />
                                    ) : null}
                                  </div>
                                </div>
                                <p className={`text-sm ${textBody} leading-relaxed mt-0.5 line-clamp-2`}>
                                  {notification.message}
                                </p>
                                <span className={`mt-2 inline-flex items-center gap-0.5 text-xs font-semibold ${textBrand}`}>
                                  {getNotificationActionLabel(notification, { isCreator })}
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </span>
                              </div>
                            </button>

                            <div className="flex items-center gap-1 px-3.5 pb-3 -mt-1">
                              {notification.unread ? (
                                <button
                                  type="button"
                                  onClick={() => void markRead(notification.id)}
                                  className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg text-xs font-medium ${textBody} ${hoverRow}`}
                                >
                                  <CheckCheck className="w-3.5 h-3.5" />
                                  Mark read
                                </button>
                              ) : null}
                              <button
                                type="button"
                                onClick={() => void dismiss(notification.id)}
                                className={`ml-auto inline-flex items-center gap-1 min-h-[32px] px-2.5 rounded-lg text-xs font-medium ${textMuted} hover:text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-[#2a1d26]`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>

      <AppNavbar />
    </div>
  );
}
