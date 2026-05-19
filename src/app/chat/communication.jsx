import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { io } from 'socket.io-client';
import {
  Send,
  Paperclip,
  Smile,
  Search,
  Phone,
  Video,
  MoreVertical,
  Heart,
  Settings,
  LogOut,
  User,
  Check,
  CheckCheck,
  ArrowLeft,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import {
  ensureConversationForProfile,
  getChatConversations,
  getChatMessages,
  markConversationRead,
  sendChatMessage,
} from '../../services/chatService';
import { getBlockStatus, toggleBlock } from '../../services/blocksService';
import { reportProfile } from '../../services/reportsService';
import { setProfileInteraction } from '../../services/interactionsService';
import { getProfileInteractionStatus } from '../../services/interactionsService';

const SOCKET_URL = window.location.origin;
const API_BASE_URL = window.location.origin;
const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1080&q=80';

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatLastSeen(value) {
  if (!value) return 'Last seen recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Last seen recently';

  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) return 'Last seen just now';
  if (mins < 60) return `Last seen ${mins}m ago`;

  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Last seen ${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `Last seen ${days}d ago`;

  return `Last seen ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
}

export function ChatScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { token, user, logout } = useAuthContext();

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [chatActionLoading, setChatActionLoading] = useState(false);
  const [chatRestricted, setChatRestricted] = useState(false);
  const [chatBlocked, setChatBlocked] = useState(false);
  const [error, setError] = useState('');
  const [searchConvo, setSearchConvo] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporterEmail, setReporterEmail] = useState(user?.email || '');
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const profileMenuRef = useRef(null);
  const chatMenuRef = useRef(null);

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeConversationId) || null,
    [conversations, activeConversationId],
  );

  const filteredConversations = useMemo(() => {
    const q = searchConvo.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((item) => {
      const name = item.otherUser?.name || '';
      return name.toLowerCase().includes(q);
    });
  }, [conversations, searchConvo]);

  const unreadConversations = useMemo(
    () => conversations.filter((item) => (item.unreadCount || 0) > 0).length,
    [conversations],
  );

  const displayName = user?.fullName || user?.name || 'User';
  const displayEmail = user?.email || '';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (chatMenuRef.current && !chatMenuRef.current.contains(e.target)) {
        setChatMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!token || user?.role !== 'CANDIDATE') {
      return undefined;
    }

    console.log('[SOCKET AUTH TOKEN]', token);
    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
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

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.onAny(onAnyEvent);

    socket.on('chat:message', (incoming) => {
      setMessages((prev) => {
        if (!incoming?.conversationId || incoming.conversationId !== activeConversationId) {
          return prev;
        }
        if (prev.some((item) => item.id === incoming.id)) {
          return prev;
        }
        return [...prev, incoming];
      });

      setConversations((prev) => {
        const idx = prev.findIndex((item) => item.id === incoming.conversationId);
        if (idx === -1) return prev;
        const updated = [...prev];
        const target = { ...updated[idx] };
        target.lastMessage = {
          id: incoming.id,
          senderUserId: incoming.senderUserId,
          preview: incoming.previewText || (incoming.attachments?.length ? 'Attachment' : ''),
          sentAt: incoming.sentAt,
        };
        if (incoming.senderUserId !== user?.id && incoming.conversationId !== activeConversationId) {
          target.unreadCount = (target.unreadCount || 0) + 1;
        }
        updated[idx] = target;
        return updated;
      });
    });

    socket.on('chat:presence', (presence) => {
      const presenceUserId = presence?.userId;
      if (!presenceUserId) {
        return;
      }

      setConversations((prev) => prev.map((item) => {
        if (item.otherUser?.userId !== presenceUserId) {
          return item;
        }

        return {
          ...item,
          otherUser: {
            ...item.otherUser,
            online: Boolean(presence?.online),
            lastSeenAt: presence?.online
              ? null
              : (presence?.lastSeenAt || item.otherUser?.lastSeenAt || null),
          },
        };
      }));
    });

    socket.on('chat:read', (payload) => {
      if (!payload?.conversationId || !payload?.readAt) {
        return;
      }

      setMessages((prev) => prev.map((item) => {
        if (item.conversationId !== payload.conversationId) {
          return item;
        }
        if (item.senderUserId !== user?.id) {
          return item;
        }
        if (item.readAt) {
          return item;
        }
        return { ...item, readAt: payload.readAt };
      }));

      setConversations((prev) => prev.map((item) => {
        if (item.id !== payload.conversationId || !item.lastMessage) {
          return item;
        }
        if (item.lastMessage.senderUserId !== user?.id) {
          return item;
        }
        return {
          ...item,
          lastMessage: {
            ...item.lastMessage,
            readAt: payload.readAt,
          },
        };
      }));
    });

    socketRef.current = socket;
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.offAny(onAnyEvent);
      socket.emit('chat:activate', { conversationId: null });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, user?.role, user?.id, activeConversationId]);

  useEffect(() => {
    if (user?.role !== 'CANDIDATE') {
      setLoading(false);
      return;
    }

    void loadConversations();
  }, [id, user?.role]);

  useEffect(() => {
    if (!activeConversationId) return;
    void loadMessages(activeConversationId);
    socketRef.current?.emit('chat:activate', { conversationId: activeConversationId });
    void markConversationRead(activeConversationId);
  }, [activeConversationId]);

  useEffect(() => {
    let cancelled = false;

    async function refreshChatStatuses() {
      if (!activeConversation?.otherUser?.profileId) {
        setChatRestricted(false);
        setChatBlocked(false);
        return;
      }

      try {
        const [interactionStatus, blockStatus] = await Promise.all([
          getProfileInteractionStatus(activeConversation.otherUser.profileId),
          getBlockStatus(activeConversation.otherUser.profileId),
        ]);
        if (!cancelled) {
          setChatRestricted(Boolean(interactionStatus?.skipped));
          setChatBlocked(Boolean(blockStatus?.blocked));
        }
      } catch {
        if (!cancelled) {
          setChatRestricted(false);
          setChatBlocked(false);
        }
      }
    }

    void refreshChatStatuses();
    return () => {
      cancelled = true;
    };
  }, [activeConversation?.otherUser?.profileId]);

  async function loadConversations() {
    try {
      setLoading(true);
      setError('');
      const data = await getChatConversations();
      const items = data || [];
      setConversations(items);

      if (!id) {
        setActiveConversationId(items[0]?.id || '');
        setShowChat(false);
        return;
      }

      const hasConversation = items.some((item) => item.id === id);
      if (hasConversation) {
        setActiveConversationId(id);
        setShowChat(true);
        return;
      }

      const ensured = await ensureConversationForProfile(id);
      setActiveConversationId(ensured.id);
      setShowChat(true);

      if (!items.some((item) => item.id === ensured.id)) {
        const refreshed = await getChatConversations();
        setConversations(refreshed || []);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(conversationId) {
    try {
      const data = await getChatMessages(conversationId);
      setMessages(data.items || []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load messages');
    }
  }

  async function onSend() {
    if (!activeConversation || sending || chatRestricted || chatBlocked) return;
    const text = messageText.trim();
    if (!text) return;

    try {
      setSending(true);
      const response = await sendChatMessage({
        toProfileId: activeConversation.otherUser.profileId,
        content: text,
      });
      if (response?.message) {
        setMessages((prev) => [...prev, response.message]);
      }
      setMessageText('');
      await loadConversations();
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to send message');
    } finally {
      setSending(false);
    }
  }

  if (user?.role && user.role !== 'CANDIDATE') {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F8F9FB] text-[#6B7280]">
        Chat is available only for candidate accounts.
      </div>
    );
  }

  const selectConversation = (conversationId) => {
    setActiveConversationId(conversationId);
    setShowChat(true);
  };

  const activeOtherUser = activeConversation?.otherUser;
  const activeName = activeOtherUser?.name || 'Candidate';
  const activePhoto = activeOtherUser?.photo || activeOtherUser?.photoUrl || FALLBACK_PHOTO;

  const handleLogout = () => {
    setShowLogout(false);
    logout();
    navigate('/login');
  };

  const openActiveProfile = () => {
    if (!activeOtherUser?.profileId) return;
    navigate('/profile/view', { state: { profileId: activeOtherUser.profileId } });
  };

  const handleChatBlock = async () => {
    if (!activeOtherUser?.profileId || chatActionLoading) return;
    try {
      setChatActionLoading(true);
      const result = await toggleBlock(activeOtherUser.profileId);
      const isNowBlocked = Boolean(result?.blocked);
      setChatBlocked(isNowBlocked);
      setChatMenuOpen(false);
      setBlockConfirmOpen(false);
      toast.success(isNowBlocked ? 'Profile blocked successfully.' : 'Profile unblocked successfully.', {
        position: 'top-center',
      });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to block profile');
      toast.error(err?.response?.data?.message || 'Unable to update block status right now.', {
        position: 'top-center',
      });
    } finally {
      setChatActionLoading(false);
    }
  };

  const requestChatBlockToggle = () => {
    if (chatActionLoading || !activeOtherUser?.profileId) return;
    setChatMenuOpen(false);
    setBlockConfirmOpen(true);
  };

  const handleChatReport = async () => {
    if (!activeOtherUser?.profileId || chatActionLoading) return;
    if (!reportReason.trim() || !reporterEmail.trim()) return;
    try {
      setChatActionLoading(true);
      await reportProfile(activeOtherUser.profileId, reportReason.trim(), reporterEmail.trim());
      setReportOpen(false);
      setReportReason('');
      toast.success('Report submitted. Admin team will review this profile.', { position: 'top-center' });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to report profile');
      toast.error(err?.response?.data?.message || 'Unable to submit report right now.', { position: 'top-center' });
    } finally {
      setChatActionLoading(false);
    }
  };

  const requestChatHideProfile = () => {
    if (chatRestricted) {
      void handleChatUnhideProfile();
      return;
    }
    setChatMenuOpen(false);
    setHideConfirmOpen(true);
  };

  const handleChatUnhideProfile = async () => {
    if (!activeOtherUser?.profileId || chatActionLoading) return;
    try {
      setChatActionLoading(true);
      await setProfileInteraction(activeOtherUser.profileId, 'SKIP', false);
      setChatRestricted(false);
      setChatMenuOpen(false);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to unhide profile');
    } finally {
      setChatActionLoading(false);
    }
  };

  const handleChatHideProfile = async () => {
    if (!activeOtherUser?.profileId || chatActionLoading) return;
    try {
      setChatActionLoading(true);
      await setProfileInteraction(activeOtherUser.profileId, 'SKIP', true);
      setChatRestricted(true);
      setHideConfirmOpen(false);
      navigate('/profile/view', { state: { profileId: activeOtherUser.profileId } });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to hide profile');
    } finally {
      setChatActionLoading(false);
    }
  };

  const hasMessages = messages.length > 0;
  const chatUnavailable = chatRestricted || chatBlocked;

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-16 lg:pb-0 dark:bg-[#141726]">
        <header className="bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base sm:text-xl leading-tight">Messages</h1>
              <p className="text-[#6B7280] dark:text-[#8b8fa8] text-xs sm:text-sm">
                {unreadConversations} unread conversations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] dark:border-[#2d3148] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {initials}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                  <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Free Plan</p>
                </div>
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2d3148]">
                      <p className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">{displayName}</p>
                      <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{displayEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/profile/me/view');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280] dark:text-[#8b8fa8]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280] dark:text-[#8b8fa8]" />
                        Settings
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] dark:border-[#2d3148] py-1">
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          setShowLogout(true);
                        }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#2a1d26] transition-colors"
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

        {error && (
          <div className="mx-4 mt-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div
            className={`
            bg-white dark:bg-[#1c1f2e] border-r border-[#E5E7EB] dark:border-[#2d3148] flex flex-col flex-shrink-0
            ${showChat ? 'hidden' : 'flex w-full'}
            sm:flex sm:w-72 md:w-80
          `}
          >
            <div className="p-3 sm:p-4 border-b border-[#E5E7EB] dark:border-[#2d3148]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280] dark:text-[#8b8fa8]" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchConvo}
                  onChange={(e) => setSearchConvo(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#F8F9FB] dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#3b4160] rounded-xl text-sm text-[#1A1A1A] dark:text-[#e8e9f3] placeholder-[#9CA3AF] dark:placeholder-[#8b8fa8] focus:outline-none focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] transition-colors"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <p className="p-4 text-sm text-[#6B7280] dark:text-[#8b8fa8]">Loading conversations...</p>
              ) : filteredConversations.length === 0 ? (
                <p className="p-4 text-sm text-[#6B7280] dark:text-[#8b8fa8]">No conversations yet.</p>
              ) : (
                filteredConversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => selectConversation(conversation.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors border-b border-[#F8F9FB] dark:border-[#2a2f46] ${
                    activeConversationId === conversation.id
                      ? 'bg-[#6C5CE715] dark:bg-[#6C5CE733]'
                      : 'hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <ImageWithFallback
                      src={conversation.otherUser?.photo || conversation.otherUser?.photoUrl || FALLBACK_PHOTO}
                      alt={conversation.otherUser?.name || 'Candidate'}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                    {conversation.otherUser?.online && (
                      <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#22C55E] rounded-full border-2 border-white dark:border-[#1c1f2e]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <p
                        className={`text-sm truncate ${
                          conversation.unreadCount > 0
                            ? 'font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'
                            : 'font-medium text-[#1A1A1A] dark:text-[#e8e9f3]'
                        }`}
                      >
                        {conversation.otherUser?.name || 'Candidate'}
                      </p>
                      <span className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8] flex-shrink-0 ml-2">
                        {formatTime(conversation.lastMessage?.sentAt)}
                      </span>
                    </div>

                    <p className={`text-[11px] mb-0.5 ${conversation.otherUser?.online ? 'text-[#22C55E]' : 'text-[#9CA3AF] dark:text-[#8b8fa8]'}`}>
                      {conversation.otherUser?.online
                        ? 'Online'
                        : formatLastSeen(conversation.otherUser?.showLastSeen ? conversation.otherUser?.lastSeenAt : null)}
                    </p>

                    <div className="flex items-center justify-between">
                      <p
                        className={`text-xs truncate ${
                          conversation.unreadCount > 0
                            ? 'text-[#1A1A1A] dark:text-[#e8e9f3] font-medium'
                            : 'text-[#6B7280] dark:text-[#8b8fa8]'
                        }`}
                      >
                        {conversation.lastMessage?.preview || 'Start the conversation'}
                      </p>
                      {conversation.unreadCount > 0 && (
                        <span className="ml-2 flex-shrink-0 w-5 h-5 bg-[#6C5CE7] text-white text-xs rounded-full flex items-center justify-center">
                          {conversation.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
                ))
              )}
            </div>
          </div>

          <div
            className={`
            flex-1 flex flex-col min-w-0
            ${showChat ? 'flex' : 'hidden'}
            sm:flex
          `}
          >
            {!activeConversation ? (
              <div className="flex-1 flex items-center justify-center text-sm text-[#6B7280] dark:text-[#8b8fa8]">
                Select a conversation
              </div>
            ) : (
              <>
                <div className="bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-3 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <button
                      onClick={() => setShowChat(false)}
                      className="sm:hidden text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors mr-1"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    <button type="button" onClick={openActiveProfile} className="relative">
                      <ImageWithFallback
                        src={activePhoto}
                        alt={activeName}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
                      />
                      {activeOtherUser?.online && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#22C55E] rounded-full border-2 border-white dark:border-[#1c1f2e]" />
                      )}
                    </button>

                    <button type="button" onClick={openActiveProfile} className="text-left">
                      <p className="font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] text-sm hover:text-[#6C5CE7] transition-colors">{activeName}</p>
                      <p className={`text-xs ${activeOtherUser?.online ? 'text-[#22C55E]' : 'text-[#6B7280] dark:text-[#8b8fa8]'}`}>
                        {activeOtherUser?.online
                          ? 'Online'
                          : formatLastSeen(activeOtherUser?.showLastSeen ? activeOtherUser?.lastSeenAt : null)}
                      </p>
                      {activeOtherUser?.readReceiptsEnabled === false && (
                        <p className="text-[11px] text-[#9CA3AF] dark:text-[#8b8fa8]">Read receipts off</p>
                      )}
                    </button>
                  </div>

                  <div className="relative flex items-center gap-0.5 sm:gap-1" ref={chatMenuRef}>
                    <button
                      onClick={() => setChatMenuOpen((prev) => !prev)}
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] hover:text-[#6C5CE7] transition-colors"
                    >
                      <MoreVertical className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </button>

                    <AnimatePresence>
                      {chatMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.96, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96, y: -4 }}
                          transition={{ duration: 0.12 }}
                          className="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-30"
                        >
                          <button
                            onClick={requestChatBlockToggle}
                            disabled={chatActionLoading}
                            className="w-full text-left px-3.5 py-2.5 text-sm text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] disabled:opacity-60"
                          >
                            {chatBlocked ? 'Unblock Profile' : 'Block Profile'}
                          </button>
                          <button
                            onClick={() => {
                              setChatMenuOpen(false);
                              setReportOpen(true);
                            }}
                            disabled={chatActionLoading}
                            className="w-full text-left px-3.5 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#2a1d26] disabled:opacity-60"
                          >
                            Report Profile
                          </button>
                          <button
                            onClick={requestChatHideProfile}
                            disabled={chatActionLoading}
                            className="w-full text-left px-3.5 py-2.5 text-sm text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] disabled:opacity-60"
                          >
                            {chatRestricted ? 'Unhide Profile' : 'Hide Profile'}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {chatBlocked && (
                  <div className="mx-3 sm:mx-6 mt-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs sm:text-sm text-[#B91C1C]">
                    This profile is blocked. Chat is disabled until you unblock this profile.
                  </div>
                )}

                {!chatBlocked && chatRestricted && (
                  <div className="mx-3 sm:mx-6 mt-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs sm:text-sm text-[#B91C1C]">
                    This profile is hidden. Chat is disabled for this profile.
                  </div>
                )}

                <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-5 space-y-3 bg-[#F8F9FB] dark:bg-[#141726]">
                  <div className="flex items-center gap-3 my-2">
                    <div className="flex-1 h-px bg-[#E5E7EB] dark:bg-[#2d3148]" />
                    <span className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8] px-2">Today</span>
                    <div className="flex-1 h-px bg-[#E5E7EB] dark:bg-[#2d3148]" />
                  </div>

                  {!hasMessages && (
                    <p className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8] text-center py-6">
                      No messages yet. Say hello to start the conversation.
                    </p>
                  )}

                  {messages.map((item, index) => {
                    const mine = item.senderUserId === user?.id;
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
                      >
                        {!mine && (
                          <ImageWithFallback
                            src={activePhoto}
                            alt={activeName}
                            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full object-cover flex-shrink-0 mb-1"
                          />
                        )}

                        <div className={`max-w-[75%] sm:max-w-[60%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                          <div
                            className={`px-3.5 sm:px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                              mine
                                ? 'bg-[#6C5CE7] text-white rounded-br-sm'
                                : 'bg-white dark:bg-[#1c1f2e] text-[#1A1A1A] dark:text-[#e8e9f3] shadow-sm rounded-bl-sm border border-[#E5E7EB] dark:border-[#2d3148]'
                            }`}
                          >
                            {item.content ? <p className="whitespace-pre-wrap">{item.content}</p> : null}
                            {item.attachments?.length > 0 && (
                              <div className="mt-2 space-y-1">
                                {item.attachments.map((attachment) => (
                                  <a
                                    key={attachment.id}
                                    href={`${API_BASE_URL}${attachment.url}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`block text-xs underline ${mine ? 'text-indigo-100' : 'text-[#4F46E5]'}`}
                                  >
                                    {attachment.fileName}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className={`flex items-center gap-1 mt-1 ${mine ? 'flex-row-reverse' : ''}`}>
                            <span className="text-xs text-[#9CA3AF] dark:text-[#8b8fa8]">{formatTime(item.sentAt)}</span>
                            {mine && activeOtherUser?.readReceiptsEnabled !== false &&
                              (item.readAt ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#6C5CE7]" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-[#9CA3AF] dark:text-[#8b8fa8]" />
                              ))}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <div className="bg-white dark:bg-[#1c1f2e] border-t border-[#E5E7EB] dark:border-[#2d3148] px-3 sm:px-6 py-3 sm:py-4 flex-shrink-0">
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="flex-1 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-2xl px-3 sm:px-4 py-2 sm:py-2.5 border border-[#E5E7EB] dark:border-[#3b4160] focus-within:border-[#6C5CE7] focus-within:ring-1 focus-within:ring-[#6C5CE7] transition-all">
                      <input
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void onSend();
                          }
                        }}
                        placeholder={chatBlocked ? 'Chat unavailable for blocked profiles' : chatRestricted ? 'Chat unavailable for hidden profiles' : 'Type a message...'}
                        disabled={chatUnavailable}
                        className="w-full bg-transparent border-none outline-none text-sm text-[#1A1A1A] dark:text-[#e8e9f3] placeholder-[#9CA3AF] dark:placeholder-[#8b8fa8]"
                      />
                    </div>

                    <button
                      onClick={() => void onSend()}
                      disabled={chatUnavailable || sending || !messageText.trim()}
                      className="w-9 h-9 sm:w-10 sm:h-10 bg-[#6C5CE7] text-white rounded-xl flex items-center justify-center hover:bg-[#5B4CD6] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <AppNavbar />

      <AnimatePresence>
        {blockConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base">
                  {chatBlocked ? 'Unblock this profile?' : 'Block this profile?'}
                </h3>
                <button
                  onClick={() => setBlockConfirmOpen(false)}
                  className="text-[#9CA3AF] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="mb-5 text-sm text-[#4B5563] dark:text-[#b4b7cc]">
                {chatBlocked
                  ? 'You will restore chat access with this profile.'
                  : 'You will block this profile and chat will be disabled until you unblock.'}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setBlockConfirmOpen(false)}
                  className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChatBlock}
                  disabled={chatActionLoading}
                  className="flex-1 py-2.5 rounded-xl bg-[#EF4444] text-white font-medium text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {chatActionLoading ? 'Updating...' : chatBlocked ? 'Unblock' : 'Block'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hideConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base">Hide this profile?</h3>
                <button
                  onClick={() => setHideConfirmOpen(false)}
                  className="text-[#9CA3AF] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="mb-5 space-y-2 text-sm text-[#4B5563] dark:text-[#b4b7cc] list-disc pl-5">
                <li>You will not be able to chat with this profile.</li>
                <li>You will need to send interest again if you unhide later.</li>
                <li>Liked and shortlisted status will be removed.</li>
              </ul>
              <div className="flex gap-3">
                <button
                  onClick={() => setHideConfirmOpen(false)}
                  className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChatHideProfile}
                  disabled={chatActionLoading}
                  className="flex-1 py-2.5 rounded-xl bg-[#6C5CE7] text-white font-medium text-sm hover:bg-[#5B4CD6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {chatActionLoading ? 'Hiding...' : 'Hide Profile'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {reportOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base">Report Profile</h3>
                <button
                  onClick={() => setReportOpen(false)}
                  className="text-[#9CA3AF] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#374151] dark:text-[#d6d8e8] block mb-1">Your Email</label>
                  <input
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#141726] px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#374151] dark:text-[#d6d8e8] block mb-1">Reason</label>
                  <textarea
                    rows={4}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Tell us why this profile should be reviewed"
                    className="w-full rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#141726] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => setReportOpen(false)}
                  className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChatReport}
                  disabled={!reportReason.trim() || !reporterEmail.trim() || chatActionLoading}
                  className="flex-1 py-2.5 rounded-xl bg-[#EF4444] text-white font-medium text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {chatActionLoading ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button
                  onClick={() => setShowLogout(false)}
                  className="text-[#9CA3AF] dark:text-[#8b8fa8] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogout(false)}
                  className="flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors"
                >
                  Stay
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors"
                >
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
