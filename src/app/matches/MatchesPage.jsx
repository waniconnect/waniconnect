import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  BookmarkPlus,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  HeartHandshake,
  LayoutGrid,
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
import { navigateAppTab, TAB_REFOCUS_EVENT } from '../common/navigateAppTab';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { getHomeDashboard } from '../../services/dashboardService';
import { getMyMatches, getPendingInterests, setProfileInteraction } from '../../services/interactionsService';
import { useInteractionsChanged } from '../../hooks/useInteractionsChanged';
import { getHiddenUsers, getReportedUsers } from '../../services/settingsService';
import { getBlockedProfiles, toggleBlock } from '../../services/blocksService';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import {
  SECTION_CHIP_BASE_CLASS,
  SECTION_CHIP_ICON_CLASS,
  SECTION_CHIP_LABEL_STYLE,
  SECTION_CHIP_ROW_CLASS,
  SECTION_CHIP_ROW_WRAP_CLASS,
} from '../common/sectionChipChrome';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import toast from 'react-hot-toast';
import { usePresence } from '../../context/PresenceContext';
import { useAuthContext } from '../../context/AuthContext';
import { MatchListRow } from './MatchListRow';
import { MatchProfileIdentity, MatchProfilePhoto } from './matchProfileDisplay';
import { MatchesListSkeleton, MatchesOverviewSkeleton } from './MatchesSkeleton';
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

const MATCH_TAB_DEFS = [
  { id: 'overview', Icon: LayoutGrid },
  { id: 'shortlisted', Icon: BookmarkPlus, activityKey: 'shortlisted' },
  { id: 'pending', Icon: HeartHandshake, activityKey: 'pending' },
  { id: 'sent', Icon: Send, activityKey: 'sent' },
  { id: 'matches', Icon: Users, activityKey: 'matches' },
  { id: 'viewed', Icon: Eye, activityKey: 'viewed' },
];

const MATCH_TAB_IDS = new Set(MATCH_TAB_DEFS.map((item) => item.id));
const MATCH_SECTION_SEEN_KEY = 'waniconnect.matches.sectionSeen.v1';

function matchesSectionFromSearch(search = '') {
  const section = new URLSearchParams(search).get('section');
  return section && MATCH_TAB_IDS.has(section) ? section : 'overview';
}

function matchesPathForSection(section = 'overview') {
  if (!section || section === 'overview') return '/matches';
  return `/matches?section=${encodeURIComponent(section)}`;
}

