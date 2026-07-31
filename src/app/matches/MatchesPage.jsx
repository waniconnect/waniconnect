import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  BadgeCheck,
  BookmarkPlus,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  HeartHandshake,
  LayoutGrid,
  MessageCircle,
  MoreVertical,
  Send,
  ShieldAlert,
  ShieldOff,
  Sparkles,
  Users,
  X,
  Lightbulb,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, HEADER_ACTIONS_CLASS, PAGE_HEADER_SHELL_CLASS, PAGE_HEADER_ROW_CLASS } from '../common/navbar';
import { navigateAppTab } from '../common/navigateAppTab';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { getHomeDashboard } from '../../services/dashboardService';
import { getMyMatches, getPendingInterests, setProfileInteraction } from '../../services/interactionsService';
import { getHiddenUsers, getReportedUsers } from '../../services/settingsService';
import { getBlockedProfiles, toggleBlock } from '../../services/blocksService';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { handleMatchingFieldsRequiredError, isMatchingEssentialsLocked } from '../utils/matchingAccess';
import { getMatchingEssentialsAccess } from '../../services/verificationService';
import { MatchingEssentialsLockCard } from '../components/MatchingEssentialsLockCard';
import toast from 'react-hot-toast';
import { usePresence } from '../../context/PresenceContext';
import { MatchListRow } from './MatchListRow';
import { MatchProfileIdentity, MatchProfilePhoto } from './matchProfileDisplay';
import { MatchesListSkeleton, MatchesOverviewSkeleton, MatchesStatusLineSkeleton } from './MatchesSkeleton';
import { useMatchInterestArm } from './useMatchInterestArm';

const PRIMARY_BTN = 'linear-gradient(135deg, #6B1428, #8B2540)';
const pageBg = 'bg-background';
const shellBorder = 'border-[#E8DDD4] dark:border-border';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const textMuted = 'text-muted-foreground';
const surface = 'bg-card';
const headerSurface = 'bg-[#F7F3EE] dark:bg-background';
const hoverRow = 'active:bg-[#FDF8F3] dark:active:bg-muted';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';

const MATCH_TABS = [
  { id: 'overview', label: 'Overview', Icon: LayoutGrid, ariaLabel: 'Overview' },
  { id: 'shortlisted', label: 'Shortlist', Icon: BookmarkPlus, ariaLabel: 'Shortlist', countKey: 'shortlisted' },
  { id: 'pending', label: 'Pending', Icon: HeartHandshake, ariaLabel: 'Pending', countKey: 'pending' },
  { id: 'sent', label: 'Sent', Icon: Send, ariaLabel: 'Sent', countKey: 'sent' },
  { id: 'matches', label: 'Matches', Icon: Users, ariaLabel: 'My Matches', countKey: 'matches' },
  { id: 'viewed', label: 'Viewed', Icon: Eye, ariaLabel: 'Viewed', countKey: 'viewed' },
];

const MATCH_TAB_IDS = new Set(MATCH_TABS.map((item) => item.id));

function matchesSectionFromSearch(search = '') {
  const section = new URLSearchParams(search).get('section');
  return section && MATCH_TAB_IDS.has(section) ? section : 'overview';
}

function matchesPathForSection(section = 'overview') {
  if (!section || section === 'overview') return '/matches';
  return `/matches?section=${encodeURIComponent(section)}`;
}

