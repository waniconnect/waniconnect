import { useState, useRef, useEffect, useMemo, useId } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight, X, Lock, Briefcase, Sparkles, MapPin,
  BadgeCheck, Heart, Check, Handshake, Users, Ruler,
  Camera, UserRound, ShieldCheck, AtSign,
  Lightbulb, TrendingUp,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import {
  AppNavbar,
  BrandNavLockup,
  LanguageToggle,
  HEADER_ACTIONS_CLASS,
  PAGE_HEADER_SHELL_CLASS,
  PAGE_HEADER_ROW_CLASS,
} from '../common/navbar';
import { DarkModeToggle } from '../components/DarkModeToggle';
import { NotificationsPopup } from '../components/NotificationsPopup';
import {
  SECTION_CHIP_BASE_CLASS,
  SECTION_CHIP_ICON_CLASS,
  SECTION_CHIP_LABEL_STYLE,
  SECTION_CHIP_ROW_CLASS,
  SECTION_CHIP_ROW_WRAP_CLASS,
} from '../common/sectionChipChrome';
import { useAuthContext } from '../../context/AuthContext';
import { getHomeDashboard } from '../../services/dashboardService';
import { getBiodataImportAvailability } from '../../services/profileService';
import { setProfileInteraction } from '../../services/interactionsService';
import { useInteractionsChanged } from '../../hooks/useInteractionsChanged';
import { InterestSenderBadge } from '../matches/InterestSenderBadge';
import { BiodataImportButton } from '../components/biodata-import/BiodataImportDialog';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { resendMyInvite } from '../../services/inviteService';
import { TAB_REFOCUS_EVENT } from '../common/navigateAppTab';
import toast from 'react-hot-toast';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import { navigateAppTab } from '../common/navigateAppTab';
import { EnablePushPrompt } from '../components/EnablePushPrompt';
import { SetUsernameModal } from '../components/SetUsernameModal';
import { useDismissBootSplash } from '../utils/dismissBootSplash';
import { isSelfieVerificationEnabled } from '../../config/aadhaarFeature';
import { getVerificationStatus } from '../../services/verificationService';
import { getMyUsername, setMyUsername } from '../../services/usernameService';

const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';
const pageBg = 'bg-[#FBF7F2] dark:bg-background';
const LIST_LIMIT = 8;

function formatViewedAt(value, t, locale = 'en') {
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
  const dateLocale = String(locale).toLowerCase().startsWith('mr') ? 'mr-IN' : 'en-IN';
  return t('home.profileVisitors.viewedOnDate', {
    date: date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' }),
  });
}

function resolveProfileId(profile) {
  return profile?.profileId || profile?.id || '';
}

function firstName(fullName, fallback = 'there') {
  const part = String(fullName || '').trim().split(/\s+/)[0];
  return part || fallback;
}

const PROFILE_FOR_RELATION_KEYS = {
  SON: 'parent',
  DAUGHTER: 'parent',
  BROTHER: 'sibling',
  SISTER: 'sibling',
  RELATIVE: 'relative',
  FRIEND: 'friend',
  OTHER: 'family',
};

