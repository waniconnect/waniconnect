import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  MapPin, Briefcase, GraduationCap,
  LogOut, Settings, Share2, Flag, MoreHorizontal, BookmarkPlus,
  X, UserX, UserPen, ChevronLeft, ChevronDown, Eye, Handshake,
  User, Check, BadgeCheck, MessageCircle, ShieldCheck, Ban,
  Dumbbell, Leaf, CigaretteOff, WineOff, Wine, Cigarette,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { NavbarUtils, HeaderUserAvatar, formatUserRoleLabel, AppNavbar } from '../common/navbar';
import { navigateBack, navigateDrillIn } from '../common/navigateAppTab';
import { useAuthContext } from '../../context/AuthContext';
import { getProfile } from '../../services/profileService';
import { getProfileInteractionStatus, setProfileInteraction } from '../../services/interactionsService';
import { reportProfile } from '../../services/reportsService';
import { toggleBlock, getBlockStatus } from '../../services/blocksService';
import { getKundaliMatchForProfile } from '../../services/kundaliService';
import { getMyProfile } from '../../services/profileService';
import { createSharedProfileLink } from '../../services/shareProfileService';
import { getChatConversations, ensureConversationForProfile } from '../../services/chatService';
import { isAadhaarBrowseLimitError, getAadhaarBrowseLimitPayload } from '../../services/verificationService';
import { AadhaarBrowseLockCard } from '../components/AadhaarBrowseLockCard';
import { usePresence } from '../../context/PresenceContext';
import { RelativeDetailsCards, SiblingDetailsCards } from '../components/FamilyDetailsDisplay';
import { computeRhPregnancyAdvisory } from '../blood/bloodCompatibility';
import { computeCompatibility, buildPreferenceMatchRows, buildCommonalities } from './compatibility';
import { getRecommendedMatches } from '../../services/searchService';
import { formatFullLocation, formatPersonName, formatCandidateDisplayName, formatMoney } from '../../config/constants';
import {
  INTEREST_ARM_MS,
  applyInteractionStatus,
  canRenderPresenceBadge as canRenderPresenceBadgeForViewer,
  canShowProfilePhotos,
  clearInteractionFlagsForProfileChange,
  formatPresenceLabel,
  isPhotoUnlockMatch,
  resetInteractionFlags,
  resolveOwnerLastSeenAt,
  resolveOwnerShowOnlineStatus,
  resolvePresencePrivacy,
  resolveProfilePhotoVisibility,
  resolveProfileVerification,
} from './profileViewModel';
import { ProfilePhotoHero } from './ProfilePhotoHero';
import { ProfileBottomSheet } from './ProfileBottomSheet';
import { ProfileViewSkeleton } from './ProfileViewSkeleton';
import { ProfileChip, ProfileChipRow } from './ProfileChip';
import { ProfileTrustCallout } from './ProfileTrustCallout';
import { ProfilePwaFabBar, ProfilePwaStickyHeader } from './ProfilePwaStoryChrome';
import { PROFILE_PWA_DOCK_BOTTOM, PROFILE_PWA_TAB_NAV_HEIGHT } from './profilePwaChrome';
import { ProfilePwaActionSheet } from './ProfilePwaActionSheet';
import { ProfilePhotoLightbox } from './ProfilePhotoLightbox';
import { ProfileCompactIdentityHeader } from './ProfileCompactIdentityHeader';
import { ProfileStoryPromptStack } from './ProfileStoryPrompts';
import { ProfileGlanceStrip } from './ProfileGlanceStrip';
import { ProfileNextMatchBar } from './ProfileNextMatchBar';
import { ProfileDossierTabBar } from './ProfileDossierTabBar';
import { ProfileCareerEducationContent } from './ProfileCareerEducationContent';
import { ProfileCompatibilityHub } from './ProfileCompatibilityHub';
import { ProfilePreferenceMatchSection } from './ProfilePreferenceMatchSection';
import {
  buildProfileNavState,
  resolveEffectiveMatchQueue,
} from './profileMatchQueue';
import {
  TRUST_FAMILY_CONTACT_PLAIN,
  TRUST_PRESENCE_PLAIN,
} from './profileTrustCopy';
import {
  PROFILE_SECTION_META,
  buildDefaultOpenSections,
  buildCompactPwaOpenSections,
  displayOrPending,
  normalizeSectionHash,
  sectionDomId,
  isSheetSection,
  isCompatibilityHubSection,
  compatibilityHubTabForSection,
} from './profileViewLayout';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { useIsCompact } from '../components/ui/use-mobile';
import {
  buildProfilePath,
  encodeProfileIdToken,
  resolveSelectedProfileId,
  slugifyProfileName,
} from './profileNavPath';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;
const THEME_COLOR_LIGHT = '#721C2E';
const THEME_COLOR_DARK = '#000000';
const THEME_COLOR_DEFAULT = '#721C2E';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const pageBg = 'bg-[#F7F3EE] dark:bg-background';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textValue = 'text-[#111827] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textMuted = 'text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';
const softWell = 'bg-[#FDF8F3] dark:bg-muted';
const brandChip = 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';

const HEALTH_BADGE_STYLES = {
  good: { bg: 'bg-[#DCFCE7] dark:bg-[#163227]', text: 'text-[#166534] dark:text-[#86EFAC]', label: 'No Rh concern' },
  attention: { bg: 'bg-[#FEF9C3] dark:bg-[#3f2e15]', text: 'text-[#92400E] dark:text-[#FCD34D]', label: 'Worth reviewing' },
  unknown: { bg: 'bg-[#FDF8F3] dark:bg-elevated', text: 'text-muted-foreground', label: 'Needs blood data' },
};

function SectionHeading({ children }) {
  return (
    <h4 className={`text-base font-semibold ${textBody} tracking-wide mb-3`}>
      {children}
    </h4>
  );
}