function readSectionSeenMap() {
  try {
    const raw = localStorage.getItem(MATCH_SECTION_SEEN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSectionSeenFingerprint(sectionId, fingerprint) {
  if (!sectionId) return;
  const next = { ...readSectionSeenMap(), [sectionId]: fingerprint || '' };
  try {
    localStorage.setItem(MATCH_SECTION_SEEN_KEY, JSON.stringify(next));
  } catch {
    // ignore quota / private mode
  }
}

/** Stable signature of section contents — changes when something new appears. */
function fingerprintSectionItems(items, timeKeys = []) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items
    .map((item) => {
      const id = item?.profileId || item?.id || '';
      if (!id) return '';
      const time = timeKeys.map((key) => item?.[key]).find(Boolean) || '';
      return `${id}:${time}`;
    })
    .filter(Boolean)
    .sort()
    .join('|');
}

/** Teams-style chip: icon above label, equal-width row — shared height with Home mode chips. */
const teamsTabClass = (active) => (
  `${SECTION_CHIP_BASE_CLASS} ${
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

function formatRelativeTime(value, t, locale = 'en') {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return t('matches.time.justNow');
  if (mins < 60) return t('matches.time.minutesAgo', { count: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t('matches.time.hoursAgo', { count: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('matches.time.daysAgo', { count: days });
  const dateLocale = String(locale).toLowerCase().startsWith('mr') ? 'mr-IN' : 'en-IN';
  return date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
}

function formatViewerWhoLabel(visitor, t) {
  if (visitor?.viewedBy === 'family' || visitor?.viewedByKind === 'family') {
    const custom = String(visitor?.viewedByLabel || '').trim();
    if (custom) return custom;
    const name = String(visitor?.name || '').trim() || t('matches.viewer.someone');
    return t('matches.viewer.someonesFamily', { name });
  }
  return String(visitor?.name || '').trim() || t('matches.viewer.someone');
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
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTabState] = useState(() => matchesSectionFromSearch(location.search));
  const [safetyView, setSafetyView] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [pendingReceived, setPendingReceived] = useState([]);
  const [pendingSent, setPendingSent] = useState([]);
  const [myMatches, setMyMatches] = useState([]);
  const [hiddenItems, setHiddenItems] = useState([]);
  const [blockedItems, setBlockedItems] = useState([]);
  const [reportedItems, setReportedItems] = useState([]);
  const [busyId, setBusyId] = useState('');
  const busyIdRef = useRef('');
  const pendingRefreshRef = useRef(false);
  const refreshInFlightRef = useRef(null);
  const refreshRef = useRef(null);
  const lastMatchesFetchRef = useRef(0);
  const [interestOverrides, setInterestOverrides] = useState({});
  const [shortlistOverrides, setShortlistOverrides] = useState({});
  const [sectionSeenMap, setSectionSeenMap] = useState(() => readSectionSeenMap());
  const { interestArm, clearInterestArm, armAction } = useMatchInterestArm();
  const { getOnlineStatus } = usePresence();
  const { user } = useAuthContext();
  const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';

  useEffect(() => {
    busyIdRef.current = busyId;
    if (!busyId && pendingRefreshRef.current) {
      pendingRefreshRef.current = false;
      void refreshRef.current?.({ force: true });
    }
  }, [busyId]);
  const matchTabs = useMemo(
    () => MATCH_TAB_DEFS.map((item) => ({
      ...item,
      label: t(`matches.tabs.${item.id}`),
      ariaLabel: item.id === 'matches' ? t('matches.tabs.matchesAria') : t(`matches.tabs.${item.id}`),
    })),
    [t],
  );
  const visibleMatchTabs = useMemo(
    () => (isCandidate ? matchTabs : matchTabs.filter((item) => item.id !== 'viewed')),
    [isCandidate, matchTabs],
  );

  const relTime = useCallback(
    (value) => formatRelativeTime(value, t, i18n.language),
    [t, i18n.language],
  );

  // Keep section in the URL so profile Back remounts on Sent/Pending/etc., not Overview.
  useEffect(() => {
    const fromUrl = matchesSectionFromSearch(location.search);
    if (!isCandidate && fromUrl === 'viewed') {
      setTabState('overview');
      const params = new URLSearchParams(location.search);
      params.delete('section');
      const qs = params.toString();
      navigate(
        { pathname: '/matches', search: qs ? `?${qs}` : '' },
        { replace: true, state: location.state },
      );
      return;
    }
    setTabState((prev) => (prev === fromUrl ? prev : fromUrl));
  }, [location.search, location.state, navigate, isCandidate]);

  const markSectionSeen = useCallback((sectionId, fingerprint) => {
    if (!sectionId) return;
    writeSectionSeenFingerprint(sectionId, fingerprint);
    setSectionSeenMap((prev) => (
      prev?.[sectionId] === fingerprint ? prev : { ...prev, [sectionId]: fingerprint }
    ));
  }, []);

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

  const refresh = useCallback(async ({ force = false } = {}) => {
    // Coalesce overlapping refreshes; always schedule a trailing pass so chip
    // switches / tab opens during an in-flight fetch still get fresh data.
    if (!force && lastMatchesFetchRef.current && Date.now() - lastMatchesFetchRef.current < 30_000) {
      return;
    }
    if (refreshInFlightRef.current) {
      pendingRefreshRef.current = true;
      return refreshInFlightRef.current;
    }
    setError('');
    const run = (async () => {
      try {
        const [dash, pending, matchesRes, hidden, blocked, reported] = await Promise.all([
          getHomeDashboard(),
          getPendingInterests().catch(() => null),
          getMyMatches().catch(() => ({ items: [] })),
          getHiddenUsers().catch(() => ({ items: [] })),
          getBlockedProfiles().catch(() => ({ items: [] })),
          getReportedUsers().catch(() => ({ items: [] })),
        ]);
        lastMatchesFetchRef.current = Date.now();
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
        const msg = e?.response?.data?.message || e?.message || t('matches.errors.loadFailed');
        setError(typeof msg === 'string' ? msg : t('matches.errors.loadFailed'));
      } finally {
        setLoading(false);
        refreshInFlightRef.current = null;
        if (pendingRefreshRef.current) {
          pendingRefreshRef.current = false;
          void refreshRef.current?.({ force: true });
        }
      }
    })();
    refreshInFlightRef.current = run;
    return run;
  }, [clearInterestArm, t]);

  refreshRef.current = refresh;

  // Refetch on mount / tab chip change; location.key alone should not stampede origin.
  useEffect(() => {
    void refresh({ force: true });
  }, [refresh, tab]);

  // Keep Sent / Shortlist / Pending in sync when interest/shortlist/hide happens elsewhere.
  useInteractionsChanged(() => {
    if (busyIdRef.current) {
      pendingRefreshRef.current = true;
      return;
    }
    void refresh({ force: true });
  }, { debounceMs: 80 });

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const onPageShow = (event) => {
      // bfcache restore (common on mobile) — treat like a fresh visit.
      if (event?.persisted) void refresh({ force: true });
    };
    const onTabRefocus = (event) => {
      if (event?.detail?.path === '/matches') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener(TAB_REFOCUS_EVENT, onTabRefocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener(TAB_REFOCUS_EVENT, onTabRefocus);
    };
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

  const sectionFingerprints = useMemo(() => ({
    shortlisted: fingerprintSectionItems(shortlisted, ['shortlistedAt']),
    pending: fingerprintSectionItems(received, ['receivedAt']),
    sent: fingerprintSectionItems(sent, ['sentAt', 'receivedAt']),
    matches: fingerprintSectionItems(myMatches, ['matchedAt', 'acceptedAt']),
    viewed: fingerprintSectionItems(visitors, ['viewedAt', 'lastViewedAt']),
  }), [shortlisted, received, sent, myMatches, visitors]);

  // While a section is open, keep its fingerprint marked seen (YouTube-style: no dot on the open tab).
  useEffect(() => {
    if (loading) return;
    const activityKey = MATCH_TAB_DEFS.find((item) => item.id === tab)?.activityKey;
    if (!activityKey) return;
    const fingerprint = sectionFingerprints[activityKey] || '';
    markSectionSeen(activityKey, fingerprint);
  }, [tab, sectionFingerprints, loading, markSectionSeen]);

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
      toast.error(t('matches.errors.missingProfileId'));
      return;
    }
    if (busyId) return;
    setBusyId(id);
    try {
      await fn();
      await refresh({ force: true });
    } catch (e) {
      await refresh({ force: true }).catch(() => {});
      if (handleMatchingFieldsRequiredError(e, navigate)) return;
      const msg = e?.response?.data?.message || e?.message || t('matches.errors.actionFailed');
      toast.error(typeof msg === 'string' ? msg : t('matches.errors.actionFailed'));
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

  /** Instant Shortlist-tab + Viewed-row updates (Discover-style optimistic flags). */
  const patchShortlistedProfiles = (person, active) => {
    const profileId = person?.profileId;
    if (!profileId) return;
    const stamp = (item) => (
      item?.profileId === profileId ? { ...item, shortlisted: active } : item
    );
    setDashboard((prev) => {
      if (!prev) {
        if (!active) return prev;
        return {
          shortlistedProfiles: [{
            profileId,
            name: person.name,
            age: person.age,
            location: person.location,
            occupation: person.occupation,
            companyName: person.companyName,
            photo: person.photo,
            photoVisibility: person.photoVisibility,
            verified: person.verified,
            interestSent: Boolean(person.interestSent),
            shortlisted: true,
            shortlistedAt: new Date().toISOString(),
          }],
          profileVisitors: [],
        };
      }
      const list = Array.isArray(prev.shortlistedProfiles) ? prev.shortlistedProfiles : [];
      const visitorsList = Array.isArray(prev.profileVisitors) ? prev.profileVisitors.map(stamp) : prev.profileVisitors;
      const interestRequests = Array.isArray(prev.interestRequests) ? prev.interestRequests.map(stamp) : prev.interestRequests;
      const sentInterestProfiles = Array.isArray(prev.sentInterestProfiles)
        ? prev.sentInterestProfiles.map(stamp)
        : prev.sentInterestProfiles;
      if (active) {
        const nextShortlisted = list.some((item) => item.profileId === profileId)
          ? list.map(stamp)
          : [
            {
              profileId,
              name: person.name,
              age: person.age,
              location: person.location,
              occupation: person.occupation,
              companyName: person.companyName,
              photo: person.photo,
              photoVisibility: person.photoVisibility,
              verified: person.verified,
              interestSent: Boolean(person.interestSent),
              shortlisted: true,
              shortlistedAt: new Date().toISOString(),
            },
            ...list,
          ];
        return {
          ...prev,
          shortlistedProfiles: nextShortlisted,
          profileVisitors: visitorsList,
          interestRequests,
          sentInterestProfiles,
        };
      }
      return {
        ...prev,
        shortlistedProfiles: list.filter((item) => item.profileId !== profileId),
        profileVisitors: visitorsList,
        interestRequests,
        sentInterestProfiles,
      };
    });
    setPendingReceived((prev) => prev.map(stamp));
    setPendingSent((prev) => prev.map(stamp));
    setMyMatches((prev) => prev.map(stamp));
  };

  const acceptInterest = (person) => runBusy(person.profileId, async () => {
    const id = person.profileId;
    setPendingReceived((prev) => prev.filter((item) => item.profileId !== id));
    setMyMatches((prev) => (
      prev.some((item) => item.profileId === id)
        ? prev
        : [{
          profileId: id,
          name: person.name,
          age: person.age,
          location: person.location,
          occupation: person.occupation,
          photo: person.photo,
          photoVisibility: person.photoVisibility,
          verified: person.verified,
          matchedAt: new Date().toISOString(),
        }, ...prev]
    ));
    await setProfileInteraction(id, 'SKIP', false);
    await setProfileInteraction(id, 'INTEREST', true);
    toast.success(t('matches.toast.interestAccepted'));
  });

  const declineInterest = (person) => runBusy(person.profileId, async () => {
    const id = person.profileId;
    setPendingReceived((prev) => prev.filter((item) => item.profileId !== id));
    await setProfileInteraction(id, 'INTEREST', false);
    await setProfileInteraction(id, 'SKIP', false);
    await setProfileInteraction(id, 'DENY', true);
    toast.success(t('matches.toast.interestDenied'));
  });

  const withdrawInterest = (person) => runBusy(person.profileId, async () => {
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: false }));
    setPendingSent((prev) => prev.filter((item) => item.profileId !== person.profileId));
    patchVisitorInterest(person.profileId, false);
    const result = await setProfileInteraction(person.profileId, 'INTEREST', false);
    const stillSent = Boolean(result?.interestSent);
    setInterestOverrides((prev) => ({ ...prev, [person.profileId]: stillSent }));
    patchVisitorInterest(person.profileId, stillSent);
    toast.success(stillSent ? t('matches.toast.revokeFailed') : t('matches.toast.interestRevoked'));
  });

  const removeShortlist = (person) => runBusy(person.profileId, async () => {
    setShortlistOverrides((prev) => ({ ...prev, [person.profileId]: false }));
    patchShortlistedProfiles(person, false);
    const result = await setProfileInteraction(person.profileId, 'SHORTLIST', false);
    const stillOn = Boolean(result?.shortlisted);
    setShortlistOverrides((prev) => ({ ...prev, [person.profileId]: stillOn }));
    if (stillOn) patchShortlistedProfiles(person, true);
    toast.success(stillOn ? t('matches.toast.shortlisted') : t('matches.toast.removedShortlist'));
  });

  const addShortlist = (person) => runBusy(person.profileId, async () => {
    setShortlistOverrides((prev) => ({ ...prev, [person.profileId]: true }));
    patchShortlistedProfiles(person, true);
    const result = await setProfileInteraction(person.profileId, 'SHORTLIST', true);
    const on = result?.shortlisted == null ? true : Boolean(result.shortlisted);
    setShortlistOverrides((prev) => ({ ...prev, [person.profileId]: on }));
    patchShortlistedProfiles(person, on);
    if (!on) throw new Error(result?.message || t('matches.errors.actionFailed'));
    toast.success(t('matches.toast.shortlisted'));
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
      throw new Error(result?.message || t('matches.errors.interestNotSaved'));
    }
    toast.success(t('matches.toast.interestSent'));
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
    toast.success(t('matches.toast.profileHidden'));
  });

  const unhide = (person) => runBusy(person.profileId, async () => {
    await setProfileInteraction(person.profileId, 'SKIP', false);
    toast.success(t('matches.toast.profileUnhidden'));
  });

  const unblock = (person) => runBusy(person.profileId, async () => {
    await toggleBlock(person.profileId);
    toast.success(t('matches.toast.profileUnblocked'));
  });

  const canShowPhoto = (person) => canShowProfilePhotos({
    photoVisibility: person.photoVisibility || 'CANDIDATES',
    liked: Boolean(person.liked),
    shortlisted: isShortlisted(person),
    interestSent: hasSentInterest(person),
  });

  const overviewHero = useMemo(() => {
    if (received.length > 0) {
      return {
        title: received.length === 1
          ? t('matches.hero.interestedSingular', { name: received[0].name })
          : t('matches.hero.interestedPlural', { count: received.length }),
        body: t('matches.hero.interestedBody'),
        ctaLabel: t('matches.hero.reviewPending', { count: received.length }),
        onCta: () => setTab('pending'),
      };
    }
    if (myMatches.length > 0) {
      const latest = myMatches[0];
      return {
        title: myMatches.length === 1
          ? t('matches.hero.matchedSingular', { name: latest.name })
          : t('matches.hero.matchedPlural', { count: myMatches.length }),
        body: t('matches.hero.matchedBody'),
        ctaLabel: t('matches.hero.openChat'),
        onCta: () => navigate(`/chat/${latest.profileId}`),
      };
    }
    if (isCandidate && visitors.length > 0) {
      return {
        title: visitors.length === 1
          ? t('matches.hero.viewedSingular', { who: formatViewerWhoLabel(visitors[0], t) })
          : t('matches.hero.viewedPlural', { count: visitors.length }),
        body: visitors[0]?.viewedBy === 'family'
          ? t('matches.hero.viewedBodyFamily')
          : t('matches.hero.viewedBody'),
        ctaLabel: t('matches.hero.seeViewers', { count: visitors.length }),
        onCta: () => setTab('viewed'),
      };
    }
    if (sent.length > 0) {
      return {
        title: sent.length === 1
          ? t('matches.hero.waitingSingular', { count: sent.length })
          : t('matches.hero.waitingPlural', { count: sent.length }),
        body: t('matches.hero.waitingBody'),
        ctaLabel: t('matches.hero.viewSent', { count: sent.length }),
        onCta: () => setTab('sent'),
      };
    }
    return {
      title: t('matches.hero.emptyTitle'),
      body: t('matches.hero.emptyBody'),
      ctaLabel: t('matches.hero.browseDiscover'),
      onCta: () => navigateAppTab(navigate, '/search', { pathname: location.pathname }),
    };
  }, [received, myMatches, visitors, sent, navigate, location.pathname, isCandidate, t, setTab]);

  const attentionItems = useMemo(() => {
    const items = [];
    for (const person of received.slice(0, 2)) {
      items.push({
        key: `pending-${person.profileId}`,
        type: 'pending',
        person,
        subtitle: t('matches.attention.interestedInYou'),
        time: relTime(person.receivedAt),
        primaryLabel: t('matches.attention.accept'),
        onPrimary: () => armAction(person.profileId, 'accept', () => void acceptInterest(person)),
        secondaryLabel: t('matches.attention.viewProfile'),
        onSecondary: () => openProfile(person.profileId, person.name, received, 'matches-pending'),
      });
    }
    const matchSlots = received.length >= 2 ? 1 : 2;
    for (const person of myMatches.slice(0, matchSlots)) {
      items.push({
        key: `match-${person.profileId}`,
        type: 'match',
        person,
        subtitle: t('matches.attention.mutualMatch'),
        time: relTime(person.matchedAt || person.acceptedAt),
        primaryLabel: t('matches.attention.chat'),
        onPrimary: () => navigate(`/chat/${person.profileId}`),
        secondaryLabel: t('matches.attention.view'),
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
          subtitle: person.viewedBy === 'family'
            ? t('matches.attention.viewedBy', { who: formatViewerWhoLabel(person, t) })
            : t('matches.attention.viewedYourProfile'),
          time: relTime(person.viewedAt || person.lastViewedAt),
          primaryLabel: t('matches.attention.sendInterest'),
          onPrimary: () => {
            if (hasSentInterest(person)) return;
            armAction(person.profileId, 'send', () => void sendInterest(person));
          },
          secondaryLabel: t('matches.attention.viewProfile'),
          onSecondary: () => openProfile(person.profileId, person.name, visitors, 'matches-viewed'),
        });
      }
    }
    return items.slice(0, 3);
  }, [received, myMatches, visitors, navigate, t, relTime, armAction]);

  const overviewInsight = useMemo(() => {
    const views = Number(dashboard?.stats?.profileViews || 0);
    if (views > 0 && received.length === 0 && myMatches.length === 0) {
      return {
        title: t('matches.insight.visibilityTitle'),
        body: t('matches.insight.visibilityBody', { count: views }),
      };
    }
    if (shortlisted.length > 0 && sent.length === 0 && received.length === 0) {
      return {
        title: t('matches.insight.reachOutTitle'),
        body: t('matches.insight.reachOutBody', { count: shortlisted.length }),
      };
    }
    if (myMatches.length > 0 && received.length === 0) {
      return {
        title: t('matches.insight.momentumTitle'),
        body: t('matches.insight.momentumBody'),
      };
    }
    return null;
  }, [dashboard, received.length, myMatches.length, shortlisted.length, sent.length, t]);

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
    toast.success(t('matches.toast.matchRemoved'));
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
      return <EmptyState title={t('matches.empty.pendingTitle')} body={t('matches.empty.pendingBody')} />;
    }
    return renderMatchList(received, {
      mode: 'pending-incoming',
      queue: received,
      source: 'matches-pending',
      subtitle: t('matches.subtitle.interestedInYou'),
      contextTimeFor: (person) => relTime(person.receivedAt),
      showPhotoFor: (person) => canShowPhoto(person),
    });
  };

  const renderSent = () => {
    if (!sent.length) {
      return <EmptyState title={t('matches.empty.sentTitle')} body={t('matches.empty.sentBody')} />;
    }
    return renderMatchList(sent, {
      mode: 'pending-sent',
      queue: sent,
      source: 'matches-sent',
      subtitle: t('matches.subtitle.awaitingResponse'),
      contextTimeFor: (person) => relTime(person.sentAt),
      showPhotoFor: (person) => canShowPhoto({ ...person, interestSent: true }),
    });
  };

  const renderMyMatches = () => {
    if (!myMatches.length) {
      return (
        <EmptyState
          title={t('matches.empty.matchesTitle')}
          body={t('matches.empty.matchesBody')}
        />
      );
    }
    return renderMatchList(myMatches, {
      mode: 'mutual',
      queue: myMatches,
      source: 'matches-mutual',
      subtitle: t('matches.subtitle.mutualMatch'),
      contextTimeFor: (person) => relTime(person.matchedAt || person.acceptedAt),
      showPhotoFor: (person) => canShowPhoto({
        ...person,
        interestSent: true,
        shortlisted: isShortlisted(person),
      }),
    });
  };

  const renderViewed = () => {
    if (!visitors.length) {
      return <EmptyState title={t('matches.empty.viewedTitle')} body={t('matches.empty.viewedBody')} />;
    }
    return renderMatchList(visitors, {
      mode: 'viewer',
      queue: visitors,
      source: 'matches-viewed',
      subtitle: (person) => (
        person.viewedBy === 'family'
          ? t('matches.subtitle.viewedBy', { who: formatViewerWhoLabel(person, t) })
          : t('matches.subtitle.viewedYourProfile')
      ),
      contextTimeFor: (person) => relTime(person.viewedAt || person.lastViewedAt),
      showPhotoFor: (person) => canShowPhoto(person),
    });
  };

  const renderShortlisted = () => {
    if (!shortlisted.length) {
      return <EmptyState title={t('matches.empty.shortlistedTitle')} body={t('matches.empty.shortlistedBody')} />;
    }
    return renderMatchList(shortlisted, {
      mode: 'shortlisted',
      queue: shortlisted,
      source: 'matches-shortlisted',
      contextTimeFor: (person) => relTime(person.shortlistedAt),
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
          <SectionTitle actionLabel={t('matches.seeAll')} onAction={() => {
            if (received.length) setTab('pending');
            else if (myMatches.length) setTab('matches');
            else if (isCandidate) setTab('viewed');
            else setTab('overview');
          }}
          >
            {t('matches.needsAttention')}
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
          <SectionTitle>{t('matches.getStarted')}</SectionTitle>
          <div className={`rounded-2xl border ${shellBorder} ${surface} divide-y divide-[#F0E7DE] dark:divide-border`}>
            {[
              {
                key: 'browse',
                Icon: Sparkles,
                title: t('matches.tips.browseTitle'),
                body: t('matches.tips.browseBody'),
                onClick: () => navigateAppTab(navigate, '/search', { pathname: location.pathname }),
              },
              {
                key: 'send',
                Icon: Heart,
                title: t('matches.tips.sendTitle'),
                body: t('matches.tips.sendBody'),
                onClick: () => navigateAppTab(navigate, '/search', { pathname: location.pathname }),
              },
              {
                key: 'shortlist',
                Icon: BookmarkPlus,
                title: t('matches.tips.shortlistTitle'),
                body: t('matches.tips.shortlistBody'),
                onClick: () => setTab('shortlisted'),
              },
            ].map((tip) => (
              <button
                key={tip.key}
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
          <SectionTitle actionLabel={t('matches.seeAll')} onAction={() => setTab('pending')}>
            {t('matches.interestedInYou')}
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
            <X className="w-4 h-4" /> {t('matches.backToMatches')}
          </button>
          <h2 className={`text-lg font-semibold ${textHeading}`}>{t('matches.safety.blockedTitle')}</h2>
          {renderSimpleList(
            blockedItems.map((item) => ({ ...item, name: item.fullName, viewedAt: item.blockedAt })),
            t('matches.safety.blockedEmptyTitle'),
            t('matches.safety.blockedEmptyBody'),
            {
              forcePhoto: true,
              source: 'matches-blocked',
              timeKey: 'blockedAt',
              actionLabel: t('matches.safety.unblock'),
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
            <X className="w-4 h-4" /> {t('matches.backToMatches')}
          </button>
          <h2 className={`text-lg font-semibold ${textHeading}`}>{t('matches.safety.hiddenTitle')}</h2>
          {renderSimpleList(
            hiddenItems.map((item) => ({
              ...item,
              name: item.fullName,
              photo: item.photoUrl,
              viewedAt: item.updatedAt || item.createdAt,
            })),
            t('matches.safety.hiddenEmptyTitle'),
            t('matches.safety.hiddenEmptyBody'),
            {
              forcePhoto: true,
              source: 'matches-hidden',
              timeKey: 'viewedAt',
              actionLabel: t('matches.safety.unhide'),
              onAction: (person) => unhide(person),
            },
          )}
        </div>
      );
    }
    return (
      <div className="space-y-3">
        <button type="button" onClick={() => setSafetyView(null)} className={`text-sm font-semibold inline-flex items-center gap-1 ${textBrand}`}>
          <X className="w-4 h-4" /> {t('matches.backToMatches')}
        </button>
        <h2 className={`text-lg font-semibold ${textHeading}`}>{t('matches.safety.reportedTitle')}</h2>
        {renderSimpleList(
          reportedItems.map((item) => ({
            ...item,
            name: item.fullName,
            viewedAt: item.reportedAt,
            occupation: item.isResolved ? t('matches.safety.resolved') : (item.reason || t('matches.safety.reported')),
          })),
          t('matches.safety.reportedEmptyTitle'),
          t('matches.safety.reportedEmptyBody'),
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
    if (tab === 'overview') return renderOverview();
    if (tab === 'pending') return renderPending();
    if (tab === 'sent') return renderSent();
    if (tab === 'viewed') return renderViewed();
    if (tab === 'matches') return renderMyMatches();
    if (tab === 'shortlisted') return renderShortlisted();
    return null;
  })();

  return (
    <div className={`wani-app-shell flex overflow-hidden ${pageBg}`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className={`sticky top-0 z-30 ${headerSurface} shrink-0`}>
          <div className={PAGE_HEADER_SHELL_CLASS}>
            <div className={PAGE_HEADER_ROW_CLASS}>
              <div className="min-w-0 pr-2">
                <h1 className={`${textHeading} font-semibold text-[2.15rem] leading-none tracking-tight`}>
                  {t('matches.pageTitle')}
                </h1>
              </div>
              <div className={`${HEADER_ACTIONS_CLASS} relative`}>
                <NotificationsPopup />
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className={iconBtnClass(menuOpen)}
                  aria-label={t('matches.menuAria')}
                  aria-expanded={menuOpen}
                >
                  <MoreVertical className="w-7 h-7" strokeWidth={1.7} />
                </button>
                {menuOpen ? (
                  <>
                    <button type="button" className="fixed inset-0 z-40" aria-label={t('matches.closeMenuAria')} onClick={() => setMenuOpen(false)} />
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
                        {t('matches.safety.menuHidden')}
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
                        {t('matches.safety.menuBlocked')}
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
                        {t('matches.safety.menuReported')}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>

            {!safetyView ? (
              <div className={SECTION_CHIP_ROW_WRAP_CLASS}>
                <div
                  className={SECTION_CHIP_ROW_CLASS}
                  role="tablist"
                  aria-label={t('matches.sectionsAria')}
                >
                  {visibleMatchTabs.map((item) => {
                    const active = tab === item.id;
                    const fingerprint = item.activityKey
                      ? (sectionFingerprints[item.activityKey] || '')
                      : '';
                    const hasUnseenActivity = Boolean(
                      item.activityKey
                      && !active
                      && fingerprint
                      && fingerprint !== (sectionSeenMap[item.activityKey] || ''),
                    );
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTab(item.id)}
                        aria-label={hasUnseenActivity ? t('matches.newActivityAria', { label: item.ariaLabel }) : item.ariaLabel}
                        className={teamsTabClass(active)}
                        style={active ? { background: PRIMARY_BTN } : undefined}
                      >
                        <span className="relative inline-flex items-center justify-center">
                          <item.Icon className={SECTION_CHIP_ICON_CLASS} strokeWidth={active ? 2.25 : 2} />
                          {hasUnseenActivity ? (
                            <span
                              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#C45C5C] ring-2 ring-[#F7F3EE] dark:ring-background"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                        <span
                          className={`w-full text-center font-semibold whitespace-nowrap tracking-tight leading-none ${
                            active ? 'text-white' : ''
                          }`}
                          style={SECTION_CHIP_LABEL_STYLE}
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
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-y-none px-4 pt-3 pb-4"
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

        <AppNavbar />
      </div>
    </div>
  );
}
