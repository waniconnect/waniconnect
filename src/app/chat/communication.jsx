import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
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

const SOCKET_URL = process.env.REACT_APP_API_URL || `http://${window.location.hostname}:4000`;
const API_BASE_URL = process.env.REACT_APP_API_URL || `http://${window.location.hostname}:4000`;
const FALLBACK_PHOTO =
  'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1080&q=80';

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function ChatScreen() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { token, user, logout } = useAuthContext();

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [searchConvo, setSearchConvo] = useState('');
  const [showChat, setShowChat] = useState(false);
  const [showLogout, setShowLogout] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const profileMenuRef = useRef(null);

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
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!token || user?.role !== 'CANDIDATE') {
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
    });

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

    socketRef.current = socket;
    return () => {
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
    if (!activeConversation || sending) return;
    const text = messageText.trim();
    if (!text && files.length === 0) return;

    try {
      setSending(true);
      const response = await sendChatMessage({
        toProfileId: activeConversation.otherUser.profileId,
        content: text,
        files,
      });
      if (response?.message) {
        setMessages((prev) => [...prev, response.message]);
      }
      setMessageText('');
      setFiles([]);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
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
  const activePhoto = activeOtherUser?.photoUrl || FALLBACK_PHOTO;

  const handleLogout = () => {
    setShowLogout(false);
    logout();
    navigate('/login');
  };

  const hasMessages = messages.length > 0;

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
                      src={conversation.otherUser?.photoUrl || FALLBACK_PHOTO}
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

                    <div className="relative">
                      <ImageWithFallback
                        src={activePhoto}
                        alt={activeName}
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover"
                      />
                      {activeOtherUser?.online && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#22C55E] rounded-full border-2 border-white dark:border-[#1c1f2e]" />
                      )}
                    </div>

                    <div>
                      <p className="font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] text-sm">{activeName}</p>
                      <p className={`text-xs ${activeOtherUser?.online ? 'text-[#22C55E]' : 'text-[#6B7280] dark:text-[#8b8fa8]'}`}>
                        {activeOtherUser?.online ? 'Online' : 'Last seen recently'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 sm:gap-1">
                    <button className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] hover:text-[#6C5CE7] transition-colors">
                      <Phone className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </button>
                    <button className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] hover:text-[#6C5CE7] transition-colors">
                      <Video className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </button>
                    <button className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] hover:text-[#6C5CE7] transition-colors">
                      <MoreVertical className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                    </button>
                  </div>
                </div>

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
                            {mine &&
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
                  {files.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-2">
                      {files.map((file) => (
                        <span
                          key={file.name + file.size}
                          className="text-xs px-2 py-1 rounded bg-[#EEF2FF] text-[#4338CA] dark:bg-[#2d3453] dark:text-[#b8c2ff]"
                        >
                          {file.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="hidden sm:flex items-center gap-1">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-9 h-9 flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#6C5CE7] transition-colors rounded-full hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]"
                      >
                        <Paperclip className="w-5 h-5" />
                      </button>
                      <button className="w-9 h-9 flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#6C5CE7] transition-colors rounded-full hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]">
                        <Smile className="w-5 h-5" />
                      </button>
                    </div>

                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="sm:hidden w-8 h-8 flex items-center justify-center text-[#6B7280] dark:text-[#8b8fa8] hover:text-[#6C5CE7] transition-colors flex-shrink-0"
                    >
                      <Paperclip className="w-4.5 h-4.5" />
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => setFiles(Array.from(e.target.files || []))}
                    />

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
                        placeholder="Type a message..."
                        className="w-full bg-transparent border-none outline-none text-sm text-[#1A1A1A] dark:text-[#e8e9f3] placeholder-[#9CA3AF] dark:placeholder-[#8b8fa8]"
                      />
                    </div>

                    <button
                      onClick={() => void onSend()}
                      disabled={sending || (!messageText.trim() && files.length === 0)}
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