/** Teams-style chip: icon above label, equal-width row of 6. */
const teamsTabClass = (active) => (
  `relative flex-1 basis-0 min-w-0 flex flex-col items-center justify-center gap-1.5 rounded-xl px-1 py-3 border transition-colors ${
    active
      ? 'text-white border-transparent shadow-[0_2px_8px_rgba(107,20,40,0.22)]'
      : `${textHeading} border ${shellBorder} ${innerWell}`
  }`
);
const iconBtnClass = (active) => (
  `relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
    active
      ? 'bg-black/[0.06] dark:bg-white/10 text-[#4A0D1C] dark:text-[#E8D5A3]'
      : 'text-foreground hover:bg-black/[0.06] dark:hover:bg-white/10'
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

function activityIconMeta(kind) {
  switch (kind) {
    case 'viewed':
      return { Icon: Eye, tone: 'bg-[#EDE9FE] text-[#6D28D9] dark:bg-elevated dark:text-[#C4B5FD]' };
    case 'interest':
      return { Icon: Heart, tone: 'bg-[#FCE7F3] text-[#BE185D] dark:bg-[#3a1f2e] dark:text-[#F9A8D4]' };
    case 'accepted':
      return { Icon: MessageCircle, tone: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#1e2f28] dark:text-[#86EFAC]' };
    case 'shortlisted':
      return { Icon: BookmarkPlus, tone: 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#3a2f1a] dark:text-[#FCD34D]' };
    case 'verified':
      return { Icon: BadgeCheck, tone: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#1e2f28] dark:text-[#86EFAC]' };
    case 'updated':
      return { Icon: Check, tone: 'bg-[#E0F2FE] text-[#0369A1] dark:bg-[#1a2a38] dark:text-[#7DD3FC]' };
    default:
      return { Icon: Sparkles, tone: 'bg-[#FDF8F3] text-[#6B1428] dark:bg-muted dark:text-[#E8D5A3]' };
  }
}

function inferActivityKind(text = '') {
  const value = String(text).toLowerCase();
  if (value.includes('viewed')) return 'viewed';
  if (value.includes('shortlist')) return 'shortlisted';
  if (value.includes('interest') || value.includes('invite')) return 'interest';
  if (value.includes('verified')) return 'verified';
  if (value.includes('updated') || value.includes('liked')) return 'updated';
  return 'default';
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

export function MatchesPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTabState] = useState(() => matchesSectionFromSearch(location.search));
  const [safetyView, setSafetyView] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [matchingAccess, setMatchingAccess] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [pendingReceived, setPendingReceived] = useState([]);
  const [pendingSent, setPendingSent] = useState([]);
  const [myMatches, setMyMatches] = useState([]);
  const [hiddenItems, setHiddenItems] = useState([]);
  const [blockedItems, setBlockedItems] = useState([]);
  const [reportedItems, setReportedItems] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [interestOverrides, setInterestOverrides] = useState({});
  const [shortlistOverrides, setShortlistOverrides] = useState({});
  const { interestArm, clearInterestArm, armAction } = useMatchInterestArm();
  const { getOnlineStatus } = usePresence();

  // Keep section in the URL so profile Back remounts on Sent/Pending/etc., not Overview.
  useEffect(() => {
    const fromUrl = matchesSectionFromSearch(location.search);
    setTabState((prev) => (prev === fromUrl ? prev : fromUrl));
  }, [location.search]);

  const setTab = useCallback((next) => {
    const section = MATCH_TAB_IDS.has(next) ? next : 'overview';
    setTabState(section);
    const params = new URLSearchParams(location.search);
    if (section === 'overview') params.delete('section');
    else params.set('section', section);
    const qs = params.toString();
    navigate(
      { pathname: '/matches', search: qs ? `?${qs}` : '' },
      { replace: true, state: location.state },
    );
  }, [navigate, location.search, location.state]);

  const profileOnline = useCallback(
    (person) => getOnlineStatus(person?.candidateUserId),
    [getOnlineStatus],
  );

  const refresh = useCallback(async () => {
    setError('');
    try {
      const essentials = await getMatchingEssentialsAccess('matches').catch(() => null);
      setMatchingAccess(essentials);
      if (isMatchingEssentialsLocked(essentials)) {
        setDashboard(null);
        setPendingReceived([]);
        setPendingSent([]);
        setMyMatches([]);
        return;
      }

      const [dash, pending, matchesRes, hidden, blocked, reported] = await Promise.all([
        getHomeDashboard(),
        getPendingInterests().catch(() => null),
        getMyMatches().catch(() => ({ items: [] })),
        getHiddenUsers().catch(() => ({ items: [] })),
        getBlockedProfiles().catch(() => ({ items: [] })),
        getReportedUsers().catch(() => ({ items: [] })),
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
      setMyMatches(Array.isArray(matchesRes?.items) ? matchesRes.items : []);

      setHiddenItems(Array.isArray(hidden?.items) ? hidden.items : []);
      setBlockedItems(Array.isArray(blocked?.items) ? blocked.items : []);
      setReportedItems(Array.isArray(reported?.items) ? reported.items : []);
      setInterestOverrides({});
      setShortlistOverrides({});
      clearInterestArm();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Could not load matches.';
      setError(typeof msg === 'string' ? msg : 'Could not load matches.');
    } finally {
      setLoading(false);
    }
  }, [clearInterestArm]);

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
    pending: received.length,
    sent: sent.length,
    viewed: visitors.length,
    shortlisted: shortlisted.length,
    matches: myMatches.length,
    hidden: hiddenItems.length,
  };

  const statusLine = useMemo(() => {
    if (counts.pending > 0) {
      return `${counts.pending} pending interest${counts.pending === 1 ? '' : 's'}`;
    }
    if (counts.matches > 0) {
      return `${counts.matches} mutual match${counts.matches === 1 ? '' : 'es'}`;
    }
    if (counts.viewed > 0) {
      return `${counts.viewed} new view${counts.viewed === 1 ? '' : 's'}`;
    }
    return 'All caught up';
  }, [counts.pending, counts.matches, counts.viewed]);

  const acceptedRequests = useMemo(
    () => (myMatches.length
      ? myMatches
      : (Array.isArray(dashboard?.acceptedRequests) ? dashboard.acceptedRequests : [])),
    [myMatches, dashboard],
  );

  const recentActivities = useMemo(() => {
    const items = [];
    if (received[0]) {
      items.push({
        key: `interest-${received[0].profileId}`,
        kind: 'interest',
        text: `New interest received from ${received[0].name}`,
        time: formatRelativeTime(received[0].receivedAt) || 'Recently',
        onClick: () => setTab('pending'),
      });
    }
    if (acceptedRequests[0]) {
      const accepted = acceptedRequests[0];
      items.push({
        key: `accepted-${accepted.profileId}`,
        kind: 'accepted',
        text: `Interest accepted — you can chat with ${accepted.name}`,
        time: formatRelativeTime(accepted.matchedAt || accepted.acceptedAt) || 'Recently',
        onClick: () => setTab('matches'),
      });
    }
    if (visitors[0]) {
      items.push({
        key: `visitor-${visitors[0].profileId}`,
        kind: 'viewed',
        text: `${visitors[0].name} viewed your profile`,
        time: formatRelativeTime(visitors[0].viewedAt || visitors[0].lastViewedAt) || 'Recently',
        onClick: () => openProfile(visitors[0].profileId, visitors[0].name, visitors, 'matches-viewed'),
      });
    }
    if (shortlisted[0]) {
      items.push({
        key: `shortlist-${shortlisted[0].profileId}`,
        kind: 'shortlisted',
        text: `You shortlisted ${shortlisted[0].name}`,
        time: formatRelativeTime(shortlisted[0].shortlistedAt) || 'Recently',
        onClick: () => setTab('shortlisted'),
      });
    }
    const apiActivities = (Array.isArray(dashboard?.activities) ? dashboard.activities : [])
      .filter((item) => item?.text && !/start liking or shortlisting/i.test(String(item.text)))
      .slice(0, 5)
      .map((item, index) => ({
        key: `api-${index}-${item.text}`,
        kind: inferActivityKind(item.text),
        text: item.text,
        time: item.time || 'Recently',
        onClick: null,
      }));
    for (const item of apiActivities) {
      if (items.length >= 5) break;
      if (items.some((existing) => existing.text === item.text)) continue;
      items.push(item);
    }
    return items.slice(0, 5);
  }, [dashboard, received, acceptedRequests, visitors, shortlisted, navigate]);

  const openProfile = (profileId, name, queue = null, source = 'matches') => {
    if (!profileId) return;
    navigate(buildProfilePath(name, profileId), {
      state: buildProfileNavState({
        profileId,
        matchQueue: queue,
        matchQueueSource: source,
        returnTo: matchesPathForSection(tab),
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
    toast.success('Interest denied');
  });

  const withdrawInterest = (person) => runBusy(person.profileId, async () => {
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: false }));
    setPendingSent((prev) => prev.filter((item) => item.profileId !== person.profileId));
    patchVisitorInterest(person.profileId, false);
    const result = await setProfileInteraction(person.profileId, 'INTEREST', false);
    const stillSent = Boolean(result?.interestSent);
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: stillSent }));
    patchVisitorInterest(person.profileId, stillSent);
    toast.success(stillSent ? 'Could not revoke interest' : 'Interest revoked');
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

  const hideProfile = (person) => runBusy(person.profileId, async () => {
    const id = person.profileId;
    await setProfileInteraction(id, 'SKIP', true);
    setDashboard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        profileVisitors: (prev.profileVisitors || []).filter((v) => v.profileId !== id),
        shortlistedProfiles: (prev.shortlistedProfiles || []).filter((v) => v.profileId !== id),
        interestRequests: (prev.interestRequests || []).filter((v) => v.profileId !== id),
        sentInterestProfiles: (prev.sentInterestProfiles || []).filter((v) => v.profileId !== id),
      };
    });
    setPendingReceived((prev) => prev.filter((v) => v.profileId !== id));
    setPendingSent((prev) => prev.filter((v) => v.profileId !== id));
    setMyMatches((prev) => prev.filter((v) => v.profileId !== id));
    toast.success('Profile hidden');
  });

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

  const overviewHero = useMemo(() => {
    if (received.length > 0) {
      return {
        title: received.length === 1
          ? `${received[0].name} is interested in you`
          : `${received.length} people are interested in you`,
        body: 'Accept to unlock chat and take the next step.',
        ctaLabel: `Review pending (${received.length})`,
        onCta: () => setTab('pending'),
      };
    }
    if (myMatches.length > 0) {
      const latest = myMatches[0];
      return {
        title: myMatches.length === 1
          ? `You're matched with ${latest.name}`
          : `${myMatches.length} mutual matches waiting`,
        body: 'A thoughtful message goes a long way — say hello.',
        ctaLabel: 'Open chat',
        onCta: () => navigate(`/chat/${latest.profileId}`),
      };
    }
    if (visitors.length > 0) {
      return {
        title: visitors.length === 1
          ? `${visitors[0].name} viewed your profile`
          : `${visitors.length} people viewed your profile`,
        body: 'See who stopped by and send interest to promising profiles.',
        ctaLabel: `See viewers (${visitors.length})`,
        onCta: () => setTab('viewed'),
      };
    }
    if (sent.length > 0) {
      return {
        title: `Waiting on ${sent.length} ${sent.length === 1 ? 'reply' : 'replies'}`,
        body: 'Your sent interests are awaiting a response.',
        ctaLabel: `View sent (${sent.length})`,
        onCta: () => setTab('sent'),
      };
    }
    return {
      title: 'Your match journey starts here',
      body: 'Browse Discover, send interest, and build meaningful connections.',
      ctaLabel: 'Browse Discover',
      onCta: () => navigateAppTab(navigate, '/search', { pathname: location.pathname }),
    };
  }, [received, myMatches, visitors, sent, navigate, location.pathname]);

  const attentionItems = useMemo(() => {
    const items = [];
    for (const person of received.slice(0, 2)) {
      items.push({
        key: `pending-${person.profileId}`,
        type: 'pending',
        person,
        subtitle: 'Interested in you',
        time: formatRelativeTime(person.receivedAt),
        primaryLabel: 'Accept',
        onPrimary: () => armAction(person.profileId, 'accept', () => void acceptInterest(person)),
        secondaryLabel: 'View profile',
        onSecondary: () => openProfile(person.profileId, person.name, received, 'matches-pending'),
      });
    }
    const matchSlots = received.length >= 2 ? 1 : 2;
    for (const person of myMatches.slice(0, matchSlots)) {
      items.push({
        key: `match-${person.profileId}`,
        type: 'match',
        person,
        subtitle: 'Mutual match',
        time: formatRelativeTime(person.matchedAt || person.acceptedAt),
        primaryLabel: 'Chat',
        onPrimary: () => navigate(`/chat/${person.profileId}`),
        secondaryLabel: 'View',
        onSecondary: () => openProfile(person.profileId, person.name, myMatches, 'matches-mutual'),
      });
    }
    if (items.length < 3) {
      for (const person of visitors) {
        if (items.length >= 3) break;
        if (hasSentInterest(person)) continue;
        items.push({
          key: `viewer-${person.profileId}`,
          type: 'viewer',
          person,
          subtitle: 'Viewed your profile',
          time: formatRelativeTime(person.viewedAt || person.lastViewedAt),
        primaryLabel: 'Send interest',
        onPrimary: () => {
          if (hasSentInterest(person)) return;
          armAction(person.profileId, 'send', () => void sendInterest(person));
        },
        secondaryLabel: 'View profile',
          onSecondary: () => openProfile(person.profileId, person.name, visitors, 'matches-viewed'),
        });
      }
    }
    return items.slice(0, 3);
  }, [received, myMatches, visitors, navigate]);

  const overviewInsight = useMemo(() => {
    const views = Number(dashboard?.stats?.profileViews || 0);
    if (views > 0 && received.length === 0 && myMatches.length === 0) {
      return {
        title: 'Profile visibility',
        body: `Your profile had ${views} view${views === 1 ? '' : 's'} recently. A complete profile gets more responses.`,
      };
    }
    if (shortlisted.length > 0 && sent.length === 0 && received.length === 0) {
      return {
        title: 'Ready to reach out?',
        body: `You shortlisted ${shortlisted.length} profile${shortlisted.length === 1 ? '' : 's'}. Send interest when you feel ready.`,
      };
    }
    if (myMatches.length > 0 && received.length === 0) {
      return {
        title: 'Keep momentum',
        body: 'Matches who hear from you within a day are more likely to reply.',
      };
    }
    return null;
  }, [dashboard, received.length, myMatches.length, shortlisted.length, sent.length]);

  const showGetStarted = useMemo(
    () => attentionItems.length === 0
      && received.length === 0
      && myMatches.length === 0
      && visitors.length === 0
      && sent.length === 0,
    [attentionItems.length, received.length, myMatches.length, visitors.length, sent.length],
  );

  const unmatch = (person) => runBusy(person.profileId, async () => {
    setMyMatches((prev) => prev.filter((item) => item.profileId !== person.profileId));
    await setProfileInteraction(person.profileId, 'INTEREST', false);
    toast.success('Match removed');
  });

  const bindRowActions = (person) => ({
    interestArm,
    onClearArm: clearInterestArm,
    onArmDeny: () => armAction(person.profileId, 'deny', () => void declineInterest(person)),
    onArmAccept: () => armAction(person.profileId, 'accept', () => void acceptInterest(person)),
    onArmInterest: () => {
      const revoke = hasSentInterest(person);
      armAction(person.profileId, revoke ? 'revoke' : 'send', () => {
        if (revoke) void withdrawInterest(person);
        else void sendInterest(person);
      });
    },
    onArmUnmatch: () => armAction(person.profileId, 'unmatch', () => void unmatch(person)),
    onToggleShortlist: () => toggleShortlist(person),
    onHide: () => hideProfile(person),
    onChat: () => navigate(`/chat/${person.profileId}`),
  });

  const renderMatchList = (items, {
    mode,
    queue,
    source,
    subtitle = '',
    contextTimeFor,
    showPhotoFor,
  }) => (
    <div className="space-y-4">
      {items.map((person) => (
        <MatchListRow
          key={person.profileId}
          person={person}
          subtitle={typeof subtitle === 'function' ? subtitle(person) : subtitle}
          contextTime={contextTimeFor ? contextTimeFor(person) : ''}
          showPhoto={showPhotoFor ? showPhotoFor(person) : canShowPhoto(person)}
          busy={busyId === person.profileId}
          mode={mode}
          interestSent={mode === 'pending-sent' ? true : hasSentInterest(person)}
          shortlisted={isShortlisted(person)}
          online={profileOnline(person)}
          onOpen={() => openProfile(person.profileId, person.name, queue, source)}
          {...bindRowActions(person)}
        />
      ))}
    </div>
  );

  const renderPending = () => {
    if (!received.length) {
      return <EmptyState title="No pending interests" body="When someone sends you interest, accept or deny here." />;
    }
    return renderMatchList(received, {
      mode: 'pending-incoming',
      queue: received,
      source: 'matches-pending',
      subtitle: 'Interested in you',
      contextTimeFor: (person) => formatRelativeTime(person.receivedAt),
      showPhotoFor: (person) => canShowPhoto(person),
    });
  };

  const renderSent = () => {
    if (!sent.length) {
      return <EmptyState title="No interests sent" body="Interests you send wait here until they respond." />;
    }
    return renderMatchList(sent, {
      mode: 'pending-sent',
      queue: sent,
      source: 'matches-sent',
      subtitle: 'Awaiting response',
      contextTimeFor: (person) => formatRelativeTime(person.sentAt),
      showPhotoFor: (person) => canShowPhoto({ ...person, interestSent: true }),
    });
  };

  const renderMyMatches = () => {
    if (!myMatches.length) {
      return (
        <EmptyState
          title="No matches yet"
          body="When you both accept interest, chats unlock and the pair appears here."
        />
      );
    }
    return renderMatchList(myMatches, {
      mode: 'mutual',
      queue: myMatches,
      source: 'matches-mutual',
      subtitle: 'Mutual match',
      contextTimeFor: (person) => formatRelativeTime(person.matchedAt || person.acceptedAt),
      showPhotoFor: (person) => canShowPhoto({
        ...person,
        interestSent: true,
        shortlisted: isShortlisted(person),
      }),
    });
  };

  const renderViewed = () => {
    if (!visitors.length) {
      return <EmptyState title="No profile views yet" body="When someone views your profile, you’ll see them here." />;
    }
    return renderMatchList(visitors, {
      mode: 'viewer',
      queue: visitors,
      source: 'matches-viewed',
      subtitle: 'Viewed your profile',
      contextTimeFor: (person) => formatRelativeTime(person.viewedAt || person.lastViewedAt),
      showPhotoFor: (person) => canShowPhoto(person),
    });
  };

  const renderShortlisted = () => {
    if (!shortlisted.length) {
      return <EmptyState title="No shortlisted profiles" body="Save people from Discover or Today’s pick to review later." />;
    }
    return renderMatchList(shortlisted, {
      mode: 'shortlisted',
      queue: shortlisted,
      source: 'matches-shortlisted',
      contextTimeFor: (person) => formatRelativeTime(person.shortlistedAt),
      showPhotoFor: (person) => canShowPhoto({ ...person, shortlisted: true }),
    });
  };

  const renderOverview = () => (
    <div className="space-y-5">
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
            <p className={`text-[15px] font-semibold leading-snug ${textHeading}`}>{overviewHero.title}</p>
            <p className={`text-xs mt-1.5 leading-relaxed ${textBody}`}>{overviewHero.body}</p>
            <button
              type="button"
              onClick={overviewHero.onCta}
              className="mt-3 self-start min-h-9 px-4 rounded-full text-xs font-semibold text-white"
              style={{ background: PRIMARY_BTN }}
            >
              {overviewHero.ctaLabel}
            </button>
          </div>
        </div>
      </section>

      {overviewInsight ? (
        <section className={`rounded-2xl border ${shellBorder} ${surface} px-3.5 py-3 flex gap-3`}>
          <span className={`w-9 h-9 rounded-full shrink-0 inline-flex items-center justify-center ${innerWell}`}>
            <Lightbulb className={`w-4 h-4 ${textBrand}`} />
          </span>
          <div className="min-w-0">
            <p className={`text-xs font-semibold ${textHeading}`}>{overviewInsight.title}</p>
            <p className={`text-[11px] mt-0.5 leading-relaxed ${textBody}`}>{overviewInsight.body}</p>
          </div>
        </section>
      ) : null}

      {attentionItems.length > 0 ? (
        <section>
          <SectionTitle actionLabel="See all" onAction={() => {
            if (received.length) setTab('pending');
            else if (myMatches.length) setTab('matches');
            else setTab('viewed');
          }}
          >
            Needs your attention
          </SectionTitle>
          <div className="space-y-2.5">
            {attentionItems.map((item) => (
              <div
                key={item.key}
                className={`rounded-2xl border ${shellBorder} ${surface} p-4 flex items-center gap-4`}
              >
                <button
                  type="button"
                  className="flex items-center gap-4 min-w-0 flex-1 text-left"
                  onClick={item.onSecondary}
                >
                  <MatchProfilePhoto
                    photo={item.person.photo}
                    name={item.person.name}
                    showPhoto={canShowPhoto(
                      item.type === 'pending'
                        ? item.person
                        : { ...item.person, interestSent: item.type === 'match' || hasSentInterest(item.person) },
                    )}
                  />
                  <MatchProfileIdentity
                    person={item.person}
                    subtitle={item.subtitle}
                    showOccupation={false}
                    online={profileOnline(item.person)}
                  />
                </button>
                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyId === item.person.profileId}
                    onClick={item.onPrimary}
                    className="min-h-10 px-4 rounded-full text-sm font-semibold text-white disabled:opacity-60"
                    style={{ background: PRIMARY_BTN }}
                  >
                    {item.primaryLabel}
                  </button>
                  {item.secondaryLabel ? (
                    <button
                      type="button"
                      disabled={busyId === item.person.profileId}
                      onClick={item.onSecondary}
                      className={`min-h-10 px-4 rounded-full text-sm font-semibold border ${shellBorder} ${textHeading} disabled:opacity-60`}
                    >
                      {item.secondaryLabel}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : showGetStarted ? (
        <section>
          <SectionTitle>Get started</SectionTitle>
          <div className={`rounded-2xl border ${shellBorder} ${surface} divide-y divide-[#F0E7DE] dark:divide-border`}>
            {[
              {
                Icon: Sparkles,
                title: 'Browse Discover',
                body: 'Find profiles that fit your preferences.',
                onClick: () => navigateAppTab(navigate, '/search', { pathname: location.pathname }),
              },
              {
                Icon: Heart,
                title: 'Send interest',
                body: 'Let someone know you would like to connect.',
                onClick: () => navigateAppTab(navigate, '/search', { pathname: location.pathname }),
              },
              {
                Icon: BookmarkPlus,
                title: 'Shortlist first',
                body: 'Save profiles privately while you decide.',
                onClick: () => setTab('shortlisted'),
              },
            ].map((tip) => (
              <button
                key={tip.title}
                type="button"
                onClick={tip.onClick}
                className={`w-full flex items-center gap-3 px-3.5 py-3.5 text-left ${hoverRow}`}
              >
                <span className={`w-9 h-9 rounded-full shrink-0 inline-flex items-center justify-center ${innerWell}`}>
                  <tip.Icon className={`w-4 h-4 ${textBrand}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-semibold ${textHeading}`}>{tip.title}</p>
                  <p className={`text-[11px] mt-0.5 ${textBody}`}>{tip.body}</p>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 ${textMuted}`} />
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {received.length > 1 ? (
        <section>
          <SectionTitle actionLabel="See all" onAction={() => setTab('pending')}>
            Interested in you
          </SectionTitle>
          <div className="flex gap-2.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {received.slice(0, 8).map((person) => (
              <button
                key={person.profileId}
                type="button"
                onClick={() => openProfile(person.profileId, person.name, received, 'matches-pending')}
                className={`shrink-0 w-20 text-center ${hoverRow} rounded-xl p-1.5`}
              >
                <MatchProfilePhoto
                  photo={person.photo}
                  name={person.name}
                  className="w-[4.25rem] h-[4.25rem]"
                  roundedClass="rounded-full"
                  showPhoto={canShowPhoto(person)}
                />
                <p className={`text-sm font-semibold mt-2 truncate ${textHeading}`}>{person.name?.split(' ')[0]}</p>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section>
        <SectionTitle>Recent activity</SectionTitle>
        {recentActivities.length === 0 ? (
          <EmptyState
            title="No activity yet"
            body="Interests, profile views, and matches will show up here as your journey grows."
          />
        ) : (
          <div className={`rounded-2xl border ${shellBorder} ${surface} px-3.5 py-2`}>
            {recentActivities.map((item, index) => {
              const { Icon, tone } = activityIconMeta(item.kind);
              const row = (
                <>
                  <span className="relative shrink-0 flex flex-col items-center">
                    <span className={`w-8 h-8 rounded-full inline-flex items-center justify-center ${tone}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    {index < recentActivities.length - 1 ? (
                      <span className="w-px flex-1 min-h-[12px] mt-1 bg-[#E8DDD4] dark:bg-elevated" aria-hidden />
                    ) : null}
                  </span>
                  <div className="min-w-0 flex-1 pb-3.5 pt-1">
                    <p className={`text-sm leading-snug ${textHeading}`}>{item.text}</p>
                    <p className={`text-[11px] mt-0.5 ${textBody}`}>{item.time}</p>
                  </div>
                </>
              );
              if (item.onClick) {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onClick}
                    className={`w-full flex items-stretch gap-3 text-left rounded-xl ${hoverRow}`}
                  >
                    {row}
                  </button>
                );
              }
              return (
                <div key={item.key} className="flex items-stretch gap-3">
                  {row}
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
      <div className={`rounded-2xl border ${shellBorder} ${surface} overflow-hidden divide-y divide-[#F0E7DE] dark:divide-border`}>
        {items.map((raw) => {
          const person = {
            profileId: raw.profileId || raw.id,
            name: raw.name || raw.fullName,
            ...raw,
          };
          return (
            <div key={person.profileId} className={`p-4 flex items-center gap-4 ${hoverRow}`}>
              <button
                type="button"
                className="flex-1 flex items-center gap-4 text-left min-w-0"
                onClick={() => openProfile(person.profileId, person.name, items, opts.source || 'matches')}
              >
                <MatchProfilePhoto
                  photo={person.photo || person.photoUrl}
                  name={person.name}
                  showPhoto={opts.forcePhoto || canShowPhoto(person)}
                />
                <MatchProfileIdentity
                  person={person}
                  online={profileOnline(person)}
                />
              </button>
              {opts.actionLabel ? (
                <button
                  type="button"
                  disabled={busyId === person.profileId}
                  onClick={() => void opts.onAction?.(person)}
                  className={`shrink-0 min-h-10 px-4 rounded-full text-sm font-semibold border ${shellBorder} ${textHeading} disabled:opacity-60`}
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
    if (safetyView === 'hidden') {
      return (
        <div className="space-y-3">
          <button type="button" onClick={() => setSafetyView(null)} className={`text-sm font-semibold inline-flex items-center gap-1 ${textBrand}`}>
            <X className="w-4 h-4" /> Back to Matches
          </button>
          <h2 className={`text-lg font-semibold ${textHeading}`}>Hidden profiles</h2>
          {renderSimpleList(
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
      if (!safetyView && tab === 'overview') return <MatchesOverviewSkeleton />;
      return <MatchesListSkeleton count={3} />;
    }
    if (isMatchingEssentialsLocked(matchingAccess)) {
      return (
        <div className="mx-auto w-full max-w-md px-4 py-6 min-h-[420px]">
          <MatchingEssentialsLockCard
            access={matchingAccess}
            onComplete={() => navigate(matchingAccess?.nextRoute || '/profile/me/edit?step=1')}
          />
        </div>
      );
    }
    if (tab === 'overview') return renderOverview();
    if (tab === 'pending') return renderPending();
    if (tab === 'sent') return renderSent();
    if (tab === 'viewed') return renderViewed();
    if (tab === 'matches') return renderMyMatches();
    if (tab === 'shortlisted') return renderShortlisted();
    return null;
  })();

  return (
    <div className={`flex h-[100dvh] max-h-[100dvh] overflow-hidden ${pageBg}`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className={`sticky top-0 z-30 ${headerSurface} border-b ${shellBorder} shrink-0`}>
          <div className={PAGE_HEADER_SHELL_CLASS}>
            <div className={PAGE_HEADER_ROW_CLASS}>
              <div className="min-w-0 pr-2">
                <h1 className={`${textHeading} font-semibold text-[2.15rem] leading-none tracking-tight`}>
                  Matches
                </h1>
                <p className={`${textBody} text-xs mt-1.5`}>
                  {loading ? <MatchesStatusLineSkeleton /> : statusLine}
                </p>
              </div>
              <div className={`${HEADER_ACTIONS_CLASS} relative`}>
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
                          setSafetyView('hidden');
                        }}
                      >
                        <EyeOff className={`w-4 h-4 ${textMuted}`} />
                        Hidden profiles
                      </button>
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
              <div className="mt-3.5">
                <div
                  className="flex items-stretch gap-1.5"
                  role="tablist"
                  aria-label="Matches sections"
                >
                  {MATCH_TABS.map((item) => {
                    const active = tab === item.id;
                    const badge = item.countKey ? (counts[item.countKey] || 0) : 0;
                    const countSuffix = badge > 0 ? ` (${badge > 99 ? '99+' : badge})` : '';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTab(item.id)}
                        aria-label={`${item.ariaLabel}${countSuffix}`}
                        className={teamsTabClass(active)}
                        style={active ? { background: PRIMARY_BTN } : undefined}
                      >
                        <span className="relative inline-flex items-center justify-center">
                          <item.Icon className="w-6 h-6 shrink-0" strokeWidth={active ? 2.25 : 2} />
                          {badge > 0 ? (
                            <span className="absolute -top-1.5 -right-2.5 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full text-[10px] font-bold text-white bg-[#EF4444] inline-flex items-center justify-center leading-none ring-2 ring-[#F7F3EE] dark:ring-background">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={`w-full text-center font-semibold whitespace-nowrap tracking-tight leading-none ${
                            active ? 'text-white' : ''
                          }`}
                          style={{ fontSize: 'clamp(0.625rem, 2.7vw, 0.75rem)' }}
                        >
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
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
