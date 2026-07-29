import { useState, useRef, useEffect, useMemo, useId } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight, X, Lock, Briefcase, Sparkles, MapPin,
  BadgeCheck, Heart, Check, Handshake, Users, Ruler, ShieldAlert,
  Camera, UserRound, ShieldCheck, Send,
  Eye, Star, MessageCircle, Lightbulb, TrendingUp,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import {
  AppNavbar,
  BrandNavLockup,
  LanguageToggle,
} from '../common/navbar';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { useAuthContext } from '../../context/AuthContext';
import { getHomeDashboard } from '../../services/dashboardService';
import { setProfileInteraction } from '../../services/interactionsService';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { BiodataImportButton } from '../components/biodata-import/BiodataImportDialog';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { resendMyInvite } from '../../services/inviteService';
import toast from 'react-hot-toast';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';

const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;

const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';
const innerWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';
const pageBg = 'bg-[#FBF7F2] dark:bg-[#141726]';
const LIST_LIMIT = 8;

function formatViewedAt(value, t) {
  if (!value) return t('home.profileVisitors.viewedRecently');
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return t('home.profileVisitors.viewedRecently');
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) return t('home.profileVisitors.viewedJustNow');
  if (mins < 60) return t('home.profileVisitors.viewedMinutesAgo', { count: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t('home.profileVisitors.viewedHoursAgo', { count: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t('home.profileVisitors.viewedDaysAgo', { count: days });
  return t('home.profileVisitors.viewedOnDate', {
    date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
  });
}

function resolveProfileId(profile) {
  return profile?.profileId || profile?.id || '';
}

function firstName(fullName) {
  const part = String(fullName || '').trim().split(/\s+/)[0];
  return part || 'there';
}

const PROFILE_FOR_RELATION_FALLBACK = {
  SON: 'Parent',
  DAUGHTER: 'Parent',
  BROTHER: 'Sibling',
  SISTER: 'Sibling',
  RELATIVE: 'Relative',
  FRIEND: 'Friend',
  OTHER: 'Family',
};

function formatHeightLabel(height) {
  const value = String(height || '').trim();
  if (!value) return '';
  if (/cm|ft|'|"/i.test(value)) return value;
  if (/^\d{2,3}$/.test(value)) return `${value} cm`;
  return value;
}

function formatManagedByLabel(profile) {
  const profileForKey = String(profile?.profileFor || '').trim().toUpperCase();
  const community = String(profile?.managedByCommunity || '').trim();
  if (!profileForKey || profileForKey === 'SELF') {
    return community ? `Self-managed · Via ${community}` : 'Self-managed';
  }
  const relation =
    String(profile?.creatorRelation || '').trim()
    || (profileForKey === 'OTHER' ? String(profile?.profileForOther || '').trim() : '')
    || PROFILE_FOR_RELATION_FALLBACK[profileForKey]
    || 'Family';
  return `Managed by ${relation}`;
}

function formatCityLabel(location) {
  const value = String(location || '').trim();
  if (!value) return '';
  return value.split(',')[0].trim() || value;
}

function greetingForHour(hour, name, t) {
  if (hour < 12) {
    return t('home.greeting.morning', { name, defaultValue: `Good morning, ${name}` });
  }
  if (hour < 17) {
    return t('home.greeting.afternoon', { name, defaultValue: `Good afternoon, ${name}` });
  }
  return t('home.greeting.evening', { name, defaultValue: `Good evening, ${name}` });
}

function formatPersonMeta(person) {
  const heightLabel = person?.height
    ? (/cm|ft|'|"/i.test(String(person.height)) ? String(person.height) : `${person.height} cm`)
    : '';
  return [person?.age, person?.location, heightLabel].filter(Boolean).join(' · ');
}

function isViewedToday(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return date >= start;
}

const DAILY_TIPS = [
  {
    title: 'Daily tip',
    body: 'Reply to new interests within a day — faster replies usually lead to better conversations.',
  },
  {
    title: 'Daily tip',
    body: 'A clear primary photo helps families decide quickly. Keep your first photo well-lit and recent.',
  },
  {
    title: 'Daily tip',
    body: 'Complete education and family details — profiles with both get more serious shortlists.',
  },
  {
    title: 'Daily tip',
    body: 'Shortlist thoughtfully. Saving a few strong matches beats browsing without action.',
  },
  {
    title: 'Daily tip',
    body: 'Verified profiles tend to get more trust. Finish verification when you can.',
  },
  {
    title: 'Daily tip',
    body: 'Update your city and occupation if they changed — stale details lower match quality.',
  },
  {
    title: 'Daily tip',
    body: 'Send a short, respectful interest note when you open a conversation.',
  },
];

function activityIconMeta(kind) {
  switch (kind) {
    case 'viewed':
      return { Icon: Eye, tone: 'bg-[#EDE9FE] text-[#6D28D9] dark:bg-[#2a2440] dark:text-[#C4B5FD]' };
    case 'interest':
      return { Icon: Heart, tone: 'bg-[#FCE7F3] text-[#BE185D] dark:bg-[#3a1f2e] dark:text-[#F9A8D4]' };
    case 'accepted':
      return { Icon: MessageCircle, tone: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#1e2f28] dark:text-[#86EFAC]' };
    case 'shortlisted':
      return { Icon: Star, tone: 'bg-[#FEF3C7] text-[#B45309] dark:bg-[#3a2f1a] dark:text-[#FCD34D]' };
    case 'verified':
      return { Icon: BadgeCheck, tone: 'bg-[#DCFCE7] text-[#15803D] dark:bg-[#1e2f28] dark:text-[#86EFAC]' };
    case 'updated':
      return { Icon: Check, tone: 'bg-[#E0F2FE] text-[#0369A1] dark:bg-[#1a2a38] dark:text-[#7DD3FC]' };
    default:
      return { Icon: Sparkles, tone: 'bg-[#FDF8F3] text-[#6B1428] dark:bg-[#252a3f] dark:text-[#E8D5A3]' };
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

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

/** Diamond solitaire mark — gold band + sparkle motion for Wedding mode. */
function DiamondRingMark({ className = 'w-6 h-6', animate = true, size = 24 }) {
  const reactId = useId().replace(/:/g, '');
  const goldId = `waniRingGold-${reactId}`;
  const diamondId = `waniDiamond-${reactId}`;
  const glowId = `waniDiamondGlow-${reactId}`;

  return (
    <motion.span
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      animate={animate ? { y: [0, -1.2, 0], rotate: [0, -4, 3, 0] } : undefined}
      transition={animate ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' } : undefined}
    >
      <svg viewBox="0 0 32 32" width={size} height={size} className="overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={goldId} x1="4" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F3E0A8" />
            <stop offset="35%" stopColor="#D4AF37" />
            <stop offset="70%" stopColor="#B8860B" />
            <stop offset="100%" stopColor="#8A6A14" />
          </linearGradient>
          <linearGradient id={diamondId} x1="12" y1="2" x2="20" y2="12" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#E8F4FF" />
            <stop offset="100%" stopColor="#9EC5E8" />
          </linearGradient>
          <radialGradient id={glowId} cx="50%" cy="40%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#CDE4F8" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#CDE4F8" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="16" cy="8.5" rx="5.5" ry="4" fill={`url(#${glowId})`} opacity="0.85" />

        <path
          d="M8.2 18.2c0 4.7 3.5 8.3 7.8 8.3s7.8-3.6 7.8-8.3c0-2.1-.7-4-1.9-5.5"
          fill="none"
          stroke={`url(#${goldId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M10.1 14.2c-1.4 1.5-2.2 3.5-2.2 5.7 0 4.2 3.1 7.4 7.1 7.4"
          fill="none"
          stroke="#F8E7B0"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.55"
        />

        <path d="M12.4 11.2 L14.2 8.2" stroke="#C4A052" strokeWidth="1.15" strokeLinecap="round" />
        <path d="M19.6 11.2 L17.8 8.2" stroke="#C4A052" strokeWidth="1.15" strokeLinecap="round" />
        <path d="M16 12.2 L16 9.1" stroke="#C4A052" strokeWidth="1.1" strokeLinecap="round" />

        <path d={`M16 3.2 L20.4 8.4 L16 11.6 L11.6 8.4 Z`} fill={`url(#${diamondId})`} stroke="#FFFFFF" strokeWidth="0.35" />
        <path d="M16 3.2 L16 11.6 L11.6 8.4 Z" fill="#B8D7F0" opacity="0.35" />
        <path d="M16 3.2 L20.4 8.4 L16 11.6 Z" fill="#FFFFFF" opacity="0.28" />
        <path d="M13.2 7.6 L16 3.8 L18.8 7.6 Z" fill="#FFFFFF" opacity="0.55" />
      </svg>

      <motion.span
        className="pointer-events-none absolute -top-0.5 right-0 text-[#F8F1D0]"
        animate={animate ? { opacity: [0.2, 1, 0.2], scale: [0.7, 1.15, 0.7] } : undefined}
        transition={animate ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : undefined}
        aria-hidden
      >
        <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor">
          <path d="M4 0 L4.6 3.4 L8 4 L4.6 4.6 L4 8 L3.4 4.6 L0 4 L3.4 3.4 Z" />
        </svg>
      </motion.span>
      <motion.span
        className="pointer-events-none absolute bottom-0.5 left-0 text-[#E8D5A3]"
        animate={animate ? { opacity: [0.15, 0.9, 0.15], scale: [0.65, 1.05, 0.65] } : undefined}
        transition={animate ? { duration: 1.9, repeat: Infinity, ease: 'easeInOut', delay: 0.45 } : undefined}
        aria-hidden
      >
        <svg width="6" height="6" viewBox="0 0 8 8" fill="currentColor">
          <path d="M4 0 L4.6 3.4 L8 4 L4.6 4.6 L4 8 L3.4 4.6 L0 4 L3.4 3.4 Z" />
        </svg>
      </motion.span>
    </motion.span>
  );
}

export function HomeScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, logout, profileId } = useAuthContext();
  const [showLogout, setShowLogout] = useState(false);
  const [sheet, setSheet] = useState(''); // pending | viewed | shortlisted
  const [visitorsPage, setVisitorsPage] = useState(1);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resendingInvite, setResendingInvite] = useState(false);
  const [pendingInterestId, setPendingInterestId] = useState('');
  const [pendingRequestId, setPendingRequestId] = useState('');
  const [interestArm, setInterestArm] = useState(null);
  const [showWeddingSoon, setShowWeddingSoon] = useState(false);
  const interestArmTimerRef = useRef(null);
  const commitInterestRef = useRef(null);
  const interestCommitInFlightRef = useRef(new Set());
  const INTEREST_ARM_MS = 4000;

  const openProfile = (targetProfileId, profileName, queueList = null, source = 'home') => {
    if (!targetProfileId) return;
    setSheet('');
    navigate(
      buildProfilePath(profileName, targetProfileId),
      {
        state: buildProfileNavState({
          profileId: targetProfileId,
          matchQueue: queueList,
          matchQueueSource: source,
        }),
      },
    );
  };

  const canShowPhoto = (photoVisibility = 'MATCHES', hasInteraction = false) => (
    canShowProfilePhotos({
      photoVisibility,
      isMatch: Boolean(hasInteraction),
    })
  );

  const pickFirst = (...values) => values.find((value) => value !== undefined && value !== null && String(value).trim() !== '') || '';
  const isPlaceholderValue = (value) => {
    const normalized = String(value || '').trim().toLowerCase();
    return normalized === 'not specified' || normalized === 'location not set' || normalized === 'n/a' || normalized === 'na';
  };
  const cleanMetaValue = (value) => {
    const result = String(value || '').trim();
    return result && !isPlaceholderValue(result) ? result : '';
  };

  const normalizeProfile = (profile) => ({
    ...profile,
    profileId: resolveProfileId(profile),
    id: resolveProfileId(profile),
    name: pickFirst(
      profile?.name,
      profile?.fullName,
      profile?.displayName,
      profile?.candidateFullName,
      profile?.profile?.candidateFullName,
      profile?.profile?.name,
      t('home.profileFallbackName', { defaultValue: 'Profile' }),
    ),
    age: profile?.age ?? profile?.profileAge ?? null,
    location: cleanMetaValue(pickFirst(
      profile?.location,
      profile?.city,
      profile?.currentCity,
      profile?.profile?.location,
      profile?.profile?.currentCity,
    )),
    occupation: cleanMetaValue(pickFirst(
      profile?.occupation,
      profile?.profession,
      profile?.jobTitle,
      profile?.employmentTitle,
      profile?.profile?.occupation,
      profile?.profile?.profession,
    )),
    companyName: cleanMetaValue(pickFirst(
      profile?.companyName,
      profile?.company,
      profile?.employer,
      profile?.profile?.companyName,
    )),
    height: cleanMetaValue(pickFirst(
      profile?.height,
      profile?.heightCm,
      profile?.profile?.height,
      profile?.profile?.heightCm,
    )),
    education: cleanMetaValue(pickFirst(
      profile?.education,
      profile?.degree,
      profile?.profile?.education,
    )),
    community: cleanMetaValue(pickFirst(
      profile?.community,
      profile?.caste,
      profile?.subCaste,
      profile?.profile?.community,
    )),
    photo: pickFirst(
      profile?.photo,
      profile?.profilePhoto,
      profile?.avatarUrl,
      profile?.avatar,
      profile?.profile?.photo,
      profile?.profile?.avatarUrl,
    ),
    photoVisibility: profile?.photoVisibility || 'MATCHES',
    liked: Boolean(profile?.liked),
    shortlisted: Boolean(profile?.shortlisted),
    interestSent: Boolean(profile?.interestSent),
    interestReceived: Boolean(profile?.interestReceived),
    denied: Boolean(profile?.denied),
    skipped: Boolean(profile?.skipped),
    verified: Boolean(profile?.verified),
    compatibility: typeof profile?.compatibility === 'number' ? profile.compatibility : null,
    lastSeenAt: profile?.lastSeenAt || null,
    showLastSeen: Boolean(profile?.showLastSeen),
    candidateUserId: profile?.candidateUserId || null,
    createdByUserId: profile?.createdByUserId || null,
    profileFor: profile?.profileFor || 'SELF',
    creatorRelation: profile?.creatorRelation || '',
    profileForOther: profile?.profileForOther || '',
    managedByCommunity: profile?.managedByCommunity || null,
  });

  const role = user?.role || dashboard?.role || 'CANDIDATE';
  const displayName = user?.fullName || user?.name || 'User';
  const greetName = firstName(displayName);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const data = await getHomeDashboard();
        if (mounted) setDashboard(data);
      } catch (e) {
        if (!mounted) return;
        const msg = e?.response?.data?.message || e?.message || 'Unable to load dashboard';
        setError(typeof msg === 'string' ? msg : 'Unable to load dashboard');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('waniconnect.postSignupInviteToast');
      if (!raw) return;
      sessionStorage.removeItem('waniconnect.postSignupInviteToast');
      const payload = JSON.parse(raw);
      const email = payload?.email;
      if (!email) return;
      toast.success(
        t('home.creatorInvite.justSent', {
          email,
          name: payload?.name || 'the candidate',
          defaultValue: `Invitation sent to ${email}. After they join, both of you can access the same profile.`,
        }),
        { duration: 6000 },
      );
    } catch {
      // ignore
    }
  }, [t]);

  const profileVisitors = useMemo(
    () => (Array.isArray(dashboard?.profileVisitors) ? dashboard.profileVisitors : []).map(normalizeProfile),
    [dashboard],
  );

  const suggestions = dashboard?.suggestions || {};
  const todayChoice = useMemo(() => {
    const pool = [
      ...(Array.isArray(suggestions?.todayBestMatches) ? suggestions.todayBestMatches : []),
      ...(Array.isArray(dashboard?.topCompatibilityToday) ? dashboard.topCompatibilityToday : []),
      ...(Array.isArray(suggestions?.highlyCompatible) ? suggestions.highlyCompatible : []),
      ...(Array.isArray(suggestions?.newThisWeek) ? suggestions.newThisWeek : []),
      ...(Array.isArray(suggestions?.mostActiveNearby) ? suggestions.mostActiveNearby : []),
    ]
      .map(normalizeProfile)
      .filter((item, index, arr) => item.profileId && arr.findIndex((x) => x.profileId === item.profileId) === index);
    return pool
      .slice()
      .sort((a, b) => {
        const aPending = a.interestReceived && !a.interestSent ? 1 : 0;
        const bPending = b.interestReceived && !b.interestSent ? 1 : 0;
        if (bPending !== aPending) return bPending - aPending;
        return (Number(b.compatibility) || -1) - (Number(a.compatibility) || -1);
      })[0] || null;
  }, [dashboard]);

  const interestRequests = useMemo(
    () => (Array.isArray(dashboard?.interestRequests) ? dashboard.interestRequests : [])
      .map(normalizeProfile)
      .slice(0, LIST_LIMIT),
    [dashboard],
  );
  const acceptedRequests = useMemo(
    () => (Array.isArray(dashboard?.acceptedRequests) ? dashboard.acceptedRequests : [])
      .map(normalizeProfile)
      .slice(0, LIST_LIMIT),
    [dashboard],
  );
  const shortlistedProfiles = useMemo(
    () => (Array.isArray(dashboard?.shortlistedProfiles) ? dashboard.shortlistedProfiles : [])
      .map((profile) => normalizeProfile({ ...profile, shortlisted: true }))
      .slice(0, LIST_LIMIT),
    [dashboard],
  );

  const completeness = Array.isArray(dashboard?.completeness) ? dashboard.completeness : [];
  const matchingGaps = Array.isArray(dashboard?.matchingGaps) ? dashboard.matchingGaps : [];
  const showFinishMatching = matchingGaps.length > 0;
  const biodataIncomplete = completeness.some(
    (item) => ['personal', 'career', 'family'].includes(item.key) && !item.done,
  );
  const photosIncomplete = completeness.some((item) => item.key === 'photos' && !item.done);
  const creatorInvite = dashboard?.creatorInvite || null;
  const showCreatorInviteBanner = role === 'CREATOR' && creatorInvite && !creatorInvite.isClaimed;

  const aiTip = useMemo(() => {
    if (biodataIncomplete) {
      return {
        kind: 'biodata',
        line1: t('home.tip.biodataLine1', { defaultValue: 'Upload your biodata' }),
        line2: t('home.tip.biodataLine2', {
          defaultValue: "We'll map your details into the profile for you to review.",
        }),
        cta: t('home.tip.upload', { defaultValue: 'Upload' }),
      };
    }
    if (photosIncomplete) {
      return {
        kind: 'photos',
        line1: t('home.tip.photosLine1', { defaultValue: 'Add 2 more photos to get' }),
        line2: t('home.tip.photosLine2', { defaultValue: '3x more response' }),
        cta: t('home.tip.improve', { defaultValue: 'Improve' }),
        onClick: () => navigate('/profile/me/edit'),
      };
    }
    return null;
  }, [biodataIncomplete, photosIncomplete, navigate, t]);

  const viewedYouTodayCount = useMemo(
    () => profileVisitors.filter((visitor) => isViewedToday(visitor.viewedAt || visitor.lastViewedAt)).length,
    [profileVisitors],
  );

  const greetingSubtitle = useMemo(() => {
    if (viewedYouTodayCount > 0) {
      return t('home.greeting.viewedToday', {
        count: viewedYouTodayCount,
        defaultValue: viewedYouTodayCount === 1
          ? '1 person viewed you today'
          : `${viewedYouTodayCount} people viewed you today`,
      });
    }
    if (interestRequests.length > 0) {
      return t('home.greeting.interestsWaiting', {
        count: interestRequests.length,
        defaultValue: interestRequests.length === 1
          ? '1 new interest is waiting'
          : `${interestRequests.length} new interests are waiting`,
      });
    }
    const weeklyViews = Number(dashboard?.profileAnalytics?.weeklyViews ?? 0);
    if (weeklyViews > 0) {
      return t('home.greeting.viewedWeek', {
        count: weeklyViews,
        defaultValue: weeklyViews === 1
          ? '1 person viewed you this week'
          : `${weeklyViews} people viewed you this week`,
      });
    }
    const matchCount = Number(dashboard?.stats?.totalMatches ?? dashboard?.totals?.searchableProfiles ?? 0);
    if (matchCount > 0) {
      return t('home.greeting.poolReady', {
        count: matchCount,
        defaultValue: `${matchCount} profiles in your match pool`,
      });
    }
    return t('home.greeting.ready', { defaultValue: "Your home for today's matches" });
  }, [viewedYouTodayCount, interestRequests.length, dashboard, t]);

  const dailyTip = DAILY_TIPS[new Date().getDay() % DAILY_TIPS.length];
  const weeklyInsight = useMemo(() => {
    const analytics = dashboard?.profileAnalytics;
    const quality = dashboard?.matchQuality;
    const signal = dashboard?.statSignals?.profileViews;
    const qualitySummary = quality?.summary && !/no matches available/i.test(quality.summary)
      ? quality.summary
      : null;
    if (qualitySummary) {
      return {
        title: t('home.insights.weeklyTitle', { defaultValue: 'Weekly matchmaking insight' }),
        body: qualitySummary,
        meta: quality.highlyCompatibleMatches > 0
          ? t('home.insights.highQuality', {
            count: quality.highlyCompatibleMatches,
            defaultValue: `${quality.highlyCompatibleMatches} high-quality matches nearby`,
          })
          : null,
      };
    }
    if (signal?.insight) {
      return {
        title: t('home.insights.weeklyTitle', { defaultValue: 'Weekly matchmaking insight' }),
        body: signal.insight,
        meta: signal.deltaLabel || null,
      };
    }
    if (analytics?.summary) {
      return {
        title: t('home.insights.weeklyTitle', { defaultValue: 'Weekly matchmaking insight' }),
        body: analytics.summary,
        meta: analytics.weeklyViews > 0
          ? t('home.insights.weeklyViews', {
            count: analytics.weeklyViews,
            defaultValue: `${analytics.weeklyViews} profile views this week`,
          })
          : null,
      };
    }
    return {
      title: t('home.insights.weeklyTitle', { defaultValue: 'Weekly matchmaking insight' }),
      body: t('home.insights.weeklyFallback', {
        defaultValue: 'Stay active this week — profiles that engage daily tend to get better introductions.',
      }),
      meta: null,
    };
  }, [dashboard, t]);

  const photosDone = completeness.some((item) => item.key === 'photos' && item.done);
  const personalDone = completeness.some((item) => item.key === 'personal' && item.done);
  const aboutDone = completeness.some((item) => item.key === 'about' && item.done);
  const interestsSentCount = Number(dashboard?.stats?.interestsSent ?? 0);
  const journeySteps = [
    {
      key: 'created',
      label: t('home.journey.created', { defaultValue: 'Profile' }),
      done: true,
      icon: UserRound,
    },
    {
      key: 'photos',
      label: t('home.journey.photos', { defaultValue: 'Photos' }),
      done: photosDone,
      icon: Camera,
    },
    {
      key: 'details',
      label: t('home.journey.details', { defaultValue: 'Details' }),
      done: personalDone || aboutDone,
      icon: Sparkles,
    },
    {
      key: 'verified',
      label: t('home.journey.verified', { defaultValue: 'Verified' }),
      done: Boolean(user?.phoneVerified || user?.emailVerified || dashboard?.stats?.profileScore >= 80),
      icon: ShieldCheck,
    },
    {
      key: 'interest',
      label: t('home.journey.interest', { defaultValue: 'Interest' }),
      done: interestsSentCount > 0 || acceptedRequests.length > 0,
      icon: Send,
    },
  ];
  const journeyNextIndex = journeySteps.findIndex((step) => !step.done);
  const showJourney = journeyNextIndex !== -1;

  const recentActivities = useMemo(() => {
    const items = [];
    if (interestRequests[0]) {
      items.push({
        key: `interest-${interestRequests[0].profileId}`,
        kind: 'interest',
        text: t('home.activity.receivedInterest', {
          name: interestRequests[0].name,
          defaultValue: `New interest received from ${interestRequests[0].name}`,
        }),
        time: t('home.activity.recently', { defaultValue: 'Recently' }),
        onClick: () => setSheet('pending'),
      });
    }
    if (acceptedRequests[0] && role === 'CANDIDATE') {
      items.push({
        key: `accepted-${acceptedRequests[0].profileId}`,
        kind: 'accepted',
        text: t('home.activity.readyChat', {
          name: acceptedRequests[0].name,
          defaultValue: `Interest accepted — you can chat with ${acceptedRequests[0].name}`,
        }),
        time: t('home.activity.recently', { defaultValue: 'Recently' }),
        onClick: () => navigate(`/chat/${acceptedRequests[0].profileId}`),
      });
    }
    if (profileVisitors[0]) {
      items.push({
        key: `visitor-${profileVisitors[0].profileId}`,
        kind: 'viewed',
        text: t('home.activity.viewedYou', {
          name: profileVisitors[0].name,
          defaultValue: `${profileVisitors[0].name} viewed your profile`,
        }),
        time: formatViewedAt(profileVisitors[0].viewedAt || profileVisitors[0].lastViewedAt, t),
        onClick: () => openProfile(profileVisitors[0].profileId, profileVisitors[0].name, profileVisitors, 'home-visitors'),
      });
    }
    if (shortlistedProfiles[0]) {
      items.push({
        key: `shortlist-${shortlistedProfiles[0].profileId}`,
        kind: 'shortlisted',
        text: t('home.activity.youShortlisted', {
          name: shortlistedProfiles[0].name,
          defaultValue: `You shortlisted ${shortlistedProfiles[0].name}`,
        }),
        time: t('home.activity.recently', { defaultValue: 'Recently' }),
        onClick: () => setSheet('shortlisted'),
      });
    }
    const apiActivities = (Array.isArray(dashboard?.activities) ? dashboard.activities : [])
      .filter((item) => item?.text && !/start liking or shortlisting/i.test(String(item.text)))
      .slice(0, 5)
      .map((item, index) => ({
        key: `api-${index}-${item.text}`,
        kind: inferActivityKind(item.text),
        text: item.text,
        time: item.time || t('home.activity.recently', { defaultValue: 'Recently' }),
        onClick: null,
      }));
    for (const item of apiActivities) {
      if (items.length >= 5) break;
      if (items.some((existing) => existing.text === item.text)) continue;
      items.push(item);
    }
    return items.slice(0, 5);
  }, [dashboard, interestRequests, acceptedRequests, profileVisitors, shortlistedProfiles, role, navigate, openProfile, t]);

  const visitorsPageSize = 8;
  const totalVisitorsPages = Math.max(1, Math.ceil(profileVisitors.length / visitorsPageSize));
  const modalVisitors = profileVisitors.slice(
    (visitorsPage - 1) * visitorsPageSize,
    visitorsPage * visitorsPageSize,
  );

  useEffect(() => {
    if (sheet !== 'viewed') return;
    setVisitorsPage((prev) => Math.min(prev, totalVisitorsPages));
  }, [sheet, totalVisitorsPages]);

  const refreshDashboard = async () => {
    const data = await getHomeDashboard();
    setDashboard(data);
  };

  const handleResendInvite = async () => {
    if (!creatorInvite?.profileId || resendingInvite) return;
    setResendingInvite(true);
    try {
      await resendMyInvite(creatorInvite.profileId);
      toast.success(t('home.creatorInvite.resent'));
      await refreshDashboard();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('home.creatorInvite.resendFailed');
      toast.error(typeof msg === 'string' ? msg : t('home.creatorInvite.resendFailed'));
    } finally {
      setResendingInvite(false);
    }
  };

  const clearInterestArm = () => {
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setInterestArm(null);
  };

  const commitInterestChange = async (targetProfileId, nextActive) => {
    if (!targetProfileId || interestCommitInFlightRef.current.has(targetProfileId)) return;
    if (showFinishMatching) {
      handleMatchingFieldsRequiredError(
        { response: { data: { code: 'MATCHING_FIELDS_REQUIRED' } } },
        navigate,
      );
      return;
    }
    interestCommitInFlightRef.current.add(targetProfileId);
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setError('');
    setPendingInterestId(targetProfileId);
    try {
      await setProfileInteraction(targetProfileId, 'INTEREST', nextActive);
      await refreshDashboard();
    } catch (e) {
      if (handleMatchingFieldsRequiredError(e, navigate)) return;
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      interestCommitInFlightRef.current.delete(targetProfileId);
      setPendingInterestId('');
      clearInterestArm();
    }
  };
  commitInterestRef.current = commitInterestChange;

  const armInterestConfirm = (event, match) => {
    event?.stopPropagation?.();
    const targetProfileId = match?.profileId || match?.id;
    if (!targetProfileId || pendingInterestId) return;
    const nextActive = !Boolean(match?.interestSent);
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    setInterestArm({ id: targetProfileId, nextActive });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      commitInterestRef.current?.(targetProfileId, nextActive);
    }, INTEREST_ARM_MS);
  };

  useEffect(() => () => {
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
  }, []);

  const confirmArmedInterest = (event, match) => {
    event?.stopPropagation?.();
    const targetProfileId = match?.profileId || match?.id;
    if (!targetProfileId) return;
    const nextActive = interestArm?.id === targetProfileId
      ? interestArm.nextActive
      : !Boolean(match?.interestSent);
    commitInterestChange(targetProfileId, nextActive);
  };

  const handleAcceptRequest = async (event, request) => {
    event.stopPropagation();
    if (!request?.profileId || pendingRequestId) return;
    setPendingRequestId(request.profileId);
    setError('');
    try {
      await setProfileInteraction(request.profileId, 'SKIP', false);
      await setProfileInteraction(request.profileId, 'INTEREST', true);
      await refreshDashboard();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingRequestId('');
    }
  };

  const handleDenyRequest = async (event, request) => {
    event.stopPropagation();
    if (!request?.profileId || pendingRequestId) return;
    setPendingRequestId(request.profileId);
    setError('');
    try {
      await setProfileInteraction(request.profileId, 'INTEREST', false);
      await setProfileInteraction(request.profileId, 'SKIP', false);
      await setProfileInteraction(request.profileId, 'DENY', true);
      await refreshDashboard();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingRequestId('');
    }
  };

  const renderInterestActions = (person) => (
    <div className="flex items-center gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
              <button
        type="button"
        onClick={(event) => handleDenyRequest(event, person)}
        disabled={pendingRequestId === person.profileId}
        className="w-9 h-9 rounded-full border border-[#E8DDD4] dark:border-[#414861] flex items-center justify-center text-[#9A7229] dark:text-[#8b8fa8] disabled:opacity-50"
        aria-label={t('home.interestRequests.deny')}
      >
        <X className="w-4 h-4" strokeWidth={2.25} />
              </button>
      <button
        type="button"
        onClick={(event) => handleAcceptRequest(event, person)}
        disabled={pendingRequestId === person.profileId}
        className="w-9 h-9 rounded-full flex items-center justify-center text-white disabled:opacity-50"
        style={{ background: primaryBtnGradient }}
        aria-label={t('home.interestRequests.accept')}
      >
        <Check className="w-4 h-4" strokeWidth={2.5} />
      </button>
                    </div>
  );

  const renderSendInterest = (person) => (
    <div className="flex-shrink-0" onClick={(e) => e.stopPropagation()}>
      {interestArm?.id === person.profileId ? (
        <div className="flex rounded-full overflow-hidden border border-[#6B1428]/30">
                      <button
            type="button"
            onClick={(event) => confirmArmedInterest(event, person)}
            disabled={pendingInterestId === person.profileId}
            className="px-2.5 h-9 text-[11px] font-semibold text-white"
            style={{ background: primaryBtnGradient }}
          >
            {t('home.confirmInterest', { defaultValue: 'Confirm' })}
                      </button>
                      <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              clearInterestArm();
            }}
            className={`px-2 h-9 ${innerWell}`}
            aria-label="Cancel"
          >
            <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
      ) : (
                      <button
          type="button"
          onClick={(event) => armInterestConfirm(event, person)}
          disabled={pendingInterestId === person.profileId || person.interestSent}
          className={`w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-50 ${
            person.interestSent ? `${innerWell} border ${shellBorder} ${textHeading}` : 'text-white'
          }`}
          style={!person.interestSent ? { background: primaryBtnGradient } : undefined}
          aria-label={person.interestSent ? t('home.interestSent') : t('home.sendInterest')}
        >
          <Heart className={`w-4 h-4 ${person.interestSent ? 'fill-current' : ''}`} />
                      </button>
                )}
            </div>
  );

  const sheetTitle = {
    pending: t('home.status.pendingTitle', { defaultValue: 'Pending interests' }),
    viewed: t('home.profileVisitors.title', { defaultValue: 'Who viewed you' }),
    shortlisted: t('home.status.shortlistedTitle', { defaultValue: 'Shortlisted' }),
  }[sheet];

  const renderAiSuggestionCard = (tip) => {
    if (!tip) return null;
    const cardClass = `w-full text-left rounded-2xl px-4 py-3.5 relative overflow-hidden border border-[#E8D5A3]/70 dark:border-[#C4A052]/25 bg-[#F6EEF4] dark:bg-[#241c2e]`;
    const titleClass = 'text-sm font-semibold text-[#4A0D1C] dark:text-[#E8D5A3]';
    const line1Class = 'text-[13px] leading-snug text-[#4A0D1C]/90 dark:text-[#c5c8d8]';
    const line2Class = 'text-[15px] font-bold leading-snug text-[#4A0D1C] dark:text-[#e8e9f3] mt-0.5';
    const ctaClass = 'shrink-0 min-h-[34px] px-3.5 rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#414861] text-[12px] font-semibold text-[#4A0D1C] dark:text-[#E8D5A3] inline-flex items-center shadow-sm';

    const header = (
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span className="relative w-5 h-5 shrink-0" aria-hidden>
            <Sparkles className="absolute left-0 top-0 w-3.5 h-3.5 text-[#C45C3E] dark:text-[#E8A878]" />
            <Sparkles className="absolute right-0 bottom-0 w-2.5 h-2.5 text-[#8B6BB5] dark:text-[#C4A052]" />
          </span>
          <p className={titleClass}>
            {t('home.aiSuggestions.title', { defaultValue: 'AI Suggestion' })}
                </p>
              </div>
        <ChevronRight className="w-4 h-4 text-[#9CA3AF] dark:text-[#8b8fa8] shrink-0" />
      </div>
    );

    if (tip.kind === 'biodata') {
      return (
        <div className={cardClass}>
          {header}
          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className={line1Class}>{tip.line1}</p>
              <p className={line2Class}>{tip.line2}</p>
            </div>
                <BiodataImportButton
                  profileId={profileId}
              label={tip.cta}
                  onApplied={refreshDashboard}
              className={`${ctaClass} !rounded-full !min-h-[34px] h-[34px] gap-1.5 [&_span]:!inline`}
              fallback={(
                <button type="button" onClick={() => navigate('/profile/me/edit')} className={ctaClass}>
                  {tip.cta}
                </button>
              )}
                      />
                    </div>
          </div>
      );
    }

    return (
      <button type="button" onClick={tip.onClick} className={cardClass}>
        {header}
        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className={line1Class}>{tip.line1}</p>
            <p className={line2Class}>{tip.line2}</p>
                    </div>
          <span className={ctaClass}>{tip.cta}</span>
                    </div>
                    </button>
    );
  };

  return (
    <div className={`flex h-[100dvh] max-h-[100dvh] overflow-hidden ${pageBg}`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
                </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className={`sticky top-0 z-30 ${pageBg} border-b ${shellBorder} shrink-0`}>
          <div
            className="px-3 sm:px-4 h-14 flex items-center justify-between gap-3"
            style={{ marginTop: 'env(safe-area-inset-top, 0px)' }}
          >
            <BrandNavLockup onClick={() => navigate('/home')} />
            <div className="flex items-center gap-0.5 shrink-0">
              <DarkModeToggle bare />
              <NotificationsPopup />
                </div>
                    </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden pb-[calc(3.75rem+env(safe-area-inset-bottom)+0.75rem)] lg:pb-8">
          <div className="max-w-xl mx-auto px-4 pt-3 sm:pt-4 space-y-4">
            <motion.section
              initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex items-center justify-between gap-2.5"
            >
              <div className="min-w-0 flex-1 pr-1">
                <h1 className={`${textHeading} font-semibold text-[clamp(1.15rem,4.6vw,1.45rem)] leading-tight tracking-tight whitespace-nowrap truncate`}>
                  {greetingForHour(new Date().getHours(), greetName, t)}
                </h1>
                <p className={`${textBody} text-xs mt-1 truncate`}>
                  {greetingSubtitle}
                </p>
                          </div>

                          <div
                className="shrink-0 inline-flex p-1 rounded-[1.15rem] bg-white dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_3px_10px_rgba(61,15,26,0.08)] gap-1"
                role="tablist"
                aria-label={t('home.modeSwitcher.label', { defaultValue: 'App mode' })}
                          >
                        <button
                          type="button"
                  role="tab"
                  aria-selected="true"
                  className="w-[4.35rem] rounded-[0.85rem] px-1 py-1.5 inline-flex flex-col items-center justify-center gap-0.5 text-white"
                  style={{ background: primaryBtnGradient }}
                >
                  <img
                    src={brandLogoMark}
                    alt=""
                    className="w-6 h-6 object-contain"
                    width={24}
                    height={24}
                    decoding="async"
                  />
                  <span className="text-[9px] font-semibold leading-tight text-center">
                    {t('home.modeSwitcher.matrimony', { defaultValue: 'Matrimony' })}
                              </span>
                              </button>
                <motion.button
                                type="button"
                  role="tab"
                  aria-selected="false"
                  onClick={() => setShowWeddingSoon(true)}
                  className="w-[4.5rem] rounded-[0.85rem] px-1 py-1.5 inline-flex flex-col items-center justify-center gap-0.5 text-[#B8860B] relative overflow-hidden"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                >
                                  <motion.span
                    className="absolute inset-0 rounded-[0.85rem] bg-[#C4A052]/15"
                    animate={{ opacity: [0.15, 0.4, 0.15] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    aria-hidden
                  />
                  <DiamondRingMark className="relative z-[1]" size={26} />
                  <span className="relative z-[1] text-[9px] font-semibold leading-tight text-center">
                    {t('home.modeSwitcher.wedding', { defaultValue: 'Wedding' })}
                  </span>
                </motion.button>
                            </div>
            </motion.section>

            {error ? (
              <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3.5 py-3 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                {error}
              </div>
            ) : null}

            <ProfileVerificationCard />

            {showCreatorInviteBanner ? (
              <div className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] p-4`}>
                <p className={`text-sm font-semibold ${textHeading}`}>{t('home.creatorInvite.title', { defaultValue: 'Invite pending' })}</p>
                <p className={`text-sm mt-1 ${textBody}`}>
                  {t('home.creatorInvite.body', {
                    email: creatorInvite?.email || '',
                    defaultValue: `Waiting for ${creatorInvite?.email || 'your invitee'} to join.`,
                  })}
                </p>
                            <button
                              type="button"
                  onClick={() => void handleResendInvite()}
                  disabled={resendingInvite}
                  className={`mt-3 text-sm font-semibold ${textBrand} disabled:opacity-60`}
                >
                  {resendingInvite
                    ? t('home.creatorInvite.resending', { defaultValue: 'Resending…' })
                    : t('home.creatorInvite.resend', { defaultValue: 'Resend invite' })}
                            </button>
                        </div>
            ) : null}

            {aiTip?.kind === 'biodata' ? renderAiSuggestionCard(aiTip) : null}

            {showJourney ? (
            <section className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className={`text-sm font-semibold ${textHeading}`}>
                  {t('home.journey.title', { defaultValue: 'Continue your journey' })}
                </h2>
                      <button
                        type="button"
                        onClick={() => navigate('/profile/me/edit')}
                  className={`text-xs font-semibold inline-flex items-center gap-0.5 ${textBrand}`}
                      >
                  {t('home.journey.view', { defaultValue: 'View journey' })}
                  <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
              <div className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] px-3 py-4`}>
                <div className="flex items-start justify-between gap-1">
                  {journeySteps.map((step, index) => {
                    const Icon = step.icon;
                    const isNext = index === journeyNextIndex;
                        return (
                      <div key={step.key} className="flex-1 min-w-0 flex flex-col items-center text-center relative">
                        {index < journeySteps.length - 1 ? (
                          <span
                            className={`absolute top-[18px] left-[calc(50%+14px)] right-[calc(-50%+14px)] h-px border-t border-dashed ${
                              step.done ? 'border-[#6B1428]/45 dark:border-[#E8D5A3]/50' : 'border-[#E8DDD4] dark:border-[#414861]'
                            }`}
                            aria-hidden
                                        />
                                      ) : null}
                                    <span
                          className={`relative z-[1] w-9 h-9 rounded-full inline-flex items-center justify-center border ${
                            step.done
                              ? 'text-white border-transparent'
                              : isNext
                                ? 'text-[#6B1428] dark:text-[#E8D5A3] border-[#6B1428]/40 dark:border-[#E8D5A3]/40 bg-[#FDF8F3] dark:bg-[#252a3f]'
                                : `${innerWell} border-[#E8DDD4] dark:border-[#414861] ${textBody}`
                          }`}
                          style={step.done ? { background: primaryBtnGradient } : undefined}
                        >
                          {step.done ? <Check className="w-4 h-4" strokeWidth={2.5} /> : <Icon className="w-4 h-4" />}
                                    </span>
                        <p className={`mt-2 text-[10px] leading-tight font-medium px-0.5 ${
                          step.done || isNext ? textHeading : textBody
                        }`}>
                          {step.label}
                        </p>
                                </div>
                    );
                  })}
                              </div>
                            </div>
            </section>
            ) : null}

            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <h2 className={`text-base font-semibold ${textHeading} inline-flex items-center gap-1.5`}>
                  <Sparkles className="w-4 h-4 text-[#B8860B]" />
                  {t('home.todayChoice.title', { defaultValue: "Today's pick for you" })}
                </h2>
                                <button
                                  type="button"
                  onClick={() => navigate('/search')}
                  className={`text-sm font-semibold inline-flex items-center gap-0.5 ${textBrand}`}
                >
                  {t('home.discoverMore', { defaultValue: 'Discover' })}
                  <ChevronRight className="w-4 h-4" />
                                </button>
              </div>

              {loading ? (
                <div className="w-full h-[200px] rounded-2xl bg-[#EFE6DC] dark:bg-[#252a3f] animate-pulse" />
              ) : !todayChoice ? (
                <div className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] px-5 py-8 text-center`}>
                  <Heart className={`w-7 h-7 mx-auto mb-2.5 opacity-40 ${textBrand}`} />
                  <p className={`text-sm font-medium ${textHeading}`}>{t('home.noMatches')}</p>
                  <button
                    type="button"
                    onClick={() => navigate('/search')}
                    className={`mt-3 text-sm font-semibold ${textBrand}`}
                  >
                    {t('home.discoverMore', { defaultValue: 'Discover people' })}
                  </button>
                </div>
              ) : (
                <motion.article
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] overflow-hidden shadow-[0_8px_22px_rgba(61,15,26,0.06)]`}
                >
                  <div className="p-3 flex gap-3.5">
                    <button
                      type="button"
                      className={`relative w-[132px] h-[172px] sm:w-[140px] sm:h-[184px] rounded-xl overflow-hidden shrink-0 ${innerWell}`}
                      onClick={() => openProfile(todayChoice.profileId, todayChoice.name, [todayChoice], 'home-today')}
                      aria-label={todayChoice.name}
                    >
                      {canShowPhoto(todayChoice.photoVisibility, todayChoice.liked || todayChoice.shortlisted || todayChoice.interestSent) ? (
                        todayChoice.photo ? (
                          <ImageWithFallback src={todayChoice.photo} alt="" className="absolute inset-0 w-full h-full object-cover object-[center_18%]" />
                        ) : (
                          <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" showLabel={false} iconClassName="w-8 h-8" />
                        )
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <Lock className="w-6 h-6 text-[#C4A052]" />
                        </span>
                      )}
                      {typeof todayChoice.compatibility === 'number' ? (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[11px] font-bold text-[#E8D5A3] bg-black/45 backdrop-blur-sm">
                          {Math.round(todayChoice.compatibility)}%
                        </span>
                      ) : null}
                    </button>

                    <div className="min-w-0 flex-1 flex flex-col self-stretch">
                      {(() => {
                        const managedBy = formatManagedByLabel(todayChoice);
                        const city = formatCityLabel(todayChoice.location);
                        const heightLabel = formatHeightLabel(todayChoice.height);
                        const occupationLine = [todayChoice.occupation, todayChoice.companyName]
                          .filter(Boolean)
                          .join(' · ');
                        return (
                          <>
                            <button
                              type="button"
                              className="text-left min-w-0 w-full"
                              onClick={() => openProfile(todayChoice.profileId, todayChoice.name, [todayChoice], 'home-today')}
                            >
                              <p className={`w-full text-[15px] font-semibold leading-tight ${textHeading} flex items-center gap-1.5 min-w-0`}>
                                <span className="truncate min-w-0">
                                  {todayChoice.name}{todayChoice.age != null ? `, ${todayChoice.age}` : ''}
                                </span>
                                <span
                                  className="shrink-0 inline-flex items-center justify-center"
                                  aria-label={todayChoice.verified ? 'Verified' : 'Not verified'}
                                >
                                  {todayChoice.verified ? (
                                    <BadgeCheck className="w-5 h-5 text-white fill-[#22C55E]" strokeWidth={2} aria-hidden="true" />
                                  ) : (
                                    <ShieldAlert className="w-5 h-5 text-white fill-[#EF4444]" strokeWidth={2} aria-hidden="true" />
                                  )}
                                </span>
                              </p>

                              {heightLabel ? (
                                <p className={`mt-1.5 w-full text-[12px] truncate ${textBody} flex items-center gap-1.5`}>
                                  <Ruler className={`w-3.5 h-3.5 shrink-0 ${textBrand}`} />
                                  <span className="truncate">{heightLabel}</span>
                                </p>
                              ) : null}

                              <p className={`mt-1 w-full text-[12px] truncate ${textBody} flex items-center gap-1.5`}>
                                <Users className={`w-3.5 h-3.5 shrink-0 ${textBrand}`} />
                                <span className="truncate">{managedBy}</span>
                              </p>

                              {occupationLine ? (
                                <p className={`mt-1 w-full text-[12px] truncate ${textBody} flex items-center gap-1.5`}>
                                  <Briefcase className={`w-3.5 h-3.5 shrink-0 ${textBrand}`} />
                                  <span className="truncate">{occupationLine}</span>
                                </p>
                              ) : null}

                              {city ? (
                                <p className={`mt-1 w-full text-[12px] truncate ${textBody} flex items-center gap-1.5`}>
                                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${textBrand}`} />
                                  <span className="truncate">{city}</span>
                                </p>
                              ) : null}
                            </button>

                            <div className="mt-auto pt-2.5 w-full">
                              {todayChoice.interestReceived && !todayChoice.interestSent ? (
                                <div className="w-full flex gap-2">
                                  <button
                                    type="button"
                                    onClick={(event) => handleDenyRequest(event, todayChoice)}
                                    disabled={pendingRequestId === todayChoice.profileId}
                                    className={`flex-1 h-9 rounded-full text-[12px] font-semibold border border-[#E8DDD4] dark:border-[#414861] ${textBody} disabled:opacity-60`}
                                  >
                                    {t('home.interestRequests.deny', { defaultValue: 'Deny' })}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => handleAcceptRequest(event, todayChoice)}
                                    disabled={pendingRequestId === todayChoice.profileId}
                                    className="flex-[1.4] h-9 rounded-full text-[12px] font-semibold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                                    style={{ background: primaryBtnGradient }}
                                  >
                                    <Handshake className="w-3.5 h-3.5" strokeWidth={2} />
                                    {pendingRequestId === todayChoice.profileId
                                      ? t('home.updating', { defaultValue: 'Updating…' })
                                      : t('home.interestRequests.accept', { defaultValue: 'Accept Interest' })}
                                  </button>
                                </div>
                              ) : interestArm?.id === todayChoice.profileId ? (
                                <div className="w-full flex h-9 rounded-full overflow-hidden border border-[#6B1428]/30 dark:border-[#E8D5A3]/25 shadow-[0_4px_12px_rgba(107,20,40,0.14)]">
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      clearInterestArm();
                                    }}
                                    className={`w-10 shrink-0 inline-flex items-center justify-center ${innerWell}`}
                                    aria-label="Cancel"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => confirmArmedInterest(event, todayChoice)}
                                    disabled={pendingInterestId === todayChoice.profileId}
                                    className="flex-1 text-[12px] font-semibold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                                    style={{ background: primaryBtnGradient }}
                                  >
                                    <Handshake className="w-3.5 h-3.5" strokeWidth={2} />
                                    {pendingInterestId === todayChoice.profileId
                                      ? t('home.updating', { defaultValue: 'Updating…' })
                                      : t('home.confirmInterest', { defaultValue: 'Confirm' })}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(event) => armInterestConfirm(event, todayChoice)}
                                  disabled={pendingInterestId === todayChoice.profileId}
                                  className={`w-full h-9 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 transition-transform active:scale-[0.98] ${
                                    todayChoice.interestSent
                                      ? 'border border-[#22C55E]/35 bg-[#ECFDF3] dark:bg-[#163227] text-[#166534] dark:text-[#86EFAC]'
                                      : 'text-white shadow-[0_4px_12px_rgba(107,20,40,0.16)]'
                                  }`}
                                  style={!todayChoice.interestSent ? { background: primaryBtnGradient } : undefined}
                                >
                                  <Handshake className="w-3.5 h-3.5" strokeWidth={2} />
                                  {pendingInterestId === todayChoice.profileId
                                    ? t('home.updating', { defaultValue: 'Updating…' })
                                    : todayChoice.interestSent
                                      ? t('home.interestSent', { defaultValue: 'Interest sent' })
                                      : t('home.sendInterest', { defaultValue: 'Send interest' })}
                                </button>
                              )}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </motion.article>
              )}
            </section>

            {aiTip?.kind === 'photos' ? renderAiSuggestionCard(aiTip) : null}

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] px-3.5 py-3.5`}>
                <div className="flex items-start gap-2.5">
                  <span className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${innerWell}`}>
                    <Lightbulb className={`w-4 h-4 ${textBrand}`} />
                  </span>
                  <div className="min-w-0">
                    <p className={`text-[11px] font-medium ${textBody}`}>{dailyTip.title}</p>
                    <p className={`text-sm leading-snug mt-0.5 ${textHeading}`}>{dailyTip.body}</p>
                      </div>
                    </div>
                  </div>
              <div className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] px-3.5 py-3.5`}>
                <div className="flex items-start gap-2.5">
                  <span className={`w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 ${innerWell}`}>
                    <TrendingUp className={`w-4 h-4 ${textBrand}`} />
                  </span>
                  <div className="min-w-0">
                    <p className={`text-[11px] font-medium ${textBody}`}>{weeklyInsight.title}</p>
                    <p className={`text-sm leading-snug mt-0.5 ${textHeading}`}>{weeklyInsight.body}</p>
                    {weeklyInsight.meta ? (
                      <p className={`text-[11px] mt-1.5 ${textBody}`}>{weeklyInsight.meta}</p>
                    ) : null}
                </div>
            </div>
              </div>
            </section>

            {recentActivities.length > 0 ? (
              <section className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className={`text-sm font-semibold ${textHeading}`}>
                    {t('home.activity.title', { defaultValue: 'Recent activity' })}
                  </h2>
                    </div>
                <div className={`rounded-2xl border ${shellBorder} bg-white dark:bg-[#1c1f2e] px-3.5 py-2`}>
                  {recentActivities.map((item, index) => {
                    const { Icon, tone } = activityIconMeta(item.kind);
                    const row = (
                      <>
                        <span className="relative shrink-0 flex flex-col items-center">
                          <span className={`w-8 h-8 rounded-full inline-flex items-center justify-center ${tone}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          {index < recentActivities.length - 1 ? (
                            <span className="w-px flex-1 min-h-[12px] mt-1 bg-[#E8DDD4] dark:bg-[#2d3148]" aria-hidden />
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
              </section>
            ) : null}

            <div className="sm:hidden flex items-center justify-center pb-3 pt-1">
              <LanguageToggle />
                  </div>
                </div>
        </main>
              </div>

      <AppNavbar />

      <AnimatePresence>
        {showWeddingSoon ? (
          <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.button
              type="button"
              aria-label="Close"
              className="absolute inset-0 bg-[#1A0A10]/55 backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWeddingSoon(false)}
            />
                <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="wedding-soon-title"
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 28, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="relative w-full max-w-md overflow-hidden rounded-t-[1.75rem] sm:rounded-[1.75rem] border border-[#E8D5A3]/70 dark:border-[#C4A052]/35 shadow-[0_24px_60px_rgba(61,15,26,0.35)]"
            >
              <div
                className="relative px-6 pt-8 pb-7 text-center"
                style={{
                  background:
                    'radial-gradient(120% 90% at 50% -10%, #8B2540 0%, #6B1428 42%, #3D0F1A 100%)',
                }}
              >
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.14]"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 20% 30%, #E8D5A3 0.6px, transparent 0.7px), radial-gradient(circle at 80% 20%, #E8D5A3 0.6px, transparent 0.7px), radial-gradient(circle at 60% 70%, #E8D5A3 0.55px, transparent 0.65px)',
                    backgroundSize: '28px 28px',
                  }}
                  aria-hidden
                />
                        <button
                          type="button"
                  onClick={() => setShowWeddingSoon(false)}
                  className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/10 text-white/90 inline-flex items-center justify-center hover:bg-white/20"
                  aria-label={t('common.close', { defaultValue: 'Close' })}
                        >
                  <X className="w-4 h-4" />
                        </button>

                <motion.div
                  className="relative mx-auto w-[5.5rem] h-[5.5rem] mb-5 flex items-center justify-center"
                  initial={{ scale: 0.55, rotate: -18, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 14, delay: 0.05 }}
                >
                  <motion.span
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'radial-gradient(circle, rgba(232,213,163,0.45) 0%, rgba(232,213,163,0) 70%)',
                    }}
                    animate={{ scale: [0.85, 1.2, 0.85], opacity: [0.45, 0.85, 0.45] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    aria-hidden
                  />
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <motion.span
                      key={`spark-${i}`}
                      className="absolute w-1.5 h-1.5 rounded-full bg-[#F8F1D0]"
                      style={{
                        left: '50%',
                        top: '50%',
                      }}
                      initial={{ opacity: 0, x: 0, y: 0, scale: 0 }}
                      animate={{
                        opacity: [0, 1, 0],
                        scale: [0.4, 1, 0.2],
                        x: Math.cos((i / 6) * Math.PI * 2) * 38,
                        y: Math.sin((i / 6) * Math.PI * 2) * 38,
                      }}
                      transition={{ duration: 1.1, delay: 0.12 + i * 0.05, ease: 'easeOut' }}
                      aria-hidden
                    />
                  ))}
                  <span className="relative z-[1] flex w-[4.5rem] h-[4.5rem] items-center justify-center rounded-[1.35rem] bg-[#2A1520]/55 border border-[#E8D5A3]/35 shadow-[0_12px_28px_rgba(0,0,0,0.28)] backdrop-blur-sm">
                    <DiamondRingMark size={44} />
                  </span>
                </motion.div>

                <p className="relative inline-flex items-center gap-1.5 rounded-full border border-[#E8D5A3]/45 bg-black/20 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E8D5A3]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E8D5A3] animate-pulse" />
                  {t('home.weddingSoon.badge', { defaultValue: 'Coming soon' })}
                </p>

                <h2
                  id="wedding-soon-title"
                  className="relative mt-3 text-[1.55rem] font-semibold text-white leading-tight"
                >
                  {t('home.weddingSoon.title', { defaultValue: 'Wedding' })}
                </h2>
                <p className="relative mt-2 text-sm text-white/80 max-w-[18rem] mx-auto leading-relaxed">
                  {t('home.weddingSoon.body', {
                    defaultValue: 'Vendors, venues, and planning tools are on the way. Stay in Matrimony for now — we’ll open the door soon.',
                  })}
                </p>

                    <button
                      type="button"
                  onClick={() => setShowWeddingSoon(false)}
                  className="relative mt-6 min-h-[44px] px-6 rounded-full text-sm font-semibold text-[#3D0F1A] bg-[#E8D5A3] hover:bg-[#F0E3C0] transition-colors"
                    >
                  {t('home.weddingSoon.cta', { defaultValue: 'Back to Matrimony' })}
                    </button>
                </div>
              </motion.div>
            </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {sheet ? (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.18 }}
              className={`bg-white dark:bg-[#1c1f2e] w-full max-w-lg max-h-[82vh] overflow-hidden rounded-t-[1.5rem] sm:rounded-2xl border ${shellBorder}`}
            >
              <div className={`px-5 py-4 border-b ${shellBorder} flex items-center justify-between`}>
                <h3 className={`font-semibold text-base ${textHeading}`}>{sheetTitle}</h3>
                <button type="button" onClick={() => setSheet('')} className={`${textBody} hover:opacity-80`}>
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto max-h-[calc(82vh-72px)]">
                {sheet === 'pending' ? (
                  interestRequests.length === 0 ? (
                    <div className={`px-6 py-10 text-sm text-center ${textBody}`}>
                      {t('home.yourTurn.empty', { defaultValue: 'No interests waiting.' })}
                    </div>
                  ) : (
                    interestRequests.map((request) => (
                      <div
                        key={`sheet-pending-${request.profileId}`}
                        className={`flex items-center gap-3 px-4 py-3 border-b border-[#F0E7DE] dark:border-[#2d3148] last:border-0 ${hoverRow} cursor-pointer`}
                        onClick={() => openProfile(request.profileId, request.name, interestRequests, 'home-interests')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProfile(request.profileId, request.name, interestRequests, 'home-interests');
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        {canShowPhoto(request.photoVisibility, true) && request.photo ? (
                          <ImageWithFallback src={request.photo} alt={request.name} className="w-11 h-11 rounded-xl object-cover" />
                        ) : (
                          <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${innerWell}`}>
                          <Lock className={`w-4 h-4 ${textBody}`} />
                        </div>
                      )}
                    <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold truncate ${textHeading}`}>{request.name}</p>
                          <p className={`text-xs truncate ${textBody}`}>{formatPersonMeta(request) || t('home.yourTurn.sentInterest', { defaultValue: 'Sent you an interest' })}</p>
                      </div>
                        {renderInterestActions(request)}
                      </div>
                    ))
                  )
                        ) : null}

                {sheet === 'viewed' ? (
                  <>
                    {modalVisitors.length === 0 ? (
                      <div className={`px-6 py-10 text-sm text-center ${textBody}`}>
                        {t('home.profileVisitors.empty', { defaultValue: 'No views yet.' })}
                      </div>
                    ) : (
                      modalVisitors.map((visitor, i) => (
                    <button
                          key={`sheet-visitor-${visitor.profileId || i}`}
                      type="button"
                          onClick={() => openProfile(visitor.profileId, visitor.name, profileVisitors, 'home-visitors')}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-[#F0E7DE] dark:border-[#2d3148] last:border-0 ${hoverRow}`}
                        >
                          {canShowPhoto(visitor.photoVisibility, visitor.liked || visitor.shortlisted || visitor.interestSent) && visitor.photo ? (
                            <ImageWithFallback src={visitor.photo} alt={visitor.name} className="w-11 h-11 rounded-xl object-cover" />
                          ) : (
                            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${innerWell}`}>
                              <Lock className={`w-4 h-4 ${textBody}`} />
                      </div>
                          )}
                      <div className="flex-1 min-w-0">
                            <p className={`text-sm font-semibold truncate ${textHeading}`}>{visitor.name}</p>
                            <p className={`text-xs truncate ${textBody}`}>{formatViewedAt(visitor.viewedAt || visitor.lastViewedAt, t)}</p>
                        </div>
                          </button>
                      ))
                        )}
                    {totalVisitorsPages > 1 ? (
                      <div className={`px-5 py-3 border-t ${shellBorder} flex items-center justify-between`}>
                        <button
                          type="button"
                          disabled={visitorsPage <= 1}
                          onClick={() => setVisitorsPage((p) => Math.max(1, p - 1))}
                          className={`text-sm font-medium ${visitorsPage <= 1 ? 'text-[#9CA3AF]' : textBrand}`}
                        >
                          Previous
                        </button>
                        <span className={`text-xs ${textBody}`}>{visitorsPage} / {totalVisitorsPages}</span>
                        <button
                          type="button"
                          disabled={visitorsPage >= totalVisitorsPages}
                          onClick={() => setVisitorsPage((p) => Math.min(totalVisitorsPages, p + 1))}
                          className={`text-sm font-medium ${visitorsPage >= totalVisitorsPages ? 'text-[#9CA3AF]' : textBrand}`}
                        >
                          Next
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}

                {sheet === 'shortlisted' ? (
                  shortlistedProfiles.length === 0 ? (
                    <div className={`px-6 py-10 text-sm text-center ${textBody}`}>
                      {t('home.shortlisted.emptyTitle', { defaultValue: 'No saved profiles yet.' })}
                    </div>
                  ) : (
                    shortlistedProfiles.map((person) => (
                      <div
                        key={`sheet-short-${person.profileId}`}
                        className={`flex items-center gap-3 px-4 py-3 border-b border-[#F0E7DE] dark:border-[#2d3148] last:border-0 ${hoverRow} cursor-pointer`}
                        onClick={() => openProfile(person.profileId, person.name, shortlistedProfiles, 'home-shortlisted')}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openProfile(person.profileId, person.name, shortlistedProfiles, 'home-shortlisted');
                          }
                        }}
                        role="button"
                        tabIndex={0}
                      >
                        {canShowPhoto(person.photoVisibility, true) && person.photo ? (
                          <ImageWithFallback src={person.photo} alt={person.name} className="w-11 h-11 rounded-xl object-cover" />
                        ) : (
                          <NoPhotoPlaceholder className="w-11 h-11 rounded-xl" showLabel={false} rounded iconClassName="w-5 h-5" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-semibold truncate ${textHeading}`}>{person.name}</p>
                          <p className={`text-xs truncate ${textBody}`}>{formatPersonMeta(person) || '—'}</p>
                    </div>
                        {renderSendInterest(person)}
                  </div>
                    ))
                  )
                ) : null}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className={`bg-white dark:bg-[#1c1f2e] rounded-2xl p-6 w-full max-w-sm border ${shellBorder}`}
            >
              <h3 className={`font-semibold text-base mb-1 ${textHeading}`}>{t('home.logout.title')}</h3>
              <p className={`text-sm mb-5 ${textBody}`}>{t('home.logout.message')}</p>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowLogout(false)} className={`flex-1 py-2.5 border rounded-xl text-sm font-medium ${shellBorder} ${textBody}`}>
                  {t('home.logout.stay')}
                </button>
                <button
                  type="button"
                  onClick={() => { logout(); navigate('/login'); }}
                  className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium"
                >
                  {t('home.logout.confirm')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
