import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell, Heart, MessageCircle, Eye, Star, UserPlus,
  CheckCheck, Trash2, ChevronRight, Settings, X, ArrowLeft,
} from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';

const initialGroups = [
  {
    date: 'Today',
    items: [
      {
        id: '1',
        type: 'interest',
        icon: UserPlus,
        title: 'New Interest Received',
        message: 'Rahul Patel sent you an interest. Review his profile and respond.',
        time: '2h ago',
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
        time: '5h ago',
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
        time: '1d ago',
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
        title: 'New Match!',
        message: 'Congratulations! You matched with Arjun Singh (90% compatibility).',
        time: '1d ago',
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
        message: 'Neha Kumar requested access to your private photos.',
        time: '3d ago',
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
        title: 'Profile Views',
        message: 'Kavya Nair and 4 others viewed your profile this week.',
        time: '4d ago',
        unread: false,
        color: '#A29BFE',
        actionLabel: 'See Who',
        actionPath: '/search',
        photo: 'https://images.unsplash.com/photo-1594744803329-e58b31de8bf5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=100',
      },
    ],
  },
];

const defaultSettings = {
  newMatches: true,
  messages: true,
  profileViews: false,
  interestsReceived: true,
  photoRequests: true,
  emailDigest: false,
  pushNotifications: true,
};

const settingsList = [
  { key: 'newMatches',        label: 'New Matches',         description: 'When someone matches with you' },
  { key: 'messages',          label: 'Messages',            description: 'When you receive a new message' },
  { key: 'profileViews',      label: 'Profile Views',       description: 'When someone views your profile' },
  { key: 'interestsReceived', label: 'Interests Received',  description: 'When someone sends you an interest' },
  { key: 'photoRequests',     label: 'Photo Requests',      description: 'When someone requests your photos' },
  { key: 'emailDigest',       label: 'Weekly Email Digest', description: 'Summary of activity sent to your email' },
  { key: 'pushNotifications', label: 'Push Notifications',  description: 'Browser / device push alerts' },
];

