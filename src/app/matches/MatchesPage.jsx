import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  BadgeCheck,
  BookmarkPlus,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  HeartHandshake,
  LayoutGrid,
  MessageCircle,
  MoreVertical,
  ShieldAlert,
  ShieldOff,
  Star,
  User,
  X,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { getHomeDashboard } from '../../services/dashboardService';
import { getPendingInterests, setProfileInteraction } from '../../services/interactionsService';
import { getHiddenUsers, getReportedUsers } from '../../services/settingsService';
import { getBlockedProfiles, toggleBlock } from '../../services/blocksService';
import { getChatConversations } from '../../services/chatService';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import toast from 'react-hot-toast';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const pageBg = 'bg-[#F7F3EE] dark:bg-[#141726]';
const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const textMuted = 'text-[#6B7280] dark:text-[#8b8fa8]';
const surface = 'bg-white dark:bg-[#1c1f2e]';
const headerSurface = 'bg-[#F7F3EE] dark:bg-[#0f1118]';
const hoverRow = 'active:bg-[#FDF8F3] dark:active:bg-[#252a3f]';
const innerWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';

const TABS = [
  { id: 'overview', label: '', Icon: LayoutGrid, ariaLabel: 'Overview' },
  { id: 'pending', label: 'Pending', Icon: HeartHandshake, ariaLabel: 'Pending' },
  { id: 'viewed', label: 'Viewed', Icon: Eye, ariaLabel: 'Viewed' },
  { id: 'shortlisted', label: 'Shortlist', Icon: Star, ariaLabel: 'Shortlist' },
  { id: 'hidden', label: 'Hidden', Icon: EyeOff, ariaLabel: 'Hidden' },
];

const iconBtnClass = (active) => (
  `relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
    active
      ? 'bg-black/[0.06] dark:bg-white/10 text-[#4A0D1C] dark:text-[#E8D5A3]'
      : 'text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-black/[0.06] dark:hover:bg-white/10'
  }`
);

function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatChatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function cityFromLocation(location) {
  const value = String(location || '').trim();
  if (!value) return '';
  return value.split(',')[0].trim() || value;
}

function Avatar({ photo, name, size = 'w-11 h-11', showPhoto = true, rounded = 'rounded-xl' }) {
  return (
    <span className={`relative ${size} ${rounded} overflow-hidden shrink-0 ${innerWell}`}>
      {showPhoto && photo ? (
        <ImageWithFallback src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" showLabel={false} rounded iconClassName="w-5 h-5" />
      )}
    </span>
  );
}

function EmptyState({ title, body, compact = false }) {
  return (
    <div className={`rounded-2xl border ${shellBorder} ${surface} ${compact ? 'px-2.5 py-6' : 'px-5 py-10'} text-center`}>
      <p className={`text-sm font-semibold ${textHeading} ${compact ? 'text-xs' : ''}`}>{title}</p>
      {body ? <p className={`${compact ? 'text-[10px] mt-1' : 'text-xs mt-1.5'} ${textBody}`}>{body}</p> : null}
    </div>
  );
}

