import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import {
  Send,
  Search,
  MoreVertical,
  Settings,
  LogOut,
  User,
  Check,
  CheckCheck,
  ArrowLeft,
  X,
  MessageCircle,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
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
import { acquireAppSocket, releaseAppSocket } from '../../config/socket';

const SOCKET_HOLDER_ID = 'chat-screen';
const API_BASE_URL = window.location.origin;

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = 'bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148]';
const innerWell = 'bg-[#F8F9FB] dark:bg-[#252a3f]';
const softWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const textMuted = 'text-[#6B7280] dark:text-[#8b8fa8]';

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
  const activeConversationIdRef = useRef(activeConversationId);
  const userIdRef = useRef(user?.id);

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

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

    const socket = acquireAppSocket(SOCKET_HOLDER_ID, token);
    if (!socket) {
      return undefined;
    }

    const onChatMessage = (incoming) => {
      const currentConversationId = activeConversationIdRef.current;
      const currentUserId = userIdRef.current;

      setMessages((prev) => {
        if (!incoming?.conversationId || incoming.conversationId !== currentConversationId) {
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
        if (incoming.senderUserId !== currentUserId && incoming.conversationId !== currentConversationId) {
          target.unreadCount = (target.unreadCount || 0) + 1;
        }
        updated[idx] = target;
        return updated;
      });
    };

    const onChatPresence = (presence) => {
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
    };

    const onChatRead = (payload) => {
      if (!payload?.conversationId || !payload?.readAt) {
        return;
      }

      const currentUserId = userIdRef.current;

      setMessages((prev) => prev.map((item) => {
        if (item.conversationId !== payload.conversationId) {
          return item;
        }
        if (item.senderUserId !== currentUserId) {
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
        if (item.lastMessage.senderUserId !== currentUserId) {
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
    };

    socket.on('chat:message', onChatMessage);
    socket.on('chat:presence', onChatPresence);
    socket.on('chat:read', onChatRead);
    socketRef.current = socket;

    return () => {
      socket.off('chat:message', onChatMessage);
      socket.off('chat:presence', onChatPresence);
      socket.off('chat:read', onChatRead);
      socket.emit('chat:activate', { conversationId: null });
      socketRef.current = null;
      releaseAppSocket(SOCKET_HOLDER_ID);
    };
  }, [token, user?.role]);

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
      <div className={`flex h-screen flex-col items-center justify-center gap-3 bg-[#F8F9FB] dark:bg-[#141824] px-6 text-center`}>
        <div className="w-14 h-14 rounded-full flex items-center justify-center bg-[#6B142812] dark:bg-[#E8D5A325]">
          <MessageCircle className={`w-6 h-6 ${textBrand}`} />
        </div>
        <p className={`${textHeading} font-medium`}>Messages are for candidates</p>
        <p className={`text-sm ${textBody}`}>Chat is available only for candidate accounts.</p>
      </div>
    );
  }

  const selectConversation = (conversationId) => {
    setActiveConversationId(conversationId);
    setShowChat(true);
  };

  const activeOtherUser = activeConversation?.otherUser;
  const activeName = activeOtherUser?.name || 'Candidate';
  const activePhoto = activeOtherUser?.photo || activeOtherUser?.photoUrl || null;

  const renderAvatar = (src, alt, className) => (
    src ? (
      <ImageWithFallback src={src} alt={alt} className={className} />
    ) : (
      <NoPhotoPlaceholder className={className} showLabel={false} rounded iconClassName="w-1/2 h-1/2 max-w-[1.25rem] max-h-[1.25rem]" />
    )
  );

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
    <div className="flex h-screen bg-[#F8F9FB] dark:bg-[#141824] overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-16 lg:pb-0">
        <header className={`bg-white dark:bg-[#1c1f2e] border-b ${shellBorder} px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0`}>
          <div className="min-w-0">
            <h1 className={`${textHeading} font-semibold text-base sm:text-xl leading-tight`}>Messages</h1>
            <p className={`${textBody} text-xs sm:text-sm hidden sm:block`}>
              {unreadConversations > 0
                ? `${unreadConversations} unread conversation${unreadConversations === 1 ? '' : 's'}`
                : 'All caught up'}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className={`hidden sm:flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <HeaderUserAvatar initials={initials} />
                <div className="text-left leading-tight">
                  <p className={`text-sm font-semibold ${textHeading}`}>{displayName}</p>
                  <p className={`text-xs ${textBody}`}>{formatUserRoleLabel(user?.role)}</p>
                </div>
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 top-full mt-2 w-52 ${surfaceCard} rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40`}
                  >
                    <div className={`px-4 py-3 border-b ${shellBorder}`}>
                      <p className={`text-sm font-semibold ${textHeading}`}>{displayName}</p>
                      <p className={`text-xs ${textMuted}`}>{displayEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/profile/me/view');
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <User className={`w-4 h-4 ${textMuted}`} />
                        View Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          navigate('/settings');
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <Settings className={`w-4 h-4 ${textMuted}`} />
                        Settings
                      </button>
                    </div>
                    <div className={`border-t ${shellBorder} py-1`}>
                      <button
                        type="button"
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
          <div className="mx-3 sm:mx-4 mt-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3 py-2.5 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
            {error}
          </div>
        )}

        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div
            className={`
            bg-white dark:bg-[#1c1f2e] border-r ${shellBorder} flex flex-col flex-shrink-0
            ${showChat ? 'hidden' : 'flex w-full'}
            sm:flex sm:w-72 md:w-80 lg:w-[340px]
          `}
          >
            <div className={`p-3 sm:p-4 border-b ${shellBorder}`}>
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${textMuted}`} />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchConvo}
                  onChange={(e) => setSearchConvo(e.target.value)}
                  className={`w-full min-h-[44px] pl-9 pr-4 py-2 ${innerWell} border ${shellBorder} rounded-xl text-sm ${textHeading} placeholder-[#9CA3AF] dark:placeholder-[#6b7280] focus:outline-none focus:border-[#6B1428] focus:ring-1 focus:ring-[#6B1428]/30 transition-colors`}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 px-4">
                  <div className="w-9 h-9 rounded-full border-4 border-[#6B1428] dark:border-[#C4A052] border-t-transparent animate-spin mb-3" />
                  <p className={`text-sm ${textBody}`}>Loading conversations...</p>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="w-14 h-14 rounded-full mb-3 flex items-center justify-center bg-[#6B142812] dark:bg-[#E8D5A325]">
                    <MessageCircle className={`w-6 h-6 ${textBrand}`} />
                  </div>
                  <p className={`${textHeading} font-medium mb-1`}>
                    {searchConvo.trim() ? 'No matches' : 'No conversations yet'}
                  </p>
                  <p className={`text-sm ${textBody} leading-relaxed`}>
                    {searchConvo.trim()
                      ? 'Try a different name.'
                      : 'When you accept interest, chats will show up here.'}
                  </p>
                </div>
              ) : (
                filteredConversations.map((conversation) => {
                  const isActive = activeConversationId === conversation.id;
                  const hasUnread = (conversation.unreadCount || 0) > 0;
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => selectConversation(conversation.id)}
                      className={`w-full flex items-center gap-3 px-3.5 sm:px-4 py-3.5 text-left transition-colors border-b border-[#F3F4F6] dark:border-[#2a2f46] ${
                        isActive
                          ? 'bg-[#6B142812] dark:bg-[#E8D5A318] border-l-[3px] border-l-[#6B1428] dark:border-l-[#C4A052]'
                          : `${hoverRow} border-l-[3px] border-l-transparent`
                      }`}
                    >
                      <div className="relative flex-shrink-0">
                        {renderAvatar(
                          conversation.otherUser?.photo || conversation.otherUser?.photoUrl || null,
                          conversation.otherUser?.name || 'Candidate',
                          'w-12 h-12 rounded-full object-cover ring-2 ring-[#E8D5A3]/50 dark:ring-[#C4A052]/30',
                        )}
                        {conversation.otherUser?.online && (
                          <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-[#22C55E] rounded-full border-2 border-white dark:border-[#1c1f2e]" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <p className={`text-sm truncate ${hasUnread ? `font-semibold ${textHeading}` : `font-medium ${textHeading}`}`}>
                            {conversation.otherUser?.name || 'Candidate'}
                          </p>
                          <span className={`text-[11px] flex-shrink-0 ${hasUnread ? textBrand : textMuted}`}>
                            {formatTime(conversation.lastMessage?.sentAt)}
                          </span>
                        </div>

                        <p className={`text-[11px] mb-0.5 ${conversation.otherUser?.online ? 'text-[#22C55E]' : textMuted}`}>
                          {conversation.otherUser?.online
                            ? 'Online'
                            : formatLastSeen(conversation.otherUser?.showLastSeen ? conversation.otherUser?.lastSeenAt : null)}
                        </p>

                        <div className="flex items-center justify-between gap-2">
                          <p className={`text-xs truncate ${hasUnread ? `${textHeading} font-medium` : textMuted}`}>
                            {conversation.lastMessage?.preview || 'Start the conversation'}
                          </p>
                          {hasUnread && (
                            <span
                              className="ml-1 flex-shrink-0 min-w-[20px] h-5 px-1.5 text-white text-[11px] font-semibold rounded-full flex items-center justify-center"
                              style={{ background: PRIMARY_BTN_GRADIENT }}
                            >
                              {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div
            className={`
            flex-1 flex flex-col min-w-0 bg-[#FDF8F3] dark:bg-[#141726]
            ${showChat ? 'flex' : 'hidden'}
            sm:flex
          `}
          >
            {!activeConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
                <div className="w-16 h-16 rounded-full mb-4 flex items-center justify-center bg-[#6B142812] dark:bg-[#E8D5A325]">
                  <MessageCircle className={`w-7 h-7 ${textBrand}`} />
                </div>
                <p className={`${textHeading} font-semibold text-base mb-1`}>Your messages</p>
                <p className={`text-sm ${textBody} max-w-xs leading-relaxed`}>
                  Select a conversation to start chatting.
                </p>
              </div>
            ) : (
              <>
                <div className={`bg-white dark:bg-[#1c1f2e] border-b ${shellBorder} px-3 sm:px-5 py-3 flex items-center justify-between flex-shrink-0`}>
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setShowChat(false)}
                      className={`sm:hidden w-10 h-10 rounded-xl flex items-center justify-center ${textMuted} ${hoverRow} transition-colors`}
                      aria-label="Back to conversations"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    <button type="button" onClick={openActiveProfile} className="relative flex-shrink-0">
                      {renderAvatar(activePhoto, activeName, 'w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover ring-2 ring-[#E8D5A3]/60 dark:ring-[#C4A052]/35')}
                      {activeOtherUser?.online && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#22C55E] rounded-full border-2 border-white dark:border-[#1c1f2e]" />
                      )}
                    </button>

                    <button type="button" onClick={openActiveProfile} className="text-left min-w-0">
                      <p className={`font-semibold ${textHeading} text-sm truncate hover:text-[#6B1428] dark:hover:text-[#E8D5A3] transition-colors`}>
                        {activeName}
                      </p>
                      <p className={`text-xs ${activeOtherUser?.online ? 'text-[#22C55E]' : textBody}`}>
                        {activeOtherUser?.online
                          ? 'Online'
                          : formatLastSeen(activeOtherUser?.showLastSeen ? activeOtherUser?.lastSeenAt : null)}
                      </p>
                      {activeOtherUser?.readReceiptsEnabled === false && (
                        <p className={`text-[11px] ${textMuted}`}>Read receipts off</p>
                      )}
                    </button>
                  </div>

                  <div className="relative flex items-center" ref={chatMenuRef}>
                    <button
                      type="button"
                      onClick={() => setChatMenuOpen((prev) => !prev)}
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center ${textMuted} ${innerWell} border ${shellBorder} hover:text-[#6B1428] dark:hover:text-[#E8D5A3] transition-colors`}
                      aria-label="Chat options"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    <AnimatePresence>
                      {chatMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.96, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96, y: -4 }}
                          transition={{ duration: 0.12 }}
                          className={`absolute right-0 top-full mt-1.5 w-48 ${surfaceCard} rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-30`}
                        >
                          <button
                            type="button"
                            onClick={requestChatBlockToggle}
                            disabled={chatActionLoading}
                            className={`w-full text-left px-3.5 py-2.5 text-sm ${textHeading} ${hoverRow} disabled:opacity-60`}
                          >
                            {chatBlocked ? 'Unblock Profile' : 'Block Profile'}
                          </button>
                          <button
                            type="button"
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
                            type="button"
                            onClick={requestChatHideProfile}
                            disabled={chatActionLoading}
                            className={`w-full text-left px-3.5 py-2.5 text-sm ${textHeading} ${hoverRow} disabled:opacity-60`}
                          >
                            {chatRestricted ? 'Unhide Profile' : 'Hide Profile'}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {chatBlocked && (
                  <div className="mx-3 sm:mx-5 mt-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3 py-2.5 text-xs sm:text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                    This profile is blocked. Chat is disabled until you unblock.
                  </div>
                )}

                {!chatBlocked && chatRestricted && (
                  <div className="mx-3 sm:mx-5 mt-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3 py-2.5 text-xs sm:text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                    This profile is hidden. Chat is disabled for this profile.
                  </div>
                )}

                <div className="flex-1 overflow-y-auto px-3 sm:px-5 py-4 sm:py-5 space-y-3">
                  {!hasMessages ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                      <div className="w-12 h-12 rounded-full mb-3 flex items-center justify-center bg-white dark:bg-[#1c1f2e] border border-[#E8D5A340] shadow-sm">
                        <MessageCircle className={`w-5 h-5 ${textBrand}`} />
                      </div>
                      <p className={`${textHeading} font-medium text-sm mb-1`}>Say hello</p>
                      <p className={`text-xs sm:text-sm ${textBody} max-w-[240px] leading-relaxed`}>
                        No messages yet. A friendly start goes a long way.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 my-1">
                        <div className="flex-1 h-px bg-[#E8D5A350] dark:bg-[#2d3148]" />
                        <span className={`text-[11px] font-medium ${textBody} px-2 py-0.5 rounded-full ${softWell}`}>Today</span>
                        <div className="flex-1 h-px bg-[#E8D5A350] dark:bg-[#2d3148]" />
                      </div>

                      {messages.map((item, index) => {
                        const mine = item.senderUserId === user?.id;
                        return (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: Math.min(index * 0.02, 0.2) }}
                            className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
                          >
                            {!mine && (
                              renderAvatar(activePhoto, activeName, 'w-7 h-7 rounded-full object-cover flex-shrink-0 mb-1 ring-1 ring-[#E8D5A3]/40')
                            )}

                            <div className={`max-w-[78%] sm:max-w-[62%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                              <div
                                className={`px-3.5 sm:px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
                                  mine
                                    ? 'text-white rounded-br-md'
                                    : `bg-white dark:bg-[#1c1f2e] ${textHeading} rounded-bl-md border ${shellBorder}`
                                }`}
                                style={mine ? { background: PRIMARY_BTN_GRADIENT } : undefined}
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
                                        className={`block text-xs underline ${mine ? 'text-[#E8D5A3]' : textBrand}`}
                                      >
                                        {attachment.fileName}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className={`flex items-center gap-1 mt-1 px-0.5 ${mine ? 'flex-row-reverse' : ''}`}>
                                <span className={`text-[11px] ${textMuted}`}>{formatTime(item.sentAt)}</span>
                                {mine && activeOtherUser?.readReceiptsEnabled !== false &&
                                  (item.readAt ? (
                                    <CheckCheck className="w-3.5 h-3.5 text-[#6B1428] dark:text-[#C4A052]" />
                                  ) : (
                                    <Check className={`w-3.5 h-3.5 ${textMuted}`} />
                                  ))}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className={`bg-white dark:bg-[#1c1f2e] border-t ${shellBorder} px-3 sm:px-5 py-3 sm:py-3.5 flex-shrink-0`}>
                  <div className="flex items-end gap-2 sm:gap-3">
                    <div className={`flex-1 ${innerWell} rounded-2xl px-3.5 sm:px-4 py-2.5 border ${shellBorder} focus-within:border-[#6B1428] focus-within:ring-1 focus-within:ring-[#6B1428]/25 transition-all`}>
                      <input
                        value={messageText}
                        onChange={(e) => setMessageText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            void onSend();
                          }
                        }}
                        placeholder={
                          chatBlocked
                            ? 'Chat unavailable for blocked profiles'
                            : chatRestricted
                              ? 'Chat unavailable for hidden profiles'
                              : 'Type a message...'
                        }
                        disabled={chatUnavailable}
                        className={`w-full min-h-[28px] bg-transparent border-none outline-none text-sm ${textHeading} placeholder-[#9CA3AF] dark:placeholder-[#6b7280] disabled:opacity-60`}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => void onSend()}
                      disabled={chatUnavailable || sending || !messageText.trim()}
                      className="w-11 h-11 min-h-[44px] text-white rounded-xl flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 shadow-sm"
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                      aria-label="Send message"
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
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`${textHeading} font-semibold text-base`}>
                  {chatBlocked ? 'Unblock this profile?' : 'Block this profile?'}
                </h3>
                <button
                  type="button"
                  onClick={() => setBlockConfirmOpen(false)}
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className={`mb-5 text-sm ${textBody} leading-relaxed`}>
                {chatBlocked
                  ? 'You will restore chat access with this profile.'
                  : 'You will block this profile and chat will be disabled until you unblock.'}
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setBlockConfirmOpen(false)}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-semibold ${textMuted} ${hoverRow} transition-colors`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleChatBlock}
                  disabled={chatActionLoading}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#EF4444] text-white font-semibold text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`${textHeading} font-semibold text-base`}>Hide this profile?</h3>
                <button
                  type="button"
                  onClick={() => setHideConfirmOpen(false)}
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className={`mb-5 space-y-2 text-sm ${textBody} list-disc pl-5 leading-relaxed`}>
                <li>You will not be able to chat with this profile.</li>
                <li>You will need to send interest again if you unhide later.</li>
                <li>Liked and shortlisted status will be removed.</li>
              </ul>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setHideConfirmOpen(false)}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-semibold ${textMuted} ${hoverRow} transition-colors`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleChatHideProfile}
                  disabled={chatActionLoading}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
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
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`${textHeading} font-semibold text-base`}>Report Profile</h3>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className={`text-xs font-semibold ${textHeading} block mb-1.5`}>Your Email</label>
                  <input
                    type="email"
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={`w-full min-h-[44px] rounded-xl border ${shellBorder} ${innerWell} px-3 text-sm ${textHeading} focus:outline-none focus:border-[#6B1428] focus:ring-1 focus:ring-[#6B1428]/30`}
                  />
                </div>

                <div>
                  <label className={`text-xs font-semibold ${textHeading} block mb-1.5`}>Reason</label>
                  <textarea
                    rows={4}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Tell us why this profile should be reviewed"
                    className={`w-full rounded-xl border ${shellBorder} ${innerWell} px-3 py-2.5 text-sm ${textHeading} focus:outline-none focus:border-[#6B1428] focus:ring-1 focus:ring-[#6B1428]/30`}
                  />
                </div>
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-semibold ${textMuted} ${hoverRow} transition-colors`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleChatReport}
                  disabled={!reportReason.trim() || !reporterEmail.trim() || chatActionLoading}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#EF4444] text-white font-semibold text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] dark:bg-[#2a1d26] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowLogout(false)}
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className={`${textHeading} font-semibold text-base mb-1`}>Log out of Wani Connect?</h3>
              <p className={`text-sm ${textBody} mb-5 leading-relaxed`}>
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowLogout(false)}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-semibold ${textMuted} ${hoverRow} transition-colors`}
                >
                  Stay
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 min-h-[44px] py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-semibold hover:bg-[#DC2626] transition-colors"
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