function formatHeightLabel(height) {
  const value = String(height || '').trim();
  if (!value) return '';
  if (/cm|ft|'|"/i.test(value)) return value;
  if (/^\d{2,3}$/.test(value)) return `${value} cm`;
  return value;
}

function formatManagedByLabel(profile, t) {
  const profileForKey = String(profile?.profileFor || '').trim().toUpperCase();
  const community = String(profile?.managedByCommunity || '').trim();
  if (!profileForKey || profileForKey === 'SELF') {
    return community
      ? t('home.managedBy.selfVia', { community })
      : t('home.managedBy.self');
  }
  const relationKey = PROFILE_FOR_RELATION_KEYS[profileForKey];
  const relation =
    String(profile?.creatorRelation || '').trim()
    || (profileForKey === 'OTHER' ? String(profile?.profileForOther || '').trim() : '')
    || (relationKey ? t(`home.managedBy.relation.${relationKey}`) : '')
    || t('home.managedBy.relation.family');
  return t('home.managedBy.byRelation', { relation });
}

function formatCityLabel(location) {
  const value = String(location || '').trim();
  if (!value) return '';
  return value.split(',')[0].trim() || value;
}

function formatVisitorWhoLabel(visitor, t) {
  if (visitor?.viewedBy === 'family' || visitor?.viewedByKind === 'family') {
    const custom = String(visitor?.viewedByLabel || '').trim();
    if (custom) return custom;
    const name = String(visitor?.name || '').trim() || t('home.profileVisitors.someone');
    return t('home.profileVisitors.someonesFamily', { name });
  }
  return String(visitor?.name || '').trim() || t('home.profileVisitors.someone');
}

function greetingForHour(hour, name, t) {
  if (hour < 12) return t('home.greeting.morning', { name });
  if (hour < 17) return t('home.greeting.afternoon', { name });
  return t('home.greeting.evening', { name });
}

function formatPersonMeta(person) {
  const heightLabel = person?.height
    ? (/cm|ft|'|"/i.test(String(person.height)) ? String(person.height) : `${person.height} cm`)
    : '';
  return [person?.age, person?.location, heightLabel].filter(Boolean).join(' · ');
}

const DAILY_TIP_KEYS = ['tip0', 'tip1', 'tip2', 'tip3', 'tip4', 'tip5', 'tip6'];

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
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const { user, logout, profileId } = useAuthContext();
  useDismissBootSplash();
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
  /** null = unknown/loading; false = hide biodata tip (applied or upload quota used). */
  const [biodataImportAllowed, setBiodataImportAllowed] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [verificationLoaded, setVerificationLoaded] = useState(false);
  const [usernameState, setUsernameState] = useState({
    loaded: false,
    username: null,
    unavailable: false,
  });
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [usernameSaving, setUsernameSaving] = useState(false);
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
          returnTo: '/home',
        }),
      },
    );
  };

  const canShowPhoto = (photoVisibility = 'CANDIDATES', hasInteraction = false) => (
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
      t('home.profileFallbackName'),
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
    photoVisibility: profile?.photoVisibility || 'CANDIDATES',
    liked: Boolean(profile?.liked),
    shortlisted: Boolean(profile?.shortlisted),
    interestSent: Boolean(profile?.interestSent),
    interestReceived: Boolean(profile?.interestReceived),
    interestReceivedFrom:
      profile?.interestReceivedFrom === 'family' || profile?.interestReceivedFrom === 'candidate'
        ? profile.interestReceivedFrom
        : (profile?.interestSentBy === 'family' || profile?.interestSentBy === 'candidate'
          ? profile.interestSentBy
          : null),
    denied: Boolean(profile?.denied),
    skipped: Boolean(profile?.skipped),
    verified: Boolean(profile?.verified),
    lastSeenAt: profile?.showLastSeen ? (profile?.lastSeenAt || null) : null,
    showLastSeen: Boolean(profile?.showLastSeen),
    candidateUserId: profile?.candidateUserId || null,
    createdByUserId: profile?.createdByUserId || null,
    profileFor: profile?.profileFor || 'SELF',
    creatorRelation: profile?.creatorRelation || '',
    profileForOther: profile?.profileForOther || '',
    managedByCommunity: profile?.managedByCommunity || null,
  });

  const role = user?.role || dashboard?.role || 'CANDIDATE';
  const displayName = user?.fullName || user?.name || t('home.userFallbackName');
  const greetName = firstName(displayName, t('home.greeting.fallbackName'));
  const homeCacheKey = `wani_home_dash_v1:${user?.id || 'anon'}`;
  const lastHomeFetchRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    let hadCache = false;
    try {
      const cachedRaw = sessionStorage.getItem(homeCacheKey);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (cached && typeof cached === 'object') {
          setDashboard(cached);
          setLoading(false);
          hadCache = true;
        }
      }
    } catch {
      /* ignore bad cache */
    }

    (async () => {
      try {
        if (!hadCache) setLoading(true);
        const data = await getHomeDashboard();
        if (!mounted) return;
        setDashboard(data);
        lastHomeFetchRef.current = Date.now();
        try {
          sessionStorage.setItem(homeCacheKey, JSON.stringify(data));
        } catch {
          /* quota */
        }
      } catch (e) {
        if (!mounted) return;
        const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
        setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [t, homeCacheKey]);

  useEffect(() => {
    if (!profileId) {
      setBiodataImportAllowed(false);
      return undefined;
    }
    let cancelled = false;
    getBiodataImportAvailability(profileId)
      .then((result) => {
        if (cancelled) return;
        // Hide tip only after apply/upload quota is exhausted — not when the
        // feature flag/credentials are briefly unavailable (new users must still see it).
        const reasons = result?.policy?.reasons || result?.reasons || [];
        const policyBlocked = reasons.includes('UPLOAD_LIMIT_REACHED')
          || reasons.includes('APPLY_LIMIT_REACHED')
          || result?.policy?.canImport === false;
        setBiodataImportAllowed(!policyBlocked);
      })
      .catch(() => {
        // Keep tip visible on transient errors; upload itself will fail clearly.
        if (!cancelled) setBiodataImportAllowed(true);
      });
    return () => { cancelled = true; };
  }, [profileId]);

  useEffect(() => {
    const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';
    if (!isCandidate || !isSelfieVerificationEnabled()) {
      setVerificationStatus(null);
      setVerificationLoaded(true);
      return undefined;
    }
    let cancelled = false;
    getVerificationStatus()
      .then((next) => {
        if (cancelled) return;
        setVerificationStatus(next);
      })
      .catch(() => {
        if (!cancelled) setVerificationStatus(null);
      })
      .finally(() => {
        if (!cancelled) setVerificationLoaded(true);
      });
    return () => { cancelled = true; };
  }, [user?.role, user?.id]);

  useEffect(() => {
    let cancelled = false;
    getMyUsername()
      .then((data) => {
        if (cancelled) return;
        setUsernameState({
          loaded: true,
          username: data?.username || null,
          unavailable: false,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setUsernameState({ loaded: true, username: null, unavailable: true });
        }
      });
    return () => { cancelled = true; };
  }, [user?.id, profileId]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('waniconnect.postSignupInviteToast');
      if (!raw) return;
      sessionStorage.removeItem('waniconnect.postSignupInviteToast');
      const payload = JSON.parse(raw);
      const phone = payload?.phone;
      if (!phone) return;
      toast.success(
        t('home.creatorInvite.justSent', {
          phone,
          name: payload?.name || t('home.creatorInvite.theCandidate'),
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
        return String(a.name || '').localeCompare(String(b.name || ''));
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
    (item) => ['about', 'personal', 'career', 'family'].includes(item.key) && !item.done,
  );
  const photosIncomplete = completeness.some((item) => item.key === 'photos' && !item.done);
  const creatorInvite = dashboard?.creatorInvite || null;
  const showCreatorInviteBanner = role === 'CREATOR' && creatorInvite && !creatorInvite.isClaimed;

  const aiTip = useMemo(() => {
    // Hide Upload biodata after Apply, or after OCR upload quota is exhausted.
    if (biodataIncomplete && biodataImportAllowed !== false) {
      return {
        kind: 'biodata',
        line1: t('home.tip.biodataLine1'),
        line2: t('home.tip.biodataLine2'),
        cta: t('home.tip.upload'),
      };
    }
    return null;
  }, [biodataIncomplete, biodataImportAllowed, t]);

  const verificationCode = String(
    verificationStatus?.verificationStatus
      || verificationStatus?.status
      || '',
  ).toUpperCase();
  const selfieUploadedEnough = verificationCode === 'PENDING_REVIEW' || verificationCode === 'APPROVED';
  const showTrustedNudge = (
    String(user?.role || '').toUpperCase() === 'CANDIDATE'
    && isSelfieVerificationEnabled()
    && verificationLoaded
    && !selfieUploadedEnough
  );
  const showPhotoNudge = photosIncomplete;
  const showUsernameNudge = (
    usernameState.loaded
    && !usernameState.unavailable
    && !usernameState.username
  );

  const handleSaveUsername = async (normalized) => {
    setUsernameSaving(true);
    try {
      const res = await setMyUsername(normalized);
      setUsernameState((prev) => ({
        ...prev,
        username: res?.username || normalized,
        loaded: true,
        unavailable: false,
      }));
      setShowUsernameModal(false);
      toast.success(t('settings.toast.usernameSaved'));
    } finally {
      setUsernameSaving(false);
    }
  };

  const dailyTip = useMemo(() => {
    const tipKey = DAILY_TIP_KEYS[new Date().getDay() % DAILY_TIP_KEYS.length];
    return {
      title: t('home.dailyTips.title'),
      body: t(`home.dailyTips.${tipKey}`),
    };
  }, [t, i18n.language]);

  const weeklyInsight = useMemo(() => {
    const analytics = dashboard?.profileAnalytics;
    const quality = dashboard?.matchQuality;
    const signal = dashboard?.statSignals?.profileViews;
    const qualitySummary = quality?.summary && !/no matches available/i.test(quality.summary)
      ? quality.summary
      : null;
    if (qualitySummary) {
      return {
        title: t('home.insights.weeklyTitle'),
        body: qualitySummary,
        meta: null,
      };
    }
    if (signal?.insight) {
      return {
        title: t('home.insights.weeklyTitle'),
        body: signal.insight,
        meta: signal.deltaLabel || null,
      };
    }
    if (analytics?.summary) {
      return {
        title: t('home.insights.weeklyTitle'),
        body: analytics.summary,
        meta: analytics.weeklyViews > 0
          ? t('home.insights.weeklyViews', { count: analytics.weeklyViews })
          : null,
      };
    }
    return {
      title: t('home.insights.weeklyTitle'),
      body: t('home.insights.weeklyFallback'),
      meta: null,
    };
  }, [dashboard, t]);

  const photosDone = completeness.some((item) => item.key === 'photos' && item.done);
  const aboutDone = completeness.some((item) => item.key === 'about' && item.done);
  const careerDone = completeness.some((item) => item.key === 'career' && item.done);
  const familyDone = completeness.some((item) => item.key === 'family' && item.done);
  const contactsVerified = Boolean(user?.emailVerified && user?.phoneVerified);

  // Maps to Edit Profile sections (same completeness keys as the dashboard API).
  const journeySteps = [
    {
      key: 'about',
      label: t('home.journey.about'),
      done: aboutDone,
      icon: UserRound,
      href: '/profile/me/edit?step=1&tab=basic',
    },
    {
      key: 'photos',
      label: t('home.journey.photos'),
      done: photosDone,
      icon: Camera,
      href: '/profile/me/edit?step=2&tab=photos',
    },
    {
      key: 'career',
      label: t('home.journey.career'),
      done: careerDone,
      icon: Briefcase,
      href: '/profile/me/edit?step=3&tab=work',
    },
    {
      key: 'family',
      label: t('home.journey.family'),
      done: familyDone,
      icon: Users,
      href: '/profile/me/edit?step=4&tab=overview',
    },
    {
      key: 'verified',
      label: t('home.journey.verified'),
      done: contactsVerified,
      icon: ShieldCheck,
      href: '/settings',
    },
  ];
  const journeyNextIndex = journeySteps.findIndex((step) => !step.done);
  const showJourney = journeyNextIndex !== -1;
  const journeyNextHref = journeyNextIndex >= 0
    ? journeySteps[journeyNextIndex].href
    : '/profile/me/edit';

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

  const refreshDashboard = async ({ force = false } = {}) => {
    const now = Date.now();
    if (!force && lastHomeFetchRef.current && now - lastHomeFetchRef.current < 30_000) {
      return;
    }
    const data = await getHomeDashboard();
    setDashboard(data);
    lastHomeFetchRef.current = Date.now();
    try {
      sessionStorage.setItem(homeCacheKey, JSON.stringify(data));
    } catch {
      /* quota */
    }
  };

  useInteractionsChanged(() => {
    void refreshDashboard({ force: true }).catch(() => {});
  }, { debounceMs: 120 });

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshDashboard().catch(() => {});
      }
    };
    const onTabRefocus = (event) => {
      if (event?.detail?.path === '/home') {
        void refreshDashboard().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(TAB_REFOCUS_EVENT, onTabRefocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(TAB_REFOCUS_EVENT, onTabRefocus);
    };
  }, [homeCacheKey]);

  const refreshBiodataImportAllowed = async () => {
    if (!profileId) {
      setBiodataImportAllowed(false);
      return;
    }
    try {
      const result = await getBiodataImportAvailability(profileId);
      const reasons = result?.policy?.reasons || result?.reasons || [];
      const policyBlocked = reasons.includes('UPLOAD_LIMIT_REACHED')
        || reasons.includes('APPLY_LIMIT_REACHED')
        || result?.policy?.canImport === false;
      setBiodataImportAllowed(!policyBlocked);
    } catch {
      /* leave previous value */
    }
  };

  const handleBiodataApplied = async () => {
    // Apply succeeds → policy blocks further imports; hide the tip immediately.
    setBiodataImportAllowed(false);
    await refreshDashboard();
    await refreshBiodataImportAllowed();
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
      navigate(
        matchingGaps.includes('photo') && matchingGaps.length === 1
          ? '/profile/me/edit?step=2'
          : '/profile/me/edit?step=1',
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
        className="w-9 h-9 rounded-full border border-[#E8DDD4] dark:border-border flex items-center justify-center text-[#9A7229] dark:text-muted-foreground disabled:opacity-50"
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
            {t('home.confirmInterest')}
                      </button>
                      <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              clearInterestArm();
            }}
            className={`px-2 h-9 ${innerWell}`}
            aria-label={t('home.modals.cancel')}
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
    pending: t('home.status.pendingTitle'),
    viewed: t('home.profileVisitors.title'),
    shortlisted: t('home.status.shortlistedTitle'),
  }[sheet];

  const renderAiSuggestionCard = (tip) => {
    if (!tip) return null;
    const cardClass = `w-full text-left rounded-2xl px-4 py-3.5 relative overflow-hidden border border-[#E8D5A3]/70 dark:border-[#C4A052]/25 bg-[#F6EEF4] dark:bg-muted`;
    const titleClass = 'text-sm font-semibold text-[#4A0D1C] dark:text-[#E8D5A3]';
    const line1Class = 'text-[13px] leading-snug text-[#4A0D1C]/90 dark:text-muted-foreground';
    const line2Class = 'text-[15px] font-bold leading-snug text-[#4A0D1C] dark:text-foreground mt-0.5';
    const ctaClass = 'shrink-0 min-h-[34px] px-3.5 rounded-full bg-card border border-[#E8DDD4] dark:border-border text-[12px] font-semibold text-[#4A0D1C] dark:text-[#E8D5A3] inline-flex items-center shadow-sm';

    const header = (
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <span className="relative w-5 h-5 shrink-0" aria-hidden>
            <Sparkles className="absolute left-0 top-0 w-3.5 h-3.5 text-[#C45C3E] dark:text-[#E8A878]" />
            <Sparkles className="absolute right-0 bottom-0 w-2.5 h-2.5 text-[#8B6BB5] dark:text-[#C4A052]" />
          </span>
          <p className={titleClass}>
            {t('home.aiSuggestions.title')}
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-[#9CA3AF] dark:text-muted-foreground shrink-0" />
      </div>
    );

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
            onApplied={handleBiodataApplied}
            className={`${ctaClass} !rounded-full !min-h-[34px] h-[34px] gap-1.5 [&_span]:!inline`}
            fallback={profileId ? null : (
              <button
                type="button"
                onClick={() => toast.error(t('home.tip.biodataSignInRequired'))}
                className={ctaClass}
              >
                {tip.cta}
              </button>
            )}
          />
        </div>
      </div>
    );
  };

  /** Theme-matched Home nudges (warm brand surface — not the purple AI strip). */
  const renderHomeNudgeCard = ({ icon: Icon, title, body, cta, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left rounded-2xl px-4 py-3.5 border border-[#E8D5A3]/70 dark:border-[#C4A052]/25 bg-[#FFF8F0] dark:bg-muted"
    >
      <div className="flex items-start gap-3">
        <span className={`w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 ${innerWell} border ${shellBorder}`}>
          <Icon className={`w-4 h-4 ${textBrand}`} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold ${textHeading}`}>{title}</p>
          <p className={`text-[13px] leading-snug mt-0.5 ${textBody}`}>{body}</p>
          <span
            className="mt-2.5 inline-flex min-h-[34px] items-center px-3.5 rounded-full text-[12px] font-semibold text-white"
            style={{ background: primaryBtnGradient }}
          >
            {cta}
          </span>
        </div>
        <ChevronRight className="w-4 h-4 text-[#9CA3AF] dark:text-muted-foreground shrink-0 mt-1" />
      </div>
    </button>
  );

  return (
    <div className={`wani-app-shell flex overflow-hidden ${pageBg}`}>
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
                </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className={`sticky top-0 z-30 ${pageBg} shrink-0`}>
          <div className={PAGE_HEADER_SHELL_CLASS}>
            <div className={`${PAGE_HEADER_ROW_CLASS} items-center`}>
              <BrandNavLockup onClick={() => navigateAppTab(navigate, '/home', { pathname: location.pathname })} />
              <div className={HEADER_ACTIONS_CLASS}>
                <LanguageToggle />
                <NotificationsPopup />
                <DarkModeToggle bare />
              </div>
            </div>

            <div className={SECTION_CHIP_ROW_WRAP_CLASS}>
              <div
                className={SECTION_CHIP_ROW_CLASS}
                role="tablist"
                aria-label={t('home.modeSwitcher.label')}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected="true"
                  className={`${SECTION_CHIP_BASE_CLASS} text-white border-transparent shadow-[0_2px_8px_rgba(107,20,40,0.22)]`}
                  style={{ background: primaryBtnGradient }}
                >
                  <img
                    src={brandLogoMark}
                    alt=""
                    className={`${SECTION_CHIP_ICON_CLASS} object-contain`}
                    width={24}
                    height={24}
                    decoding="async"
                  />
                  <span
                    className="w-full text-center font-bold whitespace-nowrap tracking-tight leading-none text-white"
                    style={SECTION_CHIP_LABEL_STYLE}
                  >
                    {t('home.modeSwitcher.matrimony')}
                  </span>
                </button>
                <motion.button
                  type="button"
                  role="tab"
                  aria-selected="false"
                  onClick={() => setShowWeddingSoon(true)}
                  className={`${SECTION_CHIP_BASE_CLASS} ${shellBorder} ${innerWell} text-[#8A6A14] dark:text-[#F3E0A8] overflow-hidden`}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                >
                  <motion.span
                    className="absolute inset-0 rounded-xl bg-[#C4A052]/20"
                    animate={{ opacity: [0.2, 0.45, 0.2] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                    aria-hidden
                  />
                  <span className={`relative z-[1] inline-flex ${SECTION_CHIP_ICON_CLASS} items-center justify-center overflow-hidden`}>
                    <DiamondRingMark size={24} />
                  </span>
                  <span
                    className="relative z-[1] w-full text-center font-bold whitespace-nowrap tracking-tight leading-none"
                    style={SECTION_CHIP_LABEL_STYLE}
                  >
                    {t('home.modeSwitcher.wedding')}
                  </span>
                </motion.button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto overflow-x-hidden overscroll-y-none pb-4 lg:pb-8">
          <div className="max-w-xl mx-auto px-4 pt-3 sm:pt-4 space-y-4">
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className={`${textHeading} font-semibold text-[clamp(1.15rem,4.6vw,1.45rem)] leading-tight tracking-tight whitespace-nowrap truncate`}>
                {greetingForHour(new Date().getHours(), greetName, t)}
              </h1>
            </motion.section>

            {error ? (
              <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2a1d26] dark:border-[#7f1d1d] px-3.5 py-3 text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
                {error}
              </div>
            ) : null}

            <EnablePushPrompt />

            {showCreatorInviteBanner ? (
              <div className={`rounded-2xl border ${shellBorder} bg-card p-4`}>
                <p className={`text-sm font-semibold ${textHeading}`}>{t('home.creatorInvite.title')}</p>
                <p className={`text-sm mt-1 ${textBody}`}>
                  {t('home.creatorInvite.body', {
                    phone: creatorInvite?.invitePhone || creatorInvite?.phone || t('home.creatorInvite.theirPhone'),
                    name: creatorInvite?.candidateName || t('home.creatorInvite.theCandidate'),
                  })}
                </p>
                            <button
                              type="button"
                  onClick={() => void handleResendInvite()}
                  disabled={resendingInvite}
                  className={`mt-3 text-sm font-semibold ${textBrand} disabled:opacity-60`}
                >
                  {resendingInvite
                    ? t('home.creatorInvite.resending')
                    : t('home.creatorInvite.resend')}
                            </button>
                        </div>
            ) : null}

            {aiTip ? renderAiSuggestionCard(aiTip) : null}

            {showPhotoNudge ? renderHomeNudgeCard({
              icon: Camera,
              title: t('home.nudge.photosTitle'),
              body: t('home.nudge.photosBody'),
              cta: t('home.nudge.photosCta'),
              onClick: () => navigate('/profile/me/edit?step=2&tab=photos'),
            }) : null}

            {showTrustedNudge ? renderHomeNudgeCard({
              icon: ShieldCheck,
              title: t('home.nudge.trustedTitle'),
              body: t('home.nudge.trustedBody'),
              cta: t('home.nudge.trustedCta'),
              onClick: () => navigate('/profile/verification'),
            }) : null}

            {showUsernameNudge ? renderHomeNudgeCard({
              icon: AtSign,
              title: t('home.nudge.usernameTitle'),
              body: t('home.nudge.usernameBody'),
              cta: t('home.nudge.usernameCta'),
              onClick: () => setShowUsernameModal(true),
            }) : null}

            {showJourney ? (
            <section className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className={`text-sm font-semibold ${textHeading}`}>
                  {t('home.journey.title')}
                </h2>
                      <button
                        type="button"
                        onClick={() => navigate(journeyNextHref)}
                  className={`text-xs font-semibold inline-flex items-center gap-0.5 ${textBrand}`}
                      >
                  {t('home.journey.view')}
                  <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
              <div className={`rounded-2xl border ${shellBorder} bg-card px-3 py-4`}>
                <div className="flex items-start justify-between gap-1">
                  {journeySteps.map((step, index) => {
                    const Icon = step.icon;
                    const isNext = index === journeyNextIndex;
                        return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => navigate(step.href)}
                        className="flex-1 min-w-0 flex flex-col items-center text-center relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] rounded-lg"
                        aria-label={
                          step.done
                            ? t('home.journey.stepCompleted', { label: step.label })
                            : isNext
                              ? t('home.journey.stepNext', { label: step.label })
                              : step.label
                        }
                      >
                        {index < journeySteps.length - 1 ? (
                          <span
                            className={`absolute top-[18px] left-[calc(50%+14px)] right-[calc(-50%+14px)] h-px border-t border-dashed ${
                              step.done ? 'border-[#6B1428]/45 dark:border-[#E8D5A3]/50' : 'border-[#E8DDD4] dark:border-border'
                            }`}
                            aria-hidden
                                        />
                                      ) : null}
                                    <span
                          className={`relative z-[1] w-9 h-9 rounded-full inline-flex items-center justify-center border ${
                            step.done
                              ? 'text-white border-transparent'
                              : isNext
                                ? 'text-[#6B1428] dark:text-[#E8D5A3] border-[#6B1428]/40 dark:border-[#E8D5A3]/40 bg-[#FDF8F3] dark:bg-muted'
                                : `${innerWell} border-[#E8DDD4] dark:border-border ${textBody}`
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
                                </button>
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
                  {t('home.todayChoice.title')}
                </h2>
                                <button
                                  type="button"
                  onClick={() => navigateAppTab(navigate, '/search', { pathname: location.pathname })}
                  className={`text-sm font-semibold inline-flex items-center gap-0.5 ${textBrand}`}
                >
                  {t('home.discoverMore')}
                  <ChevronRight className="w-4 h-4" />
                                </button>
              </div>

              {loading ? (
                <div className="w-full h-[200px] rounded-2xl bg-[#EFE6DC] dark:bg-muted animate-pulse" />
              ) : !todayChoice ? (
                <div className={`rounded-2xl border ${shellBorder} bg-card px-5 py-8 text-center`}>
                  <Heart className={`w-7 h-7 mx-auto mb-2.5 opacity-40 ${textBrand}`} />
                  <p className={`text-sm font-medium ${textHeading}`}>{t('home.noMatches')}</p>
                  <button
                    type="button"
                    onClick={() => navigateAppTab(navigate, '/search', { pathname: location.pathname })}
                    className={`mt-3 text-sm font-semibold ${textBrand}`}
                  >
                    {t('home.discoverPeople')}
                  </button>
                </div>
              ) : (
                <motion.article
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl border ${shellBorder} bg-card overflow-hidden shadow-[0_8px_22px_rgba(61,15,26,0.06)]`}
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
                    </button>

                    <div className="min-w-0 flex-1 flex flex-col self-stretch">
                      {(() => {
                        const managedBy = formatManagedByLabel(todayChoice, t);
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
                                {todayChoice.verified ? (
                                  <span
                                    className="shrink-0 inline-flex items-center justify-center"
                                    aria-label={t('home.suggestionMeta.verified')}
                                  >
                                    <BadgeCheck className="w-5 h-5 text-white fill-[#22C55E]" strokeWidth={2} aria-hidden="true" />
                                  </span>
                                ) : null}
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
                                <div className="w-full space-y-2">
                                  {todayChoice.interestReceivedFrom ? (
                                    <div className="flex justify-center">
                                      <InterestSenderBadge kind={todayChoice.interestReceivedFrom} compact />
                                    </div>
                                  ) : null}
                                <div className="w-full flex gap-2">
                                  <button
                                    type="button"
                                    onClick={(event) => handleDenyRequest(event, todayChoice)}
                                    disabled={pendingRequestId === todayChoice.profileId}
                                    className={`flex-1 h-9 rounded-full text-[12px] font-semibold border border-[#E8DDD4] dark:border-border ${textBody} disabled:opacity-60`}
                                  >
                                    {t('home.interestRequests.deny')}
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
                                      ? t('home.updating')
                                      : t('home.interestRequests.acceptInterest')}
                                  </button>
                                </div>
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
                                    aria-label={t('home.modals.cancel')}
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
                                      ? t('home.updating')
                                      : t('home.confirmInterest')}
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
                                    ? t('home.updating')
                                    : todayChoice.interestSent
                                      ? t('home.interestSent')
                                      : t('home.sendInterest')}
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

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`rounded-2xl border ${shellBorder} bg-card px-3.5 py-3.5`}>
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
              <div className={`rounded-2xl border ${shellBorder} bg-card px-3.5 py-3.5`}>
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

                </div>
        </main>

        <AppNavbar />
              </div>

      <AnimatePresence>
        {showWeddingSoon ? (
          <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.button
              type="button"
              aria-label={t('common.close')}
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
                  aria-label={t('common.close')}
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
                  {t('home.weddingSoon.badge')}
                </p>

                <h2
                  id="wedding-soon-title"
                  className="relative mt-3 text-[1.55rem] font-semibold text-white leading-tight"
                >
                  {t('home.weddingSoon.title')}
                </h2>
                <p className="relative mt-2 text-sm text-white/80 max-w-[18rem] mx-auto leading-relaxed">
                  {t('home.weddingSoon.body')}
                </p>

                    <button
                      type="button"
                  onClick={() => setShowWeddingSoon(false)}
                  className="relative mt-6 min-h-[44px] px-6 rounded-full text-sm font-semibold text-[#3D0F1A] bg-[#E8D5A3] hover:bg-[#F0E3C0] transition-colors"
                    >
                  {t('home.weddingSoon.cta')}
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
              className={`bg-card w-full max-w-lg max-h-[82vh] overflow-hidden rounded-t-[1.5rem] sm:rounded-2xl border ${shellBorder}`}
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
                      {t('home.yourTurn.empty')}
                    </div>
                  ) : (
                    interestRequests.map((request) => (
                      <div
                        key={`sheet-pending-${request.profileId}`}
                        className={`flex items-center gap-3 px-4 py-3 border-b border-[#F0E7DE] dark:border-border last:border-0 ${hoverRow} cursor-pointer`}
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
                          <p className={`text-xs truncate ${textBody}`}>{formatPersonMeta(request) || t('home.yourTurn.sentInterest')}</p>
                          {request.interestSentBy ? (
                            <div className="mt-1">
                              <InterestSenderBadge kind={request.interestSentBy} compact />
                            </div>
                          ) : null}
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
                        {t('home.profileVisitors.empty')}
                      </div>
                    ) : (
                      modalVisitors.map((visitor, i) => (
                    <button
                          key={`sheet-visitor-${visitor.profileId || i}`}
                      type="button"
                          onClick={() => openProfile(visitor.profileId, visitor.name, profileVisitors, 'home-visitors')}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-[#F0E7DE] dark:border-border last:border-0 ${hoverRow}`}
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
                            <p className={`text-xs truncate ${textBody}`}>
                              {visitor.viewedBy === 'family'
                                ? t('home.profileVisitors.viewedBy', { who: formatVisitorWhoLabel(visitor, t) })
                                : formatViewedAt(visitor.viewedAt || visitor.lastViewedAt, t, i18n.language)}
                            </p>
                            {visitor.viewedBy === 'family' ? (
                              <p className={`text-[11px] truncate mt-0.5 ${textBody}`}>
                                {formatViewedAt(visitor.viewedAt || visitor.lastViewedAt, t, i18n.language)}
                                {visitor.badgeText ? ` · ${visitor.badgeText}` : ''}
                              </p>
                            ) : visitor.badgeText ? (
                              <p className={`text-[11px] truncate mt-0.5 ${textBody}`}>{visitor.badgeText}</p>
                            ) : null}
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
                          {t('home.pagination.previous')}
                        </button>
                        <span className={`text-xs ${textBody}`}>{visitorsPage} / {totalVisitorsPages}</span>
                        <button
                          type="button"
                          disabled={visitorsPage >= totalVisitorsPages}
                          onClick={() => setVisitorsPage((p) => Math.min(totalVisitorsPages, p + 1))}
                          className={`text-sm font-medium ${visitorsPage >= totalVisitorsPages ? 'text-[#9CA3AF]' : textBrand}`}
                        >
                          {t('home.pagination.next')}
                        </button>
                      </div>
                    ) : null}
                  </>
                ) : null}

                {sheet === 'shortlisted' ? (
                  shortlistedProfiles.length === 0 ? (
                    <div className={`px-6 py-10 text-sm text-center ${textBody}`}>
                      {t('home.shortlisted.emptyTitle')}
                    </div>
                  ) : (
                    shortlistedProfiles.map((person) => (
                      <div
                        key={`sheet-short-${person.profileId}`}
                        className={`flex items-center gap-3 px-4 py-3 border-b border-[#F0E7DE] dark:border-border last:border-0 ${hoverRow} cursor-pointer`}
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
              className={`bg-card rounded-2xl p-6 w-full max-w-sm border ${shellBorder}`}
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

      <AnimatePresence>
        {showUsernameModal ? (
          <SetUsernameModal
            currentUsername={usernameState.username || ''}
            onClose={() => setShowUsernameModal(false)}
            onSave={handleSaveUsername}
            saving={usernameSaving}
            isCreator={String(user?.role || '').toUpperCase() === 'CREATOR'}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
