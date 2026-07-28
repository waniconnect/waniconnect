import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  CheckCheck,
  Trash2,
  ChevronRight,
  Settings,
  X,
  ArrowLeft,
} from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useAuthContext } from '../../context/AuthContext';
import {
  deleteNotification,
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationsService';
import { getMySettings, updateSettingsPreferences } from '../../services/settingsService';
import { useRealtimeNotifications } from '../../hooks/useRealtimeNotifications';
import {
  buildProfilePath,
  formatRelativeTime,
  getNotificationVisual,
  groupNotificationsByDate,
} from '../notifications/notificationUtils';

const settingsList = [
  { key: 'notifMatches', label: 'New Matches', description: 'When someone matches with you' },
  { key: 'notifMessages', label: 'Messages', description: 'When you receive a new message' },
  { key: 'notifProfileViews', label: 'Profile Views', description: 'When someone views your profile' },
  { key: 'notifInterests', label: 'Interests Received', description: 'When someone sends you an interest' },
  { key: 'notifEmailDigest', label: 'Weekly Email Digest', description: 'Summary of activity sent to your email' },
  { key: 'notifSounds', label: 'In-App Sounds', description: 'Play sound for notification alerts' },
];

function Toggle({ enabled, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
        enabled ? 'bg-[#6B1428]' : 'bg-[#D1D5DB]'
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
          enabled ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export function NotificationsPopup() {
  const navigate = useNavigate();
  const { token, user } = useAuthContext();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('notifications');
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [error, setError] = useState('');
  const containerRef = useRef(null);
  const refreshTimerRef = useRef(null);

  const totalUnread = Number.isFinite(unreadCount)
    ? unreadCount
    : items.filter((notification) => notification.unread).length;
  const groups = useMemo(() => groupNotificationsByDate(items), [items]);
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

      setItems(nextItems.filter((notification) => notification?.unread));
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
        setView('notifications');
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
    if (view === 'settings') {
      void loadSettings();
    }
    return undefined;
  }, [open, view, loadNotifications]);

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

  const loadSettings = async () => {
    try {
      setSettingsLoading(true);
      const data = await getMySettings();
      setSettings(data.preferences || {});
    } finally {
      setSettingsLoading(false);
    }
  };

  const markAllRead = async () => {
    await markAllNotificationsRead();
    setItems([]);
    setUnreadCount(0);
  };

  const markRead = async (id) => {
    await markNotificationRead(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const dismiss = async (id) => {
    await deleteNotification(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const toggleSetting = async (key) => {
    if (!settings) return;
    const nextValue = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextValue }));

    try {
      await updateSettingsPreferences({ [key]: nextValue });
    } catch {
      setSettings((prev) => ({ ...prev, [key]: !nextValue }));
    }
  };

  const openNotificationAction = async (notification) => {
    if (notification.unread) {
      await markRead(notification.id);
    }

    setOpen(false);

    if (notification.action?.kind === 'conversation' && notification.action.conversationId) {
      if (isCreator) {
        return;
      }
      navigate(`/chat/${notification.action.conversationId}`);
      return;
    }

    if (notification.action?.kind === 'profile' && notification.action.profileId) {
      navigate(buildProfilePath(notification.action.profileName, notification.action.profileId), {
        state: { profileId: notification.action.profileId },
      });
      return;
    }

    navigate('/search');
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => { setOpen(!open); setView('notifications'); }}
        className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
          open
            ? 'bg-black/[0.06] dark:bg-white/10 text-[#4A0D1C] dark:text-[#E8D5A3]'
            : 'text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-black/[0.06] dark:hover:bg-white/10'
        }`}
      >
        <Bell className="w-7 h-7" strokeWidth={1.7} />
        {totalUnread > 0 && (
          <span className="absolute top-0 right-0 min-w-[17px] h-[17px] px-1 bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
            {totalUnread > 9 ? '9+' : totalUnread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 w-[min(380px,calc(100vw-1rem))] bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_16px_48px_rgba(0,0,0,0.14)] border border-[#E5E7EB] dark:border-[#2d3148] overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2d3148]">
              <div className="flex items-center gap-2">
                {view === 'settings' && (
                  <button
                    type="button"
                    onClick={() => setView('notifications')}
                    className="text-[#6B7280] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors mr-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h3 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
                  {view === 'settings' ? 'Notification Settings' : 'Notifications'}
                </h3>
                {view === 'notifications' && totalUnread > 0 && (
                  <span className="bg-[#6B1428] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                    {totalUnread}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {view === 'notifications' && totalUnread > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    title="Mark all as read"
                    className="p-1.5 text-[#6B7280] hover:text-[#6B1428] hover:bg-[#6B142812] rounded-lg transition-colors"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setView(view === 'settings' ? 'notifications' : 'settings')}
                  title="Notification settings"
                  className={`p-1.5 rounded-lg transition-colors ${
                    view === 'settings'
                      ? 'text-[#6B1428] bg-[#6B142812]'
                      : 'text-[#6B7280] hover:text-[#6B1428] hover:bg-[#6B142812]'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => { setOpen(false); setView('notifications'); }}
                  className="p-1.5 text-[#6B7280] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {view === 'notifications' ? (
                <motion.div
                  key="notifications"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.12 }}
                  className="overflow-y-auto"
                  style={{ maxHeight: 440 }}
                >
                  {loading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                      <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3]">Loading notifications...</p>
                    </div>
                  ) : error ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                      <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3]">Unable to load notifications</p>
                      <p className="text-xs text-[#9CA3AF] mt-1">Please try again in a moment.</p>
                    </div>
                  ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                      <div className="w-12 h-12 bg-[#6B142812] rounded-full flex items-center justify-center mb-3">
                        <Bell className="w-6 h-6 text-[#6B1428]" />
                      </div>
                      <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3]">All caught up!</p>
                      <p className="text-xs text-[#9CA3AF] mt-1">
                        {totalUnread > 0
                          ? 'You have unread alerts. Open Notifications page to view full history.'
                          : 'No new notifications right now.'}
                      </p>
                    </div>
                  ) : (
                    <div className="py-2">
                      {groups.map((group) => (
                        <div key={group.date}>
                          <p className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider px-4 pt-3 pb-1">
                            {group.date}
                          </p>
                          {group.items.map((n) => (
                            <div
                              key={n.id}
                              className={`flex items-start gap-3 px-4 py-3 hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors group ${
                                n.unread ? 'bg-[#6B142807]' : ''
                              }`}
                            >
                              <div className="relative flex-shrink-0 mt-0.5">
                                {n.actor?.photo ? (
                                  (() => {
                                    const { icon: Icon, color } = getNotificationVisual(n);
                                    return (
                                      <>
                                        <ImageWithFallback
                                          src={n.actor?.photo}
                                          alt=""
                                          className="w-10 h-10 rounded-full object-cover"
                                        />
                                        <div
                                          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border-2 border-white dark:border-[#1c1f2e]"
                                          style={{ backgroundColor: color }}
                                        >
                                          <Icon className="w-2 h-2 text-white" />
                                        </div>
                                      </>
                                    );
                                  })()
                                ) : (
                                  (() => {
                                    const { icon: Icon, color } = getNotificationVisual(n);
                                    return (
                                      <div
                                        className="w-10 h-10 rounded-full flex items-center justify-center"
                                        style={{ backgroundColor: `${color}18` }}
                                      >
                                        <Icon className="w-5 h-5" style={{ color }} />
                                      </div>
                                    );
                                  })()
                                )}
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-1 mb-0.5">
                                  <p className="text-xs font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">{n.title}</p>
                                  <div className="flex items-center gap-1.5 flex-shrink-0">
                                    <span className="text-[10px] text-[#9CA3AF]">{formatRelativeTime(n.createdAt)}</span>
                                    {n.unread && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#6B1428] flex-shrink-0" />
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] leading-relaxed mb-2">{n.message}</p>
                                <div className="flex items-center gap-1.5">
                                  {!(isCreator && n.action?.kind === 'conversation' && n.action?.conversationId) && (
                                    <button
                                      type="button"
                                      onClick={() => openNotificationAction(n)}
                                      className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold text-white rounded-md hover:opacity-90 transition-opacity"
                                      style={{ backgroundColor: getNotificationVisual(n).color }}
                                    >
                                      {n.action?.label || 'Open'}
                                      <ChevronRight className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => dismiss(n.id)}
                                    className="p-1 text-[#D1D5DB] hover:text-[#EF4444] hover:bg-[#FEF2F2] rounded-md transition-colors opacity-0 group-hover:opacity-100"
                                    title="Dismiss"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.12 }}
                  className="overflow-y-auto"
                  style={{ maxHeight: 440 }}
                >
                  <div className="px-4 py-3">
                    <p className="text-xs text-[#9CA3AF] mb-3 leading-relaxed">
                      Choose what you want to be notified about.
                    </p>
                    {settingsLoading || !settings ? (
                      <p className="text-sm text-[#6B7280] py-4">Loading preferences...</p>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {settingsList.map((s) => (
                          <div
                            key={s.key}
                            className="flex items-center justify-between gap-3 py-2.5 border-b border-[#F3F4F6] dark:border-[#2d3148] last:border-0"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">{s.label}</p>
                              <p className="text-xs text-[#9CA3AF] mt-0.5">{s.description}</p>
                            </div>
                            <Toggle
                              enabled={Boolean(settings[s.key])}
                              onToggle={() => toggleSetting(s.key)}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setView('notifications')}
                      className="mt-4 w-full py-2 bg-[#6B1428] text-white text-sm font-medium rounded-xl hover:opacity-95 transition-opacity"
                    >
                      Save Preferences
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
