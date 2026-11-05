import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  MapPin, Briefcase, GraduationCap,
  LogOut, Settings, Share2, Flag, MoreHorizontal, BookmarkPlus, Bookmark,
  X, UserX, UserPen, ChevronLeft, ChevronDown, Eye, Handshake,
  User, Check, BadgeCheck, MessageCircle, ShieldCheck, Ban,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { NavbarUtils, HeaderUserAvatar, formatUserRoleLabel, AppNavbar } from '../common/navbar';
import { navigateBack, navigateDrillIn } from '../common/navigateAppTab';
import { getApiErrorMessage, handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import { useAuthContext } from '../../context/AuthContext';
import { getProfile, getMyProfile, generateAboutMe } from '../../services/profileService';
import { getProfileInteractionStatus, setProfileInteraction } from '../../services/interactionsService';
import { useInteractionsChanged } from '../../hooks/useInteractionsChanged';
import { reportProfile } from '../../services/reportsService';
import { toggleBlock, getBlockStatus } from '../../services/blocksService';
import { getKundaliMatchForProfile } from '../../services/kundaliService';
import { createSharedProfileLink } from '../../services/shareProfileService';
import { getChatConversations, ensureConversationForProfile, sendFirstMessageWithInterest } from '../../services/chatService';
import {
  isAadhaarBrowseLimitError,
  getAadhaarBrowseLimitPayload,
  isPhotoBrowseLimitError,
  getPhotoBrowseLimitPayload,
} from '../../services/verificationService';
import { AadhaarBrowseLockCard } from '../components/AadhaarBrowseLockCard';
import { PhotoBrowseLockCard, PHOTO_BROWSE_EDIT_PATH } from '../components/PhotoBrowseLockCard';
import { SingleLineFitText } from '../components/SingleLineFitText';
import { usePresence } from '../../context/PresenceContext';
import { buildPreferenceMatchRows, buildCommonalities } from './compatibility';
import { getRecommendedMatches } from '../../services/searchService';
import { formatFullLocation, formatPersonName, formatCandidateDisplayName, formatMoney } from '../../config/constants';
import { degreeDisplayLabel } from '../../config/educationOptions';
import {
  INTEREST_ARM_MS,
  applyInteractionStatus,
  canRenderPresenceBadge as canRenderPresenceBadgeForViewer,
  canShowProfilePhotos,
  clearInteractionFlagsForProfileChange,
  deriveProfileManagement,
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
import { FirstMessageDrawer } from './FirstMessageDrawer';
import { ProfileViewSkeleton } from './ProfileViewSkeleton';
import { ProfileChip, ProfileChipRow } from './ProfileChip';
import { ProfileTrustCallout } from './ProfileTrustCallout';
import { ProfilePwaFabBar, ProfilePwaStickyHeader } from './ProfilePwaStoryChrome';
import { PROFILE_PWA_DOCK_BOTTOM } from './profilePwaChrome';
import { ProfilePwaActionSheet } from './ProfilePwaActionSheet';
import { ProfilePhotoLightbox } from './ProfilePhotoLightbox';
import { ProfileCompactIdentityHeader } from './ProfileCompactIdentityHeader';
import { ProfileStoryPromptStack } from './ProfileStoryPrompts';
import { ProfileGlanceStrip } from './ProfileGlanceStrip';
import { ProfileNextMatchBar } from './ProfileNextMatchBar';
// import { ProfileDossierTabBar } from './ProfileDossierTabBar';
import { ProfileCareerEducationCard } from './ProfileCareerEducationCard';
import { ProfileFamilyCard } from './ProfileFamilyCard';
import { OwnProfileFillCue, profileEditPath } from './OwnProfileFillCue';
import { InterestSenderBadge } from '../matches/InterestSenderBadge';
import { ProfileCompatibilityHub } from './ProfileCompatibilityHub';
import { ProfilePreferenceMatchSection } from './ProfilePreferenceMatchSection';
import {
  buildProfileNavState,
  resolveEffectiveMatchQueue,
} from './profileMatchQueue';
import {
  TRUST_PRESENCE_PLAIN,
} from './profileTrustCopy';
import {
  buildDefaultOpenSections,
  buildCompactPwaOpenSections,
  displayOrPending,
  normalizeSectionHash,
  sectionDomId,
  isSheetSection,
  isCompatibilityHubSection,
  getProfileSectionMeta,
} from './profileViewLayout';
import { profileValueLabel, profileValueLabels } from './profileValueLabel';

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
const THEME_COLOR_LIGHT = '#FBF7F2';
const THEME_COLOR_DARK = '#000000';
const THEME_COLOR_DEFAULT = '#FBF7F2';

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
  const { t } = useTranslation();
  const hasCustomChildren = children != null;
  const copy = hasCustomChildren
    ? children
    : (verified ? t('profileView.verified') : t('profileView.verificationPending'));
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
      aria-label={t('profileView.showVerificationDetails')}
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

function buildLookingForItems(profile, expectations = [], t) {
  const seen = new Set();
  const items = [];
  const otherLabel = t ? t('profileView.values.other') : 'Other';

  for (const raw of expectations) {
    const value = String(raw || '').trim();
    if (!value || value === 'Other' || seen.has(value)) continue;
    seen.add(value);
    items.push({ value });
  }

  const notes = cleanText(profile?.expectationsOther);
  if (notes && !seen.has(notes)) {
    items.push({ label: otherLabel, value: notes });
  }

  return items;
}

function normalizeId(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  return String(value);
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
  if (!normalized) return null;
  if (normalized === 'Other') return cleanText(otherValue);
  return degreeDisplayLabel(normalized, otherValue);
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
  const sectionMeta = useMemo(() => getProfileSectionMeta(t), [t]);
  const emptyValueLabel = t('profileView.emptyValue');
  const reportReasonOptions = useMemo(
    () => [
      'Fake Profile',
      'Inappropriate Content',
      'Harassment',
      'Scam / Fraud',
      'Other',
    ].map((reason) => ({
      key: reason,
      label: profileValueLabel(t, 'reportReason', reason),
    })),
    [t],
  );
  const reducedMotion = usePrefersReducedMotion();
  const isCompact = useIsCompact();
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const { user, profileId: ctxProfileId, token } = useAuthContext();
  const returnToPath = location.state?.returnTo;

  const notifyActionError = (err, fallbackKey = 'profileView.actionFailed') => {
    if (handleMatchingFieldsRequiredError(err, navigate)) return;
    toast.error(getApiErrorMessage(err, t(fallbackKey)), {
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
  const nextMatchBarRef = useRef(null);
  const lastScrollTopRef = useRef(0);
  const [stickyHeaderVisible, setStickyHeaderVisible] = useState(false);
  const [fabHidden, setFabHidden] = useState(false);
  const [nearNextMatchBar, setNearNextMatchBar] = useState(false);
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
      if (isCompatibilityHubSection(sectionId)) {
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
  const [interestReceivedFrom, setInterestReceivedFrom] = useState(null);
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
  const [hidden, setHidden] = useState(false);
  const [denied, setDenied] = useState(false);
  const [interestDenied, setInterestDenied] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [firstMessageOpen, setFirstMessageOpen] = useState(false);
  const [firstMessageSending, setFirstMessageSending] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [browseLock, setBrowseLock] = useState(null);
  const [profile, setProfile] = useState(null);
  const [generatingAbout, setGeneratingAbout] = useState(false);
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

  // Stay in sync if Discover / Matches / Home mutate this profile while view is open.
  useInteractionsChanged((detail) => {
    if (!selectedProfileId || detail?.profileId !== selectedProfileId) return;
    const result = detail?.result;
    if (!result) return;
    if (result.shortlisted != null) setShortlisted(Boolean(result.shortlisted));
    if (result.liked != null) setLiked(Boolean(result.liked));
    if (result.interestSent != null) setInterestSent(Boolean(result.interestSent));
    if (result.interestReceived != null) setInterestReceived(Boolean(result.interestReceived));
    if (result.skipped != null) setHidden(Boolean(result.skipped));
    if (result.denied != null) setDenied(Boolean(result.denied));
    if (result.interestDenied != null) setInterestDenied(Boolean(result.interestDenied));
  });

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

  // Slide FAB away when the Pull-up next bar approaches (must run before early returns).
  useEffect(() => {
    if (!isCompact || loading) {
      setNearNextMatchBar(false);
      return undefined;
    }
    const root = mainScrollRef.current;
    if (!root) return undefined;

    let io = null;
    const attach = () => {
      io?.disconnect();
      io = null;
      const target = nextMatchBarRef.current;
      if (!target) {
        setNearNextMatchBar(false);
        return;
      }
      io = new IntersectionObserver(
        ([entry]) => setNearNextMatchBar(Boolean(entry?.isIntersecting)),
        {
          root,
          rootMargin: '0px 0px 160px 0px',
          threshold: 0,
        },
      );
      io.observe(target);
    };

    attach();
    const raf = requestAnimationFrame(attach);
    const retry = window.setTimeout(attach, 120);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(retry);
      io?.disconnect();
      setNearNextMatchBar(false);
    };
  }, [isCompact, loading, profile?.id]);

  const displayName = user?.fullName || user?.name || 'User';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  // Boss-style: hide Interest/Message dock while any sheet/overlay is open.
  const actionOverlayOpen = Boolean(
    moreOpen
    || shareOpen
    || reportOpen
    || hideConfirmOpen
    || blockConfirmOpen
    || verificationSheetOpen
    || compatibilityHubOpen
    || photoGalleryOpen
    || firstMessageOpen,
  );
  const fabBarHidden = (fabHidden || actionOverlayOpen || nearNextMatchBar) && !interestArm;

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
    const previousNodes = Array.from(document.querySelectorAll('meta[name="theme-color"]')).map(
      (node) => ({
        content: node.getAttribute('content'),
        media: node.getAttribute('media'),
      }),
    );
    const apply = () => {
      const dark = document.documentElement.classList.contains('dark');
      const content = dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT;
      document.querySelectorAll('meta[name="theme-color"]').forEach((node) => node.remove());
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.setAttribute('content', content);
      document.head.appendChild(meta);
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      document.querySelectorAll('meta[name="theme-color"]').forEach((node) => node.remove());
      if (previousNodes.length === 0) {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        meta.setAttribute('content', THEME_COLOR_DEFAULT);
        document.head.appendChild(meta);
        return;
      }
      previousNodes.forEach(({ content, media }) => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'theme-color');
        if (content) meta.setAttribute('content', content);
        if (media) meta.setAttribute('media', media);
        document.head.appendChild(meta);
      });
    };
  }, []);

  useEffect(() => {
    if (loading || !profile) return undefined;
    const sectionId = normalizeSectionHash(location.hash);
    if (!sectionId) return undefined;
    if (isSheetSection(sectionId)) {
      if (isCompatibilityHubSection(sectionId)) {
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
          setInterestReceivedFrom,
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
                setInterestReceivedFrom,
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
                toast(t('profileView.blockedBanner'), {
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
            setKundaliError(kundaliErr?.response?.data?.message || t('profileView.kundaliLoadFailed'));
          }
        } finally {
          if (!cancelled) {
            setKundaliLoading(false);
          }
        }
      } catch (err) {
        if (cancelled) return;
        if (isPhotoBrowseLimitError(err)) {
          setBrowseLock({
            kind: 'photo',
            ...getPhotoBrowseLimitPayload(err),
          });
          setError('');
          setProfile(null);
          return;
        }
        if (isAadhaarBrowseLimitError(err)) {
          setBrowseLock({
            kind: 'selfie',
            ...getAadhaarBrowseLimitPayload(err),
          });
          setError('');
          setProfile(null);
          return;
        }
        setError(err?.response?.data?.message || t('profileView.loadFailed'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ctxProfileId, selectedProfileId, t]);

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
        const res = await getRecommendedMatches({ limit: 12, sort: 'age_asc' });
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
  const profileAllowsActivityStatus = resolveOwnerShowOnlineStatus(profile);
  const resolvedOnlineStatus = profileAllowsActivityStatus
    ? (globalOnlineStatus ?? snapshotOnline)
    : null;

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
      typeLabel: profileValueLabel(t, 'siblingType', s.type === 'SISTER' ? 'SISTER' : 'BROTHER'),
    }));

    const rels = (profile.relatives || []).reduce((acc, r) => {
      const key = r.category || 'CUSTOM';
      if (!acc[key]) acc[key] = [];
      acc[key].push(r);
      return acc;
    }, {});

    const edu0 = profile.educations?.[0];
    const educationPrimary = edu0
      ? (() => {
          const degreeOrLevel = resolveEducationOption(edu0.degreeType, edu0.degreeTypeOther)
            || cleanText(edu0.fieldOfStudy)
            || resolveEducationOption(edu0.level, edu0.levelOther)
            || '';
          const institution = cleanText(edu0.collegeName) || cleanText(edu0.universityName);
          return [degreeOrLevel, institution].filter(Boolean).join(', ') || null;
        })()
      : null;

    const occupationTitle = cleanText(profile.occupation) || cleanText(profile.designation) || null;

    const companyPrimary = cleanText(profile.employments?.[0]?.companyName) || null;
    const companyLogoUrl = (() => {
      const url = String(profile.employments?.[0]?.companyLogoUrl || '').trim();
      if (!url || /logo\.dev/i.test(url)) return null;
      return url;
    })();

    const livingLocation = formatFullLocation({
      city: profile.currentCity, cityOther: profile.currentCityOther,
      state: profile.currentState, stateOther: profile.currentStateOther,
      country: profile.currentCountry, countryOther: profile.currentCountryOther,
    }) || '';
    const workLocation = formatFullLocation({
      city: profile.workCity, cityOther: profile.workCityOther,
      state: profile.workState, stateOther: profile.workStateOther,
      country: profile.workCountry, countryOther: profile.workCountryOther,
    }) || livingLocation;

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
    const profileCompletionScore = Number(profile.profileCompletionScore) || computeProfileCompletion(profile);
    const verification = resolveProfileVerification({
      phoneVerified,
      emailVerified,
      profileCompletionScore,
      verificationStatus: profile.verificationStatus,
    });
    const verified = profile.isFullyVerified != null
      ? Boolean(profile.isFullyVerified)
      : verification.verified;
    const managedByCommunity =
      ownerUser?.referredByManager?.groupName
      || profile.candidateUser?.referredByManager?.groupName
      || profile.createdByUser?.referredByManager?.groupName
      || null;
    const profileManagement = deriveProfileManagement(profile, t);

    return {
      photos,
      fullName,
      firstName,
      lastName,
      age,
      title,
      profileManagement,
      managedByCommunity,
      location: livingLocation || workLocation || '',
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
      aadhaarRequired: verification.aadhaarRequired,
      verified,
      verificationHint: verification.verificationHint,
      unmetVerificationChecks: verification.unmetVerificationChecks,
      verificationHintTitle: verification.hintTitle,
      verificationBadgeLabel: verification.badgeLabel,
      verificationMeaning: verification.meaning,
    };
  }, [profile, t]);

  const preferenceMatchData = useMemo(
    () => buildPreferenceMatchRows(myProfile, profile),
    [myProfile, profile],
  );

  const profileCommonalities = useMemo(
    () => buildCommonalities(myProfile, profile),
    [myProfile, profile],
  );

  const isOwnProfile = Boolean(profile?.id && ctxProfileId && profile.id === ctxProfileId);

  const goEditSection = (opts) => {
    navigateDrillIn(navigate, profileEditPath(opts), { fromPath: location.pathname });
  };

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
    setInterestReceivedFrom,
    setLiked,
    setShortlisted,
    setHidden,
    setDenied,
    setInterestDenied,
  };

  const handleGenerateAbout = async () => {
    if (!isOwnProfile || !profile?.id || generatingAbout) return;
    setGeneratingAbout(true);
    try {
      const result = await generateAboutMe(profile.id);
      const about = String(result?.about || '').trim();
      if (about) {
        setProfile((prev) => (prev ? { ...prev, about } : prev));
        toast.success(t('profileView.story.aboutGenerated'));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err) || t('profileView.story.aboutGenerateFailed'));
    } finally {
      setGeneratingAbout(false);
    }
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
          t('profileView.interestRequestSent'),
          { position: 'top-center', duration: 4000 },
        );
      } else {
        toast.success(
          t('profileView.interestRequestRemoved'),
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
        t('profileView.interestRequestAccepted'),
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
    const shareTitle = t('profileView.shareNativeTitle', { name: derived?.fullName || t('profileView.profileTitleSuffix') });
    const shareUrl = activeShareUrl || normalShareUrl || window.location.href;
    if (!shareUrl || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      toast.error(t('profileView.deviceShareUnavailable'), { position: 'top-center' });
      return;
    }
    try {
      await navigator.share({
        title: shareTitle,
        text: t('profileView.shareNativeText', { name: derived?.fullName || t('profileView.profileTitleSuffix') }),
        url: shareUrl,
      });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error(t('profileView.deviceShareFailed'), { position: 'top-center' });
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
      setShareError(
        err?.response?.data?.message
        || t('profileView.shareLinkFailed'),
      );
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
      setShareError(t('profileView.copyLinkFailed'));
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
      toast.success(t('profileView.reportSubmitted'), { position: 'top-center' });
    } catch (err) {
      console.error('Failed to report:', err?.response?.data?.message || err.message);
      toast.error(err?.response?.data?.message || t('profileView.reportFailed'), { position: 'top-center' });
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
      toast.success(isNowBlocked ? t('profileView.blockedSuccess') : t('profileView.unblockedSuccess'), {
        position: 'top-center',
      });
    } catch (err) {
      console.error('Failed to block:', err?.response?.data?.message || err.message);
      toast.error(err?.response?.data?.message || t('profileView.blockUpdateFailed'), {
        position: 'top-center',
      });
    } finally {
      setBlockLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="wani-app-shell flex flex-col overflow-hidden bg-[#F7F3EE] dark:bg-background">
        <div className="flex-1 min-h-0 overflow-hidden">
          <ProfileViewSkeleton
            compact={isCompact}
            showTabBar={false}
            isOwnPreview={isPreviewMode}
          />
        </div>
        {isPreviewMode ? <AppNavbar /> : null}
      </div>
    );
  }

  if (browseLock) {
    const isPhotoLock = browseLock.kind === 'photo' || browseLock.code === 'PHOTO_BROWSE_LIMIT_REACHED';
    return (
      <div className={`flex min-h-[100dvh] items-center justify-center ${pageBg} px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]`}>
        <div className="w-full max-w-md">
          {isPhotoLock ? (
            <PhotoBrowseLockCard
              photoAccess={browseLock.photoAccess || browseLock}
              onAddPhoto={() => navigate(
                browseLock.redirectPath
                  || browseLock.photoAccess?.redirectPath
                  || PHOTO_BROWSE_EDIT_PATH,
              )}
            />
          ) : (
            <AadhaarBrowseLockCard
              browseAccess={browseLock}
              onVerify={() => navigate('/profile/verification')}
            />
          )}
          <button
            type="button"
            onClick={() => navigateBack(navigate, { returnTo: returnToPath, fallback: '/search' })}
            className="mt-4 min-h-[44px] w-full rounded-xl border border-[#E8DDD4] dark:border-border text-[#6B1428] dark:text-[#E8D5A3] font-semibold text-sm"
          >
            {t('profileView.goBack')}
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
    { icon: User, text: profileValueLabel(t, 'maritalStatus', cleanText(profile.maritalStatus)) },
  ].filter((x) => x.text);

  const lookingForItems = buildLookingForItems(profile, profile.expectations || [], t);
  const viewerIsCreator = user?.role === 'CREATOR';
  const showLifestyleInterests = !viewerIsCreator;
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
  // Default ON when settings missing (matches backend schema default).
  const recipientAllowsFirstMessage = (() => {
    const settings = profile?.candidateUser?.settings;
    if (!settings || settings.allowDirectFirstMessage === undefined || settings.allowDirectFirstMessage === null) {
      return true;
    }
    return settings.allowDirectFirstMessage !== false;
  })();
  const messageActionDisabled = blocked || hidden || (!chatUnlocked && !recipientAllowsFirstMessage);

  const openChatWithProfile = async () => {
    if (!profile?.id || user?.role === 'CREATOR' || blocked || hidden) return;
    if (!chatUnlocked) {
      if (!recipientAllowsFirstMessage) return;
      setFirstMessageOpen(true);
      return;
    }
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

  const handleSendFirstMessage = async (content) => {
    if (!profile?.id || firstMessageSending) return;
    setFirstMessageSending(true);
    try {
      const result = await sendFirstMessageWithInterest({
        toProfileId: profile.id,
        content,
      });
      setInterestSent(true);
      setFirstMessageOpen(false);
      toast.success(t('profileView.messageAndInterestSent'), { position: 'top-center' });
      if (result?.conversationId) {
        navigate(`/chat/${result.conversationId}`);
        return;
      }
    } catch (err) {
      notifyActionError(err, 'profileView.actionFailed');
    } finally {
      setFirstMessageSending(false);
    }
  };
  const handleBackFromProfile = () => {
    navigateBack(navigate, {
      returnTo: returnToPath,
      fallback: '/home',
    });
  };

  return (
    <div className={`wani-app-shell flex overflow-hidden ${pageBg}`}>
      <div className='hidden lg:flex h-full flex-shrink-0'>
        <AppSidebar />
      </div>

      <div className='flex-1 flex flex-col min-w-0 overflow-hidden'>
        {isCompact ? (
          <ProfilePwaStickyHeader
            fullName={isOwnProfile ? t('profileView.preview') : derived.fullName}
            subtitle={null}
            showAvatar={false}
            largeTitle={isOwnProfile}
            avatarUrl={null}
            verified={Boolean(derived?.verified)}
            isOwnProfile={isOwnProfile}
            visible={stickyHeaderVisible}
            onBack={isOwnProfile ? null : handleBackFromProfile}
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

            <h1 className='text-foreground font-semibold min-w-0 flex-1'>
              <SingleLineFitText
                as="span"
                className="block text-base sm:text-lg font-semibold"
                minFontPx={12}
              >
                {`${derived.fullName} ${t('profileView.profileTitleSuffix')}`}
              </SingleLineFitText>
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
                  aria-label={t('profileView.settings')}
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
                        {t('profileView.viewProfile')}
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigateDrillIn(navigate, '/settings', { fromPath: location.pathname }); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors'
                      >
                        <Settings className='w-4 h-4 text-muted-foreground' />
                        {t('profileView.settings')}
                      </button>
                    </div>
                    <div className='border-t border-[#E8DDD4] dark:border-border py-1'>
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors'
                      >
                        <LogOut className='w-4 h-4' />
                        {t('profileView.logOut')}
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
                ? 'px-0 pt-0 pb-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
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
              <ProfileTrustCallout variant='privacy' title={viewerIsCreator ? t('profileView.familyManagerTitle') : t('profileView.familyManagedTitle')}>
                {viewerIsCreator
                  ? t('profileView.familyManagerHint')
                  : (derived.profileManagement?.title
                    || t('profileView.familyManagedHint'))}
              </ProfileTrustCallout>
            </div>
          )}
          {isOwnProfile && (
            <div className='mb-4 space-y-3'>
              <ProfileTrustCallout variant='info' title={t('profileView.ownPreview')}>
                {t('profileView.ownPreviewHint')}
              </ProfileTrustCallout>
            </div>
          )}
          </div>
          ) : null}

          <div className={`grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start`}>
            <div className={`flex flex-col gap-4 sm:gap-5 order-1 ${isCompact ? 'col-span-1' : 'lg:col-span-2'}`}>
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
                datingCard={isCompact}
                canRewind={canRewindProfile}
                onRewind={canRewindProfile ? goToPreviousMatch : null}
                onBack={isOwnProfile ? null : handleBackFromProfile}
                onPhotoOpen={isCompact && canShowPhotos && derived.photos?.length ? () => setPhotoGalleryOpen(true) : null}
                onOpenMore={isOwnProfile ? null : () => setMoreOpen(true)}
                onShortlist={isOwnProfile ? null : handleShortlist}
                shortlisted={shortlisted}
                moreDisabled={blocked}
                shortlistDisabled={interactionLoading || hidden || blocked}
                isOwnProfile={isOwnProfile}
                onEdit={isOwnProfile
                  ? () => navigateDrillIn(navigate, '/profile/me/edit', { fromPath: location.pathname })
                  : null}
                onSettings={isOwnProfile
                  ? () => navigateDrillIn(navigate, '/settings', { fromPath: location.pathname })
                  : null}
                goBackLabel={t('profileView.goBack')}
                editLabel={t('profileView.editProfile')}
                settingsLabel={t('profileView.settings')}
              />
              {isCompact ? (
                <div ref={heroSentinelRef} className="absolute bottom-8 left-0 right-0 h-px pointer-events-none" aria-hidden="true" />
              ) : null}
              </div>

              {/* Tal continuous sheet: identity → dossier → rounded end */}
              <div
                data-profile-story-shell="sheet"
                className={isCompact
                  ? 'relative z-[1] -mt-10 mx-0 rounded-t-[28px] rounded-b-[28px] bg-white dark:bg-card shadow-[0_-12px_40px_rgba(0,0,0,0.12)] px-5 pt-6 pb-8 flex flex-col divide-y divide-[#E8DDD4]/80 dark:divide-border'
                  : 'contents'}
              >

              {isCompact ? (
                <div className="pb-4">
                  <ProfileCompactIdentityHeader
                    fullName={derived.fullName}
                    age={derived.age}
                    occupationTitle={derived.occupationTitle || cleanText(profile.designation)}
                    companyName={derived.companyPrimary}
                    companyLogoUrl={derived.companyLogoUrl}
                    workLocation={derived.workLocation || null}
                    verified={Boolean(derived?.verified)}
                    showVerificationBadge={isSelfPreviewRoute || Boolean(derived?.verified)}
                    online={Boolean(resolvedOnlineStatus)}
                    lastSeenAt={derived?.lastSeenAt}
                    showPresence={canRenderPresenceBadge}
                    profileManagement={derived?.profileManagement}
                    managedByCommunity={derived?.managedByCommunity}
                    trustMetaTitle={[
                      derived?.profileManagement?.title,
                      derived?.managedByCommunity
                        ? t('profileView.verification.referredVia', { community: derived.managedByCommunity })
                        : null,
                    ].filter(Boolean).join(' · ')}
                    onVerificationClick={() => setVerificationSheetOpen(true)}
                  />
                  <ProfileGlanceStrip
                    compact
                    embedded
                    title={t('profileView.atAGlance')}
                    ageLabel={displayOrPending(derived.age ? `${derived.age} ${t('profileView.yearsShort')}` : null, emptyValueLabel)}
                    incomeLabel={displayOrPending(derived.incomePrimary, emptyValueLabel)}
                    onJumpIncome={() => jumpToSection('career')}
                    height={displayOrPending(cleanText(profile.height), emptyValueLabel)}
                    astroValue={
                      kundaliLoading
                        ? '…'
                        : kundali?.total
                          ? `${kundali.total.obtained}/${kundali.total.maximum}`
                          : (cleanText(profile.rashi) || '—')
                    }
                    onJumpAge={() => jumpToSection('about')}
                    onJumpLifestyle={() => jumpToSection('career')}
                    onJumpHeight={() => jumpToSection('about')}
                    onJumpAstro={() => jumpToSection('kundaliMilan')}
                    glanceHint={null}
                    metaFacts={[]}
                  />
                </div>
              ) : (
                <ProfileGlanceStrip
                  compact={false}
                  embedded={false}
                  title={t('profileView.atAGlance')}
                  ageLabel={displayOrPending(derived.age ? `${derived.age} ${t('profileView.yearsShort')}` : null, emptyValueLabel)}
                  height={displayOrPending(cleanText(profile.height), emptyValueLabel)}
                  astroValue={
                    kundaliLoading
                      ? '…'
                      : kundali?.total
                        ? `${kundali.total.obtained}/${kundali.total.maximum}`
                        : (cleanText(profile.rashi) || '—')
                  }
                  onJumpAge={() => jumpToSection('about')}
                  onJumpLifestyle={() => jumpToSection('career')}
                  onJumpHeight={() => jumpToSection('about')}
                  onJumpAstro={() => jumpToSection('kundaliMilan')}
                  glanceHint={t('profileView.glanceHint')}
                  metaFacts={[]}
                />
              )}

              {isCompact && (showFamilyManagerBanner || isOwnProfile) ? (
                <div>
                  {showFamilyManagerBanner ? (
                    <ProfileTrustCallout flush variant='privacy' title={viewerIsCreator ? t('profileView.familyManagerTitle') : t('profileView.familyManagedTitle')}>
                      {viewerIsCreator
                        ? t('profileView.familyManagerHint')
                        : (derived.profileManagement?.title
                          || t('profileView.familyManagedHint'))}
                    </ProfileTrustCallout>
                  ) : null}
                  {isOwnProfile ? (
                    <ProfileTrustCallout flush variant='info' title={t('profileView.ownPreview')}>
                      {t('profileView.ownPreviewHint')}
                    </ProfileTrustCallout>
                  ) : null}
                </div>
              ) : null}

              {/* Dossier pills (About / Career / Family / Prefs / Kundali) — hidden for now
              {isCompact ? (
                <div className="!border-t-0">
                  <ProfileDossierTabBar
                    activeId={activeDossierTab}
                    onSelect={jumpToSection}
                  />
                </div>
              ) : null}
              */}

              {isCompact ? (
                <ProfileStoryPromptStack
                  flush
                  aboutText={cleanText(profile.about)}
                  emptyBio={t('profileView.emptyBio')}
                  isOwnProfile={isOwnProfile}
                  onGenerateAbout={isOwnProfile ? handleGenerateAbout : null}
                  generatingAbout={generatingAbout}
                />
              ) : null}

              {isCompact ? (
                <ProfileCareerEducationCard
                  flush
                  profile={profile}
                  isOwnProfile={isOwnProfile}
                  showAstroLink={!isOwnProfile}
                  onOpenAstro={() => jumpToSection('kundaliMilan')}
                  onAddEducation={isOwnProfile ? () => goEditSection({ step: 3, tab: 'education' }) : null}
                  onAddCareer={isOwnProfile ? () => goEditSection({ step: 3, tab: 'work' }) : null}
                  onEditBirth={isOwnProfile ? () => goEditSection({ step: 1, tab: 'kundali' }) : null}
                  onEditPersonal={isOwnProfile ? () => goEditSection({ step: 1, tab: 'community' }) : null}
                />
              ) : null}

              {isCompact ? (
                <ProfileFamilyCard
                  flush
                  profile={profile}
                  siblings={derived?.siblings}
                  isOwnProfile={isOwnProfile}
                  onEditFamily={isOwnProfile ? () => goEditSection({ step: 4, tab: 'overview' }) : null}
                />
              ) : null}

              {isCompact ? (
                <ProfilePreferenceMatchSection
                  flush
                  matchData={preferenceMatchData}
                  profile={profile}
                  viewerProfile={myProfile}
                  isOwnProfile={isOwnProfile}
                  showLifestyleInterests={showLifestyleInterests}
                  onEditPartner={isOwnProfile ? () => goEditSection({ view: 'partner' }) : null}
                  onEditLifestyle={isOwnProfile && showLifestyleInterests
                    ? () => goEditSection({ view: 'lifestyle', tab: 'lifestyle' })
                    : null}
                  firstName={
                    cleanText(profile?.candidateFirstName)
                    || cleanText(String(profile?.candidateFullName || '').split(/\s+/)[0])
                  }
                  gender={profile?.candidateGender}
                  profilePhotoUrl={canShowPhotos ? (derived.photos?.[0] || null) : null}
                  viewerPhotoUrl={(() => {
                    if (isOwnProfile) return canShowPhotos ? (derived.photos?.[0] || null) : null;
                    const photos = Array.isArray(myProfile?.photos) ? myProfile.photos : [];
                    const primary = photos.find((p) => p?.isPrimary && p?.url?.trim())
                      || photos.find((p) => p?.url?.trim());
                    return primary?.url || null;
                  })()}
                />
              ) : null}

              </div>

              {isCompact && !isOwnProfile && nextMatch ? (
                <div className="px-3 pt-4 pb-2" ref={nextMatchBarRef}>
                  <ProfileNextMatchBar
                    nextName={nextMatch.name}
                    nextPhotoUrl={nextMatchPhoto}
                    onNext={goToNextMatch}
                    reducedMotion={reducedMotion}
                  />
                </div>
              ) : null}

              <div className="contents">

              <div className={`hidden lg:flex bg-card rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none border ${shellBorder} flex-col gap-3`}>
                {hidden ? (
                  <div className='flex items-center justify-center gap-2 rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-3 py-2.5'>
                    <span className='inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] dark:text-muted-foreground'>
                      <Eye className='w-4 h-4' />
                      {t('profileView.hiddenLabel')}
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
                  <div className="space-y-2">
                    {interestReceivedFrom ? (
                      <div className="flex justify-center">
                        <InterestSenderBadge kind={interestReceivedFrom} />
                      </div>
                    ) : null}
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      onClick={armAcceptInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? t('profileView.updating') : t('profileView.acceptInterest')}
                    </button>
                    <button
                      onClick={handleDenyInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-muted-foreground bg-[#FDF8F3] dark:bg-elevated hover:bg-[#E8DDD4] dark:hover:bg-elevated transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? t('profileView.updating') : t('profileView.deny')}
                    </button>
                  </div>
                  </div>
                ) : interestDenied && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      disabled
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] disabled:opacity-90 disabled:cursor-default'
                    >
                      <X className='w-4 h-4' />
                      {t('profileView.theyDenied')}
                    </button>
                    <button
                      onClick={() => armInterestConfirm(true)}
                      disabled={interactionLoading || isOwnProfile || hidden || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-white hover:opacity-90'
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <Handshake className='w-4 h-4' />
                      {interactionLoading ? t('profileView.updating') : t('profileView.sendInterestAgain')}
                    </button>
                  </div>
                ) : denied && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      disabled
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#FDF8F3] dark:bg-elevated text-muted-foreground border border-[#E8DDD4] dark:border-border disabled:opacity-90 disabled:cursor-default'
                    >
                      <X className='w-4 h-4' />
                      {t('profileView.youDenied')}
                    </button>
                    <button
                      onClick={() => armInterestConfirm(true)}
                      disabled={interactionLoading || isOwnProfile || hidden || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed text-white hover:opacity-90'
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <Handshake className='w-4 h-4' />
                      {interactionLoading ? t('profileView.updating') : t('profileView.sendInterestAgain')}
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
                        {interestAccepted ? t('profileView.interestAccepted') : t('profileView.interestSent')}
                      </button>
                      <button
                        onClick={() => armInterestConfirm(false)}
                        disabled={interactionLoading || isOwnProfile || blocked}
                        className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                      >
                        {t('profileView.revokeInterest')}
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
                      {interactionLoading ? t('profileView.updating') : t('profileView.sendInterest')}
                    </button>
                  )
                )}
                {user?.role !== 'CREATOR' && (
                  <button
                    onClick={() => { void openChatWithProfile(); }}
                    disabled={messageActionDisabled}
                    className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 border border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#6B142812] dark:hover:bg-[#E8D5A325] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    <MessageCircle className='w-4 h-4' />
                    {blocked
                      ? t('profileView.blocked')
                      : hidden || (!chatUnlocked && !recipientAllowsFirstMessage)
                        ? t('profileView.chatLocked')
                        : t('profileView.sendMessage')}
                  </button>
                )}
                <div className='grid grid-cols-2 gap-2'>
                  <button
                    onClick={handleShortlist}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    aria-pressed={shortlisted}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${shortlisted ? 'border-[#F59E0B] bg-[#F59E0B15] text-[#F59E0B]' : 'border-[#E8DDD4] dark:border-border text-[#F59E0B] hover:bg-[#F59E0B10]'}`}
                  >
                    {shortlisted ? (
                      <Bookmark className='w-4 h-4 fill-current' aria-hidden="true" />
                    ) : (
                      <BookmarkPlus className='w-4 h-4' aria-hidden="true" />
                    )}
                    {shortlisted ? t('profileView.shortlisted') : t('profileView.shortlist')}
                  </button>
                  <button
                    onClick={hidden ? handleUnhideProfile : handleHideProfile}
                    disabled={interactionLoading || isOwnProfile || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${hidden ? 'border-[#6B7280] bg-[#6B728015] text-[#374151] dark:text-muted-foreground' : 'border-[#E8DDD4] dark:border-border text-[#DC2626] hover:bg-[#FEF2F2]'}`}
                  >
                    <Eye className='w-4 h-4' />
                    {hidden ? t('profileView.unhide') : t('profileView.hideProfile')}
                  </button>
                </div>
                {blocked && (
                  <div className='w-full rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B91C1C]'>
                    {t('profileView.blockedBanner')}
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

            <div className={`lg:col-span-3 flex flex-col gap-4 sm:gap-5 order-2 ${isCompact ? 'hidden' : 'px-3'}`}>
              <div className={`bg-card rounded-3xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] border border-[#E8DDD4] dark:border-border ${isCompact ? 'hidden' : ''}`}>
                <div className='flex items-start justify-between mb-4'>
                  <div>
                    <p className={`text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1 ${isCompact ? 'hidden' : ''}`}>{t('profileView.profileDetails')}</p>
                    <div className='flex items-center gap-2 min-w-0'>
                      <SingleLineFitText
                        as="h2"
                        className={`flex-1 text-[#4A0D1C] dark:text-foreground text-xl sm:text-2xl font-semibold ${isCompact ? 'sr-only' : ''}`}
                        minFontPx={14}
                      >
                        {derived.fullName}
                      </SingleLineFitText>
                      {(isSelfPreviewRoute || Boolean(derived?.verified)) ? (
                      <VerificationBadgeButton
                        verified={Boolean(derived?.verified)}
                        onClick={() => setVerificationSheetOpen(true)}
                      />
                      ) : null}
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
                          title={t('profileView.profileReferredVia', { community: derived.managedByCommunity })}
                        >
                          <span className="text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3]">
                            {t('profileView.viaCommunity', { community: derived.managedByCommunity })}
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
                        <span>{profileValueLabel(t, 'gender', cleanText(profile.candidateGender))}</span>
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
                title={sectionMeta.about.title}
                subtitle={sectionMeta.about.hint}
                group={sectionMeta.about.group}
                open={Boolean(openSections.about)}
                onToggle={toggleSection}
              >
                <div className='space-y-5'>
                  <div>
                    <SectionHeading>{t('profileView.aboutMe')}</SectionHeading>
                    {cleanText(profile.about) ? (
                      <p className='text-[#4A0D1C]/80 dark:text-foreground/90 leading-relaxed text-base'>
                        {cleanText(profile.about)}
                      </p>
                    ) : isOwnProfile ? (
                      <OwnProfileFillCue
                        hint={t('profileView.aboutFillHint')}
                        onEdit={() => goEditSection({ step: 1, tab: 'basic' })}
                      />
                    ) : (
                      <p className='text-[#4A0D1C]/80 dark:text-foreground/90 leading-relaxed text-base'>
                        {t('profileView.emptyBio')}
                      </p>
                    )}
                  </div>

                  {showLifestyleInterests && derived.hobbies.length > 0 && (
                    <div>
                      <SectionHeading>{t('profileView.interestsHobbies')}</SectionHeading>
                      <ProfileChipRow>
                        {profileValueLabels(t, 'hobbies', derived.hobbies).map((interest, i) => (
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

              {!isCompact ? (
                <ProfileCareerEducationCard
                  profile={profile}
                  isOwnProfile={isOwnProfile}
                  showAstroLink={!isOwnProfile}
                  onOpenAstro={() => jumpToSection('kundaliMilan')}
                  onAddEducation={isOwnProfile ? () => goEditSection({ step: 3, tab: 'education' }) : null}
                  onAddCareer={isOwnProfile ? () => goEditSection({ step: 3, tab: 'work' }) : null}
                  onEditBirth={isOwnProfile ? () => goEditSection({ step: 1, tab: 'kundali' }) : null}
                  onEditPersonal={isOwnProfile ? () => goEditSection({ step: 1, tab: 'community' }) : null}
                />
              ) : null}

              {!isCompact ? (
                <ProfileFamilyCard
                  profile={profile}
                  siblings={derived?.siblings}
                  isOwnProfile={isOwnProfile}
                  onEditFamily={isOwnProfile ? () => goEditSection({ step: 4, tab: 'overview' }) : null}
                />
              ) : null}

              {!isCompact ? (
                <ProfilePreferenceMatchSection
                  matchData={preferenceMatchData}
                  profile={profile}
                  viewerProfile={myProfile}
                  isOwnProfile={isOwnProfile}
                  showLifestyleInterests={showLifestyleInterests}
                  onEditPartner={isOwnProfile ? () => goEditSection({ view: 'partner' }) : null}
                  onEditLifestyle={isOwnProfile && showLifestyleInterests
                    ? () => goEditSection({ view: 'lifestyle', tab: 'lifestyle' })
                    : null}
                  firstName={
                    cleanText(profile?.candidateFirstName)
                    || cleanText(String(profile?.candidateFullName || '').split(/\s+/)[0])
                  }
                  gender={profile?.candidateGender}
                  profilePhotoUrl={canShowPhotos ? (derived.photos?.[0] || null) : null}
                  viewerPhotoUrl={(() => {
                    if (isOwnProfile) return canShowPhotos ? (derived.photos?.[0] || null) : null;
                    const photos = Array.isArray(myProfile?.photos) ? myProfile.photos : [];
                    const primary = photos.find((p) => p?.isPrimary && p?.url?.trim())
                      || photos.find((p) => p?.url?.trim());
                    return primary?.url || null;
                  })()}
                />
              ) : null}

            </div>
          </div>
        </motion.main>

        {isPreviewMode ? <AppNavbar /> : null}
      </div>

      {!isOwnProfile && (
        isCompact ? (
          <ProfilePwaFabBar
            interestArm={interestArm}
            clearInterestArm={clearInterestArm}
            interactionLoading={interactionLoading}
            onHideProfile={handleHideProfile}
            onUnhideProfile={handleUnhideProfile}
            hideProfileDisabled={interactionLoading || blocked}
            showMessage={user?.role !== 'CREATOR'}
            onMessage={() => { void openChatWithProfile(); }}
            messageDisabled={messageActionDisabled}
            interestReceived={interestReceived}
            interestSent={interestSent}
            interestAccepted={interestAccepted}
            interestDenied={interestDenied}
            denied={denied}
            onAcceptInterest={armAcceptInterest}
            onDenyInterest={armDenyInterest}
            onToggleInterest={() => armInterestConfirm(!interestSent)}
            denyLabel={t('profileView.denyInterest')}
            blocked={blocked}
            profileHidden={hidden}
            barHidden={fabBarHidden}
            interestPulseKey={interestPulseKey}
            armDurationMs={INTEREST_ARM_MS}
            revokeWarningTitle={t('profileView.armRevokeWarningTitle')}
            revokeWarningBody={t('profileView.armRevokeWarningBody')}
            revokeKeepLabel={t('profileView.armRevokeKeep')}
            denyWarningTitle={t('profileView.armDenyWarningTitle')}
            denyWarningBody={t('profileView.armDenyWarningBody')}
            denyKeepLabel={t('profileView.armRevokeKeep')}
            sendWarningTitle={t('profileView.armSendWarningTitle')}
            sendWarningBody={t('profileView.armSendWarningBody')}
            acceptWarningTitle={t('profileView.armAcceptWarningTitle')}
            acceptWarningBody={t('profileView.armAcceptWarningBody')}
            armCancelLabel={t('profileView.armCancel')}
          />
        ) : (
        <div
          className={`lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none transition-[transform,opacity] duration-300 ease-out ${
            actionOverlayOpen && !interestArm
              ? 'translate-y-[calc(100%+1.25rem)] opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
          style={{ bottom: PROFILE_PWA_DOCK_BOTTOM }}
          aria-hidden={actionOverlayOpen && !interestArm}
        >
          <div className={`mx-auto max-w-md ${actionOverlayOpen && !interestArm ? 'pointer-events-none' : 'pointer-events-auto'}`} ref={compactMoreRef}>
            <div className="flex items-center justify-between gap-3 py-1 min-h-16">
              {hidden ? (
                <button
                  type='button'
                  onClick={handleUnhideProfile}
                  disabled={interactionLoading || blocked}
                  aria-label={t('profileView.unhideProfileAria')}
                  className='w-16 h-16 rounded-full bg-[#FDF8F3] dark:bg-[#121212] border border-[#E8DDD4] dark:border-[#3F3F3F] shadow-md inline-flex items-center justify-center text-[#374151] dark:text-[#A8A8A8] disabled:opacity-60 active:scale-90 transition-transform'
                >
                  <Eye className='w-8 h-8' />
                </button>
              ) : (
                <button
                  type='button'
                  onClick={handleHideProfile}
                  disabled={interactionLoading || blocked || Boolean(interestArm)}
                  aria-label={t('profileView.hideProfileAria')}
                  className='w-16 h-16 rounded-full bg-[#FDF8F3] dark:bg-[#121212] border border-[#E8DDD4] dark:border-[#3F3F3F] shadow-md inline-flex items-center justify-center text-[#374151] dark:text-[#A8A8A8] disabled:opacity-60 active:scale-90 transition-transform'
                >
                  <X className='w-8 h-8' strokeWidth={2.25} />
                </button>
              )}

              <div className='flex flex-col items-end gap-3'>
                {user?.role !== 'CREATOR' ? (
                  <button
                    type='button'
                    onClick={() => { void openChatWithProfile(); }}
                    disabled={messageActionDisabled}
                    className='w-16 h-16 rounded-full bg-[#FDF8F3] dark:bg-[#121212] border border-[#6B1428]/35 dark:border-[#E8D5A3]/50 shadow-md inline-flex items-center justify-center text-[#6B1428] dark:text-[#E8D5A3] disabled:opacity-40 active:scale-90 transition-transform'
                    aria-label={chatUnlocked || recipientAllowsFirstMessage ? t('profileView.sendMessage') : t('profileView.chatLocked')}
                  >
                    <MessageCircle className='w-8 h-8' />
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
                    aria-label={t('profileView.denyInterest')}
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
                  aria-label={interestSent ? (interestAccepted ? t('profileView.matchedAria') : t('profileView.interestSentAria')) : t('profileView.sendInterestAria')}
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
                </div>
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

      {!isOwnProfile && user?.role !== 'CREATOR' ? (
        <FirstMessageDrawer
          open={firstMessageOpen}
          onClose={() => {
            if (!firstMessageSending) setFirstMessageOpen(false);
          }}
          recipientFirstName={
            cleanText(profile?.candidateFirstName)
            || cleanText(String(profile?.candidateFullName || '').split(/\s+/)[0])
            || derived?.fullName?.split(/\s+/)?.[0]
          }
          recipientPhotoUrl={canShowPhotos ? (derived.photos?.[0] || null) : null}
          recipientProfileId={profile?.id || null}
          onSend={handleSendFirstMessage}
          sending={firstMessageSending}
        />
      ) : null}

      {isCompact && !isOwnProfile ? (
        <ProfilePwaActionSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          title={t('profileView.moreOptions')}
          cancelLabel={t('profileView.cancel')}
          actions={[
            {
              id: 'share',
              label: t('profileView.shareProfile'),
              description: t('profileView.shareDescription'),
              icon: <Share2 className="w-4 h-4" />,
              tone: 'default',
              disabled: blocked,
              onPress: handleShareProfile,
            },
            {
              id: 'hide',
              label: hidden ? t('profileView.unhide') : t('profileView.hideProfileAction'),
              description: hidden ? t('profileView.unhideDescription') : t('profileView.hideDescription'),
              icon: <Eye className="w-4 h-4" />,
              tone: hidden ? 'default' : 'danger',
              disabled: interactionLoading || blocked,
              onPress: hidden ? handleUnhideProfile : handleHideProfile,
            },
            {
              id: 'block',
              label: blocked ? t('profileView.unblockProfile') : t('profileView.blockProfile'),
              description: blocked ? t('profileView.unblockDescription') : t('profileView.blockDescription'),
              icon: <UserX className="w-4 h-4" />,
              tone: blocked ? 'default' : 'danger',
              disabled: blockLoading,
              onPress: requestBlockToggle,
            },
            {
              id: 'report',
              label: t('profileView.reportProfile'),
              description: t('profileView.reportDescription'),
              icon: <Flag className="w-4 h-4" />,
              tone: 'danger',
              disabled: blocked,
              onPress: () => setReportOpen(true),
            },
          ]}
        />
      ) : null}

      <ProfileBottomSheet
        open={compatibilityHubOpen}
        onClose={() => setCompatibilityHubOpen(false)}
        title={t('profileView.kundali')}
        labelledBy="profile-compatibility-hub-title"
        maxWidthClass="sm:max-w-lg"
      >
        <ProfileCompatibilityHub
          isOwnProfile={isOwnProfile}
          profile={profile}
          kundali={kundali}
          kundaliLoading={kundaliLoading}
          kundaliError={kundaliError}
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
        open={blockConfirmOpen}
        onClose={() => setBlockConfirmOpen(false)}
        title={blocked ? t('profileView.unblockConfirmTitle') : t('profileView.blockConfirmTitle')}
        labelledBy='profile-block-sheet-title'
      >
        <p className='text-sm text-muted-foreground mb-5 leading-relaxed'>
          {blocked
            ? t('profileView.unblockConfirmBody')
            : t('profileView.blockConfirmBody')}
        </p>
        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() => setBlockConfirmOpen(false)}
            className='flex-1 min-h-[48px] border border-[#E8DDD4] dark:border-border rounded-xl text-sm font-medium text-muted-foreground'
          >
            {t('profileView.cancel')}
          </button>
          <button
            type='button'
            onClick={handleConfirmBlockToggle}
            disabled={blockLoading}
            className='flex-1 min-h-[48px] bg-[#EF4444] text-white rounded-xl text-sm font-medium disabled:opacity-60'
          >
            {blockLoading ? t('profileView.updating') : blocked ? t('profileView.unblock') : t('profileView.block')}
          </button>
        </div>
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={verificationSheetOpen}
        onClose={() => setVerificationSheetOpen(false)}
        title={derived?.verified ? t('profileView.verificationDetailsTitle') : t('profileView.verificationTitle')}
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
                {derived?.verified ? t('profileView.verified') : t('profileView.pending')}
              </p>
              <h4 className='mt-2 text-lg font-semibold text-foreground'>
                {derived?.verified ? t('profileView.fullyVerified') : t('profileView.completeVerificationChecks')}
              </h4>
              {!derived?.verified ? (
                <p className='mt-1.5 text-sm text-muted-foreground leading-relaxed'>
                  {t('profileView.verificationRequirements')}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className='mt-4 grid grid-cols-1 gap-3'>
          <div className='rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-4'>
            <p className='text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-3'>{t('profileView.verificationChecklist')}</p>
            <div className='space-y-3'>
              {[
                {
                  label: t('profileView.checkProfileCompleted'),
                  ok: Number(derived?.profileCompletionScore) >= 100,
                  detail: t('profileView.profilePercentCompleted', {
                    percent: Math.round(Number(derived?.profileCompletionScore) || 0),
                  }),
                },
                {
                  label: t('profileView.checkPhoneVerified'),
                  ok: Boolean(derived?.phoneVerified),
                  detail: derived?.phoneVerified ? t('profileView.confirmed') : t('profileView.stillPending'),
                },
                {
                  label: t('profileView.checkEmailVerified'),
                  ok: Boolean(derived?.emailVerified),
                  detail: derived?.emailVerified ? t('profileView.confirmed') : t('profileView.stillPending'),
                },
                // Selfie / Trusted Member row — when selfie verification feature is on
                ...(derived?.aadhaarRequired
                  ? [{
                    label: t('profileView.checkAadhaarApproved'),
                    ok: Boolean(derived?.aadhaarApproved),
                    detail:
                      derived?.verificationStatus === 'PENDING_REVIEW'
                        ? t('profileView.aadhaarPendingReview')
                        : derived?.verificationStatus === 'REJECTED'
                          ? t('profileView.aadhaarRejected')
                          : derived?.verificationStatus === 'ON_HOLD'
                            ? t('profileView.aadhaarOnHold')
                            : derived?.verificationStatus === 'APPROVED'
                              ? t('profileView.aadhaarApproved')
                              : t('profileView.aadhaarUpload'),
                  }]
                  : []),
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
                    {item.ok ? t('profileView.done') : t('profileView.pending')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {!derived?.verified && (derived?.unmetVerificationChecks || []).length > 0 ? (
            <div className='rounded-2xl border border-[#F3E8D8] dark:border-border bg-[#FFFBF5] dark:bg-card p-4'>
              <p className='text-sm font-semibold text-foreground mb-2'>
                {derived?.verificationHintTitle || t('profileView.verificationMissingTitle')}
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
            {t('profileView.verifyProfile')}
          </button>
        ) : null}
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={t('profileView.shareProfile')}
        labelledBy='profile-share-sheet-title'
        maxWidthClass='sm:max-w-xl'
      >
        <p className='text-sm text-muted-foreground mb-4'>{t('profileView.shareIntro', { name: derived.fullName })}</p>

        <div className='grid grid-cols-2 gap-2 mb-4'>
          <button
            type='button'
            onClick={() => handleSelectShareMode('normal')}
            className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'normal' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E8DDD4] dark:border-border text-muted-foreground'}`}
          >
            {t('profileView.normalLink')}
          </button>
          <button
            type='button'
            onClick={() => handleSelectShareMode('expiring')}
            className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'expiring' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E8DDD4] dark:border-border text-muted-foreground'}`}
          >
            {t('profileView.expiringLink')}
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
            <span className='text-xs text-[#4B5563] dark:text-muted-foreground text-center'>{t('profileView.whatsapp')}</span>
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
              <span className='text-xs text-[#4B5563] dark:text-muted-foreground text-center'>{t('profileView.device')}</span>
            </button>
          )}
        </div>

        <div className='rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-2 flex items-center gap-2'>
          <input
            value={shareLoading && shareMode === 'expiring' ? t('profileView.generatingLink') : (activeShareUrl || '')}
            readOnly
            className='flex-1 bg-transparent text-sm text-foreground px-2 py-2 outline-none'
            placeholder={t('profileView.shareLinkPlaceholder')}
          />
          <button
            type='button'
            onClick={handleCopyShareLink}
            disabled={!activeShareUrl || (shareLoading && shareMode === 'expiring')}
            className='px-4 py-2 rounded-xl bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border text-sm font-medium text-foreground disabled:opacity-50'
          >
            {copied ? t('profileView.copied') : t('profileView.copy')}
          </button>
        </div>

        {shareError && <p className='text-sm text-[#EF4444] mt-3'>{shareError}</p>}

        <p className='mt-4 text-xs leading-relaxed text-muted-foreground bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border rounded-xl p-3'>
          {shareMode === 'expiring'
            ? t('profileView.shareExpiringHint')
            : t('profileView.shareNormalHint')}
        </p>
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={t('profileView.reportProfile')}
        labelledBy='profile-report-sheet-title'
      >
        <p className='text-sm text-muted-foreground mb-3'>{t('profileView.reportIntro')}</p>
        <div className='mb-3'>
          <label className='text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1 block'>{t('profileView.yourEmail')}</label>
          <input
            type='email'
            value={reporterEmail}
            onChange={(e) => setReporterEmail(e.target.value)}
            placeholder={t('profileView.emailPlaceholder')}
            className='w-full h-11 rounded-xl bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border px-3 text-sm text-foreground focus:outline-none focus:border-[#6B1428]'
          />
        </div>
        <p className='text-sm text-muted-foreground mb-2'>{t('profileView.quickReason')}</p>
        <div className='flex flex-col gap-2 mb-5'>
          {reportReasonOptions.map(({ key, label }) => (
            <button
              key={key}
              type='button'
              onClick={() => {
                setSelectedReason(key);
                if (!customReason.trim()) {
                  setCustomReason(key);
                }
              }}
              className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors min-h-[44px] ${selectedReason === key ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]' : 'border-[#E8DDD4] dark:border-border text-foreground'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className='mb-5'>
          <label className='text-xs font-semibold text-[#374151] dark:text-muted-foreground mb-1 block'>{t('profileView.reasonDetails')}</label>
          <textarea
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            rows={4}
            placeholder={t('profileView.reasonPlaceholder')}
            className='w-full rounded-xl bg-[#FDF8F3] dark:bg-muted border border-[#E8DDD4] dark:border-border px-3 py-2 text-sm text-foreground focus:outline-none focus:border-[#6B1428]'
          />
        </div>
        <button
          type='button'
          onClick={handleReport}
          disabled={!customReason.trim() || !reporterEmail.trim() || reportLoading}
          className='w-full min-h-[48px] py-3 rounded-xl bg-[#EF4444] text-white font-medium text-sm disabled:opacity-40'
        >
          {reportLoading ? t('profileView.submitting') : t('profileView.submitReport')}
        </button>
      </ProfileBottomSheet>

      <ProfileBottomSheet
        open={hideConfirmOpen}
        onClose={() => setHideConfirmOpen(false)}
        title={t('profileView.hideConfirmTitle')}
        labelledBy='profile-hide-sheet-title'
      >
        <ul className='mb-5 space-y-2 text-sm text-[#4B5563] dark:text-muted-foreground list-disc pl-5'>
          <li>{t('profileView.hideConfirmItem1')}</li>
          <li>{t('profileView.hideConfirmItem2')}</li>
          <li>{t('profileView.hideConfirmItem3')}</li>
        </ul>
        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() => setHideConfirmOpen(false)}
            className='flex-1 min-h-[48px] border border-[#E8DDD4] dark:border-border rounded-xl text-sm font-medium text-muted-foreground'
          >
            {t('profileView.cancel')}
          </button>
          <button
            type='button'
            onClick={handleConfirmHideProfile}
            disabled={interactionLoading}
            className='flex-1 min-h-[48px] rounded-xl bg-[#EF4444] text-white font-medium text-sm disabled:opacity-50'
          >
            {interactionLoading ? t('profileView.hiding') : t('profileView.hideProfile')}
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
              <h3 className='text-foreground font-semibold text-base mb-1'>{t('profileView.logoutTitle')}</h3>
              <p className='text-sm text-muted-foreground mb-5 leading-relaxed'>
                {t('profileView.logoutBody')}
              </p>
              <div className='flex gap-3'>
                <button onClick={() => setShowLogout(false)} className='flex-1 py-2.5 border border-[#E8DDD4] dark:border-border rounded-xl text-sm font-medium text-muted-foreground hover:bg-[#FDF8F3] dark:hover:bg-muted transition-colors'>
                  {t('profileView.stay')}
                </button>
                <button onClick={() => navigate('/')} className='flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors'>
                  {t('profileView.logOutConfirm')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