function SectionTitle({ children, actionLabel, onAction }) {
  return (
    <div className="flex items-center justify-between gap-2 px-0.5 mb-2.5">
      <h2 className={`text-[15px] font-semibold ${textHeading}`}>{children}</h2>
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction} className={`text-xs font-semibold inline-flex items-center gap-0.5 ${textBrand}`}>
          {actionLabel}
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function PersonMeta({ person, time }) {
  const age = person.age != null ? String(person.age) : '';
  const city = cityFromLocation(person.location);
  const meta = [age, city].filter(Boolean).join(' · ');
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-start justify-between gap-1.5">
        <p className={`text-sm font-semibold truncate ${textHeading} inline-flex items-center gap-1 max-w-full`}>
          <span className="truncate">{person.name || person.fullName}</span>
          {person.verified ? (
            <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-white fill-[#22C55E]" strokeWidth={2} aria-label="Verified" />
          ) : null}
        </p>
        {time ? <span className={`text-[10px] shrink-0 ${textMuted}`}>{time}</span> : null}
      </div>
      {meta ? <p className={`text-[11px] mt-0.5 truncate ${textBody}`}>{meta}</p> : null}
      {person.occupation ? <p className={`text-[11px] mt-0.5 truncate ${textBody}`}>{person.occupation}</p> : null}
    </div>
  );
}

export function MatchesPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [safetyView, setSafetyView] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [pendingReceived, setPendingReceived] = useState([]);
  const [pendingSent, setPendingSent] = useState([]);
  const [hiddenItems, setHiddenItems] = useState([]);
  const [blockedItems, setBlockedItems] = useState([]);
  const [reportedItems, setReportedItems] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [interestOverrides, setInterestOverrides] = useState({});
  const [shortlistOverrides, setShortlistOverrides] = useState({});

  const refresh = useCallback(async () => {
    setError('');
    try {
      const [dash, pending, hidden, blocked, reported, chats] = await Promise.all([
        getHomeDashboard(),
        getPendingInterests().catch(() => null),
        getHiddenUsers().catch(() => ({ items: [] })),
        getBlockedProfiles().catch(() => ({ items: [] })),
        getReportedUsers().catch(() => ({ items: [] })),
        getChatConversations().catch(() => []),
      ]);
      setDashboard(dash);

      const dashReceived = Array.isArray(dash?.interestRequests) ? dash.interestRequests : [];
      const dashSent = Array.isArray(dash?.sentInterestProfiles) ? dash.sentInterestProfiles : [];
      const pendingReceivedList = Array.isArray(pending?.received) ? pending.received : null;
      const pendingSentList = Array.isArray(pending?.sent) ? pending.sent : null;

      // Prefer dedicated pending endpoint; merge dashboard fallback so a stale/partial
      // backend never wipes interests that Discover already persisted.
      const mergeByProfileId = (primary, fallback) => {
        const map = new Map();
        for (const item of fallback || []) {
          if (item?.profileId) map.set(item.profileId, item);
        }
        for (const item of primary || []) {
          if (item?.profileId) map.set(item.profileId, item);
        }
        return Array.from(map.values());
      };

      setPendingReceived(mergeByProfileId(pendingReceivedList ?? [], dashReceived));
      setPendingSent(mergeByProfileId(pendingSentList ?? [], dashSent));

      setHiddenItems(Array.isArray(hidden?.items) ? hidden.items : []);
      setBlockedItems(Array.isArray(blocked?.items) ? blocked.items : []);
      setReportedItems(Array.isArray(reported?.items) ? reported.items : []);
      setConversations(Array.isArray(chats) ? chats : Array.isArray(chats?.conversations) ? chats.conversations : []);
      setInterestOverrides({});
      setShortlistOverrides({});
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Could not load matches.';
      setError(typeof msg === 'string' ? msg : 'Could not load matches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const received = pendingReceived;
  const sent = pendingSent;
  const visitors = useMemo(
    () => (Array.isArray(dashboard?.profileVisitors) ? dashboard.profileVisitors : []),
    [dashboard],
  );
  const shortlisted = useMemo(
    () => (Array.isArray(dashboard?.shortlistedProfiles) ? dashboard.shortlistedProfiles : []),
    [dashboard],
  );

  const sentIdSet = useMemo(() => new Set(sent.map((p) => p.profileId)), [sent]);
  const shortlistedIdSet = useMemo(() => new Set(shortlisted.map((p) => p.profileId)), [shortlisted]);

  const hasSentInterest = (person) => {
    const id = person?.profileId;
    if (!id) return false;
    if (Object.prototype.hasOwnProperty.call(interestOverrides, id)) {
      return Boolean(interestOverrides[id]);
    }
    return Boolean(person?.interestSent) || sentIdSet.has(id);
  };

  const isShortlisted = (person) => {
    const id = person?.profileId;
    if (!id) return false;
    if (Object.prototype.hasOwnProperty.call(shortlistOverrides, id)) {
      return Boolean(shortlistOverrides[id]);
    }
    return Boolean(person?.shortlisted) || shortlistedIdSet.has(id);
  };

  const counts = {
    pending: received.length + sent.length,
    viewed: visitors.length,
    shortlisted: shortlisted.length,
    hidden: hiddenItems.length,
  };

  const statusLine = useMemo(() => {
    if (counts.pending > 0) {
      return `${counts.pending} pending interest${counts.pending === 1 ? '' : 's'}`;
    }
    if (counts.viewed > 0) {
      return `${counts.viewed} new view${counts.viewed === 1 ? '' : 's'}`;
    }
    return 'All caught up';
  }, [counts.pending, counts.viewed]);

  const recentChats = useMemo(() => (
    [...conversations]
      .filter((c) => !c.hidden)
      .sort((a, b) => new Date(b.lastMessage?.sentAt || 0).getTime() - new Date(a.lastMessage?.sentAt || 0).getTime())
      .slice(0, 5)
  ), [conversations]);

  const openProfile = (profileId, name, queue = null, source = 'matches') => {
    if (!profileId) return;
    navigate(buildProfilePath(name, profileId), {
      state: buildProfileNavState({
        profileId,
        matchQueue: queue,
        matchQueueSource: source,
      }),
    });
  };

  const runBusy = async (id, fn) => {
    if (!id) {
      toast.error('Missing profile id');
      return;
    }
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
      await refresh();
    } catch (e) {
      await refresh().catch(() => {});
      if (handleMatchingFieldsRequiredError(e, navigate)) return;
      const msg = e?.response?.data?.message || e?.message || 'Action failed';
      toast.error(typeof msg === 'string' ? msg : 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const patchVisitorInterest = (profileId, interestSent) => {
    setDashboard((prev) => {
      if (!prev || !Array.isArray(prev.profileVisitors)) return prev;
      return {
        ...prev,
        profileVisitors: prev.profileVisitors.map((visitor) => (
          visitor.profileId === profileId
            ? { ...visitor, interestSent }
            : visitor
        )),
      };
    });
  };

  const acceptInterest = (person) => runBusy(person.profileId, async () => {
    await setProfileInteraction(person.profileId, 'SKIP', false);
    await setProfileInteraction(person.profileId, 'INTEREST', true);
    toast.success('Interest accepted');
  });

  const declineInterest = (person) => runBusy(person.profileId, async () => {
    await setProfileInteraction(person.profileId, 'INTEREST', false);
    await setProfileInteraction(person.profileId, 'SKIP', false);
    await setProfileInteraction(person.profileId, 'DENY', true);
    toast.success('Interest declined');
  });

  const withdrawInterest = (person) => runBusy(person.profileId, async () => {
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: false }));
    setPendingSent((prev) => prev.filter((item) => item.profileId !== person.profileId));
    patchVisitorInterest(person.profileId, false);
    const result = await setProfileInteraction(person.profileId, 'INTEREST', false);
    const stillSent = Boolean(result?.interestSent);
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: stillSent }));
    patchVisitorInterest(person.profileId, stillSent);
    toast.success(stillSent ? 'Could not withdraw interest' : 'Interest withdrawn');
  });

  const removeShortlist = (person) => runBusy(person.profileId, async () => {
    setShortlistOverrides((prev) => ({ ...prev, [person.profileId]: false }));
    await setProfileInteraction(person.profileId, 'SHORTLIST', false);
    toast.success('Removed from shortlist');
  });

  const addShortlist = (person) => runBusy(person.profileId, async () => {
    setShortlistOverrides((prev) => ({ ...prev, [person.profileId]: true }));
    await setProfileInteraction(person.profileId, 'SHORTLIST', true);
    toast.success('Shortlisted');
  });

  const toggleShortlist = (person) => {
    if (isShortlisted(person)) void removeShortlist(person);
    else void addShortlist(person);
  };

  const sendInterest = (person) => runBusy(person.profileId, async () => {
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: true }));
    patchVisitorInterest(person.profileId, true);
    setPendingSent((prev) => {
      if (prev.some((item) => item.profileId === person.profileId)) return prev;
      return [
        {
          profileId: person.profileId,
          name: person.name,
          age: person.age,
          location: person.location,
          occupation: person.occupation,
          photo: person.photo,
          photoVisibility: person.photoVisibility,
          verified: person.verified,
          sentAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
    const result = await setProfileInteraction(person.profileId, 'INTEREST', true);
    const sentOk = result?.interestSent == null ? true : Boolean(result.interestSent);
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: sentOk }));
    patchVisitorInterest(person.profileId, sentOk);
    if (!sentOk) {
      setPendingSent((prev) => prev.filter((item) => item.profileId !== person.profileId));
      throw new Error(result?.message || 'Interest was not saved');
    }
    toast.success('Interest sent');
  });

  const toggleInterest = (person) => {
    if (hasSentInterest(person)) void withdrawInterest(person);
    else void sendInterest(person);
  };

  const unhide = (person) => runBusy(person.profileId, async () => {
    await setProfileInteraction(person.profileId, 'SKIP', false);
    toast.success('Profile unhidden');
  });

  const unblock = (person) => runBusy(person.profileId, async () => {
    await toggleBlock(person.profileId);
    toast.success('Profile unblocked');
  });

  const canShowPhoto = (person) => canShowProfilePhotos({
    photoVisibility: person.photoVisibility || 'MATCHES',
    liked: Boolean(person.liked),
    shortlisted: isShortlisted(person),
    interestSent: hasSentInterest(person),
  });

  const renderPendingCard = (person, variant) => {
    const isReceived = variant === 'received';
    return (
      <div key={person.profileId} className={`rounded-xl border ${shellBorder} ${surface} p-2.5 flex flex-col gap-2.5`}>
        <button
          type="button"
          className="flex items-start gap-2 text-left w-full"
          onClick={() => openProfile(
            person.profileId,
            person.name,
            isReceived ? received : sent,
            isReceived ? 'matches-pending' : 'matches-sent',
          )}
        >
          <Avatar
            photo={person.photo}
            name={person.name}
            size="w-10 h-10"
            showPhoto={canShowPhoto(isReceived ? person : { ...person, interestSent: true })}
          />
          <PersonMeta
            person={person}
            time={formatRelativeTime(isReceived ? person.receivedAt : person.sentAt)}
          />
        </button>

        {isReceived ? (
          <div className="flex flex-col gap-1.5 mt-auto">
            <button
              type="button"
              disabled={busyId === person.profileId}
              onClick={() => void acceptInterest(person)}
              className="w-full min-h-8 rounded-full text-[11px] font-semibold text-white disabled:opacity-60"
              style={{ background: PRIMARY_BTN }}
            >
              Accept
            </button>
            <button
              type="button"
              disabled={busyId === person.profileId}
              onClick={() => void declineInterest(person)}
              className={`w-full min-h-8 rounded-full text-[11px] font-semibold border ${shellBorder} ${textHeading} disabled:opacity-60`}
            >
              Decline
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 mt-auto">
            <span className="text-[10px] font-semibold text-center px-2 py-1 rounded-full bg-[#FEF3C7] dark:bg-[#3a2f1a] text-[#B45309] dark:text-[#FCD34D]">
              Awaiting
            </span>
            <button
              type="button"
              disabled={busyId === person.profileId}
              onClick={() => void withdrawInterest(person)}
              className={`w-full min-h-8 rounded-full text-[11px] font-semibold border ${shellBorder} ${textBrand} disabled:opacity-60`}
            >
              Withdraw
            </button>
          </div>
        )}
      </div>
    );
  };

  const renderPending = () => (
    <div className="grid grid-cols-2 gap-2.5 items-start">
      <section className="min-w-0">
        <h2 className={`text-[11px] font-semibold mb-2 px-0.5 leading-snug ${textHeading}`}>
          Received interests{received.length ? ` · ${received.length}` : ''}
        </h2>
        {received.length === 0 ? (
          <EmptyState compact title="None yet" body="Incoming interests appear here." />
        ) : (
          <div className="space-y-2">
            {received.map((person) => renderPendingCard(person, 'received'))}
          </div>
        )}
      </section>

      <section className="min-w-0">
        <h2 className={`text-[11px] font-semibold mb-2 px-0.5 leading-snug ${textHeading}`}>
          Interests sent{sent.length ? ` · ${sent.length}` : ''}
        </h2>
        {sent.length === 0 ? (
          <EmptyState compact title="None waiting" body="Interests you send wait here." />
        ) : (
          <div className="space-y-2">
            {sent.map((person) => renderPendingCard(person, 'sent'))}
          </div>
        )}
      </section>
    </div>
  );

  const interestActionLabel = (person) => (hasSentInterest(person) ? 'Withdraw' : 'Interest');

  const renderViewed = () => {
    if (!visitors.length) {
      return <EmptyState title="No profile views yet" body="When someone views your profile, you’ll see them here." />;
    }
    return (
      <div className="space-y-3">
        {visitors.map((person) => {
          const shortlistedAlready = isShortlisted(person);
          const interestAlready = hasSentInterest(person);
          return (
            <div key={person.profileId} className={`rounded-2xl border ${shellBorder} ${surface} p-3.5`}>
              <button
                type="button"
                className="w-full flex items-start gap-3 text-left"
                onClick={() => openProfile(person.profileId, person.name, visitors, 'matches-viewed')}
              >
                <Avatar photo={person.photo} name={person.name} showPhoto={canShowPhoto(person)} />
                <PersonMeta person={person} time={formatRelativeTime(person.viewedAt)} />
              </button>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openProfile(person.profileId, person.name, visitors, 'matches-viewed')}
                  className={`flex-1 min-h-10 rounded-full text-xs font-semibold border ${shellBorder} ${textHeading} inline-flex items-center justify-center gap-1.5`}
                >
                  <User className="w-3.5 h-3.5" />
                  View
                </button>
                <button
                  type="button"
                  disabled={busyId === person.profileId}
                  onClick={() => toggleShortlist(person)}
                  className={`min-h-10 min-w-10 rounded-full border ${shellBorder} inline-flex items-center justify-center disabled:opacity-50 ${
                    shortlistedAlready ? 'text-[#F59E0B]' : textBrand
                  }`}
                  aria-label={shortlistedAlready ? 'Remove shortlist' : 'Shortlist'}
                >
                  <BookmarkPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={busyId === person.profileId}
                  onClick={() => toggleInterest(person)}
                  className={`min-h-10 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-60 ${
                    interestAlready
                      ? `border ${shellBorder} ${textBrand}`
                      : 'text-white'
                  }`}
                  style={interestAlready ? undefined : { background: PRIMARY_BTN }}
                >
                  <Heart className="w-3.5 h-3.5" />
                  {interestActionLabel(person)}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderOverview = () => (
    <div className="space-y-5">
      <section>
        <SectionTitle>At a glance</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { id: 'pending', label: 'New interests', count: received.length, Icon: HeartHandshake },
            { id: 'viewed', label: 'Viewed you', count: visitors.length, Icon: Eye },
            { id: 'shortlisted', label: 'Shortlisted', count: shortlisted.length, Icon: Star },
            { id: 'hidden', label: 'Hidden', count: hiddenItems.length, Icon: EyeOff },
          ].map((tile) => (
            <button
              key={tile.id}
              type="button"
              onClick={() => setTab(tile.id)}
              className={`rounded-2xl border ${shellBorder} ${surface} px-3.5 py-3.5 text-left ${hoverRow}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`w-9 h-9 rounded-full ${innerWell} inline-flex items-center justify-center`}>
                  <tile.Icon className={`w-4 h-4 ${textBrand}`} strokeWidth={1.85} />
                </span>
                <ChevronRight className={`w-4 h-4 ${textMuted}`} />
              </div>
              <p className={`mt-3 text-[1.65rem] font-semibold tabular-nums leading-none ${textHeading}`}>{tile.count}</p>
              <p className={`text-xs mt-1.5 font-medium ${textBody}`}>{tile.label}</p>
            </button>
          ))}
        </div>
      </section>

      <section className={`rounded-2xl border ${shellBorder} overflow-hidden bg-[#F8EEEA] dark:bg-[#241c28]`}>
        <div className="flex items-stretch min-h-[132px]">
          <div className="w-[38%] max-w-[140px] shrink-0 relative overflow-hidden bg-gradient-to-br from-[#F3D5D0] via-[#F6E4DF] to-[#F8EEEA] dark:from-[#3a2430] dark:via-[#2a1e28] dark:to-[#241c28]">
            <div className="absolute inset-0 flex items-end justify-center pb-3 opacity-90" aria-hidden>
              <div className="flex items-end gap-1">
                <span className="w-10 h-16 rounded-t-full bg-[#E8A090]/70 dark:bg-[#8B2540]/45" />
                <span className="w-11 h-[4.5rem] rounded-t-full bg-[#C45C5C]/55 dark:bg-[#6B1428]/55" />
              </div>
            </div>
            <Heart className="absolute top-3 right-3 w-4 h-4 text-[#C45C5C]/60 dark:text-[#E8D5A3]/50" />
          </div>
          <div className="flex-1 min-w-0 px-4 py-4 flex flex-col justify-center">
            <p className={`text-[15px] font-semibold leading-snug ${textHeading}`}>Keep the conversation going!</p>
            <p className={`text-xs mt-1.5 leading-relaxed ${textBody}`}>
              Reply to interests and continue building meaningful connections.
            </p>
            <button
              type="button"
              onClick={() => setTab('pending')}
              className="mt-3 self-start min-h-9 px-4 rounded-full text-xs font-semibold text-white"
              style={{ background: PRIMARY_BTN }}
            >
              {received.length > 0 ? `View Pending (${received.length})` : 'View Pending'}
            </button>
          </div>
        </div>
      </section>

      <section>
        <SectionTitle actionLabel="View all" onAction={() => navigate('/chat')}>
          Recently active
        </SectionTitle>
        {recentChats.length === 0 ? (
          <EmptyState title="No recent chats yet" body="Accepted interests unlock Messages — conversations will appear here." />
        ) : (
          <div className={`rounded-2xl border ${shellBorder} ${surface} overflow-hidden divide-y divide-[#F0E7DE] dark:divide-[#2d3148]`}>
            {recentChats.map((conversation) => {
              const name = conversation.otherUser?.name || 'Candidate';
              const photo = conversation.otherUser?.photo || conversation.otherUser?.photoUrl || '';
              const unread = Number(conversation.unreadCount || 0);
              return (
                <div key={conversation.id} className={`flex items-center gap-2.5 px-3 py-3 ${hoverRow}`}>
                  <button
                    type="button"
                    onClick={() => navigate(`/chat/${conversation.id}`)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left"
                  >
                    <span className="relative shrink-0">
                      <Avatar photo={photo} name={name} size="w-11 h-11" rounded="rounded-full" />
                      {conversation.otherUser?.online ? (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-white dark:border-[#1c1f2e]" />
                      ) : null}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-sm font-semibold truncate ${textHeading} inline-flex items-center gap-1`}>
                          <span className="truncate">{name}</span>
                          {conversation.otherUser?.verified ? (
                            <BadgeCheck className="w-3.5 h-3.5 shrink-0 text-white fill-[#22C55E]" strokeWidth={2} />
                          ) : null}
                        </p>
                        <span className={`text-[11px] shrink-0 ${textMuted}`}>{formatChatTime(conversation.lastMessage?.sentAt)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className={`text-xs truncate ${textBody}`}>{conversation.lastMessage?.preview || 'Start the conversation'}</p>
                        {unread > 0 ? (
                          <span className="shrink-0 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full text-[10px] font-bold text-white inline-flex items-center justify-center" style={{ background: '#6B1428' }}>
                            {unread > 9 ? '9+' : unread}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/chat/${conversation.id}`)}
                    className={`shrink-0 w-10 h-10 rounded-full border ${shellBorder} ${innerWell} inline-flex items-center justify-center ${textBrand}`}
                    aria-label={`Open chat with ${name}`}
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );

  const renderSimpleList = (items, emptyTitle, emptyBody, opts = {}) => {
    if (!items.length) return <EmptyState title={emptyTitle} body={emptyBody} />;
    return (
      <div className={`rounded-2xl border ${shellBorder} ${surface} overflow-hidden divide-y divide-[#F0E7DE] dark:divide-[#2d3148]`}>
        {items.map((raw) => {
          const person = {
            profileId: raw.profileId || raw.id,
            name: raw.name || raw.fullName,
            ...raw,
          };
          return (
            <div key={person.profileId} className={`p-3.5 flex items-center gap-3 ${hoverRow}`}>
              <button
                type="button"
                className="flex-1 flex items-center gap-3 text-left min-w-0"
                onClick={() => openProfile(person.profileId, person.name, items, opts.source || 'matches')}
              >
                <Avatar
                  photo={person.photo || person.photoUrl}
                  name={person.name}
                  showPhoto={opts.forcePhoto || canShowPhoto(person)}
                />
                <PersonMeta
                  person={person}
                  time={formatRelativeTime(opts.timeKey ? person[opts.timeKey] : person.viewedAt)}
                />
              </button>
              {opts.actionLabel ? (
                <button
                  type="button"
                  disabled={busyId === person.profileId}
                  onClick={() => void opts.onAction?.(person)}
                  className={`shrink-0 min-h-9 px-3 rounded-full text-xs font-semibold border ${shellBorder} ${textHeading} disabled:opacity-60`}
                >
                  {opts.actionLabel}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  const renderSafetyList = () => {
    if (safetyView === 'blocked') {
      return (
        <div className="space-y-3">
          <button type="button" onClick={() => setSafetyView(null)} className={`text-sm font-semibold inline-flex items-center gap-1 ${textBrand}`}>
            <X className="w-4 h-4" /> Back to Matches
          </button>
          <h2 className={`text-lg font-semibold ${textHeading}`}>Blocked profiles</h2>
          {renderSimpleList(
            blockedItems.map((item) => ({ ...item, name: item.fullName, viewedAt: item.blockedAt })),
            'No blocked profiles',
            'People you block won’t appear in Discover or Matches.',
            {
              forcePhoto: true,
              source: 'matches-blocked',
              timeKey: 'blockedAt',
              actionLabel: 'Unblock',
              onAction: unblock,
            },
          )}
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <button type="button" onClick={() => setSafetyView(null)} className={`text-sm font-semibold inline-flex items-center gap-1 ${textBrand}`}>
          <X className="w-4 h-4" /> Back to Matches
        </button>
        <h2 className={`text-lg font-semibold ${textHeading}`}>Reported profiles</h2>
        {renderSimpleList(
          reportedItems.map((item) => ({
            ...item,
            name: item.fullName,
            viewedAt: item.reportedAt,
            occupation: item.isResolved ? 'Resolved' : (item.reason || 'Reported'),
          })),
          'No reported profiles',
          'Reports you submit will appear here.',
          { forcePhoto: true, source: 'matches-reported', timeKey: 'reportedAt' },
        )}
      </div>
    );
  };

  const body = (() => {
    if (safetyView) return renderSafetyList();
    if (loading) {
      return (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`h-24 rounded-2xl ${innerWell} animate-pulse`} />
          ))}
        </div>
      );
    }
    if (tab === 'overview') return renderOverview();
    if (tab === 'pending') return renderPending();
    if (tab === 'viewed') return renderViewed();
    if (tab === 'shortlisted') {
      if (!shortlisted.length) {
        return <EmptyState title="No shortlisted profiles" body="Save people from Discover or Today’s pick to review later." />;
      }
      return (
        <div className="space-y-3">
          {shortlisted.map((person) => {
            const interestAlready = hasSentInterest(person);
            return (
              <div key={person.profileId} className={`rounded-2xl border ${shellBorder} ${surface} p-3.5 space-y-3`}>
                <button
                  type="button"
                  className="w-full flex items-start gap-3 text-left"
                  onClick={() => openProfile(person.profileId, person.name, shortlisted, 'matches-shortlisted')}
                >
                  <Avatar photo={person.photo} name={person.name} showPhoto={canShowPhoto({ ...person, shortlisted: true })} />
                  <PersonMeta person={person} time={formatRelativeTime(person.shortlistedAt)} />
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === person.profileId}
                    onClick={() => toggleInterest(person)}
                    className={`flex-1 min-h-10 rounded-full text-sm font-semibold disabled:opacity-60 ${
                      interestAlready
                        ? `border ${shellBorder} ${textBrand}`
                        : 'text-white'
                    }`}
                    style={interestAlready ? undefined : { background: PRIMARY_BTN }}
                  >
                    {interestAlready ? 'Withdraw interest' : 'Send interest'}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === person.profileId}
                    onClick={() => void removeShortlist(person)}
                    className={`min-h-10 px-3 rounded-full text-sm font-semibold border ${shellBorder} ${textHeading} disabled:opacity-60`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    return renderSimpleList(
      hiddenItems.map((item) => ({
        ...item,
        name: item.fullName,
        photo: item.photoUrl,
        viewedAt: item.updatedAt || item.createdAt,
      })),
      'No hidden profiles',
      'Profiles you hide in Discover land here.',
      {
        forcePhoto: true,
        source: 'matches-hidden',
        timeKey: 'viewedAt',
        actionLabel: 'Unhide',
        onAction: (person) => unhide(person),
      },
    );
  })();

  return (
    <div className={`flex h-[100dvh] max-h-[100dvh] overflow-hidden ${pageBg}`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className={`sticky top-0 z-30 ${headerSurface} border-b ${shellBorder} shrink-0`}>
          <div className="px-4 pt-[max(0.35rem,env(safe-area-inset-top))] pb-3">
            <div className="flex items-start justify-between gap-3 pt-3">
              <div className="min-w-0 pr-2">
                <h1 className={`${textHeading} font-semibold text-[2.15rem] leading-none tracking-tight`}>
                  Matches
                </h1>
                <p className={`${textBody} text-xs mt-1.5`}>{statusLine}</p>
              </div>
              <div className="flex items-center gap-0.5 shrink-0 relative">
                <NotificationsPopup />
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className={iconBtnClass(menuOpen)}
                  aria-label="Matches menu"
                  aria-expanded={menuOpen}
                >
                  <MoreVertical className="w-7 h-7" strokeWidth={1.7} />
                </button>
                {menuOpen ? (
                  <>
                    <button type="button" className="fixed inset-0 z-40" aria-label="Close menu" onClick={() => setMenuOpen(false)} />
                    <div className={`absolute right-0 top-11 z-50 w-56 rounded-2xl border ${shellBorder} ${surface} shadow-[0px_12px_30px_rgba(0,0,0,0.14)] overflow-hidden py-1`}>
                      <button
                        type="button"
                        className={`w-full flex items-center gap-2.5 px-3.5 py-3.5 text-left text-[15px] font-medium ${textHeading} ${hoverRow}`}
                        onClick={() => {
                          setMenuOpen(false);
                          setSafetyView('blocked');
                        }}
                      >
                        <ShieldOff className={`w-4 h-4 ${textMuted}`} />
                        Blocked profiles
                      </button>
                      <button
                        type="button"
                        className={`w-full flex items-center gap-2.5 px-3.5 py-3.5 text-left text-[15px] font-medium ${textHeading} ${hoverRow}`}
                        onClick={() => {
                          setMenuOpen(false);
                          setSafetyView('reported');
                        }}
                      >
                        <ShieldAlert className={`w-4 h-4 ${textMuted}`} />
                        Reported profiles
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            {!safetyView ? (
              <div className="mt-3.5 pt-1.5 flex flex-nowrap items-center gap-1.5 overflow-visible">
                {TABS.map((item) => {
                  const active = tab === item.id;
                  const badge = item.id === 'overview' ? 0 : counts[item.id] || 0;
                  const iconOnly = !item.label;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      aria-label={item.ariaLabel}
                      className={`relative min-h-[34px] rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1 border transition-colors shrink-0 ${
                        iconOnly ? 'w-[34px] px-0' : 'pl-2.5 pr-3'
                      } ${
                        active
                          ? 'text-white border-transparent'
                          : `${textHeading} border ${shellBorder} ${innerWell}`
                      }`}
                      style={active ? { background: PRIMARY_BTN } : undefined}
                    >
                      <item.Icon className="w-3.5 h-3.5 shrink-0 opacity-90" strokeWidth={2} />
                      {item.label ? <span>{item.label}</span> : null}
                      {badge > 0 ? (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full text-[10px] font-bold text-white bg-[#EF4444] inline-flex items-center justify-center leading-none shadow-sm">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </header>

        <main
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 pt-3"
          style={{ paddingBottom: `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom) + 0.75rem)` }}
        >
          <div className="max-w-xl mx-auto pb-4">
            {error ? (
              <div className="mb-3 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3.5 py-3 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                {error}
              </div>
            ) : null}
            {body}
          </div>
        </main>
      </div>

      <AppNavbar />
    </div>
  );
}
