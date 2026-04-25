import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Users, MessageCircle, Bell, Settings, CreditCard,
  Filter, Eye, Star, UserPlus, CheckCheck, Trash2, Menu,
  Crown, LogOut, User, X, ChevronRight, LayoutDashboard
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { DarkModeToggle } from '../components/DarkModeToggle';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard',    path: '/home',         badge: null },
  { icon: Users,           label: 'Search',       path: '/search',       badge: null },
  { icon: MessageCircle,   label: 'Messages',     path: '/chat/1',       badge: 2 },
  { icon: Filter,          label: 'Preferences',  path: '/preferences',  badge: null },
  { icon: CreditCard,      label: 'Subscription', path: '/subscription', badge: null },
  { icon: Settings,        label: 'Settings',     path: '/settings',     badge: null },
];

const notificationGroups = [
  {
    date: 'Today',
    items: [
      {
        id: '1',
        type: 'interest',
        icon: UserPlus,
        title: 'New Interest Received',
        message: 'Rahul Patel sent you an interest. Review his profile and respond.',
        time: '2 hours ago',
        unread: true,
        color: '#6C5CE7',
        actionLabel: 'View Profile',
        actionPath: '/profile/2',
        photo: 'https://images.unsplash.com/photo-1766763845727-6970fb9b5295?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=100',
      },
      {
        id: '2',
        type: 'message',
        icon: MessageCircle,
        title: 'New Message',
        message: 'Priya Sharma: "Hey! I really liked your profile. Would love to connect!"',
        time: '5 hours ago',
        unread: true,
        color: '#22C55E',
        actionLabel: 'Reply',
        actionPath: '/chat/1',
        photo: 'https://images.unsplash.com/photo-1645856048695-8ca6260c1f10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=100',
      },
    ],
  },
  {
    date: 'Yesterday',
    items: [
      {
        id: '3',
        type: 'view',
        icon: Eye,
        title: 'Profile View',
        message: 'Ananya Desai viewed your profile. She is a 88% match for you.',
        time: '1 day ago',
        unread: false,
        color: '#A29BFE',
        actionLabel: 'View Profile',
        actionPath: '/profile/3',
        photo: 'https://images.unsplash.com/photo-1577878317861-2a54eb46ed42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=100',
      },
      {
        id: '4',
        type: 'match',
        icon: Heart,
        title: 'New Match',
        message: 'Congratulations! You have a new match with Arjun Singh (90% compatibility).',
        time: '1 day ago',
        unread: false,
        color: '#E84393',
        actionLabel: 'Say Hello',
        actionPath: '/chat/1',
        photo: 'https://images.unsplash.com/photo-1649433658557-54cf58577c68?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=100',
      },
    ],
  },
  {
    date: 'Earlier',
    items: [
      {
        id: '5',
        type: 'request',
        icon: Star,
        title: 'Photo Request',
        message: 'Neha Kumar requested access to view your private photos.',
        time: '3 days ago',
        unread: false,
        color: '#F59E0B',
        actionLabel: 'Manage',
        actionPath: '/settings',
        photo: null,
      },
      {
        id: '6',
        type: 'view',
        icon: Eye,
        title: 'Profile View',
        message: 'Kavya Nair and 4 others viewed your profile this week.',
        time: '4 days ago',
        unread: false,
        color: '#A29BFE',
        actionLabel: 'See Who',
        actionPath: '/search',
        photo: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=100',
      },
    ],
  },
];