function VerificationBadgeButton({
  verified = false,
  compact = false,
  onClick,
  children = null,
}) {
  const hasCustomChildren = children != null;
  const copy = hasCustomChildren ? children : (verified ? 'Verified' : 'Verification pending');
  const iconClass = hasCustomChildren
    ? 'w-5.5 h-5.5'
    : compact
      ? 'w-4 h-4'
      : 'w-4.5 h-4.5';
  const toneClass = hasCustomChildren
    ? 'bg-transparent text-[#22C55E] dark:text-[#86EFAC]'
    : verified
      ? 'bg-[#22C55E14] text-[#166534] dark:bg-[#22C55E20] dark:text-[#86EFAC]'
      : 'bg-[#FDF8F3] text-[#6B7280] dark:bg-elevated dark:text-muted-foreground';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] ${toneClass} ${compact
        ? (hasCustomChildren ? 'h-auto w-auto justify-center rounded-none bg-transparent text-[#22C55E] dark:text-[#86EFAC] p-0 gap-0 shadow-none' : 'px-2.5 py-1 text-xs font-semibold')
        : 'px-2.5 py-1 text-sm font-medium'}`}
      aria-label="Show verification details"
    >
      {verified ? (
        <BadgeCheck className={`${iconClass} flex-shrink-0`} />
      ) : (
        <ShieldCheck className={`${iconClass} flex-shrink-0`} />
      )}
      {hasCustomChildren ? copy : <span>{copy}</span>}
    </button>
  );
}

function buildLookingForItems(profile, expectations = []) {
  const seen = new Set();
  const items = [];

  for (const raw of expectations) {
    const value = String(raw || '').trim();
    if (!value || value === 'Other' || seen.has(value)) continue;
    seen.add(value);
    items.push({ value });
  }

  const notes = cleanText(profile?.expectationsOther);
  if (notes && !seen.has(notes)) {
    items.push({ label: 'Other', value: notes });
  }

  return items;
}

function normalizeId(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return String(value);
}

const PROFILE_FOR_RELATION_FALLBACK = {
  SON: 'Parent',
  DAUGHTER: 'Parent',
  BROTHER: 'Sibling',
  SISTER: 'Sibling',
  OTHER: 'Family',
};

function deriveProfileManagement(profile) {
  const profileForKey = String(profile?.profileFor || '').trim().toUpperCase();
  if (!profileForKey || profileForKey === 'SELF') {
    return {
      label: 'Self-managed',
      title: 'This profile is managed by the candidate',
      isSelf: true,
    };
  }

  const relation =
    cleanText(profile?.creatorRelation) ||
    (profileForKey === 'OTHER' ? cleanText(profile?.profileForOther) : '') ||
    PROFILE_FOR_RELATION_FALLBACK[profileForKey] ||
    'Family';

  const creator = profile?.createdByUser;
  const rawCreatorTitle = cleanText(creator?.title);
  const creatorTitle = rawCreatorTitle === 'Other'
    ? cleanText(creator?.titleOther)
    : rawCreatorTitle;
  const creatorDisplayName = formatPersonName(
    creatorTitle,
    cleanText(creator?.fullName),
  );
  const title = creatorDisplayName
    ? `Profile managed by ${creatorDisplayName} · ${relation}`
    : `Profile managed by ${relation}`;

  return {
    label: `Managed by ${relation}`,
    title,
    isSelf: false,
  };
}

function calcAge(dob) {
  if (!dob) return null;
  const diff = Date.now() - new Date(dob).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
}

function fmt(val, other) {
  if (!val) return null;
  return val === 'Other' ? (other || val) : val;
}

function arrWithOther(items, other) {
  const base = Array.isArray(items) ? items.filter(Boolean) : [];
  if (base.includes('Other')) {
    const withoutOther = base.filter((x) => x !== 'Other');
    return other ? [...withoutOther, other] : withoutOther;
  }
  return other ? [...base, other] : base;
}

function cleanText(value) {
  if (!value) return null;
  return String(value).trim() || null;
}

function resolveEducationOption(value, otherValue) {
  const normalized = cleanText(value);
  return normalized === 'Other' ? cleanText(otherValue) : normalized;
}

function toTitleCaseLabel(value) {
  if (!value) return '';
  const normalized = String(value).replaceAll('_', ' ').toLowerCase();
  return normalized.replace(/\b\w/g, (m) => m.toUpperCase());
}

function slugifyName(value) {
  return slugifyProfileName(value);
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div>
      <p className={`text-sm ${textBody} mb-1`}>{label}</p>
      <p className={`text-base font-medium ${textValue} leading-snug`}>{value}</p>
    </div>
  );
}

function CollapsibleSection({
  id,
  title,
  subtitle = null,
  open,
  onToggle,
  children,
  trailing = null,
  group = 'details',
  className = '',
}) {
  const reducedMotion = usePrefersReducedMotion();
  return (
    <div
      id={sectionDomId(id)}
      data-profile-section={id}
      data-section-group={group}
      className={`${surfaceCard} rounded-3xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden scroll-mt-24 ${className}`}
    >
      <button
        type='button'
        onClick={() => onToggle(id)}
        aria-expanded={open}
        className={`w-full min-h-[56px] flex items-center justify-between gap-3 px-5 py-4 sm:px-6 text-left ${hoverRow} transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B1428]`}
      >
        <span className='min-w-0'>
          <span className={`${textHeading} text-base sm:text-lg font-semibold block`}>{title}</span>
          {subtitle ? (
            <span className={`block text-sm ${textMuted} mt-0.5`}>{subtitle}</span>
          ) : null}
        </span>
        <div className='flex items-center gap-2.5 flex-shrink-0'>
          {trailing}
          <ChevronDown
            className={`w-5 h-5 ${textBody} transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            strokeWidth={1.75}
          />
        </div>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key='content'
            initial={reducedMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={reducedMotion ? { duration: 0.01 } : { duration: 0.22, ease: 'easeInOut' }}
            className='overflow-hidden'
          >
            <div className='px-5 pb-5 sm:px-6 sm:pb-6 pt-1 border-t border-[#E8DDD4] dark:border-border'>
              <div className='pt-4'>{children}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function computeProfileCompletion(profile) {
  if (!profile) return 0;

  const aboutDone = Boolean(
    profile.about &&
    (profile.currentCity) &&
    (profile.maritalStatus || profile.community),
  );
  const personalDone = Boolean(
    profile.height ||
    profile.complexion ||
    profile.diet ||
    profile.exercise ||
    (Array.isArray(profile.hobbies) && profile.hobbies.length > 0),
  );
  const careerDone = Boolean(
    profile.employmentStatus ||
    profile.occupation ||
    profile.annualIncome ||
    (Array.isArray(profile.educations) && profile.educations.length > 0) ||
    (Array.isArray(profile.employments) && profile.employments.length > 0) ||
    (Array.isArray(profile.businesses) && profile.businesses.length > 0) ||
    (Array.isArray(profile.incomeSources) && profile.incomeSources.length > 0),
  );
  const familyDone = Boolean(
    profile.familyType ||
    profile.fatherName ||
    profile.motherName ||
    (Array.isArray(profile.siblings) && profile.siblings.length > 0) ||
    (Array.isArray(profile.relatives) && profile.relatives.length > 0) ||
    (Array.isArray(profile.addresses) && profile.addresses.length > 0),
  );

  const checkpoints = [
    aboutDone,
    Array.isArray(profile.photos) && profile.photos.length > 0,
    personalDone,
    careerDone,
    familyDone,
  ];

  const done = checkpoints.filter(Boolean).length;
  return Math.round((done / checkpoints.length) * 100);
}

export function ProfileViewScreen() {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const isCompact = useIsCompact();
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const { user, profileId: ctxProfileId, token } = useAuthContext();
  const returnToPath = location.state?.returnTo;

  const notifyActionError = (err, fallbackKey = 'profileView.actionFailed') => {
    toast.error(err?.response?.data?.message || err?.message || t(fallbackKey), {
      position: 'top-center',
    });
  };

  const notifyWithUndo = (message, onUndo) => {
    toast(
      (toastId) => (
        <span className="inline-flex items-center gap-3 text-sm">
          <span>{message}</span>
          <button
            type="button"
            className="font-semibold underline underline-offset-2 text-[#6B1428]"
            onClick={() => {
              toast.dismiss(toastId.id);
              onUndo?.();
            }}
          >
            {t('profileView.undo')}
          </button>
        </span>
      ),
      { duration: 4500, position: 'top-center' },
    );
  };

  const moreRef = useRef(null);
  const compactMoreRef = useRef(null);
  const profileMenuRef = useRef(null);
  const interestArmTimerRef = useRef(null);
  const commitInterestRef = useRef(null);
  const acceptInterestRef = useRef(null);
  const denyInterestRef = useRef(null);
  const interestCommitInFlightRef = useRef(false);
  const mainScrollRef = useRef(null);
  const heroSentinelRef = useRef(null);
  const lastScrollTopRef = useRef(0);
  const [stickyHeaderVisible, setStickyHeaderVisible] = useState(false);
  const [fabHidden, setFabHidden] = useState(false);
  const [photoGalleryOpen, setPhotoGalleryOpen] = useState(false);
  const [interestPulseKey, setInterestPulseKey] = useState(0);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [openSections, setOpenSections] = useState(() => buildDefaultOpenSections());
  const [activeDossierTab, setActiveDossierTab] = useState(null);
  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const jumpToSection = (sectionId) => {
    if (!sectionId) return;
    if (isSheetSection(sectionId)) {
      setActiveDossierTab(isCompatibilityHubSection(sectionId) ? 'compatibility' : sectionId);
      if (sectionId === 'career') {
        setCareerSheetOpen(true);
        return;
      }
      if (sectionId === 'preferences') {
        setPreferencesSheetOpen(true);
        return;
      }
      if (isCompatibilityHubSection(sectionId)) {
        setCompatibilityHubTab(compatibilityHubTabForSection(sectionId));
        setCompatibilityHubOpen(true);
      }
      return;
    }
    setActiveDossierTab(sectionId);
    setOpenSections((prev) => ({ ...prev, [sectionId]: true }));
    const nextHash = `#${sectionId}`;
    if (location.hash !== nextHash) {
      navigate(`${location.pathname}${location.search}${nextHash}`, {
        replace: true,
        state: location.state,
      });
    }
    window.setTimeout(() => {
      document.getElementById(sectionDomId(sectionId))?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 80);
  };
  const [shortlisted, setShortlisted] = useState(false);
  const [liked, setLiked] = useState(false);
  const [interestSent, setInterestSent] = useState(false);
  const [interestReceived, setInterestReceived] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [interactionLoading, setInteractionLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [reporterEmail, setReporterEmail] = useState(user?.email || '');
  const [customReason, setCustomReason] = useState('');
  const [showLogout, setShowLogout] = useState(false);
  const [interestArm, setInterestArm] = useState(null); // { nextActive: boolean } | null
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMode, setShareMode] = useState('normal');
  const [shareLoading, setShareLoading] = useState(false);
  const [expiringShareUrl, setExpiringShareUrl] = useState('');
  const [shareError, setShareError] = useState('');
  const [copied, setCopied] = useState(false);
  const [verificationSheetOpen, setVerificationSheetOpen] = useState(false);
  const [compatibilityHubOpen, setCompatibilityHubOpen] = useState(false);
  const [compatibilityHubTab, setCompatibilityHubTab] = useState('match');
  const [preferencesSheetOpen, setPreferencesSheetOpen] = useState(false);
  const [careerSheetOpen, setCareerSheetOpen] = useState(false);
  const [familyGroupOpen, setFamilyGroupOpen] = useState({});
  const [hidden, setHidden] = useState(false);
  const [denied, setDenied] = useState(false);
  const [interestDenied, setInterestDenied] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [browseLock, setBrowseLock] = useState(null);
  const [profile, setProfile] = useState(null);
  const [kundali, setKundali] = useState(null);
  const [kundaliLoading, setKundaliLoading] = useState(false);
  const [kundaliError, setKundaliError] = useState('');
  const [myProfile, setMyProfile] = useState(null);
  const [snapshotOnline, setSnapshotOnline] = useState(null);
  const [conversationPresenceUserId, setConversationPresenceUserId] = useState(null);
  const [similarProfiles, setSimilarProfiles] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const isSelfPreviewRoute = location.pathname === '/profile/me/view';
  const isPreviewMode = isCompact && isSelfPreviewRoute;
  const selectedProfileId = resolveSelectedProfileId({
    routeSlug: slug,
    stateProfileId: location.state?.profileId,
    fallbackId: isSelfPreviewRoute ? ctxProfileId : '',
  }) || null;

  useEffect(() => {
    setOpenSections(isCompact ? buildCompactPwaOpenSections() : buildDefaultOpenSections());
  }, [isCompact, selectedProfileId]);

  // Tal: sticky mini-header only after hero scrolls away
  useEffect(() => {
    if (!isCompact || loading || !profile) {
      setStickyHeaderVisible(false);
      return undefined;
    }
    const root = mainScrollRef.current;
    const target = heroSentinelRef.current;
    if (!root || !target) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => setStickyHeaderVisible(!entry.isIntersecting),
      { root, threshold: 0 },
    );
    io.observe(target);
    return () => io.disconnect();
  }, [isCompact, loading, profile?.id]);

  // Hide FAB while scrolling down through dossier; show when scrolling up or near top.
  useEffect(() => {
    if (!isCompact) {
      setFabHidden(false);
      return undefined;
    }
    const root = mainScrollRef.current;
    if (!root) return undefined;
    lastScrollTopRef.current = root.scrollTop;
    const onScroll = () => {
      const scrollTop = root.scrollTop;
      const delta = scrollTop - lastScrollTopRef.current;
      if (scrollTop < 48) {
        setFabHidden(false);
      } else if (delta > 10) {
        setFabHidden(true);
      } else if (delta < -10) {
        setFabHidden(false);
      }
      lastScrollTopRef.current = scrollTop;
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => root.removeEventListener('scroll', onScroll);
  }, [isCompact, profile?.id]);

  const displayName = user?.fullName || user?.name || 'User';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    const handler = (e) => {
      const inDesktopMore = moreRef.current && moreRef.current.contains(e.target);
      const inCompactMore = compactMoreRef.current && compactMoreRef.current.contains(e.target);
      if (!inDesktopMore && !inCompactMore) setMoreOpen(false);
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) setProfileMenuOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      setMoreOpen(false);
      setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', handler);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!selectedProfileId) {
      navigate('/search', { replace: true });
    }
  }, [navigate, selectedProfileId]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return undefined;
    const previous = meta.getAttribute('content') || THEME_COLOR_DEFAULT;
    const apply = () => {
      const dark = document.documentElement.classList.contains('dark');
      meta.setAttribute('content', dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      meta.setAttribute('content', previous);
    };
  }, []);

  useEffect(() => {
    if (loading || !profile) return undefined;
    const sectionId = normalizeSectionHash(location.hash);
    if (!sectionId) return undefined;
    if (isSheetSection(sectionId)) {
      if (sectionId === 'career') {
        setCareerSheetOpen(true);
        return undefined;
      }
      if (sectionId === 'preferences') {
        setPreferencesSheetOpen(true);
        setActiveDossierTab('preferences');
        return undefined;
      }
      if (isCompatibilityHubSection(sectionId)) {
        setCompatibilityHubTab(compatibilityHubTabForSection(sectionId));
        setCompatibilityHubOpen(true);
        setActiveDossierTab('compatibility');
      }
      return undefined;
    }
    setOpenSections((prev) => (prev[sectionId] ? prev : { ...prev, [sectionId]: true }));
    const timer = window.setTimeout(() => {
      document.getElementById(sectionDomId(sectionId))?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loading, profile?.id, location.hash, reducedMotion]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError('');
        setBrowseLock(null);
        clearInteractionFlagsForProfileChange({
          setInterestSent,
          setInterestReceived,
          setLiked,
          setShortlisted,
          setHidden,
          setDenied,
          setInterestDenied,
          setBlocked,
        });
        if (!selectedProfileId) {
          setLoading(false);
          return;
        }
        const data = await getProfile(selectedProfileId);
        if (cancelled) return;
        setProfile(data);
        setPhotoIndex(0);

        // Load interaction, block status, and own profile
        try {
          const viewingOwn = Boolean(ctxProfileId && data?.id === ctxProfileId);
          if (viewingOwn) {
            const ownProfile = await getMyProfile().catch(() => data);
            if (!cancelled) {
              setMyProfile(ownProfile || data);
              setBlocked(false);
            }
          } else {
            const [interactionStatus, blockStatus, ownProfile] = await Promise.all([
              getProfileInteractionStatus(selectedProfileId),
              getBlockStatus(selectedProfileId),
              getMyProfile(),
            ]);
            if (!cancelled) {
              applyInteractionStatus({
                setInterestSent,
                setInterestReceived,
                setLiked,
                setShortlisted,
                setHidden,
                setDenied,
                setInterestDenied,
              }, interactionStatus);
              // shortlisted may arrive as non-boolean from API historically
              if (interactionStatus.shortlisted != null) {
                setShortlisted(Boolean(interactionStatus.shortlisted));
              }
              const isBlocked = Boolean(blockStatus.blocked);
              setBlocked(isBlocked);
              if (isBlocked) {
                toast('This profile is blocked. Unblock to enable actions.', {
                  position: 'top-center',
                });
              }
              setMyProfile(ownProfile);
            }
          }
        } catch (_) {
          // Keep cleared defaults if status fetch fails — never keep prior profile CTAs.
        }

        // Load kundali milan for viewed profile
        try {
          setKundaliLoading(true);
          setKundaliError('');
          setKundali(null);
          if (data?.id && data.id !== ctxProfileId) {
            const kundaliData = await getKundaliMatchForProfile(data.id);
            if (!cancelled) {
              setKundali(kundaliData);
            }
          }
        } catch (kundaliErr) {
          if (!cancelled) {
            setKundaliError(kundaliErr?.response?.data?.message || 'Kundali Milan could not be calculated.');
          }
        } finally {
          if (!cancelled) {
            setKundaliLoading(false);
          }
        }
      } catch (err) {
        if (cancelled) return;
        if (isAadhaarBrowseLimitError(err)) {
          setBrowseLock(getAadhaarBrowseLimitPayload(err));
          setError('');
          setProfile(null);
          return;
        }
        setError(err?.response?.data?.message || 'Failed to load profile.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ctxProfileId, selectedProfileId]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!selectedProfileId || (ctxProfileId && selectedProfileId === ctxProfileId)) {
        setSimilarProfiles([]);
        setSimilarLoading(false);
        return;
      }
      try {
        setSimilarLoading(true);
        const res = await getRecommendedMatches({ limit: 12, sort: 'compatibility_desc' });
        if (cancelled) return;
        const items = Array.isArray(res?.items) ? res.items : [];
        setSimilarProfiles(
          items
            .filter((item) => item?.id && item.id !== selectedProfileId)
            .slice(0, 4),
        );
      } catch (_) {
        if (!cancelled) setSimilarProfiles([]);
      } finally {
        if (!cancelled) setSimilarLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ctxProfileId, selectedProfileId]);

  const { getOnlineStatus } = usePresence();

  const profileUserId = normalizeId(
    conversationPresenceUserId ||
    profile?.candidateUserId ||
    profile?.createdByUserId ||
    profile?.candidateUser?.id ||
    profile?.createdByUser?.id ||
    null
  );
  const globalOnlineStatus = getOnlineStatus(profileUserId);
  const resolvedOnlineStatus = globalOnlineStatus ?? snapshotOnline;

  useEffect(() => {
    if (!token || user?.role !== 'CANDIDATE' || !profile?.id) {
      setSnapshotOnline(null);
      setConversationPresenceUserId(null);
      return undefined;
    }

    if (globalOnlineStatus !== null) {
      return undefined;
    }

    let cancelled = false;

    const loadInitialPresence = async () => {
      try {
        const conversations = await getChatConversations();
        if (cancelled) return;

        const profileIdKey = normalizeId(profile.id);
        const match = (conversations || []).find((item) => {
          const otherProfileId = normalizeId(item?.otherUser?.profileId);
          const otherUserId = normalizeId(item?.otherUser?.userId);
          return otherProfileId === profileIdKey || otherUserId === profileUserId;
        });

        if (match) {
          const matchedOtherUserId = normalizeId(match?.otherUser?.userId);
          if (matchedOtherUserId) {
            setConversationPresenceUserId(matchedOtherUserId);
          }
          setSnapshotOnline(Boolean(match.otherUser?.online));
        } else {
          setConversationPresenceUserId(null);
          setSnapshotOnline(null);
        }
      } catch {
        if (!cancelled) {
          setConversationPresenceUserId(null);
          setSnapshotOnline(null);
        }
      }
    };

    void loadInitialPresence();

    return undefined;
  }, [profile?.id, profileUserId, token, user?.role, globalOnlineStatus]);

  const derived = useMemo(() => {
    if (!profile) return null;

    const photos = Array.isArray(profile.photos) && profile.photos.length > 0
      ? profile.photos.map((p) => p?.url).filter(Boolean)
      : [];

    const fullName = formatCandidateDisplayName({
      firstName: profile.candidateFirstName,
      lastName: profile.candidateLastName,
      fullName: profile.candidateFullName,
    });
    const age = calcAge(profile.candidateDateOfBirth);
    const title = '';
    const firstName = cleanText(profile.candidateFirstName) || '';
    const lastName = cleanText(profile.candidateLastName) || '';

    const siblings = (profile.siblings || []).map((s) => ({
      ...s,
      typeLabel: s.type === 'SISTER' ? 'Sister' : 'Brother',
    }));

    const rels = (profile.relatives || []).reduce((acc, r) => {
      const key = r.category || 'CUSTOM';
      if (!acc[key]) acc[key] = [];
      acc[key].push(r);
      return acc;
    }, {});

    const educationPrimary = profile.educations?.[0]
      ? `${resolveEducationOption(profile.educations[0].degreeType, profile.educations[0].degreeTypeOther)
          || resolveEducationOption(profile.educations[0].level, profile.educations[0].levelOther)
          || ''}${profile.educations[0].collegeName ? `, ${profile.educations[0].collegeName}` : ''}`.trim().replace(/^,\s*/, '')
      : null;

    const occupationTitle = cleanText(profile.occupation) || cleanText(profile.designation) || null;

    const companyPrimary = cleanText(profile.employments?.[0]?.companyName) || null;
    const companyLogoUrl = (() => {
      const url = String(profile.employments?.[0]?.companyLogoUrl || '').trim();
      if (!url || /logo\.dev/i.test(url)) return null;
      return url;
    })();

    const workLocation = formatFullLocation({
      city: profile.workCity, cityOther: profile.workCityOther,
      state: profile.workState, stateOther: profile.workStateOther,
      country: profile.workCountry, countryOther: profile.workCountryOther,
    }) || '';

    const occupationPrimary = [occupationTitle, workLocation].filter(Boolean).join(', ');

    const primaryEmployment = Array.isArray(profile.employments) ? profile.employments[0] : null;
    const incomePrimary = primaryEmployment
      ? formatMoney(primaryEmployment.annualIncome, primaryEmployment.annualIncomeCurrency)
      : formatMoney(profile.annualIncome, profile.annualIncomeCurrency);

    // Determine photo visibility + presence privacy (shared Phase 1 helpers)
    const photoVisibility = resolveProfilePhotoVisibility(profile);
    const showLastSeen = resolveOwnerShowOnlineStatus(profile);
    const presence = resolvePresencePrivacy({
      showOnlineStatus: showLastSeen,
      lastSeenAt: resolveOwnerLastSeenAt(profile),
    });
    const lastSeenAt = presence.lastSeenAt;
    const ownerUser = profile.candidateUser || profile.createdByUser || null;
    const phoneVerified = Boolean(ownerUser?.phoneVerified || profile.candidatePhoneVerified);
    const emailVerified = Boolean(ownerUser?.emailVerified);
    const profileCompletionScore = computeProfileCompletion(profile);
    const verification = resolveProfileVerification({
      phoneVerified,
      emailVerified,
      profileCompletionScore,
      verificationStatus: profile.verificationStatus,
    });
    const managedByCommunity =
      ownerUser?.referredByManager?.groupName
      || profile.candidateUser?.referredByManager?.groupName
      || profile.createdByUser?.referredByManager?.groupName
      || null;
    const profileManagement = deriveProfileManagement(profile);

    return {
      photos,
      fullName,
      firstName,
      lastName,
      age,
      title,
      profileManagement,
      managedByCommunity,
      location: formatFullLocation({
        city: profile.currentCity, cityOther: profile.currentCityOther,
        state: profile.currentState, stateOther: profile.currentStateOther,
        country: profile.currentCountry, countryOther: profile.currentCountryOther,
      }) || '',
      expectations: arrWithOther(profile.expectations, profile.expectationsOther),
      hobbies: profile.hobbies || [],
      favCuisine: arrWithOther(profile.favCuisine, profile.favCuisineOther),
      favMusic: arrWithOther(profile.favMusic, profile.favMusicOther),
      favSports: arrWithOther(profile.favSports, profile.favSportsOther),
      favMovies: arrWithOther(profile.favMovies, profile.favMoviesOther),
      favTravel: arrWithOther(profile.favTravel, profile.favTravelOther),
      siblings,
      relativesByCategory: rels,
      educationPrimary,
      occupationPrimary,
      occupationTitle,
      companyPrimary,
      companyLogoUrl,
      workLocation,
      incomePrimary,
      photoVisibility,
      showLastSeen,
      lastSeenAt,
      profileCompletionScore,
      phoneVerified: verification.phoneVerified,
      emailVerified: verification.emailVerified,
      verificationStatus: verification.verificationStatus,
      aadhaarApproved: verification.aadhaarApproved,
      verified: verification.verified,
      verificationHint: verification.verificationHint,
      unmetVerificationChecks: verification.unmetVerificationChecks,
      verificationHintTitle: verification.hintTitle,
      verificationBadgeLabel: verification.badgeLabel,
      verificationMeaning: verification.meaning,
    };
  }, [profile]);

  const healthCompat = useMemo(() => {
    return computeRhPregnancyAdvisory(
      myProfile?.bloodGroup,
      myProfile?.candidateGender,
      profile?.bloodGroup,
      profile?.candidateGender,
    );
  }, [
    myProfile?.bloodGroup,
    myProfile?.candidateGender,
    profile?.bloodGroup,
    profile?.candidateGender,
  ]);

  const preferenceMatchData = useMemo(
    () => buildPreferenceMatchRows(myProfile, profile),
    [myProfile, profile],
  );

  const profileCommonalities = useMemo(
    () => buildCommonalities(myProfile, profile),
    [myProfile, profile],
  );

  const isOwnProfile = Boolean(profile?.id && ctxProfileId && profile.id === ctxProfileId);
  const interestAccepted = Boolean(interestSent && interestReceived);
  const hasMatch = isPhotoUnlockMatch({
    liked,
    shortlisted,
    interestSent,
    interestReceived,
  });
  const actionsDisabledByBlock = blocked;
  
  // Determine if photos can be shown based on visibility setting (shared helper)
  const canShowPhotos = canShowProfilePhotos({
    photoVisibility: derived?.photoVisibility,
    isOwnProfile,
    isMatch: hasMatch,
  });
  
  // Respect the viewed profile's activity visibility setting for both online and last-seen.
  const canRenderPresenceBadge = canRenderPresenceBadgeForViewer({
    isOwnProfile,
    viewerRole: user?.role,
    showLastSeen: Boolean(derived?.showLastSeen),
    online: resolvedOnlineStatus,
    lastSeenAt: derived?.lastSeenAt,
  });
  const presenceLabel = formatPresenceLabel({
    online: resolvedOnlineStatus,
    lastSeenAt: derived?.lastSeenAt,
  });
  const normalShareSlug = profile?.id
    ? `${slugifyName(formatCandidateDisplayName({
      firstName: profile?.candidateFirstName,
      lastName: profile?.candidateLastName,
      fullName: profile?.candidateFullName,
    }, 'profile'))}~${encodeProfileIdToken(profile.id)}`
    : '';
  const normalShareUrl = normalShareSlug ? `${window.location.origin}/profile/${normalShareSlug}` : '';
  const activeShareUrl = shareMode === 'expiring' ? expiringShareUrl : normalShareUrl;

  const interactionSetters = {
    setInterestSent,
    setInterestReceived,
    setLiked,
    setShortlisted,
    setHidden,
    setDenied,
    setInterestDenied,
  };

  async function commitInterestChange(nextActive, expectedProfileId = profile?.id) {
    if (!expectedProfileId || interactionLoading || hidden || actionsDisabledByBlock || interestCommitInFlightRef.current) return;
    if (profile?.id !== expectedProfileId) return;
    interestCommitInFlightRef.current = true;

    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }

    setInteractionLoading(true);
    try {
      const result = await setProfileInteraction(expectedProfileId, 'INTEREST', nextActive);
      if (profile?.id !== expectedProfileId) return;
      applyInteractionStatus(interactionSetters, result);
      if (nextActive) {
        setInterestPulseKey((k) => k + 1);
        toast.success(
          t('profileView.interestRequestSent', {
            defaultValue: 'Interest request sent. They will get a notification.',
          }),
          { position: 'top-center', duration: 4000 },
        );
      } else {
        toast.success(
          t('profileView.interestRequestRemoved', {
            defaultValue: 'Interest request removed.',
          }),
          { position: 'top-center', duration: 3500 },
        );
      }
    } catch (err) {
      console.error('Failed to update interest:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      interestCommitInFlightRef.current = false;
      setInteractionLoading(false);
      clearInterestArm();
    }
  }
  commitInterestRef.current = commitInterestChange;

  const clearInterestArm = () => {
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setInterestArm(null);
  };

  useEffect(() => {
    clearInterestArm();
    interestCommitInFlightRef.current = false;
  }, [profile?.id]);

  const armInterestConfirm = (nextActive) => {
    if (interactionLoading || hidden || actionsDisabledByBlock || isOwnProfile || blocked || !profile?.id) return;
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    const profileId = profile.id;
    const armKey = Date.now();
    // Always arm for both send (true) and revoke (false) — ring must run before commit.
    setInterestArm({ nextActive: Boolean(nextActive), profileId, armKey, action: nextActive ? 'send' : 'revoke' });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      commitInterestRef.current?.(Boolean(nextActive), profileId);
    }, INTEREST_ARM_MS);
  };

  const armAcceptInterest = () => {
    if (interactionLoading || hidden || actionsDisabledByBlock || isOwnProfile || blocked || !profile?.id) return;
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    const profileId = profile.id;
    const armKey = Date.now();
    setInterestArm({ nextActive: true, profileId, armKey, action: 'accept' });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      acceptInterestRef.current?.();
    }, INTEREST_ARM_MS);
  };

  const armDenyInterest = () => {
    if (interactionLoading || hidden || actionsDisabledByBlock || isOwnProfile || blocked || !profile?.id) return;
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    const profileId = profile.id;
    const armKey = Date.now();
    setInterestArm({ nextActive: false, profileId, armKey, action: 'deny' });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      denyInterestRef.current?.();
    }, INTEREST_ARM_MS);
  };

  useEffect(() => () => {
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
  }, []);

  const confirmArmedInterest = () => {
    if (!interestArm) return;
    if (interestArm.action === 'accept') {
      acceptInterestRef.current?.();
      return;
    }
    if (interestArm.action === 'deny') {
      denyInterestRef.current?.();
      return;
    }
    commitInterestChange(interestArm.nextActive, interestArm.profileId || profile?.id);
  };

  async function handleAcceptInterest() {
    if (interactionLoading || !profile?.id || hidden || actionsDisabledByBlock) return;
    const profileId = profile.id;
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setInteractionLoading(true);
    try {
      await setProfileInteraction(profileId, 'SKIP', false);
      await setProfileInteraction(profileId, 'DENY', false);
      const result = await setProfileInteraction(profileId, 'INTEREST', true);
      if (profile?.id !== profileId) return;
      applyInteractionStatus(interactionSetters, result);
      setInterestPulseKey((k) => k + 1);
      toast.success(
        t('profileView.interestRequestAccepted', {
          defaultValue: 'Interest accepted. You can message each other now.',
        }),
        { position: 'top-center', duration: 4000 },
      );
    } catch (err) {
      console.error('Failed to accept interest:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      setInteractionLoading(false);
      clearInterestArm();
    }
  }
  acceptInterestRef.current = handleAcceptInterest;

  async function handleDenyInterest() {
    if (interactionLoading || !profile?.id || hidden || actionsDisabledByBlock) return;
    const profileId = profile.id;
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setInteractionLoading(true);
    try {
      // Deny incoming request without hiding the profile.
      await setProfileInteraction(profileId, 'INTEREST', false);
      await setProfileInteraction(profileId, 'SKIP', false);
      const result = await setProfileInteraction(profileId, 'DENY', true);
      if (profile?.id !== profileId) return;
      applyInteractionStatus(interactionSetters, result);
      if (result.liked != null) setLiked(Boolean(result.liked));
      if (result.shortlisted != null) setShortlisted(Boolean(result.shortlisted));
    } catch (err) {
      console.error('Failed to deny interest:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      setInteractionLoading(false);
      clearInterestArm();
    }
  }
  denyInterestRef.current = handleDenyInterest;

  async function handleShortlist() {
    if (interactionLoading || actionsDisabledByBlock || !profile?.id) return;
    const profileId = profile.id;
    const newVal = !shortlisted;
    setInteractionLoading(true);
    try {
      const result = await setProfileInteraction(profileId, 'SHORTLIST', newVal);
      if (profile?.id !== profileId) return;
      applyInteractionStatus(interactionSetters, result);
      if (result.shortlisted == null) setShortlisted(newVal);
      if (newVal) {
        notifyWithUndo(t('profileView.shortlisted'), () => {
          void (async () => {
            try {
              const undo = await setProfileInteraction(profileId, 'SHORTLIST', false);
              if (profile?.id !== profileId) return;
              applyInteractionStatus(interactionSetters, undo);
              if (undo.shortlisted == null) setShortlisted(false);
            } catch (err) {
              notifyActionError(err);
            }
          })();
        });
      } else {
        toast.success(t('profileView.unshortlisted'), { position: 'top-center' });
      }
    } catch (err) {
      console.error('Failed to shortlist:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      setInteractionLoading(false);
    }
  }

  function handleHideProfile() {
    if (actionsDisabledByBlock) return;
    setHideConfirmOpen(true);
  }

  async function setHiddenState(nextHidden) {
    if (interactionLoading || actionsDisabledByBlock || !profile?.id) return;
    const profileId = profile.id;
    setInteractionLoading(true);
    try {
      const result = await setProfileInteraction(profileId, 'SKIP', nextHidden);
      if (profile?.id !== profileId) return;
      const nowHidden = Boolean(result.skipped);
      setHidden(nowHidden);
      applyInteractionStatus(interactionSetters, result);
      
      if (nowHidden) {
        // Backend hides + resets interaction state for both profiles.
        resetInteractionFlags(interactionSetters);
        sessionStorage.setItem('wani_search_tab', 'Hidden');
        notifyWithUndo(t('profileView.hidden'), () => {
          void setHiddenState(false);
        });
      } else {
        sessionStorage.removeItem('wani_search_tab');
        toast.success(t('profileView.unhidden'), { position: 'top-center' });
      }
    } catch (err) {
      console.error('Failed to update hidden status:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleConfirmHideProfile() {
    setHideConfirmOpen(false);
    await setHiddenState(true);
  }

  async function handleUnhideProfile() {
    await setHiddenState(false);
  }

  async function handleShareProfile() {
    if (!profile?.id || actionsDisabledByBlock) return;
    setShareOpen(true);
    setShareMode('normal');
    setShareError('');
    setCopied(false);
  }

  async function handleNativeDeviceShare() {
    const shareTitle = `${derived?.fullName || 'Profile'} on Wani Connect`;
    const shareUrl = activeShareUrl || normalShareUrl || window.location.href;
    if (!shareUrl || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      toast.error('Device share is not available on this browser.', { position: 'top-center' });
      return;
    }
    try {
      await navigator.share({
        title: shareTitle,
        text: `Check out ${derived?.fullName || 'this profile'} on Wani Connect`,
        url: shareUrl,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error('Could not open device share.', { position: 'top-center' });
      }
    }
  }

  async function handleSelectShareMode(nextMode) {
    setShareMode(nextMode);
    setShareError('');
    setCopied(false);

    if (nextMode !== 'expiring' || expiringShareUrl || shareLoading || !profile?.id) return;

    if (shareLoading) return;

    setShareLoading(true);
    try {
      const linkData = await createSharedProfileLink(profile.id);
      if (linkData?.path) {
        setExpiringShareUrl(`${window.location.origin}${linkData.path}`);
      } else {
        setExpiringShareUrl(window.location.href);
      }
    } catch (err) {
      console.error('Failed to create share link:', err?.response?.data?.message || err.message);
      setShareError('Unable to generate expiring share link right now. Please try again.');
    } finally {
      setShareLoading(false);
    }
  }

  async function handleCopyShareLink() {
    if (!activeShareUrl) return;
    try {
      await navigator.clipboard.writeText(activeShareUrl);
      setCopied(true);
    } catch (_) {
      setShareError('Could not copy the link. Please copy it manually.');
    }
  }

  async function handleReport() {
    const reason = customReason.trim() || selectedReason;
    if (!reason || !reporterEmail.trim() || reportLoading) return;
    setReportLoading(true);
    try {
      await reportProfile(profile.id, reason, reporterEmail.trim());
      setReportOpen(false);
      setSelectedReason('');
      setCustomReason('');
      toast.success('Report submitted. Admin team will review this profile.', { position: 'top-center' });
    } catch (err) {
      console.error('Failed to report:', err?.response?.data?.message || err.message);
      toast.error(err?.response?.data?.message || 'Unable to submit report right now.', { position: 'top-center' });
    } finally {
      setReportLoading(false);
    }
  }

  function requestBlockToggle() {
    if (blockLoading || !profile?.id) return;
    setMoreOpen(false);
    setBlockConfirmOpen(true);
  }

  async function handleConfirmBlockToggle() {
    if (blockLoading) return;
    setBlockLoading(true);
    try {
      const result = await toggleBlock(profile.id);
      const isNowBlocked = Boolean(result?.blocked);
      setBlocked(isNowBlocked);
      setBlockConfirmOpen(false);
      toast.success(isNowBlocked ? 'Profile blocked successfully.' : 'Profile unblocked successfully.', {
        position: 'top-center',
      });
    } catch (err) {
      console.error('Failed to block:', err?.response?.data?.message || err.message);
      toast.error(err?.response?.data?.message || 'Unable to update block status right now.', {
        position: 'top-center',
      });
    } finally {
      setBlockLoading(false);
    }
  }

  if (loading) {
    return (
      <>
        <ProfileViewSkeleton showTabBar={isPreviewMode} />
        {isPreviewMode ? <AppNavbar /> : null}
      </>
    );
  }

  if (browseLock) {
    return (
      <div className={`flex min-h-[100dvh] items-center justify-center ${pageBg} px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]`}>
        <div className="w-full max-w-md">
          <AadhaarBrowseLockCard
            browseAccess={browseLock}
            onVerify={() => navigate('/profile/verification')}
          />
          <button
            type="button"
            onClick={() => navigateBack(navigate, { returnTo: returnToPath, fallback: '/search' })}
            className="mt-4 min-h-[44px] w-full rounded-xl border border-[#E8DDD4] dark:border-border text-[#6B1428] dark:text-[#E8D5A3] font-semibold text-sm"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  if (error || !profile || !derived) {
    return (
      <div className={`flex min-h-[100dvh] items-center justify-center ${pageBg} px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]`}>
        <div className='text-center max-w-sm'>
          <p className='text-foreground font-semibold text-lg mb-2'>
            {error || t('profileView.notFound')}
          </p>
          <p className='text-sm text-muted-foreground mb-5 leading-relaxed'>
            {t('profileView.offlineHint')}
          </p>
          <div className='flex flex-col sm:flex-row gap-2 justify-center'>
            <button
              type='button'
              onClick={() => window.location.reload()}
              className='min-h-[48px] px-5 rounded-xl text-white font-semibold text-base'
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              {t('profileView.retry')}
            </button>
            <button
              type='button'
              onClick={() => navigateBack(navigate, { returnTo: returnToPath, fallback: '/home' })}
              className='min-h-[48px] px-5 rounded-xl border border-[#E8DDD4] dark:border-border text-[#6B1428] dark:text-[#E8D5A3] font-semibold text-base'
            >
              {t('profileView.goBack')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const quickFacts = [
    { icon: GraduationCap, text: derived.educationPrimary },
    { icon: Briefcase, text: derived.occupationPrimary || cleanText(profile.designation) },
    { icon: User, text: cleanText(profile.maritalStatus) },
  ].filter((x) => x.text);

  const compatibilityResult = computeCompatibility(myProfile, profile);
  const compatibility = compatibilityResult.overall;

  const healthBadge = HEALTH_BADGE_STYLES[healthCompat.level] || HEALTH_BADGE_STYLES.unknown;

  const lookingForItems = buildLookingForItems(profile, profile.expectations || []);
  const viewerIsCreator = user?.role === 'CREATOR';
  const profileIsFamilyManaged = Boolean(derived?.profileManagement && !derived.profileManagement.isSelf);
  const showFamilyManagerBanner = viewerIsCreator || (isOwnProfile && profileIsFamilyManaged);

  const matchQueueResolved = resolveEffectiveMatchQueue({
    navQueue: location.state?.matchQueue,
    navSource: location.state?.matchQueueSource,
    currentId: profile?.id || selectedProfileId,
    currentName: derived.fullName,
    similarProfiles,
  });
  const matchQueue = matchQueueResolved.queue;
  const nextMatch = !isOwnProfile ? matchQueueResolved.next : null;
  const previousMatch = !isOwnProfile ? matchQueueResolved.previous : null;
  const nextMatchPhoto = (() => {
    if (!nextMatch?.id) return null;
    const fromSimilar = similarProfiles.find((item) => String(item.id) === String(nextMatch.id));
    return fromSimilar?.photo || null;
  })();

  const goToQueuedProfile = (entry, { queueAdvanced = false } = {}) => {
    if (!entry?.id) return;
    navigate(buildProfilePath(entry.name, entry.id), {
      replace: true,
      state: buildProfileNavState({
        profileId: entry.id,
        matchQueue,
        matchQueueSource: matchQueueResolved.source,
        returnTo: location.state?.returnTo,
        preserve: {
          ...(location.state && typeof location.state === 'object' ? location.state : {}),
          ...(queueAdvanced ? { queueAdvanced: true } : {}),
        },
      }),
    });
  };

  const goToNextMatch = () => goToQueuedProfile(nextMatch, { queueAdvanced: true });
  const goToPreviousMatch = () => goToQueuedProfile(previousMatch);
  const canRewindProfile = Boolean(previousMatch) && Boolean(location.state?.queueAdvanced);
  const chatUnlocked = interestSent && interestReceived;
  const openChatWithProfile = async () => {
    if (!profile?.id || !chatUnlocked || user?.role === 'CREATOR') return;
    try {
      const ensured = await ensureConversationForProfile(profile.id);
      if (ensured?.id) {
        navigate(`/chat/${ensured.id}`);
        return;
      }
    } catch (err) {
      console.error('Failed to open chat:', err?.response?.data?.message || err.message);
      notifyActionError(err);
      return;
    }
    navigate(`/chat/${profile.id}`);
  };
  const handleBackFromProfile = () => {
    navigateBack(navigate, {
      returnTo: returnToPath,
      fallback: '/home',
    });
  };

  return (
    <div className={`flex min-h-[100dvh] max-h-[100dvh] overflow-hidden ${pageBg}`}>
      <div className='hidden lg:flex h-full flex-shrink-0'>
        <AppSidebar />
      </div>

      <div className='flex-1 flex flex-col min-w-0 overflow-hidden'>
        {isCompact ? (
          <ProfilePwaStickyHeader
            fullName={derived.fullName}
            subtitle={[
              derived.occupationPrimary || cleanText(profile.designation),
              derived.location,
            ].filter(Boolean).join(' · ')}
            avatarUrl={canShowPhotos && derived.photos?.[0] ? derived.photos[0] : null}
            verified={Boolean(derived?.verified)}
            compatibilityPercent={!isOwnProfile && typeof compatibility === 'number' ? compatibility : null}
            isOwnProfile={isOwnProfile}
            visible={stickyHeaderVisible}
            onBack={handleBackFromProfile}
            onEdit={() => navigateDrillIn(navigate, '/profile/me/edit', { fromPath: location.pathname })}
            onSettings={() => navigateDrillIn(navigate, '/settings', { fromPath: location.pathname })}
            onShortlist={handleShortlist}
            onOpenMore={() => setMoreOpen(true)}
            shortlisted={shortlisted}
            shortlistDisabled={interactionLoading || hidden || blocked}
            moreDisabled={blocked}
            goBackLabel={t('profileView.goBack')}
            editLabel={t('profileView.editProfile')}
            moreLabel={t('profileView.more')}
          />
        ) : (
        <header
          className={`border-b border-[#E8DDD4] dark:border-border px-3 sm:px-6 min-h-[57px] box-border flex items-center justify-between shrink-0 pt-[env(safe-area-inset-top)] bg-card`}
        >
          <div className='min-w-0 flex items-center gap-1.5 sm:gap-2'>
            <button
              type='button'
              onClick={handleBackFromProfile}
              className='lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-foreground hover:bg-[#FDF8F3]/80 dark:hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
              aria-label={t('profileView.goBack')}
            >
              <ChevronLeft className='w-6 h-6' />
            </button>

            <h1 className='text-foreground font-semibold truncate text-base sm:text-lg'>
              {`${derived.fullName} Profile`}
            </h1>
          </div>

          <div className='flex items-center gap-2 sm:gap-3'>
            {isOwnProfile && (
              <>
                <button
                  type='button'
                  onClick={() => navigateDrillIn(navigate, '/profile/me/edit', { fromPath: location.pathname })}
                  className='min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-white hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                  aria-label={t('profileView.editProfile')}
                >
                  <UserPen className='w-5 h-5' />
                </button>

                <button
                  type='button'
                  onClick={() => navigateDrillIn(navigate, '/settings', { fromPath: location.pathname })}
                  className='min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-[#4B5563] dark:text-muted-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
                  aria-label='Settings'
                >
                  <Settings className='w-5 h-5' />
                </button>
              </>
            )}

            <button
              type='button'
              onClick={handleShareProfile}
              disabled={blocked}
              aria-label={t('profileView.shareProfile')}
              className='min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-[#4B5563] dark:text-muted-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
            >
              <Share2 className='w-5 h-5' />
            </button>
            <NavbarUtils />
            <div className='hidden sm:flex items-center pl-3 border-l border-[#E8DDD4] dark:border-border relative' ref={profileMenuRef}>
              <button onClick={() => setProfileMenuOpen((v) => !v)} className='flex items-center gap-2.5 hover:opacity-80 transition-opacity'>
                <HeaderUserAvatar initials={displayInitials} />
                <div className='text-left leading-tight'>
                  <p className='text-sm font-semibold text-foreground'>{displayName}</p>
                  <p className='text-xs text-[#7A5C20] dark:text-muted-foreground'>{formatUserRoleLabel(user?.role)}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className='absolute right-0 top-full mt-2 w-52 bg-card border border-[#E8DDD4] dark:border-border rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40'
                  >
                    <div className='px-4 py-3 border-b border-[#E8DDD4] dark:border-border'>
                      <p className='text-sm font-semibold text-foreground'>{displayName}</p>
                      <p className='text-xs text-muted-foreground'>{user?.email || ''}</p>
                    </div>
                    <div className='py-1'>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors'
                      >
                        <User className='w-4 h-4 text-muted-foreground' />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigateDrillIn(navigate, '/settings', { fromPath: location.pathname }); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors'
                      >
                        <Settings className='w-4 h-4 text-muted-foreground' />
                        Settings
                      </button>
                    </div>
                    <div className='border-t border-[#E8DDD4] dark:border-border py-1'>
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors'
                      >
                        <LogOut className='w-4 h-4' />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
        )}

        <motion.main
          ref={mainScrollRef}
          className={`flex-1 overflow-y-auto overscroll-y-contain lg:pb-6 ${
            isCompact
              ? (isPreviewMode
                ? `px-0 pt-0 pb-[calc(${PROFILE_PWA_TAB_NAV_HEIGHT}+env(safe-area-inset-bottom)+0.75rem)] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`
                : 'px-0 pt-0 pb-[max(8.5rem,calc(6.5rem+env(safe-area-inset-bottom)))] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden')
              : 'p-3 sm:p-6 pb-[max(8rem,calc(6.5rem+env(safe-area-inset-bottom)))]'
          }`}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reducedMotion ? { duration: 0.01 } : { duration: 0.28, ease: 'easeOut' }}
        >
          {!isCompact ? (
          <div>
          {showFamilyManagerBanner && (
            <div className='mb-4'>
              <ProfileTrustCallout variant='privacy' title={viewerIsCreator ? 'Viewing as family manager' : 'Family-managed profile'}>
                {viewerIsCreator
                  ? 'You’re browsing on behalf of your candidate. Chat may be limited for creator accounts — review details carefully with your family.'
                  : (derived.profileManagement?.title
                    || 'This profile is managed by family. All fields below are part of the complete biodata.')}
              </ProfileTrustCallout>
            </div>
          )}
          {!isOwnProfile && profileIsFamilyManaged && !viewerIsCreator && (
            <div className='mb-4'>
              <ProfileTrustCallout variant='info' title='Managed by family'>
                {derived.profileManagement?.title
                  || 'A relative manages this profile. The full dossier below is still shown.'}
              </ProfileTrustCallout>
            </div>
          )}
          {isOwnProfile && (
            <div className='mb-4'>
              <ProfileTrustCallout variant='info' title={t('profileView.ownPreview')}>
                {t('profileView.ownPreviewHint')}
              </ProfileTrustCallout>
            </div>
          )}
          </div>
          ) : null}

          <div className={`grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start`}>
            <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-5 order-1">
              <div className={isCompact ? 'relative' : ''}>
              <ProfilePhotoHero
                photos={derived.photos}
                photoIndex={photoIndex}
                onPhotoIndexChange={setPhotoIndex}
                canShowPhotos={canShowPhotos}
                photoVisibility={derived.photoVisibility}
                isMatch={hasMatch}
                fullName={derived.fullName}
                age={derived.age}
                location={derived.location}
                occupation={derived.occupationPrimary || cleanText(profile.designation)}
                education={derived.educationPrimary}
                verified={Boolean(derived?.verified)}
                online={Boolean(resolvedOnlineStatus)}
                compatibility={null}
                datingCard={isCompact}
                canRewind={canRewindProfile}
                onRewind={canRewindProfile ? goToPreviousMatch : null}
                onBack={isCompact ? () => navigateBack(navigate, { returnTo: returnToPath, fallback: '/home' }) : null}
                onPhotoOpen={isCompact && canShowPhotos && derived.photos?.length ? () => setPhotoGalleryOpen(true) : null}
                onOpenMore={isCompact && !isOwnProfile && !stickyHeaderVisible ? () => setMoreOpen(true) : null}
                onShortlist={isCompact && !isOwnProfile && !stickyHeaderVisible ? handleShortlist : null}
                shortlisted={shortlisted}
                moreDisabled={blocked}
                shortlistDisabled={interactionLoading || hidden || blocked}
                isOwnProfile={isOwnProfile}
                onEdit={isCompact ? () => navigateDrillIn(navigate, '/profile/me/edit', { fromPath: location.pathname }) : null}
                onSettings={isCompact && isOwnProfile ? () => navigateDrillIn(navigate, '/settings', { fromPath: location.pathname }) : null}
                goBackLabel={t('profileView.goBack')}
                editLabel={t('profileView.editProfile')}
                settingsLabel='Settings'
              />
              {isCompact ? (
                <div ref={heroSentinelRef} className="absolute bottom-8 left-0 right-0 h-px pointer-events-none" aria-hidden="true" />
              ) : null}
              </div>

              {/* Tal sheet: identity + glance overlap photo; dossier continues below */}
              <div
                data-profile-story-shell="sheet"
                className={isCompact
                  ? 'relative z-[1] -mt-10 mx-0 rounded-t-[28px] bg-card border-t border-x border-[#E8DDD4] dark:border-border shadow-[0_-12px_40px_rgba(0,0,0,0.12)] px-5 pt-6 pb-4 flex flex-col gap-4'
                  : 'contents'}
              >

              {isCompact ? (
                <ProfileCompactIdentityHeader
                  fullName={derived.fullName}
                  age={derived.age}
                  occupationTitle={derived.occupationTitle || cleanText(profile.designation)}
                  companyName={derived.companyPrimary}
                  companyLogoUrl={derived.companyLogoUrl}
                  workLocation={derived.workLocation || null}
                  compatibilityPercent={compatibility}
                  verified={Boolean(derived?.verified)}
                  showCompatibility={!isOwnProfile && typeof compatibility === 'number'}
                  online={Boolean(resolvedOnlineStatus)}
                  lastSeenAt={derived?.lastSeenAt}
                  showPresence={canRenderPresenceBadge}
                  profileManagement={derived?.profileManagement}
                  managedByCommunity={derived?.managedByCommunity}
                  trustMetaTitle={[
                    derived?.profileManagement?.title,
                    derived?.managedByCommunity
                      ? `Profile referred via ${derived.managedByCommunity}`
                      : null,
                  ].filter(Boolean).join(' · ')}
                  onCompatibilityClick={() => jumpToSection('compatibility')}
                  onVerificationClick={() => setVerificationSheetOpen(true)}
                />
              ) : null}

              <ProfileGlanceStrip
                compact={isCompact}
                embedded={isCompact}
                title={t('profileView.atAGlance')}
                ageLabel={displayOrPending(derived.age ? `${derived.age} yrs` : null)}
                incomeLabel={isCompact ? displayOrPending(derived.incomePrimary) : null}
                onJumpIncome={isCompact ? () => setCareerSheetOpen(true) : undefined}
                height={displayOrPending(cleanText(profile.height))}
                preferencesValue={
                  !isOwnProfile && preferenceMatchData.summary.total > 0
                    ? `${preferenceMatchData.summary.matched}/${preferenceMatchData.summary.total}`
                    : !isOwnProfile && preferenceMatchData.summary.expectationTotal > 0
                      ? `${preferenceMatchData.summary.expectationMatched || 0}/${preferenceMatchData.summary.expectationTotal}`
                      : lookingForItems.length > 0
                        ? String(lookingForItems.length)
                        : '—'
                }
                astroValue={
                  kundaliLoading
                    ? '…'
                    : kundali?.total
                      ? `${kundali.total.obtained}/${kundali.total.maximum}`
                      : (cleanText(profile.rashi) || '—')
                }
                bloodGroup={displayOrPending(cleanText(profile.bloodGroup))}
                onJumpAge={() => jumpToSection('about')}
                onJumpLifestyle={() => jumpToSection('lifestyle')}
                onJumpHeight={() => jumpToSection('about')}
                onJumpPreferences={() => jumpToSection('preferences')}
                onJumpAstro={() => jumpToSection('kundaliMilan')}
                onJumpHealth={() => jumpToSection('health')}
                glanceHint={isCompact ? null : t('profileView.glanceHint')}
                metaFacts={[]}
              />

              </div>

              <div className={isCompact ? 'px-3 flex flex-col gap-4' : 'contents'}>

              {isCompact && (
                <>
                  {showFamilyManagerBanner && (
                    <div>
                      <ProfileTrustCallout variant='privacy' title={viewerIsCreator ? 'Viewing as family manager' : 'Family-managed profile'}>
                        {viewerIsCreator
                          ? 'You’re browsing on behalf of your candidate. Chat may be limited for creator accounts — review details carefully with your family.'
                          : (derived.profileManagement?.title
                            || 'This profile is managed by family. All fields below are part of the complete biodata.')}
                      </ProfileTrustCallout>
                    </div>
                  )}
                  {!isOwnProfile && profileIsFamilyManaged && !viewerIsCreator && (
                    <div>
                      <ProfileTrustCallout variant='info' title='Managed by family'>
                        {derived.profileManagement?.title
                          || 'A relative manages this profile. The full dossier below is still shown.'}
                      </ProfileTrustCallout>
                    </div>
                  )}
                  {isOwnProfile && (
                    <div>
                      <ProfileTrustCallout variant='info' title={t('profileView.ownPreview')}>
                        {t('profileView.ownPreviewHint')}
                      </ProfileTrustCallout>
                    </div>
                  )}
                </>
              )}

              {isCompact ? (
                <ProfileDossierTabBar
                  activeId={activeDossierTab}
                  onSelect={jumpToSection}
                />
              ) : null}

              {isCompact && (
                <ProfileStoryPromptStack
                  aboutText={cleanText(profile.about)}
                  emptyBio={t('profileView.emptyBio')}
                  lookingForItems={lookingForItems}
                  preferenceMatchSummary={preferenceMatchData.summary}
                  isOwnProfile={isOwnProfile}
                  birthName={cleanText(profile.birthName)}
                  dateOfBirth={profile.candidateDateOfBirth ? new Date(profile.candidateDateOfBirth).toLocaleDateString() : null}
                  birthTime={cleanText(profile.birthTime)}
                  birthPlace={cleanText(profile.birthPlace)}
                  gotra={fmt(profile.gotra, profile.gotraOther)}
                  kuldevi={fmt(profile.kuldevi, null)}
                  bloodGroup={cleanText(profile.bloodGroup)}
                  height={cleanText(profile.height)}
                  complexion={cleanText(profile.complexion)}
                  onOpenAstro={() => jumpToSection('kundaliMilan')}
                  onJumpToPreferences={() => jumpToSection('preferences')}
                />
              )}

              <div className={`hidden lg:flex bg-card rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none border ${shellBorder} flex-col gap-3`}>
                {hidden ? (
                  <div className='flex items-center justify-center gap-2 rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-3 py-2.5'>
                    <span className='inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] dark:text-muted-foreground'>
                      <Eye className='w-4 h-4' />
                      Hidden
                    </span>
                  </div>
                ) : interestArm ? (
                  <div className='flex flex-col gap-2'>
                    <p className={`text-sm ${textMuted} leading-relaxed px-0.5`} role='status'>
                      {interestArm.nextActive
                        ? t('profileView.armHintSend')
                        : t('profileView.armHintRevoke')}
                    </p>
                    <div className={`flex w-full min-h-[48px] rounded-xl overflow-hidden border border-[#6B1428]/35 dark:border-[#E8D5A350] shadow-[0_0_0_1px_rgba(107,20,40,0.08)]`}>
                    <button
                      type="button"
                      disabled={interactionLoading}
                      onClick={clearInterestArm}
                      className={`min-w-[4.5rem] px-2 flex-shrink-0 flex flex-col items-center justify-center gap-0.5 ${innerWell} ${textBody} hover:text-[#4A0D1C] dark:hover:text-foreground border-r ${shellBorder} transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B1428] ${
                        interactionLoading ? 'opacity-60 cursor-not-allowed' : ''
                      }`}
                      aria-label={t('profileView.armCancel')}
                      title={t('profileView.armCancel')}
                    >
                      <X className="w-4 h-4" />
                      <span className='text-[11px] font-semibold'>{t('profileView.armCancel')}</span>
                    </button>
                    <button
                      type="button"
                      disabled={interactionLoading}
                      onClick={confirmArmedInterest}
                      className={`relative flex-1 min-h-[48px] px-2 text-base font-semibold text-white hover:opacity-95 transition-opacity overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
                        interactionLoading ? 'opacity-60 cursor-not-allowed' : ''
                      }`}
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <span className="relative z-10 inline-flex items-center justify-center gap-2">
                        <Handshake className="w-4 h-4" />
                        {interactionLoading
                          ? (interestArm.nextActive ? t('profileView.armSending') : t('profileView.armRemoving'))
                          : interestArm.nextActive
                            ? t('profileView.armConfirmSend')
                            : t('profileView.armConfirmRevoke')}
                      </span>
                      {!interactionLoading && !reducedMotion && (
                        <motion.span
                          key={`arm-bar-${interestArm.nextActive}`}
                          className="absolute bottom-0 left-0 h-1 bg-white/45"
                          initial={{ width: '100%' }}
                          animate={{ width: '0%' }}
                          transition={{ duration: INTEREST_ARM_MS / 1000, ease: 'linear' }}
                        />
                      )}
                    </button>
                    </div>
                  </div>
                ) : interestReceived && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      onClick={armAcceptInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Accept Interest'}
                    </button>
                    <button
                      onClick={handleDenyInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-muted-foreground bg-[#FDF8F3] dark:bg-elevated hover:bg-[#E8DDD4] dark:hover:bg-elevated transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Deny'}
                    </button>
                  </div>
                ) : interestDenied && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      disabled
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] disabled:opacity-90 disabled:cursor-default'
                    >
                      <X className='w-4 h-4' />
                      They denied
                    </button>
                    <button
                      onClick={() => armInterestConfirm(true)}
                      disabled={interactionLoading || isOwnProfile || hidden || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-white hover:opacity-90'
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <Handshake className='w-4 h-4' />
                      {interactionLoading ? 'Updating...' : 'Send Interest Again'}
                    </button>
                  </div>
                ) : denied && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      disabled
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#FDF8F3] dark:bg-elevated text-muted-foreground border border-[#E8DDD4] dark:border-border disabled:opacity-90 disabled:cursor-default'
                    >
                      <X className='w-4 h-4' />
                      You Denied
                    </button>
                    <button
                      onClick={() => armInterestConfirm(true)}
                      disabled={interactionLoading || isOwnProfile || hidden || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-white hover:opacity-90'
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <Handshake className='w-4 h-4' />
                      {interactionLoading ? 'Updating...' : 'Send Interest Again'}
                    </button>
                  </div>
                ) : (
                  interestSent ? (
                    <div className='grid grid-cols-2 gap-2'>
                      <button
                        disabled
                        className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 bg-[#22C55E] text-white disabled:opacity-80 disabled:cursor-default'
                      >
                        <Handshake className='w-4 h-4' />
                        {interestAccepted ? 'Interest Accepted' : 'Interest Sent'}
                      </button>
                      <button
                        onClick={() => armInterestConfirm(false)}
                        disabled={interactionLoading || isOwnProfile || blocked}
                        className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                      >
                        Revoke Interest
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => armInterestConfirm(true)}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-white hover:opacity-90'
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <Handshake className='w-4 h-4' />
                      {interactionLoading ? 'Updating...' : 'Send Interest'}
                    </button>
                  )
                )}
                {user?.role !== 'CREATOR' && (
                  <button
                    onClick={() => { void openChatWithProfile(); }}
                    disabled={blocked || hidden || (!isOwnProfile && !(interestSent && interestReceived))}
                    className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 border border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#6B142812] dark:hover:bg-[#E8D5A325] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    <MessageCircle className='w-4 h-4' />
                    {blocked ? 'Blocked' : hidden || (!isOwnProfile && !(interestSent && interestReceived)) ? 'Chat Locked' : 'Send Message'}
                  </button>
                )}
                <div className='grid grid-cols-2 gap-2'>
                  <button
                    onClick={handleShortlist}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${shortlisted ? 'border-[#F59E0B] bg-[#F59E0B15] text-[#F59E0B]' : 'border-[#E8DDD4] dark:border-border text-[#F59E0B] hover:bg-[#F59E0B10]'}`}
                  >
                    <BookmarkPlus className='w-4 h-4' />
                    {shortlisted ? 'Shortlisted' : 'Shortlist'}
                  </button>
                  <button
                    onClick={hidden ? handleUnhideProfile : handleHideProfile}
                    disabled={interactionLoading || isOwnProfile || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${hidden ? 'border-[#6B7280] bg-[#6B728015] text-[#374151] dark:text-muted-foreground' : 'border-[#E8DDD4] dark:border-border text-[#DC2626] hover:bg-[#FEF2F2]'}`}
                  >
                    <Eye className='w-4 h-4' />
                    {hidden ? 'Unhide' : 'Hide Profile'}
                  </button>
                </div>
                {blocked && (
                  <div className='w-full rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]'>
                    This profile is blocked. Unblock to enable actions.
                  </div>
                )}
              </div>

              <div className={`${isCompact ? 'hidden' : ''} bg-card rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none border ${shellBorder}`}>
                <div className='flex justify-end gap-2'>
                  <div className='relative' ref={moreRef}>
                    <button
                      type='button'
                      onClick={() => setMoreOpen((v) => !v)}
                      aria-haspopup='menu'
                      aria-expanded={moreOpen}
                      className='min-h-[44px] py-2.5 px-3.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 text-[#4B5563] dark:text-muted-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors border border-[#E8DDD4] dark:border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
                    >
                      <MoreHorizontal className='w-4 h-4' />
                      <span>{t('profileView.more')}</span>
                    </button>
                    <AnimatePresence>
                      {moreOpen && (
                        <motion.div
                          role='menu'
                          initial={reducedMotion ? false : { opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
                          transition={reducedMotion ? { duration: 0.01 } : undefined}
                          className='absolute bottom-full right-0 mb-2 w-52 bg-card rounded-xl shadow-[0px_8px_32px_rgba(0,0,0,0.12)] border border-[#E8DDD4] dark:border-border overflow-hidden z-20'
                        >
                          <button type='button' role='menuitem' onClick={requestBlockToggle} disabled={blockLoading} className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm transition-colors disabled:opacity-60 ${blocked ? 'text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#374151] dark:text-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted'}`}>
                            <UserX className='w-4 h-4' />
                            {blocked ? t('profileView.unblockProfile') : t('profileView.blockProfile')}
                          </button>
                          <button type='button' role='menuitem' onClick={() => { setMoreOpen(false); setReportOpen(true); }} disabled={blocked} className='w-full flex items-center gap-2.5 px-4 py-3 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'>
                            <Flag className='w-4 h-4' />
                            {t('profileView.reportProfile')}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
              </div>
            </div>

            {isCompact && !isOwnProfile && nextMatch ? (
              <div className="order-3 lg:col-span-5 px-3">
                <ProfileNextMatchBar
                  nextName={nextMatch.name}
                  nextPhotoUrl={nextMatchPhoto}
                  onNext={goToNextMatch}
                  reducedMotion={reducedMotion}
                />
              </div>
            ) : null}

            <div className={`lg:col-span-3 flex flex-col gap-4 sm:gap-5 order-2 ${isCompact ? 'px-3' : ''}`}>
              <div className={`bg-card rounded-3xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] border border-[#E8DDD4] dark:border-border ${isCompact ? 'hidden' : ''}`}>
                <div className='flex items-start justify-between mb-4'>
                  <div>
                    <p className={`text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1 ${isCompact ? 'hidden' : ''}`}>{t('profileView.profileDetails')}</p>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h2 className={`text-[#4A0D1C] dark:text-foreground text-xl sm:text-2xl font-semibold ${isCompact ? 'sr-only' : ''}`}>{derived.fullName}</h2>
                      <VerificationBadgeButton
                        verified={Boolean(derived?.verified)}
                        onClick={() => setVerificationSheetOpen(true)}
                      />
                      {derived?.profileManagement?.label && (
                        <div
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325]"
                          title={derived.profileManagement.title}
                        >
                          <User className="w-3.5 h-3.5 text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0" />
                          <span className="text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3]">
                            {derived.profileManagement.label}
                          </span>
                        </div>
                      )}
                      {derived?.managedByCommunity && (
                        <div
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325]"
                          title={`Profile managed by ${derived.managedByCommunity}`}
                        >
                          <span className="text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3]">
                            Managed by {derived.managedByCommunity}
                          </span>
                        </div>
                      )}
                      {canRenderPresenceBadge && (
                        <div
                          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                            resolvedOnlineStatus ? 'bg-[#22C55E15] dark:bg-[#163227]' : 'bg-[#FDF8F3] dark:bg-elevated'
                          }`}
                          title={TRUST_PRESENCE_PLAIN}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${resolvedOnlineStatus ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'} ${
                              resolvedOnlineStatus && !reducedMotion ? 'animate-pulse' : ''
                            }`}
                          />
                          <span className={`text-sm font-medium ${resolvedOnlineStatus ? 'text-[#22C55E]' : 'text-muted-foreground'}`}>
                            {presenceLabel}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className='flex items-center gap-2 mt-2 flex-wrap text-sm sm:text-base text-[#7A5C20] dark:text-muted-foreground'>
                      {cleanText(profile.candidateGender) && (
                        <span>{profile.candidateGender}</span>
                      )}
                      {derived.location && (
                        <>
                          {cleanText(profile.candidateGender) && (
                            <span className='text-[#D1D5DB]'>•</span>
                          )}
                          <div className='flex items-center gap-1'>
                            <MapPin className='w-3.5 h-3.5' />
                            {derived.location}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <ProfileChipRow className='mt-1'>
                  {quickFacts.map((fact) => (
                    <ProfileChip key={fact.text} icon={fact.icon} variant='soft'>
                      {fact.text}
                    </ProfileChip>
                  ))}
                </ProfileChipRow>
              </div>

              {!isCompact ? (
              <CollapsibleSection
                id='about'
                title={PROFILE_SECTION_META.about.title}
                subtitle={PROFILE_SECTION_META.about.hint}
                group={PROFILE_SECTION_META.about.group}
                open={Boolean(openSections.about)}
                onToggle={toggleSection}
              >
                <div className='space-y-5'>
                  <div>
                    <SectionHeading>About Me</SectionHeading>
                    <p className='text-[#4A0D1C]/80 dark:text-foreground/90 leading-relaxed text-base'>
                      {cleanText(profile.about) || t('profileView.emptyBio')}
                    </p>
                  </div>

                  <div className='flex flex-col gap-3'>
                    <div className='rounded-2xl border border-[#E8D5A380] dark:border-border bg-[#FDF8F3]/80 dark:bg-muted p-4'>
                      <p className='text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A5C20] dark:text-[#C4A882] mb-3'>Birth</p>
                      <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4'>
                        <InfoRow label='Date of Birth' value={profile.candidateDateOfBirth ? new Date(profile.candidateDateOfBirth).toLocaleDateString() : null} />
                        <InfoRow label='Time of Birth' value={cleanText(profile.birthTime)} />
                        <InfoRow label='Place of Birth' value={cleanText(profile.birthPlace)} />
                        <InfoRow label='Birth Name' value={cleanText(profile.birthName)} />
                      </div>
                    </div>
                    <div className='rounded-2xl border border-[#6B142825] dark:border-[#E8D5A340] bg-[#6B142808] dark:bg-[#E8D5A312] p-4'>
                      <p className='text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6B1428] dark:text-[#E8D5A3] mb-3'>Gotra & Kuldevi</p>
                      <div className='grid grid-cols-2 gap-x-5 gap-y-4'>
                        <InfoRow label='Gotra' value={fmt(profile.gotra, profile.gotraOther)} />
                        <InfoRow label='Kuldevi' value={fmt(profile.kuldevi, null)} />
                      </div>
                    </div>
                    <div className='rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-4'>
                      <p className='text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] mb-3'>Physical</p>
                      <div className='grid grid-cols-2 gap-x-5 gap-y-4'>
                        <InfoRow label='Height' value={cleanText(profile.height)} />
                        <InfoRow label='Blood Group' value={cleanText(profile.bloodGroup)} />
                        <InfoRow label='Complexion' value={cleanText(profile.complexion)} />
                      </div>
                    </div>
                  </div>

                  {derived.hobbies.length > 0 && (
                    <div>
                      <SectionHeading>Interests and Hobbies</SectionHeading>
                      <ProfileChipRow>
                        {derived.hobbies.map((interest, i) => (
                          <ProfileChip key={`${interest}-${i}`} variant='brand'>
                            {interest}
                          </ProfileChip>
                        ))}
                      </ProfileChipRow>
                    </div>
                  )}
                </div>
              </CollapsibleSection>
              ) : null}

              <CollapsibleSection
                id='lifestyle'
                title={PROFILE_SECTION_META.lifestyle.title}
                subtitle={PROFILE_SECTION_META.lifestyle.hint}
                group={PROFILE_SECTION_META.lifestyle.group}
                open={Boolean(openSections.lifestyle)}
                onToggle={toggleSection}
                className={isCompact ? 'border-[#E8DDD4] dark:border-border' : ''}
              >
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4'>
                  {[
                    { label: 'Exercise', value: cleanText(profile.exercise), Icon: Dumbbell },
                    { label: 'Diet', value: cleanText(profile.diet), Icon: Leaf },
                    {
                      label: 'Smoking',
                      value: cleanText(profile.smoking),
                      Icon: /non[- ]?smok|never/i.test(String(profile.smoking || '')) ? CigaretteOff : Cigarette,
                    },
                    {
                      label: 'Drinking',
                      value: cleanText(profile.drinking),
                      Icon: /non[- ]?drink|never/i.test(String(profile.drinking || '')) ? WineOff : Wine,
                    },
                  ].filter((row) => row.value).map(({ label, value, Icon }) => (
                    <div
                      key={label}
                      className="flex items-start gap-3 rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-3.5"
                    >
                      <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm ${textBody} mb-0.5`}>{label}</p>
                        <p className={`text-base font-semibold ${textValue} leading-snug`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-[#E8DDD4] dark:border-border'>
                  <InfoRow label='Favourite Cuisine' value={derived.favCuisine.join(', ')} />
                  <InfoRow label='Favourite Music' value={derived.favMusic.join(', ')} />
                  <InfoRow label='Favourite Sports' value={derived.favSports.join(', ')} />
                  <InfoRow label='Favourite Movies' value={derived.favMovies.join(', ')} />
                  <InfoRow label='Travel Preferences' value={derived.favTravel.join(', ')} />
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                id='family'
                title={PROFILE_SECTION_META.family.title}
                subtitle={PROFILE_SECTION_META.family.hint}
                group={PROFILE_SECTION_META.family.group}
                open={Boolean(openSections.family)}
                onToggle={toggleSection}
                className={isCompact ? 'border-[#E8DDD4] dark:border-border' : ''}
              >
                <ProfileTrustCallout variant='privacy' className='mb-4'>
                  {TRUST_FAMILY_CONTACT_PLAIN}
                </ProfileTrustCallout>
                <div className='mb-5'>
                  <InfoRow label='Family Type' value={cleanText(profile.familyType)} />
                </div>
                {(() => {
                  const parentCount = 2;
                  const grandCount = [profile.paternalGrandName, profile.maternalGrandName].filter(Boolean).length;
                  const siblingCount = derived.siblings.length;
                  const relativeCount = Array.isArray(profile.relatives) ? profile.relatives.length : 0;
                  const addressCount = Array.isArray(profile.addresses) ? profile.addresses.length : 0;
                  const toggleFamilyGroup = (key) => {
                    setFamilyGroupOpen((prev) => ({ ...prev, [key]: !prev[key] }));
                  };
                  const FamilyGroupToggle = ({ id, label, count, children }) => {
                    if (!count) return null;
                    const open = Boolean(familyGroupOpen[id]);
                    return (
                      <div className="mb-3 rounded-2xl border border-[#E8DDD4] dark:border-border overflow-hidden">
                        <button
                          type="button"
                          onClick={() => toggleFamilyGroup(id)}
                          className="w-full min-h-[48px] px-4 flex items-center justify-between gap-3 bg-[#FDF8F3] dark:bg-muted text-left"
                          aria-expanded={open}
                        >
                          <span className="text-base font-semibold text-foreground">
                            {label} ({count})
                          </span>
                          <ChevronDown className={`w-4 h-4 text-[#6B7280] transition-transform ${open ? 'rotate-180' : ''}`} />
                        </button>
                        {open ? <div className="p-3 sm:p-4 bg-card">{children}</div> : null}
                      </div>
                    );
                  };

                  return (
                    <div className="flex flex-col">
                      <FamilyGroupToggle id="parents" label="Parents" count={parentCount}>
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                          <div className='p-3 bg-[#FDF8F3] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border'>
                            <p className='text-sm text-[#9CA3AF] mb-2'>Father</p>
                            <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                              <InfoRow label='Name' value={formatPersonName(profile.fatherTitle, profile.fatherName, profile.fatherIsDeceased)} />
                              <InfoRow label='Occupation' value={cleanText(profile.fatherOccupation)} />
                              <InfoRow label='City' value={cleanText(profile.fatherCity)} />
                              {!profile.fatherIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.fatherMobile)} />}
                            </div>
                          </div>
                          <div className='p-3 bg-[#FDF8F3] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border'>
                            <p className='text-sm text-[#9CA3AF] mb-2'>Mother</p>
                            <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                              <InfoRow label='Name' value={formatPersonName(profile.motherTitle, profile.motherName, profile.motherIsDeceased)} />
                              <InfoRow label='Occupation' value={cleanText(profile.motherOccupation)} />
                              <InfoRow label='City' value={cleanText(profile.motherCity)} />
                              {!profile.motherIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.motherMobile)} />}
                            </div>
                          </div>
                        </div>
                      </FamilyGroupToggle>

                      <FamilyGroupToggle id="grandparents" label="Grandparents" count={grandCount}>
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                          {profile.paternalGrandName && (
                            <div className='p-3 bg-[#FDF8F3] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border'>
                              <p className='text-sm text-[#9CA3AF] mb-2'>Paternal Grandfather</p>
                              <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                                <InfoRow label='Name' value={formatPersonName(profile.paternalGrandTitle, profile.paternalGrandName, profile.paternalGrandIsDeceased)} />
                                <InfoRow label='Occupation' value={cleanText(profile.paternalGrandOccupation)} />
                                <InfoRow label='City' value={cleanText(profile.paternalGrandCity)} />
                                {!profile.paternalGrandIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.paternalGrandMobile)} />}
                              </div>
                            </div>
                          )}
                          {profile.maternalGrandName && (
                            <div className='p-3 bg-[#FDF8F3] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border'>
                              <p className='text-sm text-[#9CA3AF] mb-2'>Maternal Grandfather</p>
                              <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                                <InfoRow label='Name' value={formatPersonName(profile.maternalGrandTitle, profile.maternalGrandName, profile.maternalGrandIsDeceased)} />
                                <InfoRow label='Occupation' value={cleanText(profile.maternalGrandOccupation)} />
                                <InfoRow label='City' value={cleanText(profile.maternalGrandCity)} />
                                {!profile.maternalGrandIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.maternalGrandMobile)} />}
                              </div>
                            </div>
                          )}
                        </div>
                      </FamilyGroupToggle>

                      <FamilyGroupToggle id="siblings" label="Siblings" count={siblingCount}>
                        <SiblingDetailsCards siblings={derived.siblings} />
                      </FamilyGroupToggle>

                      <FamilyGroupToggle id="relatives" label="Relatives" count={relativeCount}>
                        <RelativeDetailsCards relatives={profile.relatives} />
                      </FamilyGroupToggle>

                      <FamilyGroupToggle id="addresses" label="Addresses" count={addressCount}>
                        <div className='flex flex-col gap-2'>
                          {profile.addresses.map((addr, i) => (
                            <div key={i} className='p-3 bg-[#FDF8F3] dark:bg-muted rounded-xl border border-[#E8DDD4] dark:border-border flex items-start gap-3'>
                              <MapPin className='w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3] mt-0.5 flex-shrink-0' />
                              <div>
                                <p className='text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] mb-0.5'>{cleanText(addr.label) || `Address ${i + 1}`}</p>
                                <p className='text-base text-foreground'>{cleanText(addr.line1) || '-'}</p>
                                <p className='text-sm text-[#7A5C20] dark:text-muted-foreground'>
                                  {[cleanText(addr.city), cleanText(addr.pincode)].filter(Boolean).join(', ')}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </FamilyGroupToggle>
                    </div>
                  );
                })()}
              </CollapsibleSection>

            </div>
          </div>
        </motion.main>
      </div>

      {!isOwnProfile && (
        isCompact ? (
          <ProfilePwaFabBar
            interestArm={interestArm}
            clearInterestArm={clearInterestArm}
            interactionLoading={interactionLoading}
            onUnhideProfile={handleUnhideProfile}
            hideProfileDisabled={interactionLoading || blocked}
            showMessage={user?.role !== 'CREATOR'}
            onMessage={() => { void openChatWithProfile(); }}
            messageDisabled={blocked || hidden || !chatUnlocked}
            interestReceived={interestReceived}
            interestSent={interestSent}
            interestAccepted={interestAccepted}
            interestDenied={interestDenied}
            denied={denied}
            onAcceptInterest={armAcceptInterest}
            onDenyInterest={armDenyInterest}
            onToggleInterest={() => armInterestConfirm(!interestSent)}
            denyLabel={t('profileView.denyInterest', { defaultValue: 'Deny interest' })}
            blocked={blocked}
            profileHidden={hidden}
            barHidden={fabHidden && !interestArm && !moreOpen}
            interestPulseKey={interestPulseKey}
            armDurationMs={INTEREST_ARM_MS}
            revokeWarningTitle={t('profileView.armRevokeWarningTitle', { defaultValue: 'Removing interest' })}
            revokeWarningBody={t('profileView.armRevokeWarningBody', {
              defaultValue: 'Interest will be removed when the coloured circle finishes. Tap Keep or the button again to cancel.',
            })}
            revokeKeepLabel={t('profileView.armRevokeKeep', { defaultValue: 'Keep' })}
            denyWarningTitle={t('profileView.armDenyWarningTitle', { defaultValue: 'Denying interest' })}
            denyWarningBody={t('profileView.armDenyWarningBody', {
              defaultValue: 'This interest will be denied when the coloured circle finishes. Tap Keep or the button again to cancel.',
            })}
            denyKeepLabel={t('profileView.armRevokeKeep', { defaultValue: 'Keep' })}
            sendWarningTitle={t('profileView.armSendWarningTitle', { defaultValue: 'Sending your interest request' })}
            sendWarningBody={t('profileView.armSendWarningBody', {
              defaultValue: 'Your request will be sent when the coloured circle finishes. Tap Cancel if you change your mind.',
            })}
            acceptWarningTitle={t('profileView.armAcceptWarningTitle', { defaultValue: 'Accepting this interest' })}
            acceptWarningBody={t('profileView.armAcceptWarningBody', {
              defaultValue: 'You will match when the coloured circle finishes. Tap Cancel if you change your mind.',
            })}
            armCancelLabel={t('profileView.armCancel', { defaultValue: 'Cancel' })}
          />
        ) : (
        <div
          className="lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none"
          style={{ bottom: PROFILE_PWA_DOCK_BOTTOM }}
        >
          <div className='pointer-events-auto mx-auto max-w-md' ref={compactMoreRef}>
            <div className={`flex items-center gap-3 py-1 min-h-16 ${hidden ? 'justify-between' : 'justify-end'}`}>
              {hidden ? (
                <button
                  type='button'
                  onClick={handleUnhideProfile}
                  disabled={interactionLoading || blocked}
                  aria-label='Unhide profile'
                  className='w-16 h-16 rounded-full bg-[#FDF8F3] dark:bg-[#121212] border border-[#E8DDD4] dark:border-[#3F3F3F] shadow-md inline-flex items-center justify-center text-[#374151] dark:text-[#A8A8A8] disabled:opacity-60 active:scale-90 transition-transform'
                >
                  <Eye className='w-8 h-8' />
                </button>
              ) : null}

              <div className='flex items-center gap-3'>
                {interestReceived && !interestSent ? (
                  <button
                    type='button'
                    onClick={() => {
                      if (interestArm?.action === 'deny') {
                        clearInterestArm();
                        return;
                      }
                      armDenyInterest();
                    }}
                    disabled={interactionLoading || blocked || hidden}
                    className='relative w-16 h-16 rounded-full bg-[#FDF8F3] dark:bg-[#121212] border border-[#FECACA] dark:border-[#7f1d1d]/60 shadow-md inline-flex items-center justify-center text-[#B91C1C] disabled:opacity-60 active:scale-90 transition-transform'
                    aria-label={t('profileView.denyInterest', { defaultValue: 'Deny interest' })}
                  >
                    {interestArm?.action === 'deny' ? (
                      <span
                        className="absolute -inset-1 rounded-full border-[3px] border-transparent pointer-events-none"
                        style={{
                          background: 'conic-gradient(from -90deg, #FACC15, #F97316, #EC4899, #A855F7, transparent) border-box',
                          WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
                          WebkitMaskComposite: 'xor',
                          maskComposite: 'exclude',
                          animation: `spin ${INTEREST_ARM_MS}ms linear forwards`,
                        }}
                        aria-hidden
                      />
                    ) : null}
                    <Ban className='w-8 h-8' />
                  </button>
                ) : null}
                <button
                  type='button'
                  onClick={() => {
                    if (interestArm) {
                      clearInterestArm();
                      return;
                    }
                    if (interestReceived && !interestSent) {
                      armAcceptInterest();
                      return;
                    }
                    armInterestConfirm(!interestSent);
                  }}
                  disabled={interactionLoading || blocked || hidden}
                  className={`relative w-16 h-16 rounded-full shadow-lg inline-flex items-center justify-center text-white disabled:opacity-60 active:scale-90 transition-transform ${
                    interestSent || (interestReceived && !interestSent) ? 'bg-[#22C55E]' : ''
                  }`}
                  style={interestSent || (interestReceived && !interestSent) ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                  aria-label={interestSent ? (interestAccepted ? 'Matched' : 'Interest sent') : 'Send interest'}
                >
                  {interestArm && interestArm.action !== 'deny' ? (
                    <span
                      className="absolute -inset-1 rounded-full border-[3px] border-transparent pointer-events-none"
                      style={{
                        background: 'conic-gradient(from -90deg, #FACC15, #F97316, #EC4899, #A855F7, transparent) border-box',
                        WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
                        WebkitMaskComposite: 'xor',
                        maskComposite: 'exclude',
                        animation: `spin ${INTEREST_ARM_MS}ms linear forwards`,
                      }}
                      aria-hidden
                    />
                  ) : null}
                  {interestReceived && !interestSent ? (
                    <Check className='w-8 h-8' />
                  ) : (
                    <Handshake className='w-8 h-8' />
                  )}
                </button>

                {user?.role !== 'CREATOR' ? (
                  <button
                    type='button'
                    onClick={() => { void openChatWithProfile(); }}
                    disabled={blocked || hidden || !chatUnlocked}
                    className='w-16 h-16 rounded-full bg-[#FDF8F3] dark:bg-[#121212] border border-[#6B1428]/35 dark:border-[#E8D5A3]/50 shadow-md inline-flex items-center justify-center text-[#6B1428] dark:text-[#E8D5A3] disabled:opacity-40 active:scale-90 transition-transform'
                    aria-label='Send Message'
                  >
                    <MessageCircle className='w-8 h-8' />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
        )
      )}

      {isCompact && canShowPhotos && derived.photos?.length ? (
        <ProfilePhotoLightbox
          open={photoGalleryOpen}
          photos={derived.photos}
          photoIndex={photoIndex}
          onPhotoIndexChange={setPhotoIndex}
          onClose={() => setPhotoGalleryOpen(false)}
          fullName={derived.fullName}
        />
      ) : null}

      {isCompact && !isOwnProfile ? (
        <ProfilePwaActionSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          title={t('profileView.more', { defaultValue: 'More options' })}
          cancelLabel={t('profileView.armCancel')}
          actions={[
            {
              id: 'share',
              label: t('profileView.shareProfile', { defaultValue: 'Share profile' }),
              description: 'Copy or send a profile link',
              icon: <Share2 className="w-4 h-4" />,
              tone: 'default',
              disabled: blocked,
              onPress: handleShareProfile,
            },
            {
              id: 'hide',
              label: hidden ? 'Unhide' : 'Hide profile',
              description: hidden ? 'Show again in search' : 'Remove from your search results',
              icon: <Eye className="w-4 h-4" />,
              tone: hidden ? 'default' : 'danger',
              disabled: interactionLoading || blocked,
              onPress: hidden ? handleUnhideProfile : handleHideProfile,
            },
            {
              id: 'block',
              label: blocked ? t('profileView.unblockProfile') : t('profileView.blockProfile'),
              description: blocked ? 'Restore messaging and actions' : 'Stop all contact from this profile',
              icon: <UserX className="w-4 h-4" />,
              tone: blocked ? 'default' : 'danger',
              disabled: blockLoading,
              onPress: requestBlockToggle,
            },
            {
              id: 'report',
              label: t('profileView.reportProfile'),
              description: 'Tell us if something feels wrong',
              icon: <Flag className="w-4 h-4" />,
              tone: 'danger',
              disabled: blocked,
              onPress: () => setReportOpen(true),
            },
          ]}
        />
      ) : null}

      <ProfileBottomSheet
        open={careerSheetOpen}
        onClose={() => setCareerSheetOpen(false)}
        title="Career and Education"
        labelledBy="profile-career-sheet-title"
        maxWidthClass="sm:max-w-lg"
      >
        <ProfileCareerEducationContent profile={profile} />
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={compatibilityHubOpen}
        onClose={() => setCompatibilityHubOpen(false)}
        title="Compatibility"
        labelledBy="profile-compatibility-hub-title"
        maxWidthClass="sm:max-w-lg"
      >
        <ProfileCompatibilityHub
          activeTab={compatibilityHubTab}
          onTabChange={setCompatibilityHubTab}
          isOwnProfile={isOwnProfile}
          myProfile={myProfile}
          profile={profile}
          compatibility={compatibility}
          compatibilityResult={compatibilityResult}
          kundali={kundali}
          kundaliLoading={kundaliLoading}
          kundaliError={kundaliError}
          healthBadge={{ ...healthBadge, level: healthCompat.level }}
          onOpenBirthChart={() => {
            setCompatibilityHubOpen(false);
            jumpToSection('about');
          }}
          InfoRow={InfoRow}
          fmt={fmt}
          cleanText={cleanText}
        />
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={preferencesSheetOpen}
        onClose={() => setPreferencesSheetOpen(false)}
        title="Preferences"
        labelledBy="profile-preferences-sheet-title"
        maxWidthClass="sm:max-w-lg"
      >
        <ProfilePreferenceMatchSection
          matchData={preferenceMatchData}
          isOwnProfile={isOwnProfile}
        />
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={blockConfirmOpen}
        onClose={() => setBlockConfirmOpen(false)}
        title={blocked ? 'Unblock this profile?' : 'Block this profile?'}
        labelledBy='profile-block-sheet-title'
      >
        <p className='text-sm text-muted-foreground mb-5 leading-relaxed'>
          {blocked
            ? 'You will restore actions and can interact with this profile again.'
            : 'You will block this profile and all actions (interest, shortlist, hide, share, report, and chat) will be disabled until you unblock.'}
        </p>
        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() => setBlockConfirmOpen(false)}
            className='flex-1 min-h-[48px] border border-[#E8DDD4] dark:border-border rounded-xl text-sm font-medium text-muted-foreground'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={handleConfirmBlockToggle}
            disabled={blockLoading}
            className='flex-1 min-h-[48px] bg-[#EF4444] text-white rounded-xl text-sm font-medium disabled:opacity-60'
          >
            {blockLoading ? 'Updating...' : blocked ? 'Unblock' : 'Block'}
          </button>
        </div>
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={verificationSheetOpen}
        onClose={() => setVerificationSheetOpen(false)}
        title={derived?.verified ? 'Verification details' : 'Profile verification'}
        labelledBy='profile-verification-sheet-title'
      >
        <div className={`rounded-3xl border p-4 sm:p-5 ${
          derived?.verified
            ? 'border-[#BBF7D0] bg-[#F0FDF4] dark:border-[#1f5130] dark:bg-[#122119]'
            : 'border-[#E8DDD4] bg-[#FDF8F3] dark:border-border dark:bg-muted'
        }`}>
          <div className='flex items-start gap-3'>
            <span className={`mt-0.5 flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl ${
              derived?.verified
                ? 'bg-[#22C55E] text-white'
                : 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]'
            }`}>
              {derived?.verified ? <BadgeCheck className='w-6 h-6' /> : <ShieldCheck className='w-6 h-6' />}
            </span>
            <div className='min-w-0 flex-1'>
              <p className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                derived?.verified
                  ? 'bg-[#DCFCE7] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC]'
                  : 'bg-card text-[#6B1428] dark:text-[#E8D5A3]'
              }`}>
                {derived?.verified ? 'Verified' : 'Pending'}
              </p>
              <h4 className='mt-2 text-lg font-semibold text-foreground'>
                {derived?.verified ? 'This profile is fully verified' : 'Complete these checks to verify the profile'}
              </h4>
              {!derived?.verified ? (
                <p className='mt-1.5 text-sm text-muted-foreground leading-relaxed'>
                  Verification on WaniConnect requires profile completion, phone OTP, email OTP, and masked Aadhaar approval.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className='mt-4 grid grid-cols-1 gap-3'>
          <div className='rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-4'>
            <p className='text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-3'>Verification checklist</p>
            <div className='space-y-3'>
              {[
                {
                  label: 'Profile completed',
                  ok: Number(derived?.profileCompletionScore) >= 100,
                  detail: `${Math.round(Number(derived?.profileCompletionScore) || 0)}% completed`,
                },
                {
                  label: 'Phone OTP verified',
                  ok: Boolean(derived?.phoneVerified),
                  detail: derived?.phoneVerified ? 'Confirmed' : 'Still pending',
                },
                {
                  label: 'Email OTP verified',
                  ok: Boolean(derived?.emailVerified),
                  detail: derived?.emailVerified ? 'Confirmed' : 'Still pending',
                },
                {
                  label: 'Masked Aadhaar approved',
                  ok: Boolean(derived?.aadhaarApproved),
                  detail:
                    derived?.verificationStatus === 'PENDING_REVIEW'
                      ? 'Submitted, awaiting admin review'
                      : derived?.verificationStatus === 'REJECTED'
                        ? 'Rejected, upload again'
                        : derived?.verificationStatus === 'ON_HOLD'
                          ? 'On hold'
                          : derived?.verificationStatus === 'APPROVED'
                            ? 'Approved by admin'
                            : 'Upload and submit for review',
                },
              ].map((item) => (
                <div key={item.label} className='flex items-center justify-between gap-3'>
                  <div className='min-w-0 flex items-center gap-3'>
                    <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                      item.ok
                        ? 'bg-[#DCFCE7] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC]'
                        : 'bg-card text-muted-foreground'
                    }`}>
                      {item.ok ? <Check className='w-4 h-4' /> : <X className='w-4 h-4' />}
                    </span>
                    <div className='min-w-0'>
                      <p className='text-sm font-medium text-foreground'>{item.label}</p>
                      <p className='text-xs text-[#9CA3AF]'>{item.detail}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold ${
                    item.ok ? 'text-[#166534] dark:text-[#86EFAC]' : 'text-muted-foreground'
                  }`}>
                    {item.ok ? 'Done' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {!derived?.verified && (derived?.unmetVerificationChecks || []).length > 0 ? (
            <div className='rounded-2xl border border-[#F3E8D8] dark:border-border bg-[#FFFBF5] dark:bg-card p-4'>
              <p className='text-sm font-semibold text-foreground mb-2'>
                {derived?.verificationHintTitle || 'What is still missing'}
              </p>
              <ul className='space-y-2'>
                {(derived?.unmetVerificationChecks || []).map((item) => (
                  <li key={item} className='flex items-start gap-2 text-sm text-[#374151] dark:text-foreground leading-5'>
                    <span className='mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#6B1428] dark:bg-[#E8D5A3]' />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {isOwnProfile && !derived?.verified ? (
          <button
            type='button'
            onClick={() => {
              setVerificationSheetOpen(false);
              navigateDrillIn(navigate, '/settings', { fromPath: location.pathname });
            }}
            className='mt-4 inline-flex w-full justify-center min-h-[48px] items-center rounded-2xl px-4 text-sm font-semibold text-white'
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            Verify Profile
          </button>
        ) : null}
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title='Share profile'
        labelledBy='profile-share-sheet-title'
        maxWidthClass='sm:max-w-xl'
      >
        <p className='text-sm text-muted-foreground mb-4'>Share {derived.fullName}&apos;s profile with family and friends.</p>

        <div className='grid grid-cols-2 gap-2 mb-4'>
          <button
            type='button'
            onClick={() => handleSelectShareMode('normal')}
            className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'normal' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E8DDD4] dark:border-border text-muted-foreground'}`}
          >
            Normal Link
          </button>
          <button
            type='button'
            onClick={() => handleSelectShareMode('expiring')}
            className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'expiring' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E8DDD4] dark:border-border text-muted-foreground'}`}
          >
            7-Day Expiring Link
          </button>
        </div>

        <div className='grid grid-cols-3 sm:grid-cols-5 gap-3 mb-5'>
          <a
            href={activeShareUrl ? `https://wa.me/?text=${encodeURIComponent(`Check out ${derived.fullName}'s profile on Wani Connect: ${activeShareUrl}`)}` : undefined}
            target='_blank'
            rel='noreferrer'
            className={`flex flex-col items-center gap-2 ${activeShareUrl ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
            onClick={(e) => {
              if (!activeShareUrl) e.preventDefault();
            }}
          >
            <span className='w-12 h-12 rounded-full bg-[#25D366] text-white flex items-center justify-center'>
              <svg viewBox='0 0 24 24' className='w-6 h-6 fill-current' aria-hidden='true'>
                <path d='M20.52 3.48A11.92 11.92 0 0 0 12.01 0C5.39 0 0 5.39 0 12.01c0 2.12.56 4.19 1.62 6.01L0 24l6.16-1.61a11.9 11.9 0 0 0 5.85 1.5h.01c6.62 0 12-5.39 12-12.01 0-3.21-1.25-6.23-3.5-8.4zM12.02 21.9h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.66.96.98-3.57-.24-.37A9.92 9.92 0 0 1 2.1 12C2.1 6.47 6.5 2.1 12.01 2.1c2.66 0 5.16 1.04 7.03 2.92A9.86 9.86 0 0 1 21.9 12c0 5.52-4.38 9.9-9.88 9.9zm5.43-7.44c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.66.15-.2.3-.76.97-.93 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.64-2.06-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.66-1.58-.91-2.17-.24-.58-.49-.5-.66-.5h-.56c-.2 0-.52.07-.8.37-.27.3-1.05 1.03-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.12 3.24 5.14 4.54.72.31 1.29.5 1.73.64.73.23 1.39.2 1.92.12.59-.09 1.76-.72 2.01-1.42.25-.69.25-1.28.17-1.41-.07-.12-.27-.2-.57-.35z' />
              </svg>
            </span>
            <span className='text-xs text-[#4B5563] dark:text-muted-foreground text-center'>WhatsApp</span>
          </a>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type='button'
              onClick={handleNativeDeviceShare}
              disabled={!activeShareUrl}
              className='flex flex-col items-center gap-2 disabled:opacity-50'
            >
              <span className='w-12 h-12 rounded-full bg-[#6B1428] text-white flex items-center justify-center'>
                <Share2 className='w-5 h-5' />
              </span>
              <span className='text-xs text-[#4B5563] dark:text-muted-foreground text-center'>Device</span>
            </button>
          )}
        </div>

        <div className='rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-2 flex items-center gap-2'>
          <input
            value={shareLoading && shareMode === 'expiring' ? 'Generating link...' : (activeShareUrl || '')}
            readOnly
            className='flex-1 bg-transparent text-sm text-foreground px-2 py-2 outline-none'
            placeholder='Share link will appear here'
          />
          <button
            type='button'
            onClick={handleCopyShareLink}
            disabled={!activeShareUrl || (shareLoading && shareMode === 'expiring')}
            className='px-4 py-2 rounded-xl bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border text-sm font-medium text-foreground disabled:opacity-50'
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {shareError && <p className='text-sm text-[#EF4444] mt-3'>{shareError}</p>}

        <p className='mt-4 text-xs leading-relaxed text-muted-foreground bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border rounded-xl p-3'>
          {shareMode === 'expiring'
            ? 'This unique link is valid for 7 days and expires automatically. People with this link can view only basic profile information. Full profile details are available only to registered users after sign-in.'
            : 'This is a normal profile link that opens inside Wani Connect for signed-in users. Registered users can view the complete profile after login.'}
        </p>
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title='Report Profile'
        labelledBy='profile-report-sheet-title'
      >
        <p className='text-sm text-muted-foreground mb-3'>Share your email and reason so admin can review this profile properly.</p>
        <div className='mb-3'>
          <label className='text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1 block'>Your Email</label>
          <input
            type='email'
            value={reporterEmail}
            onChange={(e) => setReporterEmail(e.target.value)}
            placeholder='you@example.com'
            className='w-full h-11 rounded-xl bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border px-3 text-sm text-foreground focus:outline-none focus:border-[#6B1428]'
          />
        </div>
        <p className='text-sm text-muted-foreground mb-2'>Choose a quick reason (optional):</p>
        <div className='flex flex-col gap-2 mb-5'>
          {['Fake Profile', 'Inappropriate Content', 'Harassment', 'Scam / Fraud', 'Other'].map((reason) => (
            <button
              key={reason}
              type='button'
              onClick={() => {
                setSelectedReason(reason);
                if (!customReason.trim()) {
                  setCustomReason(reason);
                }
              }}
              className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors min-h-[44px] ${selectedReason === reason ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]' : 'border-[#E8DDD4] dark:border-border text-foreground'}`}
            >
              {reason}
            </button>
          ))}
        </div>
        <div className='mb-5'>
          <label className='text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1 block'>Reason Details</label>
          <textarea
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            rows={4}
            placeholder='Write what happened...'
            className='w-full rounded-xl bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border px-3 py-2 text-sm text-foreground focus:outline-none focus:border-[#6B1428]'
          />
        </div>
        <button
          type='button'
          onClick={handleReport}
          disabled={!customReason.trim() || !reporterEmail.trim() || reportLoading}
          className='w-full min-h-[48px] py-3 rounded-xl bg-[#EF4444] text-white font-medium text-sm disabled:opacity-40'
        >
          {reportLoading ? 'Submitting...' : 'Submit Report'}
        </button>
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={hideConfirmOpen}
        onClose={() => setHideConfirmOpen(false)}
        title='Hide this profile?'
        labelledBy='profile-hide-sheet-title'
      >
        <ul className='mb-5 space-y-2 text-sm text-[#4B5563] dark:text-muted-foreground list-disc pl-5'>
          <li>You will not be able to chat with this profile.</li>
          <li>You will need to send interest again if you unhide later.</li>
          <li>Interest and shortlisted status will be removed.</li>
        </ul>
        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() => setHideConfirmOpen(false)}
            className='flex-1 min-h-[48px] border border-[#E8DDD4] dark:border-border rounded-xl text-sm font-medium text-muted-foreground'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={handleConfirmHideProfile}
            disabled={interactionLoading}
            className='flex-1 min-h-[48px] rounded-xl bg-[#EF4444] text-white font-medium text-sm disabled:opacity-50'
          >
            {interactionLoading ? 'Hiding...' : 'Hide Profile'}
          </button>
        </div>
      </ProfileBottomSheet>

      <AnimatePresence>
        {showLogout && (
          <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/40'>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className='bg-card rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <div className='w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center'>
                  <LogOut className='w-5 h-5 text-[#EF4444]' />
                </div>
                <button onClick={() => setShowLogout(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-foreground transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <h3 className='text-foreground font-semibold text-base mb-1'>Log out of Wani Connect?</h3>
              <p className='text-sm text-muted-foreground mb-5 leading-relaxed'>
                You will be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className='flex gap-3'>
                <button onClick={() => setShowLogout(false)} className='flex-1 py-2.5 border border-[#E8DDD4] dark:border-border rounded-xl text-sm font-medium text-muted-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors'>
                  Stay
                </button>
                <button onClick={() => navigate('/')} className='flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors'>
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {isPreviewMode ? <AppNavbar /> : null}
    </div>
  );
}
