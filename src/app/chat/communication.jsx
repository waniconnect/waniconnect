import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import {
  Search,
  MoreVertical,
  Settings,
  LogOut,
  User,
  Check,
  CheckCheck,
  ChevronLeft,
  X,
  MessageCircle,
  Pin,
  Trash2,
  CheckSquare,
  Square,
  Archive,
  Star,
  Mail,
  AlertTriangle,
  Handshake,
  BellOff,
  Bell,
  EyeOff,
  ShieldOff,
  Flag,
  ExternalLink,
  BadgeCheck,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { AppSidebar } from '../common/sidebar';
import { navigateDrillIn } from '../common/navigateAppTab';
import {
  AppNavbar,
  isChatThreadRoute,
  NavbarUtils,
  HeaderUserAvatar,
  formatUserRoleLabel,
  HEADER_ACTIONS_CLASS,
  PAGE_HEADER_SHELL_CLASS,
} from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { NotificationsPopup } from '../components/NotificationsPopup';
import {
  ConversationsListSkeleton,
  ChatThreadMessagesSkeleton,
  ChatThreadSkeleton,
} from './MessagesSkeleton';
import {
  ensureConversationForProfile,
  deleteChatMessageForEveryone,
  deleteChatMessageForMe,
  getChatConversations,
  getChatIdentityAccess,
  getChatMessages,
  deleteChatConversation,
  markConversationRead,
  pinChatConversation,
  muteChatConversation,
  sendChatMessage,
  toggleChatMessageReaction,
  openChatAttachment,
} from '../../services/chatService';
import { getBlockStatus, toggleBlock } from '../../services/blocksService';
import { reportProfile } from '../../services/reportsService';
import { setProfileInteraction } from '../../services/interactionsService';
import { getProfileInteractionStatus } from '../../services/interactionsService';
import { acquireAppSocket, releaseAppSocket } from '../../config/socket';
import { MessageBubble } from './MessageBubble';
import { MessageActionSheet } from './MessageActionSheet';
import { MessageComposer } from './MessageComposer';
import { ChatTrustNudge } from './ChatTrustNudge';
import { useMobileChatViewport } from './useKeyboardOpen';
import { readMessageCache, persistMessageCache, readConversationCache, persistConversationCache } from './chatMessageCache';
import { getApiErrorMessage, handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import { getMySettings } from '../../services/settingsService';
import { generateIcebreakers } from '../../services/profileService';
import { AiSuggestionChips } from '../components/AiSuggestionChips';
import { useTranslation } from 'react-i18next';

const SOCKET_HOLDER_ID = 'chat-screen';
const CHAT_NUDGE_DISMISS_KEY = 'wani.chatTrustNudgeDismissed';

function readDismissedNudges(userId) {
  try {
    const raw = localStorage.getItem(`${CHAT_NUDGE_DISMISS_KEY}.${userId || 'anon'}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeDismissedNudges(userId, value) {
  try {
    localStorage.setItem(`${CHAT_NUDGE_DISMISS_KEY}.${userId || 'anon'}`, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

/** Match Discover / Home cream surfaces in light mode */
const pageBg = 'bg-[#F7F3EE] dark:bg-background';
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = 'bg-card border border-[#E8DDD4] dark:border-border';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';
const softWell = 'bg-[#FDF8F3] dark:bg-muted';
const mobileChatBg = 'bg-[#F7F3EE] dark:bg-background';
const listSurface = 'bg-[#F7F3EE] dark:bg-background';
const headerSurface = 'bg-[#F7F3EE] dark:bg-background';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const textMuted = 'text-muted-foreground';
const CHAT_UI_PREFS_KEY = 'wani-chat-ui-prefs-v1';
const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const DELETE_FOR_EVERYONE_WINDOW_MS = 15 * 60 * 1000;
/** Mobile thread uses z-210 — overlays opened from the thread must sit above it. */
const CHAT_OVERLAY_Z = 'z-[220]';

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Inbox list row: today → clock · yesterday → localized Yesterday · older → D/M/YY */
function formatConversationListTime(value, t) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const today = startOfLocalDay(new Date());
  const day = startOfLocalDay(date);
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86400000);

  if (diffDays <= 0) return formatTime(value);
  if (diffDays === 1) {
    return typeof t === 'function' ? t('home.activityYesterday') : 'Yesterday';
  }

  const d = date.getDate();
  const m = date.getMonth() + 1;
  const yy = String(date.getFullYear()).slice(-2);
  return `${d}/${m}/${yy}`;
}

/** Chat day separators: Today → Yesterday → weekday → "29 Jul, Tuesday". */
function formatChatDayLabel(value, t) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const today = startOfLocalDay(new Date());
  const day = startOfLocalDay(date);
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86400000);

  if (diffDays <= 0) {
    return typeof t === 'function' ? t('home.activityToday') : 'Today';
  }
  if (diffDays === 1) {
    return typeof t === 'function' ? t('home.activityYesterday') : 'Yesterday';
  }
  if (diffDays < 7) {
    return date.toLocaleDateString('en-GB', { weekday: 'long' });
  }

  const dayMonth = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const weekday = date.toLocaleDateString('en-GB', { weekday: 'long' });
  return `${dayMonth}, ${weekday}`;
}

function formatLastSeen(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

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

function conversationActivityLabel(otherUser) {
  if (!otherUser?.showLastSeen) return '';
  if (otherUser.online) return 'Online';
  return formatLastSeen(otherUser.lastSeenAt);
}

const GENERIC_LIST_PREVIEWS = new Set([
  'Message',
  'Photo',
  'Document',
  'Attachment',
  'This message was deleted',
]);

function previewFromMessage(message) {
  if (!message) return '';
  if (message.deletedAt) return 'This message was deleted';
  const text = String(message.content || message.previewText || message.preview || '').trim();
  if (text) return text;
  if (message.attachments?.length) {
    return message.attachments.length > 1
      ? `${message.attachments.length} attachments`
      : 'Attachment';
  }
  return '';
}

/** WhatsApp-style list subtitle: real last text, with "You:" when I sent it. */
function formatConversationListPreview(conversation, userId, cachedMessages) {
  if (!conversation?.chatUnlocked && conversation?.incomingInterest && !conversation?.outgoingInterest) {
    return 'Interest received · Accept to unlock chat';
  }
  if (!conversation?.chatUnlocked && conversation?.outgoingInterest && !conversation?.incomingInterest) {
    return 'Waiting for interest acceptance';
  }

  const cached = Array.isArray(cachedMessages) ? cachedMessages : [];
  const lastCached = cached.length ? cached[cached.length - 1] : null;
  const listMessage = conversation?.lastMessage || null;
  const useCached = Boolean(
    lastCached
    && (
      !listMessage?.sentAt
      || !listMessage?.id
      || lastCached.id === listMessage.id
      || new Date(lastCached.sentAt).getTime() >= new Date(listMessage.sentAt).getTime()
    ),
  );

  const source = useCached ? lastCached : listMessage;
  const preview = previewFromMessage(source)
    || (listMessage?.preview && listMessage.preview !== 'Message' ? listMessage.preview : '')
    || '';
  if (!preview) return 'Start the conversation';

  const senderId = source?.senderUserId || listMessage?.senderUserId;
  if (
    senderId
    && senderId === userId
    && !GENERIC_LIST_PREVIEWS.has(preview)
    && !preview.endsWith(' photos')
    && !preview.endsWith(' attachments')
  ) {
    return `You: ${preview}`;
  }
  return preview;
}

export function ChatScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { token, user, logout } = useAuthContext();

  const [conversations, setConversations] = useState(() => readConversationCache());
  const [activeConversationId, setActiveConversationId] = useState(() => id || '');
  const [messagesByConversation, setMessagesByConversation] = useState(() => readMessageCache());
  const [messageText, setMessageText] = useState('');
  const [icebreakerSuggestions, setIcebreakerSuggestions] = useState([]);
  const [icebreakersLoading, setIcebreakersLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [listLoading, setListLoading] = useState(() => readConversationCache().length === 0);
  const [loadedConversationIds, setLoadedConversationIds] = useState(
    () => new Set(Object.keys(readMessageCache())),
  );
  const [chatActionLoading, setChatActionLoading] = useState(false);
  const [chatRestricted, setChatRestricted] = useState(false);
  const [chatBlocked, setChatBlocked] = useState(false);
  const [threadInterestSent, setThreadInterestSent] = useState(false);
  const [threadInterestReceived, setThreadInterestReceived] = useState(false);
  const [acceptInterestLoading, setAcceptInterestLoading] = useState(false);
  const [myReadReceiptsEnabled, setMyReadReceiptsEnabled] = useState(true);
  const [peerReadReceiptsEnabled, setPeerReadReceiptsEnabled] = useState(true);
  const [error, setError] = useState('');
  const [identityAccess, setIdentityAccess] = useState(null);
  const [dismissedNudges, setDismissedNudges] = useState(() => readDismissedNudges(user?.id));
  const [searchConvo, setSearchConvo] = useState('');
  const [showChat, setShowChat] = useState(() => Boolean(id));
  const [listFilter, setListFilter] = useState('all');
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedConversationIds, setSelectedConversationIds] = useState([]);
  const [listMenuOpen, setListMenuOpen] = useState(false);
  const [archivedIds, setArchivedIds] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [manualUnreadIds, setManualUnreadIds] = useState([]);
  const [contextConversation, setContextConversation] = useState(null);
  const [activeMessageAction, setActiveMessageAction] = useState(null);
  const [replyToMessage, setReplyToMessage] = useState(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState(null);
  const [showLogout, setShowLogout] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [chatMenuOpen, setChatMenuOpen] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [mutePickerConversationId, setMutePickerConversationId] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporterEmail, setReporterEmail] = useState(user?.email || '');
  const [pendingExternalLink, setPendingExternalLink] = useState(null);
  const [deleteConfirmIds, setDeleteConfirmIds] = useState(null);
  const socketRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const messageLongPressTimerRef = useRef(null);
  const messageLongPressOriginRef = useRef(null);
  const messageLongPressMovedRef = useRef(false);
  const messagesEndRef = useRef(null);
  const composerInputRef = useRef(null);
  const profileMenuRef = useRef(null);
  const chatMenuRef = useRef(null);
  const listMenuRef = useRef(null);
  const activeConversationIdRef = useRef(activeConversationId);
  const showChatRef = useRef(showChat);
  const userIdRef = useRef(user?.id);
  const myReadReceiptsEnabledRef = useRef(myReadReceiptsEnabled);
  const peerReadReceiptsEnabledRef = useRef(peerReadReceiptsEnabled);
  const messagesScrollRef = useRef(null);
  const messagesCacheRef = useRef(readMessageCache());
  const messagePageMetaRef = useRef({});
  const olderLoadingRef = useRef(false);
  const [messagePageMeta, setMessagePageMeta] = useState({});
  const [olderLoading, setOlderLoading] = useState(false);
  const messagesInflightRef = useRef({});
  const loadedConversationsRef = useRef(new Set(Object.keys(readMessageCache())));
  const conversationsLoadedRef = useRef(readConversationCache().length > 0);
  const threadBackClosingRef = useRef(false);
  const closeThreadRef = useRef(() => {});
  const highlightClearTimerRef = useRef(null);
  const [isMobileShell, setIsMobileShell] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches
  ));

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobileShell(mql.matches);
    mql.addEventListener('change', onChange);
    setIsMobileShell(mql.matches);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    setDismissedNudges(readDismissedNudges(user?.id));
  }, [user?.id]);

  // Prefill composer when opened from a failed inline notification reply.
  useEffect(() => {
    const params = new URLSearchParams(location.search || '');
    const compose = String(params.get('compose') || '').trim();
    if (!compose) return;
    setMessageText(compose);
    params.delete('compose');
    const nextSearch = params.toString();
    navigate(
      { pathname: location.pathname, search: nextSearch ? `?${nextSearch}` : '' },
      { replace: true },
    );
    window.requestAnimationFrame(() => composerInputRef.current?.focus());
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const access = await getChatIdentityAccess();
        if (!cancelled) setIdentityAccess(access);
      } catch {
        if (!cancelled) setIdentityAccess(null);
      }
    })();
    return () => { cancelled = true; };
  }, [token, user?.id]);

  const trustNudge = useMemo(() => {
    if (!identityAccess) return null;

    const contactMessage = identityAccess.contactMessage;
    // Prefer identity reminders once soft phase starts; otherwise soft contact nudge.
    const reminder = identityAccess.identityReminder;
    if (reminder && !identityAccess.identityUnlocked) {
      const phaseKey = `identity_${reminder.level}`;
      if (reminder.level === 'blocked' || !dismissedNudges[phaseKey]) {
        return {
          key: phaseKey,
          tone: reminder.level,
          dismissible: reminder.level !== 'blocked',
          title: reminder.title,
          body: reminder.body,
          ctaLabel: reminder.cta || 'Verify with selfie',
          route: '/profile/verification',
          benefits: reminder.level === 'blocked' || reminder.level === 'strong'
            ? (identityAccess.benefits || [])
            : (identityAccess.benefits || []).slice(0, 3),
          privacyNote: identityAccess.privacyNote || '',
        };
      }
    }

    if (contactMessage && !dismissedNudges.contact) {
      const emailOnly = /email/i.test(contactMessage) && !/phone/i.test(contactMessage);
      const phoneOnly = /phone/i.test(contactMessage) && !/email/i.test(contactMessage);
      return {
        key: 'contact',
        tone: 'soft',
        dismissible: true,
        title: emailOnly
          ? 'Verify your email'
          : phoneOnly
            ? 'Verify your phone'
            : 'Verify your email and phone',
        body: 'Confirming your contact details helps families trust that conversations are genuine.',
        ctaLabel: emailOnly ? 'Verify email' : phoneOnly ? 'Verify phone' : 'Verify now',
        route: '/profile/me/edit',
        benefits: [],
        privacyNote: '',
      };
    }

    return null;
  }, [identityAccess, dismissedNudges]);

  const identitySendBlocked = Boolean(
    identityAccess && !identityAccess.canSendMessages,
  );

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId;
  }, [activeConversationId]);

  useEffect(() => {
    showChatRef.current = showChat;
  }, [showChat]);

  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);

  useEffect(() => {
    myReadReceiptsEnabledRef.current = myReadReceiptsEnabled;
  }, [myReadReceiptsEnabled]);

  useEffect(() => {
    peerReadReceiptsEnabledRef.current = peerReadReceiptsEnabled;
  }, [peerReadReceiptsEnabled]);

  const canUseChat = user?.role === 'CANDIDATE' || user?.role === 'CREATOR';

  useEffect(() => {
    if (!token || !canUseChat) return undefined;
    let cancelled = false;
    void getMySettings()
      .then((data) => {
        if (cancelled) return;
        const enabled = data?.preferences?.readReceipts !== false;
        setMyReadReceiptsEnabled(enabled);
        myReadReceiptsEnabledRef.current = enabled;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, canUseChat, user?.id]);

  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeConversationId) || null,
    [conversations, activeConversationId],
  );

  const messages = useMemo(
    () => messagesByConversation[activeConversationId] ?? [],
    [messagesByConversation, activeConversationId],
  );

  const filteredConversations = useMemo(() => {
    const q = searchConvo.trim().toLowerCase();
    return conversations
      .map((item) => ({
        ...item,
        favorite: favoriteIds.includes(item.id),
        archived: archivedIds.includes(item.id),
        effectiveUnreadCount: Math.max(item.unreadCount || 0, manualUnreadIds.includes(item.id) ? 1 : 0),
      }))
      .filter((item) => {
        if (listFilter !== 'archived' && item.archived) return false;
        if (listFilter === 'archived' && !item.archived) return false;
        if (listFilter === 'unread' && item.effectiveUnreadCount < 1) return false;
        if (listFilter === 'pinned' && !item.pinned) return false;
        if (listFilter === 'favorites' && !item.favorite) return false;
        if (!q) return true;
        const name = item.otherUser?.name || '';
        return name.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
        return new Date(b.lastMessage?.sentAt || 0).getTime() - new Date(a.lastMessage?.sentAt || 0).getTime();
      });
  }, [conversations, searchConvo, listFilter, favoriteIds, archivedIds, manualUnreadIds]);

  const unreadConversations = useMemo(
    () => conversations.filter((item) => !archivedIds.includes(item.id) && ((item.unreadCount || 0) > 0 || manualUnreadIds.includes(item.id))).length,
    [conversations, archivedIds, manualUnreadIds],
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
    try {
      const raw = window.localStorage.getItem(CHAT_UI_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setArchivedIds(Array.isArray(parsed?.archivedIds) ? parsed.archivedIds : []);
      setFavoriteIds(Array.isArray(parsed?.favoriteIds) ? parsed.favoriteIds : []);
      setManualUnreadIds(Array.isArray(parsed?.manualUnreadIds) ? parsed.manualUnreadIds : []);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAT_UI_PREFS_KEY, JSON.stringify({
        archivedIds,
        favoriteIds,
        manualUnreadIds,
      }));
    } catch {}
  }, [archivedIds, favoriteIds, manualUnreadIds]);

  const scrollMessagesToEnd = () => {
    const container = messagesScrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  };

  const patchMessages = (conversationId, updater) => {
    if (!conversationId) return;
    setMessagesByConversation((prev) => {
      const current = prev[conversationId] ?? [];
      const next = typeof updater === 'function' ? updater(current) : updater;
      const updated = { ...prev, [conversationId]: next };
      messagesCacheRef.current = updated;
      persistMessageCache(updated);
      return updated;
    });
  };

  useEffect(() => {
    scrollMessagesToEnd();
  }, [messages.length, activeConversationId]);

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (chatMenuRef.current && !chatMenuRef.current.contains(e.target)) {
        setChatMenuOpen(false);
      }
      if (listMenuRef.current && !listMenuRef.current.contains(e.target)) {
        setListMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!token || !canUseChat) {
      return undefined;
    }

    const socket = acquireAppSocket(SOCKET_HOLDER_ID, token);
    if (!socket) {
      return undefined;
    }

    const onChatMessage = (incoming) => {
      const currentConversationId = activeConversationIdRef.current;
      const currentUserId = userIdRef.current;

      if (!incoming?.conversationId) {
        return;
      }

      patchMessages(incoming.conversationId, (prev) => {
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
          preview:
            String(incoming.content || '').trim()
            || incoming.previewText
            || (incoming.attachments?.length ? 'Attachment' : ''),
          sentAt: incoming.sentAt,
          deliveredAt: incoming.deliveredAt || null,
          readAt: incoming.readAt || null,
        };
        // Only treat as "read/viewing" when the thread panel is actually open.
        // Closing to the Messages list keeps activeConversationId for desktop highlight,
        // which previously zeroed unread and skipped badges.
        const threadOpenForIncoming = Boolean(
          showChatRef.current
          && incoming.conversationId === currentConversationId,
        );
        if (incoming.senderUserId !== currentUserId && !threadOpenForIncoming) {
          target.unreadCount = (target.unreadCount || 0) + 1;
        } else if (threadOpenForIncoming) {
          target.unreadCount = 0;
        }
        updated[idx] = target;
        return updated;
      });

      // Thread already open: mark read so the sender gets blue ticks without reopening.
      if (
        incoming.senderUserId
        && incoming.senderUserId !== currentUserId
        && showChatRef.current
        && incoming.conversationId === currentConversationId
      ) {
        void markConversationRead(incoming.conversationId).catch(() => {});
      }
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

        // Respect the peer's activity privacy setting — never surface online/last-seen when off.
        if (!item.otherUser?.showLastSeen) {
          return {
            ...item,
            otherUser: {
              ...item.otherUser,
              online: false,
              lastSeenAt: null,
            },
          };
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
      // WhatsApp-style reciprocity: hide blue ticks unless BOTH sides allow receipts.
      if (!myReadReceiptsEnabledRef.current || !peerReadReceiptsEnabledRef.current) {
        return;
      }

      const currentUserId = userIdRef.current;

      patchMessages(payload.conversationId, (prev) => prev.map((item) => {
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

    const onChatDelivered = (payload) => {
      if (!payload?.messageId || !payload?.deliveredAt) {
        return;
      }

      const deliveredConversationId = payload.conversationId
        || Object.entries(messagesCacheRef.current).find(([, items]) => (
          items?.some((item) => item.id === payload.messageId)
        ))?.[0];
      if (!deliveredConversationId) {
        return;
      }
      patchMessages(deliveredConversationId, (prev) => prev.map((item) => (
        item.id === payload.messageId
          ? { ...item, deliveredAt: payload.deliveredAt }
          : item
      )));

      setConversations((prev) => prev.map((item) => {
        if (item.id !== payload.conversationId || !item.lastMessage || item.lastMessage.id !== payload.messageId) {
          return item;
        }
        return {
          ...item,
          lastMessage: {
            ...item.lastMessage,
            deliveredAt: payload.deliveredAt,
          },
        };
      }));
    };

    const onChatReaction = (payload) => {
      if (!payload?.messageId || !Array.isArray(payload?.reactions)) {
        return;
      }
      const reactionConversationId = payload.conversationId
        || Object.entries(messagesCacheRef.current).find(([, items]) => (
          items?.some((item) => item.id === payload.messageId)
        ))?.[0];
      if (!reactionConversationId) {
        return;
      }
      patchMessages(reactionConversationId, (prev) => prev.map((item) => (
        item.id === payload.messageId
          ? { ...item, reactions: payload.reactions }
          : item
      )));
    };

    const onChatMessageDeleted = (payload) => {
      if (!payload?.messageId) {
        return;
      }
      const deletedConversationId = payload.conversationId
        || Object.entries(messagesCacheRef.current).find(([, items]) => (
          items?.some((item) => item.id === payload.messageId)
        ))?.[0];
      if (!deletedConversationId) {
        return;
      }
      patchMessages(deletedConversationId, (prev) => prev.map((item) => (
        item.id === payload.messageId
          ? {
              ...item,
              content: '',
              deletedAt: payload.deletedAt || new Date().toISOString(),
              previewText: 'This message was deleted',
              attachments: [],
            }
          : item
      )));
      void refreshConversations();
    };

    const onSocketReconnect = () => {
      const conversationId = activeConversationIdRef.current;
      if (conversationId) {
        socket.emit('chat:activate', { conversationId });
        void loadMessages(conversationId);
      }
      void refreshConversations();
    };

    socket.on('chat:message', onChatMessage);
    socket.on('chat:presence', onChatPresence);
    socket.on('chat:read', onChatRead);
    socket.on('chat:delivered', onChatDelivered);
    socket.on('chat:message-reaction', onChatReaction);
    socket.on('chat:message-deleted', onChatMessageDeleted);
    socket.io?.on?.('reconnect', onSocketReconnect);
    socketRef.current = socket;

    return () => {
      socket.off('chat:message', onChatMessage);
      socket.off('chat:presence', onChatPresence);
      socket.off('chat:read', onChatRead);
      socket.off('chat:delivered', onChatDelivered);
      socket.off('chat:message-reaction', onChatReaction);
      socket.off('chat:message-deleted', onChatMessageDeleted);
      socket.io?.off?.('reconnect', onSocketReconnect);
      socket.emit('chat:activate', { conversationId: null });
      socketRef.current = null;
      releaseAppSocket(SOCKET_HOLDER_ID);
    };
  }, [token, canUseChat]);

  useEffect(() => {
    if (!canUseChat) {
      setListLoading(false);
      return;
    }

    // Load the conversation list once per mount — never again on thread open.
    if (!conversationsLoadedRef.current || conversations.length === 0) {
      void loadConversations();
    } else {
      void refreshConversations();
    }
  }, [canUseChat]);

  // Keep URL and thread panel in sync. `/chat/:id` may be a conversation id
  // or a profile id (from profile / home / discover CTAs).
  useEffect(() => {
    if (!id) {
      setShowChat(false);
      showChatRef.current = false;
      return undefined;
    }

    let cancelled = false;
    setShowChat(true);
    showChatRef.current = true;

    const findMatch = (items = []) => (
      items.find((item) => item.id === id)
      || items.find((item) => item.otherUser?.profileId === id)
      || null
    );

    (async () => {
      let match = findMatch(conversations);
      if (!match) {
        try {
          const data = await getChatConversations();
          if (cancelled) return;
          const items = data || [];
          setConversations(items);
          persistConversationCache(items);
          conversationsLoadedRef.current = true;
          match = findMatch(items);
        } catch {
          // Fall through to ensure-by-profile.
        }
      }

      if (match) {
        if (cancelled) return;
        if (activeConversationIdRef.current !== match.id) {
          setActiveConversationId(match.id);
          activeConversationIdRef.current = match.id;
        }
        if (id !== match.id) {
          navigate(`/chat/${match.id}`, { replace: true });
        }
        return;
      }

      try {
        const ensured = await ensureConversationForProfile(id);
        if (cancelled || !ensured?.id) return;
        setActiveConversationId(ensured.id);
        activeConversationIdRef.current = ensured.id;
        if (id !== ensured.id) {
          navigate(`/chat/${ensured.id}`, { replace: true });
        }
        const refreshed = await getChatConversations();
        if (cancelled) return;
        const next = refreshed || [];
        setConversations(next);
        persistConversationCache(next);
        conversationsLoadedRef.current = true;
      } catch (err) {
        if (cancelled) return;
        if (handleMatchingFieldsRequiredError(err, navigate)) {
          setError(getApiErrorMessage(err, 'Finish your profile essentials to use chat.'));
        } else {
          setError(getApiErrorMessage(err, 'Failed to open conversation'));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, navigate]);

  useEffect(() => {
    if (!activeConversationId) return undefined;

    // Desktop can keep a selected row highlighted on the list; only activate /
    // mark-read while the immersive thread is open (URL /chat/:id or showChat).
    const threadOpen = Boolean(showChat || id);
    if (!threadOpen) {
      socketRef.current?.emit('chat:activate', { conversationId: null });
      return undefined;
    }

    setReplyToMessage(null);
    setActiveMessageAction(null);
    void loadMessages(activeConversationId);
    socketRef.current?.emit('chat:activate', { conversationId: activeConversationId });
    void markConversationRead(activeConversationId).catch(() => {
      // Read receipts are best-effort; never surface as an uncaught overlay.
    });
    return undefined;
  }, [activeConversationId, showChat, id]);

  useEffect(() => {
    let cancelled = false;

    async function refreshChatStatuses() {
      if (!activeConversation?.otherUser?.profileId) {
        setChatRestricted(false);
        setChatBlocked(false);
        setThreadInterestSent(false);
        setThreadInterestReceived(false);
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
          setThreadInterestSent(Boolean(interactionStatus?.interestSent));
          setThreadInterestReceived(Boolean(interactionStatus?.interestReceived));
        }
      } catch {
        if (!cancelled) {
          setChatRestricted(false);
          setChatBlocked(false);
          // Fall back to list payload when interaction status fails.
          setThreadInterestSent(Boolean(activeConversation?.outgoingInterest));
          setThreadInterestReceived(Boolean(activeConversation?.incomingInterest));
        }
      }
    }

    void refreshChatStatuses();

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshChatStatuses();
        // Do not reload the full thread on every tab focus — sockets keep it fresh.
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeConversation?.otherUser?.profileId, activeConversation?.outgoingInterest, activeConversation?.incomingInterest]);

  // Seed interest flags from conversation list while status loads.
  useEffect(() => {
    if (!activeConversation) return;
    setThreadInterestSent(Boolean(activeConversation.outgoingInterest));
    setThreadInterestReceived(Boolean(activeConversation.incomingInterest));
  }, [activeConversation?.id, activeConversation?.outgoingInterest, activeConversation?.incomingInterest]);

  useEffect(() => {
    if (!activeConversation?.otherUser) return;
    const peerEnabled = activeConversation.otherUser.readReceiptsEnabled !== false;
    setPeerReadReceiptsEnabled(peerEnabled);
    peerReadReceiptsEnabledRef.current = peerEnabled;
  }, [activeConversation?.id, activeConversation?.otherUser?.readReceiptsEnabled]);

  async function refreshConversations() {
    try {
      const data = await getChatConversations();
      const items = data || [];
      setConversations(items);
      persistConversationCache(items);
      conversationsLoadedRef.current = true;
    } catch {
      // Keep the open thread usable if the sidebar refresh fails.
    }
  }

  async function loadConversations() {
    const cached = readConversationCache();
    const showListSpinner = cached.length === 0 && conversations.length === 0;
    try {
      if (showListSpinner) {
        setListLoading(true);
      }
      setError('');
      const data = await getChatConversations();
      const items = data || [];
      setConversations(items);
      persistConversationCache(items);
      conversationsLoadedRef.current = true;
      warmConversationCaches(items);

      if (!id) {
        if (showChatRef.current && activeConversationIdRef.current) {
          return;
        }
        if (!activeConversationIdRef.current) {
          setActiveConversationId(items[0]?.id || '');
        }
        setShowChat(false);
        return;
      }

      const hasConversation = items.some((item) => item.id === id)
        || items.some((item) => item.otherUser?.profileId === id);
      if (hasConversation) {
        const match = items.find((item) => item.id === id)
          || items.find((item) => item.otherUser?.profileId === id);
        setActiveConversationId(match.id);
        setShowChat(true);
        showChatRef.current = true;
        activeConversationIdRef.current = match.id;
        if (id && id !== match.id) {
          navigate(`/chat/${match.id}`, { replace: true });
        }
        return;
      }

      const ensured = await ensureConversationForProfile(id);
      setActiveConversationId(ensured.id);
      setShowChat(true);
      showChatRef.current = true;
      activeConversationIdRef.current = ensured.id;
      if (id !== ensured.id) {
        navigate(`/chat/${ensured.id}`, { replace: true });
      }

      if (!items.some((item) => item.id === ensured.id)) {
        const refreshed = await getChatConversations();
        const next = refreshed || [];
        setConversations(next);
        persistConversationCache(next);
      }
    } catch (err) {
      if (handleMatchingFieldsRequiredError(err, navigate)) {
        setError(getApiErrorMessage(err, 'Finish your profile essentials to use chat.'));
      } else {
        setError(getApiErrorMessage(err, 'Failed to load conversations'));
      }
    } finally {
      setListLoading(false);
    }
  }

  function warmConversationCaches(items) {
    items.slice(0, 12).forEach((item, index) => {
      if (!item?.id || messagesCacheRef.current[item.id]) {
        return;
      }
      window.setTimeout(() => {
        void prefetchMessages(item.id);
      }, index * 35);
    });
  }

  function mergeConversationMessages(serverItems, localItems = []) {
    const byId = new Map();
    for (const item of serverItems || []) {
      if (item?.id) byId.set(item.id, item);
    }
    // Server is source of truth. Only keep optimistic/temp local rows not echoed yet —
    // otherwise deleted-for-me messages resurrect from the session cache.
    for (const item of localItems || []) {
      if (!item?.id || byId.has(item.id)) continue;
      const id = String(item.id);
      if (id.startsWith('temp_') || id.startsWith('optimistic-') || item._optimistic) {
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime(),
    );
  }

  async function fetchMessages(conversationId, { force = false, before = null } = {}) {
    if (!conversationId) {
      return [];
    }
    if (!force && !before && messagesCacheRef.current[conversationId]) {
      return messagesCacheRef.current[conversationId];
    }
    const inflightKey = `${conversationId}:${before || 'latest'}`;
    if (messagesInflightRef.current[inflightKey]) {
      return messagesInflightRef.current[inflightKey];
    }

    const promise = getChatMessages(conversationId, { before: before || undefined, limit: 40 })
      .then((data) => {
        if (typeof data?.myReadReceiptsEnabled === 'boolean') {
          setMyReadReceiptsEnabled(data.myReadReceiptsEnabled);
          myReadReceiptsEnabledRef.current = data.myReadReceiptsEnabled;
        }
        if (typeof data?.peerReadReceiptsEnabled === 'boolean') {
          setPeerReadReceiptsEnabled(data.peerReadReceiptsEnabled);
          peerReadReceiptsEnabledRef.current = data.peerReadReceiptsEnabled;
        }
        const items = data.items || [];
        const prevMeta = messagePageMetaRef.current[conversationId] || {};
        messagePageMetaRef.current[conversationId] = {
          hasMore: Boolean(data.hasMore),
          nextCursor: data.nextCursor || null,
          // Keep oldest cursor across prepends when loading older pages.
          oldestCursor: data.nextCursor || prevMeta.oldestCursor || (items[0]?.sentAt ?? null),
        };
        setMessagePageMeta({ ...messagePageMetaRef.current });
        loadedConversationsRef.current.add(conversationId);
        setLoadedConversationIds((prev) => {
          if (prev.has(conversationId)) return prev;
          const next = new Set(prev);
          next.add(conversationId);
          return next;
        });
        let merged = items;
        setMessagesByConversation((prev) => {
          merged = mergeConversationMessages(items, prev[conversationId] || []);
          const updated = { ...prev, [conversationId]: merged };
          messagesCacheRef.current = updated;
          persistMessageCache(updated);
          return updated;
        });
        return merged;
      })
      .finally(() => {
        delete messagesInflightRef.current[inflightKey];
      });

    messagesInflightRef.current[inflightKey] = promise;
    return promise;
  }

  async function loadOlderMessages(conversationId) {
    if (!conversationId) return;
    const meta = messagePageMetaRef.current[conversationId];
    if (!meta?.hasMore || !meta?.nextCursor || olderLoadingRef.current) return;
    olderLoadingRef.current = true;
    setOlderLoading(true);
    try {
      await fetchMessages(conversationId, { force: true, before: meta.nextCursor });
    } catch {
      // keep UI quiet; user can retry
    } finally {
      olderLoadingRef.current = false;
      setOlderLoading(false);
    }
  }

  async function prefetchMessages(conversationId) {
    if (!conversationId || messagesCacheRef.current[conversationId]) {
      return;
    }
    try {
      await fetchMessages(conversationId);
    } catch {
      // Silent warm-up failure.
    }
  }

  async function loadMessages(conversationId) {
    try {
      // Always revalidate: session cache is for instant paint only. Skipping the
      // network left recipients stuck on stale threads (notif arrives, chat empty).
      await fetchMessages(conversationId, { force: true });
    } catch (err) {
      if (activeConversationIdRef.current === conversationId) {
        setError(getApiErrorMessage(err, 'Failed to load messages'));
      }
    }
  }

  async function onSend() {
    if (!activeConversation || sending || chatRestricted || chatBlocked || identitySendBlocked || !chatUnlocked) {
      if (identitySendBlocked) {
        toast.error(
          identityAccess?.identityReminder?.title
            || identityAccess?.contactMessage
            || 'Verify your identity to continue chatting',
          { position: 'top-center' },
        );
      } else if (!chatUnlocked && !chatRestricted && !chatBlocked) {
        toast.error(
          threadInterestReceived && !threadInterestSent
            ? 'Accept their interest to unlock chat'
            : 'Chat unlocks after mutual interest',
          { position: 'top-center' },
        );
      }
      return;
    }
    const text = messageText.trim();
    if (!text) return;

    try {
      setSending(true);
      const response = await sendChatMessage({
        toProfileId: activeConversation.otherUser.profileId,
        content: text,
        replyToMessageId: replyToMessage?.id,
      });
      if (response?.message) {
        patchMessages(activeConversationId, (prev) => {
          if (prev.some((item) => item.id === response.message.id)) return prev;
          return [...prev, response.message];
        });
        setConversations((prev) => prev.map((item) => (
          item.id === activeConversationId
            ? {
                ...item,
                lastMessage: {
                  id: response.message.id,
                  senderUserId: response.message.senderUserId,
                  preview:
                    String(response.message.content || '').trim()
                    || response.message.previewText
                    || text,
                  sentAt: response.message.sentAt,
                  deliveredAt: response.message.deliveredAt || null,
                  readAt: response.message.readAt || null,
                },
              }
            : item
        )));
      }
      setMessageText('');
      setReplyToMessage(null);
      await refreshConversations();
    } catch (err) {
      const apiMessage = getApiErrorMessage(err, 'Unable to send message');
      if (/mutual interest/i.test(apiMessage)) {
        setError(apiMessage);
        toast.error(apiMessage, { position: 'top-center' });
      } else {
        setError(apiMessage);
      }
    } finally {
      setSending(false);
    }
  }

  const handleAcceptThreadInterest = async () => {
    const profileId = activeConversation?.otherUser?.profileId;
    if (!profileId || acceptInterestLoading || threadInterestSent) return;
    try {
      setAcceptInterestLoading(true);
      await setProfileInteraction(profileId, 'INTEREST', true);
      setThreadInterestSent(true);
      setConversations((prev) => prev.map((item) => (
        item.id === activeConversationId
          ? {
              ...item,
              outgoingInterest: true,
              chatUnlocked: Boolean(item.incomingInterest),
            }
          : item
      )));
      toast.success('Interest accepted. You can message each other now.', { position: 'top-center' });
      await refreshConversations();
    } catch (err) {
      if (handleMatchingFieldsRequiredError(err, navigate)) return;
      const apiMessage = getApiErrorMessage(err, 'Unable to accept interest');
      setError(apiMessage);
      toast.error(apiMessage, { position: 'top-center' });
    } finally {
      setAcceptInterestLoading(false);
    }
  };

  const selectConversation = (conversationId) => {
    if (selectionMode) {
      setSelectedConversationIds((prev) => (
        prev.includes(conversationId)
          ? prev.filter((idValue) => idValue !== conversationId)
          : [...prev, conversationId]
      ));
      return;
    }
    // Paint the thread first (WhatsApp-style), then update the URL on the same mounted screen.
    setManualUnreadIds((prev) => prev.filter((idValue) => idValue !== conversationId));
    setActiveConversationId(conversationId);
    setShowChat(true);
    showChatRef.current = true;
    activeConversationIdRef.current = conversationId;
    setConversations((prev) => prev.map((item) => (
      item.id === conversationId ? { ...item, unreadCount: 0 } : item
    )));
    void prefetchMessages(conversationId);
    // Always replace. Pushing /chat/:id onto /chat leaves the Messages list under
    // every later tab replace (Candidate/Settings/…), so edge-swipe keeps
    // resurfacing Messages. In-app back still returns to the list via closeThread.
    if (id !== conversationId) {
      navigate(`/chat/${conversationId}`, { replace: true });
    }
  };

  const closeThread = () => {
    setShowChat(false);
    showChatRef.current = false;
    // Leave "viewing" so new messages increment unreadCount + show list badges.
    socketRef.current?.emit('chat:activate', { conversationId: null });
    if (!id) return;

    const goToList = () => {
      navigate('/chat', { replace: true, state: { __waniTab: true, __waniTabRoot: true } });
    };

    // If we pushed an Android back-guard entry, pop it first so `/chat/:id`
    // is not left under the Messages list in history.
    if (typeof window !== 'undefined' && window.history.state?.__waniThreadBack === id) {
      threadBackClosingRef.current = true;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        window.removeEventListener('popstate', onPop);
        window.clearTimeout(timer);
        goToList();
        queueMicrotask(() => {
          threadBackClosingRef.current = false;
        });
      };
      const onPop = () => {
        window.queueMicrotask(finish);
      };
      window.addEventListener('popstate', onPop);
      const timer = window.setTimeout(finish, 400);
      window.history.back();
      return;
    }

    goToList();
  };
  closeThreadRef.current = closeThread;

  // Android / TWA system Back: open chat threads use REPLACE URLs, so without a
  // history guard the Activity exits. Push a same-URL sentinel and map the first
  // Back to closeThread (Messages list) instead of leaving the app.
  useEffect(() => {
    if (!id || typeof window === 'undefined') return undefined;

    const alreadyGuarded = window.history.state?.__waniThreadBack === id;
    if (!alreadyGuarded) {
      const prevState = (
        window.history.state
        && typeof window.history.state === 'object'
      ) ? window.history.state : {};
      window.history.pushState(
        { ...prevState, __waniThreadBack: id },
        '',
        window.location.href,
      );
    }

    const onPopState = () => {
      if (threadBackClosingRef.current) return;
      // System Back consumed the guard (or navigated). Close to Messages list.
      closeThreadRef.current();
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [id]);

  const activeOtherUser = activeConversation?.otherUser;
  const activeName = activeOtherUser?.name || 'Candidate';
  const activePhoto = activeOtherUser?.photo || activeOtherUser?.photoUrl || null;
  const selectedConversationSet = new Set(selectedConversationIds);
  const protectedBubbleStyle = {
    WebkitTouchCallout: 'none',
    WebkitUserSelect: 'none',
    userSelect: 'none',
    touchAction: 'manipulation',
  };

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
    const threadReturn = activeConversationId
      ? `/chat/${activeConversationId}`
      : (id ? `/chat/${id}` : '/chat');
    navigate('/profile/view', {
      state: {
        profileId: activeOtherUser.profileId,
        returnTo: threadReturn,
        __waniDrill: true,
      },
    });
  };

  const closeSelectionMode = () => {
    setSelectionMode(false);
    setSelectedConversationIds([]);
  };

  const handleTogglePin = async (conversationId, pinned) => {
    await pinChatConversation(conversationId, pinned);
    setConversations((prev) => prev
      .map((item) => (item.id === conversationId ? { ...item, pinned } : item))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.lastMessage?.sentAt || 0).getTime() - new Date(a.lastMessage?.sentAt || 0).getTime();
      }));
  };

  const handleToggleMute = async (conversationId, muted, mutedUntil = null, successLabel = null) => {
    try {
      const result = await muteChatConversation(conversationId, muted, mutedUntil);
      const nextMuted = result?.muted ?? muted;
      const nextUntil = result?.mutedUntil ?? null;
      setConversations((prev) => prev.map((item) => (
        item.id === conversationId
          ? { ...item, muted: nextMuted, mutedUntil: nextUntil }
          : item
      )));
      toast.success(
        successLabel
          || (nextMuted ? 'Chat muted — you won’t get notifications' : 'Chat unmuted'),
        { position: 'top-center' },
      );
    } catch (err) {
      const apiMessage = getApiErrorMessage(err, 'Unable to update mute');
      setError(apiMessage);
      toast.error(apiMessage, { position: 'top-center' });
    }
  };

  const openMutePicker = (conversationId) => {
    if (!conversationId) return;
    setMutePickerConversationId(conversationId);
  };

  const applyMuteDuration = async (durationKey) => {
    const conversationId = mutePickerConversationId;
    if (!conversationId) return;
    setMutePickerConversationId(null);

    const now = Date.now();
    let mutedUntil = null;
    let successLabel = 'Chat muted until you unmute';
    if (durationKey === '24h') {
      mutedUntil = new Date(now + 24 * 60 * 60 * 1000).toISOString();
      successLabel = 'Muted for 24 hours';
    } else if (durationKey === '1w') {
      mutedUntil = new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
      successLabel = 'Muted for 1 week';
    }
    // durationKey === 'forever' → mutedUntil null → backend indefinite mute

    await handleToggleMute(conversationId, true, mutedUntil, successLabel);
  };

  const requestMuteOrUnmute = (conversation) => {
    if (!conversation?.id) return;
    if (conversation.muted) {
      void handleToggleMute(conversation.id, false, null, 'Chat unmuted');
      return;
    }
    openMutePicker(conversation.id);
  };

  const clearConversationLocalState = useCallback((conversationIds) => {
    const idSet = new Set((conversationIds || []).filter(Boolean));
    if (!idSet.size) return;

    setConversations((prev) => {
      const next = prev.filter((item) => !idSet.has(item.id));
      persistConversationCache(next);
      return next;
    });
    setArchivedIds((prev) => prev.filter((idValue) => !idSet.has(idValue)));
    setFavoriteIds((prev) => prev.filter((idValue) => !idSet.has(idValue)));
    setManualUnreadIds((prev) => prev.filter((idValue) => !idSet.has(idValue)));

    setMessagesByConversation((prev) => {
      const updated = { ...prev };
      for (const conversationId of idSet) {
        delete updated[conversationId];
        loadedConversationsRef.current.delete(conversationId);
      }
      messagesCacheRef.current = updated;
      persistMessageCache(updated);
      return updated;
    });
    setLoadedConversationIds((prev) => {
      const next = new Set(prev);
      for (const conversationId of idSet) next.delete(conversationId);
      return next;
    });

    if (idSet.has(activeConversationIdRef.current)) {
      setActiveConversationId('');
      setShowChat(false);
      showChatRef.current = false;
      activeConversationIdRef.current = '';
      if (id || isChatThreadRoute(location.pathname)) {
        navigate('/chat', { replace: true });
      }
    }
  }, [id, location.pathname, navigate]);

  const handleDeleteConversation = async (conversationId) => {
    if (!conversationId) return;
    await deleteChatConversation(conversationId);
    clearConversationLocalState([conversationId]);
  };

  const requestDeleteConversations = (conversationIds) => {
    const ids = (Array.isArray(conversationIds) ? conversationIds : [conversationIds])
      .filter(Boolean);
    if (!ids.length) return;
    setDeleteConfirmIds(ids);
  };

  const confirmDeleteConversations = async () => {
    const ids = (deleteConfirmIds || []).filter(Boolean);
    if (!ids.length) {
      setDeleteConfirmIds(null);
      return;
    }
    try {
      setChatActionLoading(true);
      await Promise.all(ids.map((conversationId) => deleteChatConversation(conversationId)));
      clearConversationLocalState(ids);
      closeSelectionMode();
      setListMenuOpen(false);
      setContextConversation(null);
      setDeleteConfirmIds(null);
      toast.success(ids.length === 1 ? 'Chat deleted' : `${ids.length} chats deleted`, {
        position: 'top-center',
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete chat'));
      toast.error(getApiErrorMessage(err, 'Unable to delete chat'), { position: 'top-center' });
    } finally {
      setChatActionLoading(false);
    }
  };

  const handleBulkAction = async (action) => {
    const ids = selectedConversationIds.filter(Boolean);
    if (!ids.length) return;
    if (action === 'delete') {
      requestDeleteConversations(ids);
      return;
    }
    try {
      setChatActionLoading(true);
      if (action === 'pin') {
        await Promise.all(ids.map((conversationId) => pinChatConversation(conversationId, true)));
        setConversations((prev) => prev
          .map((item) => (selectedConversationSet.has(item.id) ? { ...item, pinned: true } : item))
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return new Date(b.lastMessage?.sentAt || 0).getTime() - new Date(a.lastMessage?.sentAt || 0).getTime();
          }));
      } else if (action === 'unpin') {
        await Promise.all(ids.map((conversationId) => pinChatConversation(conversationId, false)));
        setConversations((prev) => prev
          .map((item) => (selectedConversationSet.has(item.id) ? { ...item, pinned: false } : item))
          .sort((a, b) => {
            if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
            return new Date(b.lastMessage?.sentAt || 0).getTime() - new Date(a.lastMessage?.sentAt || 0).getTime();
          }));
      }
      closeSelectionMode();
      setListMenuOpen(false);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update chats'));
    } finally {
      setChatActionLoading(false);
    }
  };

  const handleSelectionRead = async () => {
    const ids = selectedConversationIds.filter(Boolean);
    if (!ids.length) return;
    try {
      setChatActionLoading(true);
      await Promise.all(ids.map((conversationId) => markConversationRead(conversationId)));
      setConversations((prev) => prev.map((item) => (
        ids.includes(item.id)
          ? { ...item, unreadCount: 0 }
          : item
      )));
      setManualUnreadIds((prev) => prev.filter((idValue) => !ids.includes(idValue)));
      closeSelectionMode();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to mark chats as read'));
    } finally {
      setChatActionLoading(false);
    }
  };

  const toggleFavoriteConversation = (conversationId) => {
    setFavoriteIds((prev) => (
      prev.includes(conversationId)
        ? prev.filter((idValue) => idValue !== conversationId)
        : [...prev, conversationId]
    ));
  };

  const toggleArchivedConversation = (conversationId) => {
    setArchivedIds((prev) => (
      prev.includes(conversationId)
        ? prev.filter((idValue) => idValue !== conversationId)
        : [...prev, conversationId]
    ));
  };

  const markConversationUnreadLocal = (conversationId) => {
    setManualUnreadIds((prev) => (
      prev.includes(conversationId)
        ? prev
        : [...prev, conversationId]
    ));
  };

  const startConversationLongPress = (conversation) => {
    if (selectionMode) return;
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      setContextConversation(conversation);
    }, 420);
  };

  const cancelConversationLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startMessageLongPress = (message, event, options = {}) => {
    if (!message || message.deletedAt) return;
    if (event?.pointerType === 'mouse' && event.button != null && event.button !== 0) return;

    if (options.immediate) {
      cancelMessageLongPress();
      setActiveMessageAction(message);
      return;
    }

    messageLongPressMovedRef.current = false;
    messageLongPressOriginRef.current = {
      x: event?.clientX ?? 0,
      y: event?.clientY ?? 0,
    };
    if (messageLongPressTimerRef.current) {
      clearTimeout(messageLongPressTimerRef.current);
    }
    messageLongPressTimerRef.current = setTimeout(() => {
      messageLongPressTimerRef.current = null;
      if (messageLongPressMovedRef.current) return;
      setActiveMessageAction(message);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(12);
      }
    }, 420);
  };

  const handleMessagePointerMove = (event) => {
    const origin = messageLongPressOriginRef.current;
    if (!origin || messageLongPressMovedRef.current) return;
    const dx = Math.abs((event?.clientX ?? 0) - origin.x);
    const dy = Math.abs((event?.clientY ?? 0) - origin.y);
    if (dx > 12 || dy > 12) {
      messageLongPressMovedRef.current = true;
      cancelMessageLongPress();
    }
  };

  const cancelMessageLongPress = () => {
    if (messageLongPressTimerRef.current) {
      clearTimeout(messageLongPressTimerRef.current);
      messageLongPressTimerRef.current = null;
    }
    messageLongPressOriginRef.current = null;
  };

  const reactToMessage = async (messageId, emoji) => {
    try {
      const result = await toggleChatMessageReaction(messageId, emoji);
      if (Array.isArray(result?.reactions)) {
        patchMessages(activeConversationIdRef.current, (prev) => {
          const next = prev.map((item) => (
          item.id === messageId
            ? { ...item, reactions: result.reactions }
            : item
          ));
          return next;
        });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to update reaction right now.'), {
        position: 'top-center',
      });
    } finally {
      setActiveMessageAction(null);
    }
  };

  const handleReplyToMessage = () => {
    if (!activeMessageAction) return;
    setReplyToMessage(activeMessageAction);
    setActiveMessageAction(null);
    window.requestAnimationFrame(() => composerInputRef.current?.focus());
  };

  const jumpToRepliedMessage = (messageId) => {
    if (!messageId) return;
    const container = messagesScrollRef.current;
    const target = container?.querySelector?.(`[data-message-id="${messageId}"]`);
    if (!target) {
      toast.error('Original message is not available in this chat.', {
        position: 'top-center',
      });
      return;
    }

    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMessageId(messageId);
    if (highlightClearTimerRef.current) {
      window.clearTimeout(highlightClearTimerRef.current);
    }
    highlightClearTimerRef.current = window.setTimeout(() => {
      setHighlightedMessageId((current) => (current === messageId ? null : current));
      highlightClearTimerRef.current = null;
    }, 1600);
  };

  const handleChatLinkClick = useCallback((href, displayText) => {
    const url = String(href || '').trim();
    if (!url) return;
    setPendingExternalLink({
      href: url,
      label: String(displayText || url).trim() || url,
    });
  }, []);

  const closeExternalLinkWarning = useCallback(() => {
    setPendingExternalLink(null);
  }, []);

  const confirmExternalLinkOpen = useCallback(() => {
    const url = pendingExternalLink?.href;
    setPendingExternalLink(null);
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [pendingExternalLink]);

  useEffect(() => () => {
    if (highlightClearTimerRef.current) {
      window.clearTimeout(highlightClearTimerRef.current);
    }
  }, []);

  const handleCopyMessage = async () => {
    if (!activeMessageAction?.content) {
      setActiveMessageAction(null);
      return;
    }
    try {
      await navigator.clipboard.writeText(activeMessageAction.content);
      toast.success('Message copied.', { position: 'top-center' });
    } catch {
      toast.error('Unable to copy this message right now.', { position: 'top-center' });
    } finally {
      setActiveMessageAction(null);
    }
  };

  const handleDeleteMessageForMe = async () => {
    if (!activeMessageAction?.id) return;
    try {
      await deleteChatMessageForMe(activeMessageAction.id);
      patchMessages(activeConversationIdRef.current, (prev) => (
        prev.filter((item) => item.id !== activeMessageAction.id)
      ));
      await refreshConversations();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to delete this message.'), {
        position: 'top-center',
      });
    } finally {
      setActiveMessageAction(null);
    }
  };

  const handleDeleteMessageForEveryone = async () => {
    if (!activeMessageAction?.id) return;
    try {
      await deleteChatMessageForEveryone(activeMessageAction.id);
      patchMessages(activeConversationIdRef.current, (prev) => prev.map((item) => (
        item.id === activeMessageAction.id
          ? {
              ...item,
              content: '',
              deletedAt: new Date().toISOString(),
              previewText: 'This message was deleted',
              attachments: [],
            }
          : item
      )));
      await refreshConversations();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Unable to delete this message for everyone.'), {
        position: 'top-center',
      });
    } finally {
      setActiveMessageAction(null);
    }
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
      setError(getApiErrorMessage(err, 'Unable to block profile'));
      toast.error(getApiErrorMessage(err, 'Unable to update block status right now.'), {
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
      setError(getApiErrorMessage(err, 'Unable to report profile'));
      toast.error(getApiErrorMessage(err, 'Unable to submit report right now.'), { position: 'top-center' });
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
      setError(getApiErrorMessage(err, 'Unable to unhide profile'));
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
      navigate('/profile/view', {
        state: {
          profileId: activeOtherUser.profileId,
          returnTo: activeConversationId
            ? `/chat/${activeConversationId}`
            : (id ? `/chat/${id}` : '/chat'),
          __waniDrill: true,
        },
      });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to hide profile'));
    } finally {
      setChatActionLoading(false);
    }
  };

  const hasMessages = messages.length > 0;
  const threadFetched = loadedConversationIds.has(activeConversationId);
  const threadMessagesLoading = Boolean(activeConversationId) && !hasMessages && !threadFetched;
  const chatUnlocked = threadInterestSent && threadInterestReceived;
  const awaitingMutualInterest = Boolean(activeConversation) && !chatUnlocked && !chatBlocked && !chatRestricted;
  const canAcceptThreadInterest = awaitingMutualInterest && threadInterestReceived && !threadInterestSent;
  const chatUnavailable = chatRestricted || chatBlocked || identitySendBlocked || !chatUnlocked;
  const chatThreadRoute = Boolean(id) || isChatThreadRoute(location.pathname);
  const threadOpen = Boolean(showChat || chatThreadRoute);

  useEffect(() => {
    const profileId = activeConversation?.otherUser?.profileId;
    if (!profileId || hasMessages || !threadFetched || !chatUnlocked || chatUnavailable) {
      setIcebreakerSuggestions([]);
      setIcebreakersLoading(false);
      return undefined;
    }
    let cancelled = false;
    setIcebreakersLoading(true);
    generateIcebreakers(profileId)
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data?.suggestions)
          ? data.suggestions.map((s) => String(s || '').trim()).filter(Boolean)
          : [];
        setIcebreakerSuggestions(list.slice(0, 3));
      })
      .catch(() => {
        if (!cancelled) setIcebreakerSuggestions([]);
      })
      .finally(() => {
        if (!cancelled) setIcebreakersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    activeConversation?.otherUser?.profileId,
    hasMessages,
    threadFetched,
    chatUnlocked,
    chatUnavailable,
  ]);
  const mobileChatShell = isMobileShell;
  // Keep the thread panel fixed on mobile even when closed (off-screen) so open/close is only transform.
  const {
    frame: mobileViewportFrame,
    keyboardOpen,
    keyboardInset,
  } = useMobileChatViewport(mobileChatShell);

  const mobileThreadStyle = (() => {
    if (!mobileChatShell) return undefined;
    if (!mobileViewportFrame) {
      return {
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: 'auto',
        bottom: keyboardInset > 48 ? keyboardInset : 0,
        zIndex: 210,
      };
    }

    const layoutH = typeof window !== 'undefined' ? window.innerHeight : mobileViewportFrame.height;
    const vvBottomGap = Math.max(0, layoutH - mobileViewportFrame.top - mobileViewportFrame.height);
    // VV already shrunk for the keyboard → use frame height.
    // Overlay keyboard (no VV shrink) → subtract measured inset so composer sits above Gboard.
    const vvAccountsForKeyboard = keyboardInset > 48 && vvBottomGap >= keyboardInset - 40;
    const openHeight = vvAccountsForKeyboard
      ? mobileViewportFrame.height
      : Math.max(240, layoutH - mobileViewportFrame.top - Math.max(keyboardInset, 0));

    return {
      position: 'fixed',
      top: mobileViewportFrame.top,
      left: mobileViewportFrame.left,
      width: mobileViewportFrame.width,
      right: 'auto',
      zIndex: 210,
      // Keyboard open: never use bottom:0 — that is what buried the composer under Gboard
      // when Android WebView failed to shrink visualViewport.
      // Keyboard closed: stretch to physical bottom so cream covers the home-indicator band.
      ...(keyboardInset > 48
        ? {
            height: openHeight,
            maxHeight: openHeight,
            bottom: 'auto',
          }
        : {
            bottom: 0,
            height: 'auto',
            maxHeight: 'none',
          }),
    };
  })();

  const focusComposer = () => {
    scrollMessagesToEnd();
    const el = composerInputRef.current;
    if (!el) return;
    el.scrollIntoView({ block: 'end', behavior: 'instant' });
  };

  useEffect(() => {
    if (!keyboardOpen || !activeConversation) return undefined;
    const t1 = window.requestAnimationFrame(focusComposer);
    const t2 = window.setTimeout(focusComposer, 120);
    return () => {
      window.cancelAnimationFrame(t1);
      window.clearTimeout(t2);
    };
  }, [keyboardOpen, mobileViewportFrame?.height, activeConversation]);

  useLayoutEffect(() => {
    if (!threadOpen) {
      document.body.removeAttribute('data-chat-immersive');
      document.documentElement.removeAttribute('data-chat-immersive');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      return undefined;
    }
    document.body.setAttribute('data-chat-immersive', 'true');
    document.documentElement.setAttribute('data-chat-immersive', 'true');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.removeAttribute('data-chat-immersive');
      document.documentElement.removeAttribute('data-chat-immersive');
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    };
  }, [threadOpen]);

  if (user?.role && !canUseChat) {
    return (
      <div className={`flex h-screen flex-col items-center justify-center gap-3 ${pageBg} px-6 text-center`}>
        <div className="w-14 h-14 rounded-full flex items-center justify-center bg-[#6B142812] dark:bg-[#E8D5A325]">
          <MessageCircle className={`w-6 h-6 ${textBrand}`} />
        </div>
        <p className={`${textHeading} font-medium`}>Messages unavailable</p>
        <p className={`text-sm ${textBody}`}>Chat is available for candidate and family-manager accounts.</p>
      </div>
    );
  }

  return (
    <div className={`wani-app-shell flex ${pageBg} overflow-hidden sm:relative`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden">
        <header className={`hidden sm:flex ${headerSurface} border-b ${shellBorder} px-4 sm:px-6 py-3.5 shrink-0 items-center justify-between`}>
          <div className="min-w-0">
            <h1 className={`${textHeading} font-semibold text-xl leading-tight`}>Messages</h1>
          </div>

          <div className="flex items-center gap-3">
            <NavbarUtils />
            <div className={`flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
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
                          navigateDrillIn(navigate, '/settings', { fromPath: location.pathname });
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

        <div
          className="flex-1 flex min-h-0 h-full overflow-hidden relative"
          data-chat-shell
          data-thread-open={showChat ? 'true' : 'false'}
        >
          {/* List stays mounted under the thread overlay — never unmount on open. */}
          <div
            data-chat-list
            className={`
            ${listSurface} border-r ${shellBorder} flex flex-col flex-shrink-0
            w-full sm:w-72 md:w-80 lg:w-[340px]
          `}
            aria-hidden={threadOpen ? true : undefined}
          >
            <div className={`sticky top-0 z-20 ${headerSurface} border-b ${shellBorder}`}>
              <div className={`sm:hidden ${PAGE_HEADER_SHELL_CLASS}`}>
                <div className="flex items-center justify-between gap-3 pt-3 min-h-[40px]">
                  {selectionMode ? (
                    <>
                      <h1 className={`${textHeading} font-semibold text-[2.15rem] leading-none tracking-tight min-w-0 truncate`}>
                        {selectedConversationIds.length > 0 ? `${selectedConversationIds.length} selected` : 'Select chats'}
                      </h1>
                      <button
                        type="button"
                        onClick={closeSelectionMode}
                        className={`shrink-0 h-10 px-2 text-base font-semibold ${textBrand}`}
                      >
                        Done
                      </button>
                    </>
                  ) : (
                    <>
                      <h1 className={`${textHeading} font-semibold text-[2.15rem] leading-none tracking-tight min-w-0 pr-2`}>
                        Messages
                      </h1>
                      <div className={`${HEADER_ACTIONS_CLASS} relative`}>
                        <NotificationsPopup />
                        <div className="relative" ref={listMenuRef}>
                          <button
                            type="button"
                            onClick={() => setListMenuOpen((prev) => !prev)}
                            className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                              listMenuOpen
                                ? 'bg-black/[0.06] dark:bg-white/10 text-[#4A0D1C] dark:text-[#E8D5A3]'
                                : 'text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10'
                            }`}
                            aria-label="Chat list options"
                          >
                            <MoreVertical className="w-7 h-7" strokeWidth={1.7} />
                          </button>

                          <AnimatePresence>
                            {listMenuOpen && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                                transition={{ duration: 0.12 }}
                                className={`absolute right-0 top-full mt-2 w-60 ${surfaceCard} rounded-2xl shadow-[0px_12px_30px_rgba(0,0,0,0.14)] overflow-hidden z-30`}
                              >
                                <div className={`px-4 py-3 border-b ${shellBorder}`}>
                                  <p className={`text-sm font-semibold ${textHeading}`}>Chat actions</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setListFilter('archived');
                                    setListMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center gap-3 text-left px-4 py-4 text-[15px] font-medium ${textHeading} ${hoverRow}`}
                                >
                                  <Archive className={`w-5 h-5 ${textMuted}`} />
                                  Archived
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectionMode(true);
                                    setListMenuOpen(false);
                                  }}
                                  className={`w-full flex items-center gap-3 text-left px-4 py-4 text-[15px] font-medium ${textHeading} ${hoverRow}`}
                                >
                                  <CheckSquare className={`w-5 h-5 ${textMuted}`} />
                                  Select chats
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {error && !/verify|email|phone|identity|aadhaar|selfie|trusted member/i.test(error) ? (
                <div className="px-4 pb-3">
                  <div className="flex items-start gap-3 rounded-2xl border border-[#FCA5A5]/80 bg-[#FEF2F2] dark:bg-[#3A1520] dark:border-[#9F1239]/70 px-3.5 py-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] dark:bg-[#7F1D1D]/60">
                      <AlertTriangle className="h-4 w-4 text-[#B91C1C] dark:text-[#FCA5A5]" strokeWidth={2.25} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#991B1B] dark:text-[#FECACA] leading-snug">
                        {error}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setError('')}
                      className="shrink-0 rounded-full p-1 text-[#B91C1C]/70 dark:text-[#FCA5A5]/80 hover:bg-black/5 dark:hover:bg-white/10"
                      aria-label="Dismiss"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="px-4 pb-4 sm:p-4">
              <div className="relative">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${textMuted}`} />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchConvo}
                  onChange={(e) => setSearchConvo(e.target.value)}
                  className={`w-full min-h-[46px] pl-10 pr-4 py-2.5 ${innerWell} border ${shellBorder} rounded-2xl text-[15px] ${textHeading} placeholder-[#9CA3AF] dark:placeholder-muted-foreground focus:outline-none focus:border-[#6B1428] focus:ring-1 focus:ring-[#6B1428]/30 transition-colors`}
                />
              </div>
              <div className="mt-3 flex items-center gap-2 sm:hidden">
                <button
                  type="button"
                  onClick={() => setListFilter('all')}
                  className={`min-h-[34px] px-4 rounded-full inline-flex items-center justify-center text-sm font-semibold ${
                    listFilter === 'all'
                      ? 'text-white'
                      : `${textHeading} border ${shellBorder} ${innerWell}`
                  }`}
                  style={listFilter === 'all' ? { background: PRIMARY_BTN_GRADIENT } : undefined}
                >
                  All
                </button>
                {unreadConversations > 0 ? (
                  <button
                    type="button"
                    onClick={() => setListFilter('unread')}
                    className={`min-h-[34px] px-4 rounded-full inline-flex items-center justify-center text-sm font-medium border ${shellBorder} ${
                      listFilter === 'unread' ? `${textHeading} bg-[#F9EFE9] dark:bg-card` : `${innerWell} ${textHeading}`
                    }`}
                  >
                    Unread {unreadConversations}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setListFilter('favorites')}
                  className={`min-h-[34px] px-4 rounded-full inline-flex items-center justify-center text-sm font-medium border ${shellBorder} ${
                    listFilter === 'favorites' ? `${textHeading} bg-[#F9EFE9] dark:bg-card` : `${innerWell} ${textHeading}`
                  }`}
                >
                  Favourites
                </button>
              </div>
            </div>
            </div>

            <div className={`flex-1 overflow-y-auto overflow-x-hidden overscroll-y-none ${
              mobileChatShell && !threadOpen ? 'pb-2' : ''
            }`}>
              {listLoading ? (
                <ConversationsListSkeleton />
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
                  {!searchConvo.trim() && trustNudge ? (
                    <ChatTrustNudge
                      variant="center"
                      tone={trustNudge.tone}
                      title={trustNudge.title}
                      body={trustNudge.body}
                      ctaLabel={trustNudge.ctaLabel}
                      benefits={trustNudge.benefits}
                      privacyNote={trustNudge.privacyNote}
                      onCta={() => navigate(trustNudge.route)}
                      onDismiss={trustNudge.dismissible ? () => {
                        const next = { ...dismissedNudges, [trustNudge.key]: true };
                        setDismissedNudges(next);
                        writeDismissedNudges(user?.id, next);
                      } : undefined}
                    />
                  ) : null}
                </div>
              ) : (
                <>
                  {trustNudge ? (
                    <div className="px-4 pt-2">
                      <ChatTrustNudge
                        variant="list"
                        tone={trustNudge.tone}
                        title={trustNudge.title}
                        body={trustNudge.body}
                        ctaLabel={trustNudge.ctaLabel}
                        benefits={trustNudge.benefits}
                        privacyNote={trustNudge.privacyNote}
                        onCta={() => navigate(trustNudge.route)}
                        onDismiss={trustNudge.dismissible ? () => {
                          const next = { ...dismissedNudges, [trustNudge.key]: true };
                          setDismissedNudges(next);
                          writeDismissedNudges(user?.id, next);
                        } : undefined}
                      />
                    </div>
                  ) : null}
                {filteredConversations.map((conversation) => {
                  const isActive = activeConversationId === conversation.id;
                  const hasUnread = (conversation.effectiveUnreadCount || 0) > 0;
                  return (
                    <button
                      key={conversation.id}
                      type="button"
                      onClick={() => selectConversation(conversation.id)}
                      onPointerDown={() => {
                        void prefetchMessages(conversation.id);
                        startConversationLongPress(conversation);
                      }}
                      onPointerUp={cancelConversationLongPress}
                      onPointerLeave={cancelConversationLongPress}
                      onPointerCancel={cancelConversationLongPress}
                      className={`w-full flex items-center gap-3.5 px-4 py-3 text-left transition-colors ${
                        isActive
                          ? 'bg-[#F9EFE9] dark:bg-white/[0.06] sm:border-l-[3px] sm:border-l-[#6B1428] sm:dark:border-l-[#C4A052]'
                          : `${hoverRow} sm:border-l-[3px] sm:border-l-transparent`
                      }`}
                    >
                      {selectionMode ? (
                        <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          selectedConversationSet.has(conversation.id)
                            ? 'border-[#6B1428] bg-[#6B1428] text-white dark:border-[#C4A052] dark:bg-[#C4A052] dark:text-background'
                            : `border-[#D6C8B9] dark:border-border ${innerWell} ${textMuted}`
                        }`}>
                          {selectedConversationSet.has(conversation.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                        </span>
                      ) : null}
                      <div className="relative flex-shrink-0">
                        {renderAvatar(
                          conversation.otherUser?.photo || conversation.otherUser?.photoUrl || null,
                          conversation.otherUser?.name || 'Candidate',
                          'w-[52px] h-[52px] rounded-full object-cover',
                        )}
                        {conversation.otherUser?.showLastSeen && conversation.otherUser?.online && (
                          <span className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-[#22C55E] rounded-full border-2 border-[#FBF7F2] dark:border-background" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 py-0.5 border-b border-[#E8DDD4]/55 dark:border-white/[0.06]">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <div className="min-w-0 flex items-center gap-1.5">
                            {conversation.favorite ? <Star className="w-3.5 h-3.5 flex-shrink-0 text-[#F59E0B] fill-[#FCD34D]" /> : null}
                            {conversation.muted ? <BellOff className={`w-3.5 h-3.5 flex-shrink-0 ${textMuted}`} /> : null}
                            <p className={`text-[16px] truncate ${hasUnread ? `font-semibold ${textHeading}` : `font-medium ${textHeading}`}`}>
                              {conversation.otherUser?.name || 'Candidate'}
                            </p>
                            {conversation.otherUser?.verified ? (
                              <span className="shrink-0 inline-flex" aria-label="Verified">
                                <BadgeCheck
                                  className="w-[1.05em] h-[1.05em] text-white fill-[#22C55E]"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              </span>
                            ) : null}
                          </div>
                          <span className={`text-[12px] flex-shrink-0 ${hasUnread ? textBrand : textMuted}`}>
                            {formatConversationListTime(conversation.lastMessage?.sentAt, t)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pb-3">
                          <p className={`text-[14px] truncate ${hasUnread ? `${textHeading} font-medium` : textMuted}`}>
                            {formatConversationListPreview(
                              conversation,
                              user?.id,
                              messagesByConversation[conversation.id],
                            )}
                          </p>
                          <div className="ml-1 flex-shrink-0 min-w-[22px] flex flex-col items-end justify-center gap-1">
                            {hasUnread ? (
                              <span
                                className="min-w-[22px] h-[22px] px-1.5 text-white text-[11px] font-bold leading-none rounded-full flex items-center justify-center shadow-sm"
                                style={{ background: BRAND_MAROON }}
                                aria-label={`${conversation.effectiveUnreadCount} unread`}
                              >
                                {conversation.effectiveUnreadCount > 99
                                  ? '99+'
                                  : conversation.effectiveUnreadCount}
                              </span>
                            ) : null}
                            {conversation.pinned ? <Pin className={`w-3.5 h-3.5 ${textMuted}`} /> : null}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
                </>
              )}
            </div>
          </div>

          <div
            data-chat-thread
            data-open={showChat ? 'true' : 'false'}
            className={`
            flex flex-col min-w-0 min-h-0 h-full overflow-hidden ${mobileChatBg}
            max-sm:fixed max-sm:inset-0 max-sm:z-[210] max-sm:flex max-sm:flex-col max-sm:w-full
            ${showChat ? '' : 'max-sm:pointer-events-none'}
            sm:relative sm:flex sm:flex-1 sm:h-auto sm:translate-x-0
          `}
            style={mobileThreadStyle}
            aria-hidden={mobileChatShell && !showChat ? true : undefined}
          >
            {!activeConversation ? (
              threadOpen && (listLoading || chatThreadRoute) ? (
                <ChatThreadSkeleton />
              ) : (
              <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
                <div className="w-16 h-16 rounded-full mb-4 flex items-center justify-center bg-[#6B142812] dark:bg-[#E8D5A325]">
                  <MessageCircle className={`w-7 h-7 ${textBrand}`} />
                </div>
                <p className={`${textHeading} font-semibold text-base mb-1`}>Your messages</p>
                <p className={`text-sm ${textBody} max-w-xs leading-relaxed`}>
                  Select a conversation to start chatting.
                </p>
              </div>
              )
            ) : (
              <>
                <header
                  data-chat-header
                  className={`shrink-0 z-30 ${headerSurface} border-b ${shellBorder}`}
                >
                  <div
                    data-chat-header-inner
                    className="px-3 sm:px-5 pb-2.5 sm:pb-3 flex items-center justify-between"
                  >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={closeThread}
                      className="sm:hidden shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] -ml-1.5 text-foreground active:opacity-70"
                      aria-label="Back to conversations"
                    >
                      <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
                    </button>

                    <button type="button" onClick={openActiveProfile} className="relative flex-shrink-0">
                      {renderAvatar(activePhoto, activeName, 'w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover ring-2 ring-[#E8D5A3]/60 dark:ring-[#C4A052]/35')}
                      {activeOtherUser?.showLastSeen && activeOtherUser?.online && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-[#22C55E] rounded-full border-2 border-white dark:border-card" />
                      )}
                    </button>

                    <button type="button" onClick={openActiveProfile} className="text-left min-w-0">
                      <p className={`font-semibold ${textHeading} text-[15px] sm:text-sm truncate hover:text-[#6B1428] dark:hover:text-[#E8D5A3] transition-colors inline-flex items-center gap-1.5 max-w-full`}>
                        <span className="truncate min-w-0">{activeName}</span>
                        {activeOtherUser?.verified ? (
                          <span className="shrink-0 inline-flex" aria-label="Verified">
                            <BadgeCheck
                              className="w-[1.05em] h-[1.05em] text-white fill-[#22C55E]"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          </span>
                        ) : null}
                      </p>
                      {(() => {
                        const activityLabel = conversationActivityLabel(activeOtherUser);
                        if (!activityLabel) return null;
                        return (
                          <p className={`text-[11px] sm:text-xs ${activeOtherUser?.online ? 'text-[#22C55E]' : textBody}`}>
                            {activityLabel}
                          </p>
                        );
                      })()}
                      {activeConversation?.muted ? (
                        <p className={`text-[11px] ${textMuted}`}>
                          {(() => {
                            const until = activeConversation?.mutedUntil
                              ? new Date(activeConversation.mutedUntil)
                              : null;
                            if (!until || Number.isNaN(until.getTime()) || until.getFullYear() >= 9999) {
                              return 'Muted until you unmute';
                            }
                            return `Muted until ${until.toLocaleString([], {
                              month: 'short',
                              day: 'numeric',
                              hour: 'numeric',
                              minute: '2-digit',
                            })}`;
                          })()}
                        </p>
                      ) : null}
                    </button>
                  </div>

                  <div className="relative flex items-center" ref={chatMenuRef}>
                    <button
                      type="button"
                      onClick={() => setChatMenuOpen((prev) => !prev)}
                      className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-colors ${
                        chatMenuOpen
                          ? 'bg-black/[0.06] dark:bg-white/10 text-[#4A0D1C] dark:text-[#E8D5A3]'
                          : 'text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10'
                      }`}
                      aria-label="Chat options"
                      aria-expanded={chatMenuOpen}
                    >
                      <MoreVertical className="w-7 h-7" strokeWidth={1.7} />
                    </button>

                    <AnimatePresence>
                      {chatMenuOpen && (
                        <>
                          <button
                            type="button"
                            className="fixed inset-0 z-40"
                            aria-label="Close menu"
                            onClick={() => setChatMenuOpen(false)}
                          />
                          <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: -4 }}
                            transition={{ duration: 0.12 }}
                            className={`absolute right-0 top-11 z-50 w-56 rounded-2xl border ${shellBorder} bg-card shadow-[0px_12px_30px_rgba(0,0,0,0.14)] overflow-hidden py-1`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setChatMenuOpen(false);
                                requestMuteOrUnmute(activeConversation);
                              }}
                              disabled={chatActionLoading || !activeConversationId}
                              className={`w-full flex items-center gap-2.5 px-3.5 py-3.5 text-left text-[15px] font-medium ${textHeading} ${hoverRow} disabled:opacity-60`}
                            >
                              {activeConversation?.muted ? (
                                <Bell className={`w-4 h-4 ${textMuted}`} />
                              ) : (
                                <BellOff className={`w-4 h-4 ${textMuted}`} />
                              )}
                              {activeConversation?.muted ? 'Unmute notifications' : 'Mute notifications'}
                            </button>
                            <button
                              type="button"
                              onClick={requestChatBlockToggle}
                              disabled={chatActionLoading}
                              className={`w-full flex items-center gap-2.5 px-3.5 py-3.5 text-left text-[15px] font-medium ${textHeading} ${hoverRow} disabled:opacity-60`}
                            >
                              <ShieldOff className={`w-4 h-4 ${textMuted}`} />
                              {chatBlocked ? 'Unblock profile' : 'Block profile'}
                            </button>
                            <button
                              type="button"
                              onClick={requestChatHideProfile}
                              disabled={chatActionLoading}
                              className={`w-full flex items-center gap-2.5 px-3.5 py-3.5 text-left text-[15px] font-medium ${textHeading} ${hoverRow} disabled:opacity-60`}
                            >
                              <EyeOff className={`w-4 h-4 ${textMuted}`} />
                              {chatRestricted ? 'Unhide profile' : 'Hide profile'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setChatMenuOpen(false);
                                setReportOpen(true);
                              }}
                              disabled={chatActionLoading}
                              className="w-full flex items-center gap-2.5 px-3.5 py-3.5 text-left text-[15px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#2a1d26] disabled:opacity-60"
                            >
                              <Flag className="w-4 h-4" />
                              Report profile
                            </button>
                          </motion.div>
                        </>
                      )}
                    </AnimatePresence>
                  </div>
                  </div>
                </header>

                {chatBlocked && (
                  <div className="mx-3 sm:mx-5 mt-3 shrink-0 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3 py-2.5 text-xs sm:text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                    This profile is blocked. Chat is disabled until you unblock.
                  </div>
                )}

                {!chatBlocked && chatRestricted && (
                  <div className="mx-3 sm:mx-5 mt-3 shrink-0 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3 py-2.5 text-xs sm:text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                    This profile is hidden. Chat is disabled for this profile.
                  </div>
                )}

                {awaitingMutualInterest && (
                  <div className={`mx-3 sm:mx-5 mt-3 shrink-0 rounded-xl border border-[#E8D5A3]/80 dark:border-[#C4A052]/35 bg-[#FDF8F3] dark:bg-muted px-3 py-3`}>
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-[#F9EFE9] dark:bg-white/[0.06]">
                        <Handshake className={`w-4 h-4 ${textBrand}`} strokeWidth={2.25} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-medium ${textHeading}`}>
                          {canAcceptThreadInterest
                            ? 'Interest received'
                            : threadInterestSent
                              ? 'Waiting for mutual interest'
                              : 'Chat locked'}
                        </p>
                        <p className={`text-xs sm:text-[13px] mt-0.5 leading-relaxed ${textBody}`}>
                          {canAcceptThreadInterest
                            ? 'They messaged you with interest. Accept to unlock full chat.'
                            : threadInterestSent
                              ? 'Your first message and interest were sent. Further messages unlock when they accept.'
                              : 'Chat unlocks after both of you share interest.'}
                        </p>
                        {canAcceptThreadInterest ? (
                          <button
                            type="button"
                            onClick={() => void handleAcceptThreadInterest()}
                            disabled={acceptInterestLoading}
                            className="mt-2.5 inline-flex items-center justify-center min-h-[36px] px-3.5 rounded-full text-white text-xs sm:text-sm font-semibold disabled:opacity-60"
                            style={{ background: PRIMARY_BTN_GRADIENT }}
                          >
                            {acceptInterestLoading ? 'Accepting…' : 'Accept interest'}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                )}

                <div
                  ref={messagesScrollRef}
                  className="flex-1 min-h-0 overflow-y-auto overscroll-y-none px-3 sm:px-5 py-3 sm:py-5"
                >
                  {!hasMessages && threadFetched ? (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center h-full">
                      <div className="w-12 h-12 rounded-full mb-3 flex items-center justify-center bg-card border border-[#E8D5A340] shadow-sm">
                        <MessageCircle className={`w-5 h-5 ${textBrand}`} />
                      </div>
                      <p className={`${textHeading} font-medium text-sm mb-1`}>{t('chat.icebreakers.sayHello')}</p>
                      <p className={`text-xs sm:text-sm ${textBody} max-w-[240px] leading-relaxed`}>
                        {t('chat.icebreakers.emptyHint')}
                      </p>
                      {chatUnlocked && !chatUnavailable ? (
                        <div className="mt-5 w-full max-w-sm text-left">
                          <AiSuggestionChips
                            label={t('chat.icebreakers.suggestionsLabel')}
                            suggestions={icebreakerSuggestions}
                            loading={icebreakersLoading}
                            disabled={sending}
                            onSelect={(value) => {
                              setMessageText(String(value || ''));
                              requestAnimationFrame(() => composerInputRef.current?.focus?.());
                            }}
                          />
                        </div>
                      ) : null}
                    </div>
                  ) : threadMessagesLoading ? (
                    <ChatThreadMessagesSkeleton />
                  ) : hasMessages ? (
                    <div className="flex flex-col justify-end gap-3 min-h-full">
                      {activeConversationId
                        && messagePageMeta[activeConversationId]?.hasMore ? (
                        <div className="flex justify-center py-1">
                          <button
                            type="button"
                            disabled={olderLoading}
                            onClick={() => void loadOlderMessages(activeConversationId)}
                            className={`text-xs font-medium px-3 py-1.5 rounded-full border border-[#E8D5A360] ${textBrand} bg-card/80 disabled:opacity-60`}
                          >
                            {olderLoading ? 'Loading…' : 'Load earlier messages'}
                          </button>
                        </div>
                      ) : null}
                      {messages.map((item, index) => {
                        const mine = item.senderUserId === user?.id;
                        const dayLabel = formatChatDayLabel(item.sentAt, t);
                        const prevDayLabel = index > 0
                          ? formatChatDayLabel(messages[index - 1]?.sentAt, t)
                          : null;
                        const showDaySeparator = Boolean(dayLabel) && dayLabel !== prevDayLabel;

                        return (
                          <Fragment key={item.id}>
                            {showDaySeparator ? (
                              <div className="flex items-center gap-3 my-1">
                                <div className="flex-1 h-px bg-[#E8D5A350] dark:bg-elevated" />
                                <span className={`text-[11px] font-medium ${textBody} px-2.5 py-0.5 rounded-full ${softWell} whitespace-nowrap`}>
                                  {dayLabel}
                                </span>
                                <div className="flex-1 h-px bg-[#E8D5A350] dark:bg-elevated" />
                              </div>
                            ) : null}
                            <div
                              data-message-id={item.id}
                              className={`flex items-end gap-2 min-w-0 max-w-full rounded-2xl transition-[box-shadow,background-color] duration-300 ${
                                mine ? 'justify-end' : 'justify-start'
                              } ${
                                highlightedMessageId === item.id
                                  ? 'bg-[#E8D5A3]/35 dark:bg-[#C4A052]/20 ring-2 ring-[#E8D5A3]/70 dark:ring-[#C4A052]/50'
                                  : ''
                              }`}
                            >
                              {!mine && (
                                renderAvatar(activePhoto, activeName, 'w-7 h-7 shrink-0 rounded-full object-cover mb-1 ring-1 ring-[#E8D5A3]/40')
                              )}
                              <MessageBubble
                                item={item}
                                mine={mine}
                                myReadReceiptsEnabled={myReadReceiptsEnabled}
                                peerReadReceiptsEnabled={peerReadReceiptsEnabled}
                                formatTime={formatTime}
                                textHeading={textHeading}
                                textBrand={textBrand}
                                protectedBubbleStyle={protectedBubbleStyle}
                                primaryGradient={PRIMARY_BTN_GRADIENT}
                                onOpenAttachment={(attachment) => {
                                  void openChatAttachment(attachment).catch(() => {
                                    toast.error('Could not download attachment');
                                  });
                                }}
                                onPointerDown={startMessageLongPress}
                                onPointerMove={handleMessagePointerMove}
                                onPointerUp={cancelMessageLongPress}
                                onPointerCancel={cancelMessageLongPress}
                                onToggleReaction={reactToMessage}
                                onJumpToReply={jumpToRepliedMessage}
                                onLinkClick={handleChatLinkClick}
                              />
                            </div>
                          </Fragment>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  ) : null}
                  {!hasMessages ? <div ref={messagesEndRef} /> : null}
                </div>

                <MessageComposer
                  value={messageText}
                  onChange={setMessageText}
                  onSend={() => void onSend()}
                  inputRef={composerInputRef}
                  onFocus={focusComposer}
                  disabled={chatUnavailable}
                  sending={sending}
                  placeholder={
                    chatBlocked
                      ? 'Chat unavailable'
                      : chatRestricted
                        ? 'Chat unavailable'
                        : identitySendBlocked
                          ? (identityAccess?.contactMessage
                            || 'Verify identity to send messages')
                          : !chatUnlocked
                            ? (canAcceptThreadInterest
                              ? 'Accept interest to reply'
                              : threadInterestSent
                                ? 'Waiting for them to accept'
                                : 'Mutual interest required')
                            : 'Type a message...'
                  }
                  textHeading={textHeading}
                  replyTo={replyToMessage}
                  onClearReply={() => setReplyToMessage(null)}
                />
              </>
            )}
          </div>
        </div>

        {!selectionMode && !threadOpen ? <AppNavbar /> : null}
      </div>

      {selectionMode && (
        <div className={`sm:hidden fixed inset-x-0 z-40 bg-[#F7F3EE]/98 dark:bg-background/98 backdrop-blur border-t ${shellBorder} px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2`} style={{ bottom: 0 }}>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                selectedConversationIds.forEach((conversationId) => toggleArchivedConversation(conversationId));
                closeSelectionMode();
              }}
              disabled={!selectedConversationIds.length}
              className={`min-h-[52px] rounded-2xl text-sm font-medium ${innerWell} ${textHeading} disabled:opacity-40`}
            >
              Archive
            </button>
            <button
              type="button"
              onClick={() => void handleSelectionRead()}
              disabled={!selectedConversationIds.length || chatActionLoading}
              className={`min-h-[52px] rounded-2xl text-sm font-medium ${innerWell} ${textHeading} disabled:opacity-40`}
            >
              Read
            </button>
            <button
              type="button"
              onClick={() => void handleBulkAction('delete')}
              disabled={!selectedConversationIds.length || chatActionLoading}
              className="min-h-[52px] rounded-2xl text-sm font-medium bg-[#FEF2F2] text-[#DC2626] disabled:opacity-40"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <MessageActionSheet
        open={Boolean(activeMessageAction)}
        onClose={() => setActiveMessageAction(null)}
        onReact={(emoji) => activeMessageAction && void reactToMessage(activeMessageAction.id, emoji)}
        onReply={handleReplyToMessage}
        onCopy={() => void handleCopyMessage()}
        onDeleteForMe={() => void handleDeleteMessageForMe()}
        onDeleteForEveryone={() => void handleDeleteMessageForEveryone()}
        canDeleteForEveryone={
          Boolean(
            activeMessageAction
            && activeMessageAction.senderUserId === user?.id
            && !activeMessageAction.deletedAt
            && Date.now() - new Date(activeMessageAction.sentAt).getTime() <= DELETE_FOR_EVERYONE_WINDOW_MS,
          )
        }
        reactions={QUICK_REACTIONS}
      />

      <AnimatePresence>
        {contextConversation && (
          <div className={`fixed inset-0 ${CHAT_OVERLAY_Z} bg-black/35 flex items-end sm:items-center justify-center`} onClick={() => setContextConversation(null)}>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.16 }}
              className={`${surfaceCard} w-full max-w-md rounded-t-[28px] sm:rounded-3xl p-4 sm:p-5`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="w-12 h-1.5 rounded-full bg-[#E8DDD4] dark:bg-elevated mx-auto mb-4 sm:hidden" />
              <div className="flex items-center gap-3 mb-4">
                {renderAvatar(
                  contextConversation.otherUser?.photo || contextConversation.otherUser?.photoUrl || null,
                  contextConversation.otherUser?.name || 'Candidate',
                  'w-12 h-12 rounded-full object-cover ring-2 ring-[#E8D5A3]/50 dark:ring-[#C4A052]/30',
                )}
                <div className="min-w-0">
                  <p className={`text-base font-semibold ${textHeading} truncate inline-flex items-center gap-1.5 max-w-full`}>
                    <span className="truncate min-w-0">
                      {contextConversation.otherUser?.name || 'Candidate'}
                    </span>
                    {contextConversation.otherUser?.verified ? (
                      <span className="shrink-0 inline-flex" aria-label="Verified">
                        <BadgeCheck
                          className="w-[1.05em] h-[1.05em] text-white fill-[#22C55E]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </span>
                    ) : null}
                  </p>
                  <p className={`text-xs ${textBody}`}>Choose an action</p>
                </div>
              </div>
              <div className="space-y-2">
                {[
                  {
                    icon: contextConversation.pinned ? Pin : Pin,
                    label: contextConversation.pinned ? 'Unpin chat' : 'Pin chat',
                    onClick: async () => { await handleTogglePin(contextConversation.id, !contextConversation.pinned); setContextConversation(null); },
                  },
                  {
                    icon: contextConversation.muted ? Bell : BellOff,
                    label: contextConversation.muted ? 'Unmute notifications' : 'Mute notifications',
                    onClick: () => {
                      const target = contextConversation;
                      setContextConversation(null);
                      requestMuteOrUnmute(target);
                    },
                  },
                  {
                    icon: contextConversation.favorite ? Star : Star,
                    label: contextConversation.favorite ? 'Remove from favourites' : 'Add to favourites',
                    onClick: () => { toggleFavoriteConversation(contextConversation.id); setContextConversation(null); },
                  },
                  {
                    icon: Archive,
                    label: contextConversation.archived ? 'Move to chats' : 'Archive chat',
                    onClick: () => { toggleArchivedConversation(contextConversation.id); setContextConversation(null); },
                  },
                  {
                    icon: Mail,
                    label: 'Mark as unread',
                    onClick: () => { markConversationUnreadLocal(contextConversation.id); setContextConversation(null); },
                  },
                  {
                    icon: CheckSquare,
                    label: 'Select chats',
                    onClick: () => {
                      setSelectionMode(true);
                      setSelectedConversationIds([contextConversation.id]);
                      setContextConversation(null);
                    },
                  },
                  {
                    icon: Trash2,
                    label: 'Delete chat',
                    danger: true,
                    onClick: () => {
                      const targetId = contextConversation.id;
                      setContextConversation(null);
                      requestDeleteConversations([targetId]);
                    },
                  },
                ].map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={() => void action.onClick()}
                      className={`w-full min-h-[54px] rounded-2xl border ${shellBorder} ${hoverRow} px-4 flex items-center gap-3 text-left transition-colors ${
                        action.danger ? 'border-[#FECACA] dark:border-[#7f1d1d]' : ''
                      }`}
                    >
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        action.danger
                          ? 'bg-[#FEF2F2] dark:bg-[#2a1d26] text-[#B91C1C] dark:text-[#FCA5A5]'
                          : `${innerWell} ${textBrand}`
                      }`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className={`text-sm font-medium ${
                        action.danger ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : textHeading
                      }`}
                      >
                        {action.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mutePickerConversationId && (
          <div
            className={`fixed inset-0 ${CHAT_OVERLAY_Z} bg-black/35 flex items-end sm:items-center justify-center`}
            onClick={() => setMutePickerConversationId(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.16 }}
              className={`${surfaceCard} w-full max-w-md rounded-t-[28px] sm:rounded-3xl p-4 sm:p-5`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="w-12 h-1.5 rounded-full bg-[#E8DDD4] dark:bg-elevated mx-auto mb-4 sm:hidden" />
              <div className="flex items-center gap-3 mb-1">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${innerWell} ${textBrand}`}>
                  <BellOff className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className={`text-base font-semibold ${textHeading}`}>Mute notifications</p>
                  <p className={`text-xs ${textBody}`}>How long should this chat stay quiet?</p>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {[
                  { key: '24h', label: '24 hours', hint: 'Notifications pause until tomorrow' },
                  { key: '1w', label: '1 week', hint: 'Quiet for the next 7 days' },
                  { key: 'forever', label: 'Until I unmute', hint: 'Stay muted until you turn notifications back on' },
                ].map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => void applyMuteDuration(option.key)}
                    className={`w-full min-h-[54px] rounded-2xl border ${shellBorder} ${hoverRow} px-4 py-3 text-left transition-colors`}
                  >
                    <span className={`block text-sm font-medium ${textHeading}`}>{option.label}</span>
                    <span className={`block text-xs mt-0.5 ${textBody}`}>{option.hint}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setMutePickerConversationId(null)}
                  className={`w-full min-h-[48px] rounded-2xl text-sm font-semibold ${textMuted} ${hoverRow}`}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {blockConfirmOpen && (
          <div className={`fixed inset-0 ${CHAT_OVERLAY_Z} flex items-center justify-center bg-black/40 px-4`}>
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
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}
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
          <div className={`fixed inset-0 ${CHAT_OVERLAY_Z} flex items-center justify-center bg-black/40 px-4`}>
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
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}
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
          <div className={`fixed inset-0 ${CHAT_OVERLAY_Z} flex items-center justify-center bg-black/40 px-4`}>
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
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}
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
        {deleteConfirmIds?.length ? (
          <div
            className={`fixed inset-0 ${CHAT_OVERLAY_Z} flex items-center justify-center bg-black/40 px-4`}
            onClick={() => !chatActionLoading && setDeleteConfirmIds(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-[#FEF2F2] dark:bg-[#2a1d26]">
                    <Trash2 className="w-5 h-5 text-[#B91C1C] dark:text-[#FCA5A5]" />
                  </span>
                  <h3 className={`${textHeading} font-semibold text-base`}>
                    {deleteConfirmIds.length === 1 ? 'Delete this chat?' : `Delete ${deleteConfirmIds.length} chats?`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmIds(null)}
                  disabled={chatActionLoading}
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors disabled:opacity-50`}
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className={`text-sm ${textBody} leading-relaxed`}>
                This removes the chat from your Messages. The other person will still have their copy.
                If you open chat from their profile again, previous messages will not come back for you.
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmIds(null)}
                  disabled={chatActionLoading}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-semibold ${textMuted} ${hoverRow} transition-colors disabled:opacity-50`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void confirmDeleteConversations()}
                  disabled={chatActionLoading}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-[#EF4444] text-white font-semibold text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-50"
                >
                  {chatActionLoading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {pendingExternalLink && (
          <div
            className={`fixed inset-0 ${CHAT_OVERLAY_Z} flex items-center justify-center bg-black/40 px-4`}
            onClick={closeExternalLinkWarning}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md`}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${innerWell} ${textBrand}`}>
                    <ExternalLink className="w-5 h-5" />
                  </span>
                  <h3 className={`${textHeading} font-semibold text-base`}>Open this link?</h3>
                </div>
                <button
                  type="button"
                  onClick={closeExternalLinkWarning}
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className={`text-sm ${textBody} leading-relaxed`}>
                You’re leaving WaniConnect. Only continue if you trust this link.
              </p>
              <div className={`mt-3 rounded-xl border ${shellBorder} ${innerWell} px-3 py-2.5`}>
                <p
                  className={`text-xs font-medium break-all ${textHeading}`}
                  style={{ overflowWrap: 'anywhere' }}
                >
                  {pendingExternalLink.label}
                </p>
              </div>
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={closeExternalLinkWarning}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-semibold ${textMuted} ${hoverRow} transition-colors`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmExternalLinkOpen}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  Open link
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogout && (
          <div className={`fixed inset-0 ${CHAT_OVERLAY_Z} flex items-center justify-center bg-black/40`}>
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
                  className={`${textMuted} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}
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