function Toggle({ enabled, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
        enabled ? 'bg-[#6C5CE7]' : 'bg-[#D1D5DB]'
      }`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
          enabled ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

export function NotificationsPopup() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('notifications'); // 'notifications' | 'settings'
  const [groups, setGroups] = useState(initialGroups);
  const [settings, setSettings] = useState(defaultSettings);
  const containerRef = useRef(null);

  const allItems = groups.flatMap((g) => g.items);
  const totalUnread = allItems.filter((n) => n.unread).length;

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

  const markAllRead = () =>
    setGroups((prev) =>
      prev.map((g) => ({ ...g, items: g.items.map((n) => ({ ...n, unread: false })) }))
    );

  const markRead = (id) =>
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        items: g.items.map((n) => (n.id === id ? { ...n, unread: false } : n)),
      }))
    );

  const dismiss = (id) =>
    setGroups((prev) =>
      prev
        .map((g) => ({ ...g, items: g.items.filter((n) => n.id !== id) }))
        .filter((g) => g.items.length > 0)
    );

  const toggleSetting = (key) =>
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell button */}
      <button
        onClick={() => { setOpen(!open); setView('notifications'); }}
        className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
          open ? 'bg-[#6C5CE715] text-[#6C5CE7]' : 'bg-[#F8F9FB] text-[#6B7280] hover:bg-[#E5E7EB]'
        }`}
      >
        <Bell className="w-5 h-5" />
        {totalUnread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-[#EF4444] text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
            {totalUnread}
          </span>
        )}
      </button>

      {/* Popup */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 w-[380px] bg-white rounded-2xl shadow-[0px_16px_48px_rgba(0,0,0,0.14)] border border-[#E5E7EB] overflow-hidden z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-2">
                {view === 'settings' && (
                  <button
                    onClick={() => setView('notifications')}
                    className="text-[#6B7280] hover:text-[#1A1A1A] transition-colors mr-1"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h3 className="text-sm font-semibold text-[#1A1A1A]">
                  {view === 'settings' ? 'Notification Settings' : 'Notifications'}
                </h3>
                {view === 'notifications' && totalUnread > 0 && (
                  <span className="bg-[#6C5CE7] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                    {totalUnread}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                {view === 'notifications' && totalUnread > 0 && (
                  <button
                    onClick={markAllRead}
                    title="Mark all as read"
                    className="p-1.5 text-[#6B7280] hover:text-[#6C5CE7] hover:bg-[#6C5CE715] rounded-lg transition-colors"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setView(view === 'settings' ? 'notifications' : 'settings')}
                  title="Notification settings"
                  className={`p-1.5 rounded-lg transition-colors ${
                    view === 'settings'
                      ? 'text-[#6C5CE7] bg-[#6C5CE715]'
                      : 'text-[#6B7280] hover:text-[#6C5CE7] hover:bg-[#6C5CE715]'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setOpen(false); setView('notifications'); }}
                  className="p-1.5 text-[#6B7280] hover:text-[#1A1A1A] hover:bg-[#F8F9FB] rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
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
                  {allItems.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
                      <div className="w-12 h-12 bg-[#6C5CE715] rounded-full flex items-center justify-center mb-3">
                        <Bell className="w-6 h-6 text-[#6C5CE7]" />
                      </div>
                      <p className="text-sm font-medium text-[#1A1A1A]">All caught up!</p>
                      <p className="text-xs text-[#9CA3AF] mt-1">No new notifications right now.</p>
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
                              className={`flex items-start gap-3 px-4 py-3 hover:bg-[#F8F9FB] transition-colors group ${
                                n.unread ? 'bg-[#6C5CE707]' : ''
                              }`}
                            >
                              {/* Avatar */}
                              <div className="relative flex-shrink-0 mt-0.5">
                                {n.photo ? (
                                  <>
                                    <ImageWithFallback
                                      src={n.photo}
                                      alt=""
                                      className="w-10 h-10 rounded-full object-cover"
                                    />
                                    <div
                                      className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border-2 border-white"
                                      style={{ backgroundColor: n.color }}
                                    >
                                      <n.icon className="w-2 h-2 text-white" />
                                    </div>
                                  </>
                                ) : (
                                  <div
                                    className="w-10 h-10 rounded-full flex items-center justify-center"
                                    style={{ backgroundColor: `${n.color}18` }}
                                  >
                                    <n.icon className="w-5 h-5" style={{ color: n.color }} />
                                  </div>
                                )}
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-1 mb-0.5">
                                  <p className="text-xs font-semibold text-[#1A1A1A] leading-snug">{n.title}</p>
                                  <div className="flex items-center gap-1.5 flex-shrink-0">
                                    <span className="text-[10px] text-[#9CA3AF]">{n.time}</span>
                                    {n.unread && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#6C5CE7] flex-shrink-0" />
                                    )}
                                  </div>
                                </div>
                                <p className="text-xs text-[#6B7280] leading-relaxed mb-2">{n.message}</p>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => { markRead(n.id); setOpen(false); navigate(n.actionPath); }}
                                    className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold text-white rounded-md hover:opacity-90 transition-opacity"
                                    style={{ backgroundColor: n.color }}
                                  >
                                    {n.actionLabel}
                                    <ChevronRight className="w-2.5 h-2.5" />
                                  </button>
                                  <button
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
                    <div className="flex flex-col gap-1">
                      {settingsList.map((s) => (
                        <div
                          key={s.key}
                          className="flex items-center justify-between gap-3 py-2.5 border-b border-[#F3F4F6] last:border-0"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1A1A1A] leading-snug">{s.label}</p>
                            <p className="text-xs text-[#9CA3AF] mt-0.5">{s.description}</p>
                          </div>
                          <Toggle
                            enabled={settings[s.key]}
                            onToggle={() => toggleSetting(s.key)}
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => setView('notifications')}
                      className="mt-4 w-full py-2 bg-[#6C5CE7] text-white text-sm font-medium rounded-xl hover:bg-[#5B4CD6] transition-colors"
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