export function NotificationsScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notifications, setNotifications] = useState(notificationGroups);
  const [showLogout,    setShowLogout]    = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const totalUnread = notifications
    .flatMap((g) => g.items)
    .filter((n) => n.unread).length;

  const markAllRead = () => {
    setNotifications((prev) =>
      prev.map((group) => ({
        ...group,
        items: group.items.map((n) => ({ ...n, unread: false })),
      }))
    );
  };

  const dismiss = (id) => {
    setNotifications((prev) =>
      prev
        .map((group) => ({
          ...group,
          items: group.items.filter((n) => n.id !== id),
        }))
        .filter((group) => group.items.length > 0)
    );
  };

  const markRead = (id) => {
    setNotifications((prev) =>
      prev.map((group) => ({
        ...group,
        items: group.items.map((n) => (n.id === id ? { ...n, unread: false } : n)),
      }))
    );
  };

  const Sidebar = () => (
    <aside
      className="flex flex-col h-full bg-white border-r border-[#E5E7EB]"
      style={{ width: sidebarOpen ? 256 : 72, transition: 'width 0.25s ease' }}
    >
      <button
        onClick={() => setSidebarOpen((v) => !v)}
        className="flex items-center gap-3 px-5 py-5 border-b border-[#E5E7EB] w-full hover:bg-[#F8F9FB] transition-colors text-left"
      >
        <div className="w-9 h-9 flex items-center justify-center flex-shrink-0">
          <Menu className="w-5 h-5 text-[#6B7280]" />
        </div>
        {sidebarOpen && (
          <span className="font-semibold text-[#1A1A1A] text-lg whitespace-nowrap">Wani Connect</span>
        )}
      </button>

      <nav className="flex-1 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`relative w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#6C5CE715] text-[#6C5CE7]'
                  : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[#6C5CE7] rounded-r-full" />
              )}
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span className="flex-1 text-left whitespace-nowrap">{item.label}</span>}
              {sidebarOpen && item.badge && (
                <span className="bg-[#EF4444] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}

            </button>
          );
        })}
      </nav>

      <div className={`border-t border-[#E5E7EB] p-4 flex items-center gap-3 ${!sidebarOpen ? 'justify-center' : ''}`}>
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center flex-shrink-0 text-white text-sm font-semibold">
          A
        </div>
        {sidebarOpen && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#1A1A1A] truncate">Aarav Mehta</p>
            <p className="text-xs text-[#6B7280] truncate">Free Plan</p>
          </div>
        )}
        {sidebarOpen && (
          <button className="text-[#6B7280] hover:text-[#EF4444] transition-colors">
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );

  const allItems = notifications.flatMap((g) => g.items);

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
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
            <DarkModeToggle />
            <NotificationsPopup />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  A
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                  <p className="text-xs text-[#6B7280]">Free Plan</p>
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
                      <p className="text-sm font-semibold text-[#1A1A1A]">Atharva Wani</p>
                      <p className="text-xs text-[#6B7280]">atharva@example.com</p>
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

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {allItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 bg-[#6C5CE715] rounded-full flex items-center justify-center mb-4">
                <Bell className="w-8 h-8 text-[#6C5CE7]" />
              </div>
              <p className="text-[#1A1A1A] font-medium mb-1">All caught up!</p>
              <p className="text-[#6B7280] text-sm">No new notifications right now. Check back later.</p>
            </div>
          ) : (
            <div className="max-w-2xl flex flex-col gap-8">
              {notifications.map((group) => (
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
                          {/* Avatar or icon */}
                          <div className="relative flex-shrink-0">
                            {notification.photo ? (
                              <ImageWithFallback
                                src={notification.photo}
                                alt=""
                                className="w-12 h-12 rounded-full object-cover"
                              />
                            ) : (
                              <div
                                className="w-12 h-12 rounded-full flex items-center justify-center"
                                style={{ backgroundColor: `${notification.color}15` }}
                              >
                                <notification.icon className="w-6 h-6" style={{ color: notification.color }} />
                              </div>
                            )}
                            {/* Type badge overlaid on avatar */}
                            {notification.photo && (
                              <div
                                className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white"
                                style={{ backgroundColor: notification.color }}
                              >
                                <notification.icon className="w-2.5 h-2.5 text-white" />
                              </div>
                            )}
                          </div>

                          {/* Body */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="text-sm font-semibold text-[#1A1A1A]">{notification.title}</p>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <span className="text-xs text-[#9CA3AF] whitespace-nowrap">{notification.time}</span>
                                {notification.unread && (
                                  <span className="w-2 h-2 rounded-full bg-[#6C5CE7] flex-shrink-0" />
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-[#6B7280] leading-relaxed mb-3">{notification.message}</p>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => { markRead(notification.id); navigate(notification.actionPath); }}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg transition-opacity hover:opacity-90"
                                style={{ backgroundColor: notification.color }}
                              >
                                {notification.actionLabel}
                                <ChevronRight className="w-3 h-3" />
                              </button>
                              {notification.unread && (
                                <button
                                  onClick={() => markRead(notification.id)}
                                  className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#6B7280] bg-[#F8F9FB] rounded-lg hover:bg-[#E5E7EB] transition-colors"
                                >
                                  <CheckCheck className="w-3 h-3" />
                                  Mark read
                                </button>
                              )}
                              <button
                                onClick={() => dismiss(notification.id)}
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

      {/* Logout modal */}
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
                <button onClick={() => navigate('/')} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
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
