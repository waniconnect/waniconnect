import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  Bell,
  Settings,
  CheckCheck,
  Trash2,
  LogOut,
  User,
  X,
  ChevronRight,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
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
  getNotificationVisual,
  groupNotificationsByDate,
  toProfileSlug,
} from './notificationUtils';

export function NotificationsScreen() {
  const navigate = useNavigate();
  const { user, logout, token } = useAuthContext();
  const [notifications, setNotifications] = useState([]);
  const [showLogout, setShowLogout] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const profileMenuRef = useRef(null);
  const refreshTimerRef = useRef(null);

  const displayName = user?.fullName || user?.name || 'User';
  const displayEmail = user?.email || '';
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const isCreator = user?.role === 'CREATOR';

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, []);

  useEffect(() => () => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }
  }, []);

  const scheduleRefresh = () => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
    }

    refreshTimerRef.current = setTimeout(() => {
      void loadNotifications();
    }, 200);
  };

  useRealtimeNotifications({
    token,
    enabled: Boolean(token),
    onNotification: scheduleRefresh,
  });

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getMyNotifications();
      const nextItems = Array.isArray(data?.items) ? data.items : [];
      setNotifications(nextItems.filter((notification) => notification?.unread));
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  const totalUnread = notifications.filter((notification) => notification.unread).length;
  const groups = useMemo(() => groupNotificationsByDate(notifications), [notifications]);

  const markAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications([]);
  };

  const dismiss = async (id) => {
    await deleteNotification(id);
    setNotifications((prev) => prev.filter((notification) => notification.id !== id));
  };

  const markRead = async (id) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.filter((notification) => notification.id !== id));
  };

  const openNotificationAction = async (notification) => {
    if (notification.unread) {
      await markRead(notification.id);
    }

    if (notification.action?.kind === 'conversation' && notification.action.conversationId) {
      if (isCreator) {
        return;
      }
      navigate(`/chat/${notification.action.conversationId}`);
      return;
    }

    if (notification.action?.kind === 'profile' && notification.action.profileId) {
      const profileSlug = toProfileSlug(notification.action.profileName);
      navigate(`/profile/${profileSlug}`, { state: { profileId: notification.action.profileId } });
      return;
    }

    navigate('/search');
  };

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[#1A1A1A] text-xl">Notifications</h1>
                {totalUnread > 0 && (
                  <span className="bg-[#6C5CE7] text-white text-xs font-medium px-2 py-0.5 rounded-full">
                    {totalUnread} new
                  </span>
                )}
              </div>
              <p className="text-[#6B7280] text-sm">Stay updated on your matches and messages</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {totalUnread > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1.5 px-3 py-2 text-sm text-[#6C5CE7] font-medium border border-[#6C5CE7] rounded-xl hover:bg-[#6C5CE715] transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
                Mark all read
              </button>
            )}
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {initials}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">{displayName}</p>
                  <p className="text-xs text-[#6B7280]">{user?.role || 'User'}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">{displayName}</p>
                      <p className="text-xs text-[#6B7280]">{displayEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 text-sm text-[#6B7280]">Loading notifications...</div>
          ) : error ? (
            <div className="bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] rounded-2xl p-4 text-sm">{error}</div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 bg-[#6C5CE715] rounded-full flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-[#6C5CE7]" />
              </div>
              <p className="text-[#1A1A1A] font-medium mb-1">All caught up!</p>
              <p className="text-[#6B7280] text-sm">No new notifications right now. Check back later.</p>
            </div>
          ) : (
            <div className="max-w-2xl flex flex-col gap-8">
              {groups.map((group) => (
                <div key={group.date}>
                  <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
                    {group.date}
                  </p>
                  <div className="flex flex-col gap-3">
                    {group.items.map((notification, index) => (
                      <motion.div
                        key={notification.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className={`bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden transition-shadow hover:shadow-[0px_4px_16px_rgba(0,0,0,0.08)] ${
                          notification.unread ? 'border-l-4' : 'border-l-4 border-l-transparent'
                        }`}
                        style={notification.unread ? { borderLeftColor: notification.color } : {}}
                      >
                        <div className="flex items-start gap-4 p-4">
                          <div className="relative flex-shrink-0">
                            {notification.actor?.photo ? (
                              <ImageWithFallback
                                src={notification.actor.photo}
                                alt=""
                                className="w-12 h-12 rounded-full object-cover"
                              />
                            ) : (
                              <div
                                className="w-12 h-12 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${getNotificationVisual(notification).color}15` }}
                              >
                                {(() => {
                                  const { icon: Icon, color } = getNotificationVisual(notification);
                                  return <Icon className="w-6 h-6" style={{ color }} />;
                                })()}
                              </div>
                            )}
                            {notification.actor?.photo && (
                              <div
                                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white"
                                  style={{ backgroundColor: getNotificationVisual(notification).color }}
                              >
                                {(() => {
                                    const { icon: Icon } = getNotificationVisual(notification);
                                  return <Icon className="w-2.5 h-2.5 text-white" />;
                                })()}
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="text-sm font-semibold text-[#1A1A1A]">{notification.title}</p>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <span className="text-xs text-[#9CA3AF] whitespace-nowrap">{formatRelativeTime(notification.createdAt)}</span>
                                {notification.unread && (
                                  <span className="w-2 h-2 rounded-full bg-[#6C5CE7] flex-shrink-0" />
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-[#6B7280] leading-relaxed mb-3">{notification.message}</p>
                            <div className="flex items-center gap-2">
                              {!(isCreator && notification.action?.kind === 'conversation' && notification.action?.conversationId) && (
                                <button
                                  onClick={() => openNotificationAction(notification)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg transition-opacity hover:opacity-90"
                                  style={{ backgroundColor: getNotificationVisual(notification).color }}
                                >
                                  {notification.action?.label || 'Open'}
                                  <ChevronRight className="w-3 h-3" />
                                </button>
                              )}
                              {notification.unread && (
                                <button
                                  onClick={() => void markRead(notification.id)}
                                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#6B7280] bg-[#F8F9FB] rounded-lg hover:bg-[#E5E7EB] transition-colors"
                                >
                                  <CheckCheck className="w-3 h-3" />
                                  Mark read
                                </button>
                              )}
                              <button
                                onClick={() => void dismiss(notification.id)}
                                className="ml-auto p-1.5 text-[#9CA3AF] hover:text-[#EF4444] hover:bg-[#FEF2F2] rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      <AppNavbar />

      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                  Stay
                </button>
                <button onClick={() => { logout(); navigate('/login'); }} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
