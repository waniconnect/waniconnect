import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  Heart, MapPin, Briefcase, GraduationCap,
  LogOut, Settings, Sparkles, Share2, Flag, MoreHorizontal, BookmarkPlus,
  X, UserX, ChevronLeft, ChevronDown, Eye, Handshake,
  User, Check, BadgeCheck, MessageCircle, ShieldCheck,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { getProfile } from '../../services/profileService';
import { getProfileInteractionStatus, setProfileInteraction } from '../../services/interactionsService';
import { reportProfile } from '../../services/reportsService';
import { toggleBlock, getBlockStatus } from '../../services/blocksService';
import { getKundaliMatchForProfile } from '../../services/kundaliService';
import { getMyProfile } from '../../services/profileService';
import { createSharedProfileLink } from '../../services/shareProfileService';
import { getChatConversations } from '../../services/chatService';
import { usePresence } from '../../context/PresenceContext';
import { KundaliMilanSection } from '../kundali/KundaliMilanSection';
import { BloodCompatibilitySection } from '../blood/BloodCompatibilitySection';
import { RelativeDetailsCards, SiblingDetailsCards } from '../components/FamilyDetailsDisplay';
import { computeRhPregnancyAdvisory } from '../blood/bloodCompatibility';
import { computeCompatibility, compatibilityBandLabel } from './compatibility';
import { computePreferenceFit } from './preferenceFit';
import { ProfilePreferenceFitCard } from './ProfilePreferenceFitCard';
import { getRecommendedMatches } from '../../services/searchService';
import { formatFullLocation, formatPersonName, formatMoney } from '../../config/constants';
import {
  INTEREST_ARM_MS,
  applyInteractionStatus,
  canRenderPresenceBadge as canRenderPresenceBadgeForViewer,
  canShowProfilePhotos,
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
import { ProfilePwaActionSheet } from './ProfilePwaActionSheet';
import { ProfilePhotoLightbox } from './ProfilePhotoLightbox';
import { ProfileCompactIdentityHeader } from './ProfileCompactIdentityHeader';
import { ProfileCompactDossierIntro } from './ProfileCompactDossierIntro';
import { ProfileStoryPromptStack } from './ProfileStoryPrompts';
import { ProfileGlanceStrip } from './ProfileGlanceStrip';
import { ProfileCareerTimeline } from './ProfileCareerTimeline';
import { ProfileInsightCardRow } from './ProfileInsightCards';
import { ProfileNextMatchBar } from './ProfileNextMatchBar';
import {
  buildProfileNavState,
  resolveEffectiveMatchQueue,
} from './profileMatchQueue';
import {
  TRUST_COMPATIBILITY_PLAIN,
  TRUST_FAMILY_CONTACT_PLAIN,
  TRUST_INCOME_PLAIN,
  TRUST_INSIGHTS_INTRO,
  TRUST_KUNDALI_DETAILS_PLAIN,
  TRUST_KUNDALI_MILAN_PLAIN,
  TRUST_PRESENCE_PLAIN,
  TRUST_RH_PLAIN,
  incomeRowCaption,
} from './profileTrustCopy';
import {
  PROFILE_SECTION_META,
  buildDefaultOpenSections,
  buildCompactPwaOpenSections,
  expandAllSections,
  displayOrPending,
  normalizeSectionHash,
  sectionDomId,
} from './profileViewLayout';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { useIsCompact } from '../components/ui/use-mobile';
import {
  buildProfilePath,
  encodeProfileIdToken,
  extractProfileIdFromSlugParam,
  slugifyProfileName,
} from './profileNavPath';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;
const THEME_COLOR_LIGHT = '#721C2E';
const THEME_COLOR_DARK = '#141726';
const THEME_COLOR_DEFAULT = '#721C2E';

const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textValue = 'text-[#111827] dark:text-[#e8e9f3]';
const textBody = 'text-[#374151] dark:text-[#b8bcd0]';
const textMuted = 'text-[#4B5563] dark:text-[#9CA3AF]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#F8F9FB] dark:bg-[#252a3f]';
const softWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';
const brandChip = 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';

const HEALTH_BADGE_STYLES = {
  good: { bg: 'bg-[#DCFCE7] dark:bg-[#163227]', text: 'text-[#166534] dark:text-[#86EFAC]', label: 'No Rh concern' },
  attention: { bg: 'bg-[#FEF9C3] dark:bg-[#3f2e15]', text: 'text-[#92400E] dark:text-[#FCD34D]', label: 'Worth reviewing' },
  unknown: { bg: 'bg-[#F3F4F6] dark:bg-[#2d3148]', text: 'text-[#6B7280] dark:text-[#9CA3AF]', label: 'Needs blood data' },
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
      : 'bg-[#F3F4F6] text-[#6B7280] dark:bg-[#2d3148] dark:text-[#9CA3AF]';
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
            <div className='px-5 pb-5 sm:px-6 sm:pb-6 pt-1 border-t border-[#F3F4F6] dark:border-[#2d3148]'>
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
    (Array.isArray(profile.hobbies) && profile.hobbies.length > 0) ||
    (Array.isArray(profile.languagesKnown) && profile.languagesKnown.length > 0),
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
  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const jumpToSection = (sectionId) => {
    if (!sectionId) return;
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
  const [hidden, setHidden] = useState(false);
  const [denied, setDenied] = useState(false);
  const [interestDenied, setInterestDenied] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);
  const [likeBurst, setLikeBurst] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [kundali, setKundali] = useState(null);
  const [kundaliLoading, setKundaliLoading] = useState(false);
  const [kundaliError, setKundaliError] = useState('');
  const [myProfile, setMyProfile] = useState(null);
  const [snapshotOnline, setSnapshotOnline] = useState(null);
  const [conversationPresenceUserId, setConversationPresenceUserId] = useState(null);
  const [similarProfiles, setSimilarProfiles] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const selectedProfileId = location.state?.profileId || extractProfileIdFromSlugParam(slug);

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
          // non-critical; ignore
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

    const fullName = cleanText(profile.candidateFullName) || 'Unnamed User';
    const age = calcAge(profile.candidateDateOfBirth);
    const title = cleanText(profile.candidateTitle) || '';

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
      languagesKnown: arrWithOther(profile.languagesKnown, profile.languagesKnownOther),
      favMovies: arrWithOther(profile.favMovies, profile.favMoviesOther),
      favTravel: arrWithOther(profile.favTravel, profile.favTravelOther),
      siblings,
      relativesByCategory: rels,
      educationPrimary,
      occupationPrimary,
      occupationTitle,
      companyPrimary,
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
  const normalShareSlug = profile?.id ? `${slugifyName(profile?.candidateFullName || 'profile')}~${encodeProfileIdToken(profile.id)}` : '';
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
      if (nextActive) setInterestPulseKey((k) => k + 1);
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
    setInterestArm({ nextActive: Boolean(nextActive), profileId });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      commitInterestRef.current?.(Boolean(nextActive), profileId);
    }, INTEREST_ARM_MS);
  };

  useEffect(() => () => {
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
  }, []);

  const confirmArmedInterest = () => {
    if (!interestArm) return;
    commitInterestChange(interestArm.nextActive, interestArm.profileId || profile?.id);
  };

  async function handleAcceptInterest() {
    if (interactionLoading || !profile?.id || hidden || actionsDisabledByBlock) return;
    const profileId = profile.id;
    setInteractionLoading(true);
    try {
      await setProfileInteraction(profileId, 'SKIP', false);
      await setProfileInteraction(profileId, 'DENY', false);
      const result = await setProfileInteraction(profileId, 'INTEREST', true);
      if (profile?.id !== profileId) return;
      applyInteractionStatus(interactionSetters, result);
      setInterestPulseKey((k) => k + 1);
    } catch (err) {
      console.error('Failed to accept interest:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleDenyInterest() {
    if (interactionLoading || !profile?.id || hidden || actionsDisabledByBlock) return;
    const profileId = profile.id;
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
    }
  }

  async function handleLike() {
    if (interactionLoading || actionsDisabledByBlock || !profile?.id) return;
    const profileId = profile.id;
    const newVal = !liked;
    setInteractionLoading(true);
    try {
      const result = await setProfileInteraction(profileId, 'LIKE', newVal);
      if (profile?.id !== profileId) return;
      applyInteractionStatus(interactionSetters, result);
      if (result.liked == null) setLiked(newVal);
      if (newVal) {
        setLikeBurst((n) => n + 1);
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try { navigator.vibrate(12); } catch { /* ignore */ }
        }
        notifyWithUndo(t('profileView.liked'), () => {
          void (async () => {
            try {
              const undo = await setProfileInteraction(profileId, 'LIKE', false);
              if (profile?.id !== profileId) return;
              applyInteractionStatus(interactionSetters, undo);
              if (undo.liked == null) setLiked(false);
            } catch (err) {
              notifyActionError(err);
            }
          })();
        });
      } else {
        toast.success(t('profileView.unliked'), { position: 'top-center' });
      }
    } catch (err) {
      console.error('Failed to like:', err?.response?.data?.message || err.message);
      notifyActionError(err);
    } finally {
      setInteractionLoading(false);
    }
  }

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
        <ProfileViewSkeleton />
        <AppNavbar />
      </>
    );
  }

  if (error || !profile || !derived) {
    return (
      <div className='flex min-h-[100dvh] items-center justify-center bg-[#F8F9FB] dark:bg-[#141726] px-4 pb-[max(5rem,env(safe-area-inset-bottom))]'>
        <div className='text-center max-w-sm'>
          <p className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-lg mb-2'>
            {error || t('profileView.notFound')}
          </p>
          <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-5 leading-relaxed'>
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
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/home'))}
              className='min-h-[48px] px-5 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-[#6B1428] dark:text-[#E8D5A3] font-semibold text-base'
            >
              {t('profileView.goBack')}
            </button>
          </div>
        </div>
        <AppNavbar />
      </div>
    );
  }

  const quickFacts = [
    { icon: GraduationCap, text: derived.educationPrimary },
    { icon: Briefcase, text: derived.occupationPrimary || cleanText(profile.designation) },
    { icon: User, text: cleanText(profile.maritalStatus) },
  ].filter((x) => x.text);

  const compatibilityResult = computeCompatibility(myProfile, profile);
  const preferenceFit = !isOwnProfile
    ? computePreferenceFit(myProfile, profile?.partnerPreferences)
    : { met: 0, total: 0, rows: [] };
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
      state: buildProfileNavState({
        profileId: entry.id,
        matchQueue,
        matchQueueSource: matchQueueResolved.source,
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

  return (
    <div className={`flex min-h-[100dvh] max-h-[100dvh] overflow-hidden ${
      isCompact ? 'bg-[#FDF8F3] dark:bg-[#141726]' : 'bg-[#F8F9FB] dark:bg-[#141726]'
    }`}>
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
            onBack={() => (window.history.length > 1 ? navigate(-1) : navigate('/home'))}
            onEdit={() => navigate('/profile/me/edit')}
            onShare={handleShareProfile}
            onShortlist={handleShortlist}
            onMessage={chatUnlocked ? () => navigate(`/chat/${profile.id}`) : null}
            showMessage={chatUnlocked && user?.role !== 'CREATOR'}
            shortlisted={shortlisted}
            shareDisabled={blocked}
            shortlistDisabled={interactionLoading || hidden || blocked}
            goBackLabel={t('profileView.goBack')}
            editLabel={t('profileView.editProfile')}
          />
        ) : (
        <header
          className={`border-b border-[#E5E7EB] dark:border-[#2d3148] px-3 sm:px-6 min-h-[57px] box-border flex items-center justify-between shrink-0 pt-[env(safe-area-inset-top)] bg-white dark:bg-[#1c1f2e]`}
        >
          <div className='min-w-0 flex items-center gap-1.5 sm:gap-2'>
            <button
              type='button'
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/home'))}
              className='lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-full text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-white/70 dark:hover:bg-[#252a3f] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
              aria-label={t('profileView.goBack')}
            >
              <ChevronLeft className='w-6 h-6' />
            </button>
            <h1 className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold truncate text-base sm:text-lg'>
              {`${derived.title} ${derived.fullName} Profile`}
            </h1>
          </div>

          <div className='flex items-center gap-2 sm:gap-3'>
            <button
              type='button'
              onClick={handleShareProfile}
              disabled={blocked}
              aria-label={t('profileView.shareProfile')}
              className='min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
            >
              <Share2 className='w-5 h-5' />
            </button>
            {isOwnProfile && (
              <button
                type='button'
                onClick={() => navigate('/profile/me/edit')}
                className='flex items-center gap-2 text-sm font-semibold text-white min-h-[40px] px-3 sm:px-4 py-2 rounded-full hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                {t('profileView.editProfile')}
              </button>
            )}
            <NavbarUtils />
            <div className='hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] dark:border-[#2d3148] relative' ref={profileMenuRef}>
              <button onClick={() => setProfileMenuOpen((v) => !v)} className='flex items-center gap-2.5 hover:opacity-80 transition-opacity'>
                <HeaderUserAvatar initials={displayInitials} />
                <div className='text-left leading-tight'>
                  <p className='text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>{displayName}</p>
                  <p className='text-xs text-[#7A5C20] dark:text-[#8b8fa8]'>{formatUserRoleLabel(user?.role)}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className='absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40'
                  >
                    <div className='px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2d3148]'>
                      <p className='text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>{displayName}</p>
                      <p className='text-xs text-[#6B7280] dark:text-[#9CA3AF]'>{user?.email || ''}</p>
                    </div>
                    <div className='py-1'>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors'
                      >
                        <User className='w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]' />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors'
                      >
                        <Settings className='w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF]' />
                        Settings
                      </button>
                    </div>
                    <div className='border-t border-[#E5E7EB] dark:border-[#2d3148] py-1'>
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
              ? 'px-0 pt-0 pb-[max(12.5rem,calc(10.5rem+env(safe-area-inset-bottom)))] [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'
              : 'p-3 sm:p-6 pb-[max(11rem,calc(9.5rem+env(safe-area-inset-bottom)))]'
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
                onBack={isCompact ? () => (window.history.length > 1 ? navigate(-1) : navigate('/home')) : null}
                onPhotoOpen={isCompact && canShowPhotos && derived.photos?.length ? () => setPhotoGalleryOpen(true) : null}
                onShare={isCompact && !isOwnProfile && !stickyHeaderVisible ? handleShareProfile : null}
                onShortlist={isCompact && !isOwnProfile && !stickyHeaderVisible ? handleShortlist : null}
                shortlisted={shortlisted}
                shareDisabled={blocked}
                shortlistDisabled={interactionLoading || hidden || blocked}
                isOwnProfile={isOwnProfile}
                onEdit={isCompact ? () => navigate('/profile/me/edit') : null}
                goBackLabel={t('profileView.goBack')}
                editLabel={t('profileView.editProfile')}
              />
              {isCompact ? (
                <div ref={heroSentinelRef} className="absolute bottom-8 left-0 right-0 h-px pointer-events-none" aria-hidden="true" />
              ) : null}
              </div>

              {/* Tal sheet: identity + glance overlap photo; dossier continues below */}
              <div
                data-profile-story-shell="sheet"
                className={isCompact
                  ? 'relative z-[1] -mt-10 mx-0 rounded-t-[28px] bg-white dark:bg-[#1c1f2e] border-t border-x border-[#E8DDD4] dark:border-[#2d3148] shadow-[0_-12px_40px_rgba(0,0,0,0.12)] px-5 pt-6 pb-4 flex flex-col gap-4'
                  : 'contents'}
              >

              {isCompact ? (
                <ProfileCompactIdentityHeader
                  fullName={derived.fullName}
                  age={derived.age}
                  occupationTitle={derived.occupationTitle || cleanText(profile.designation)}
                  companyName={derived.companyPrimary}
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
                onJumpIncome={isCompact ? () => jumpToSection('career') : undefined}
                height={displayOrPending(cleanText(profile.height))}
                diet={displayOrPending(cleanText(profile.diet))}
                complexion={displayOrPending(cleanText(profile.complexion))}
                bloodGroup={displayOrPending(cleanText(profile.bloodGroup))}
                onJumpAge={() => jumpToSection('kundali')}
                onJumpLifestyle={() => jumpToSection('lifestyle')}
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

              {/* Bond chips — second scroll beat (not first viewport) */}
              {isCompact && (derived.hobbies?.length > 0 || quickFacts.length > 0) && (
                <div className='bg-white dark:bg-[#1c1f2e] rounded-[28px] p-4 border border-[#E8DDD4] dark:border-[#2d3148] shadow-[0px_2px_12px_rgba(0,0,0,0.04)]'>
                  <p className='text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-2'>
                    Things you can bond over
                  </p>
                  <ProfileChipRow>
                    {quickFacts.slice(0, 3).map((fact, i) => (
                      <ProfileChip key={`qf-${i}`} variant='soft' icon={fact.icon}>
                        {fact.text}
                      </ProfileChip>
                    ))}
                    {(derived.hobbies || []).slice(0, 6).map((interest, i) => (
                      <ProfileChip key={`hob-${i}`} variant='brand'>
                        {interest}
                      </ProfileChip>
                    ))}
                  </ProfileChipRow>
                </div>
              )}

              {isCompact && (
                <ProfileStoryPromptStack
                  aboutText={cleanText(profile.about)}
                  emptyBio={t('profileView.emptyBio')}
                  lookingForItems={lookingForItems}
                  onJumpToAbout={() => jumpToSection('about')}
                  onJumpToPreferences={() => jumpToSection('preferences')}
                />
              )}

              {isCompact && Array.isArray(profile.employments) && profile.employments.length > 0 && (
                <ProfileCareerTimeline
                  employments={profile.employments}
                  formatLocation={(emp) => formatFullLocation({
                    city: emp.workCity, cityOther: emp.workCityOther,
                    state: emp.workState, stateOther: emp.workStateOther,
                    country: emp.workCountry, countryOther: emp.workCountryOther,
                  }) || ''}
                  formatIncome={(emp) => {
                    const money = formatMoney(emp.annualIncome, emp.annualIncomeCurrency);
                    return money || null;
                  }}
                  incomeCaption={incomeRowCaption()}
                  onJumpToCareer={() => jumpToSection('career')}
                />
              )}

              <div className={`rounded-2xl border border-[#E8D5A350] dark:border-[#2d3148] bg-[#FDF8F3]/60 dark:bg-[#1c1f2e]/40 p-3 sm:p-4 flex flex-col gap-3 sm:gap-4 ${isCompact ? 'border-[#E8DDD4]' : ''}`}>
                <div>
                  <p className='text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1'>{t('profileView.insightsTitle')}</p>
                  <ProfileTrustCallout variant='cultural' className='mt-1'>
                    {TRUST_INSIGHTS_INTRO}
                  </ProfileTrustCallout>
                </div>

              {isCompact && (
                <ProfileInsightCardRow
                  showCompatibility={!isOwnProfile}
                  compatibilityValue={compatibility != null ? `${compatibility}%` : '—'}
                  compatibilityHint={
                    compatibility != null
                      ? `${compatibilityBandLabel(compatibility)} · shared answers`
                      : 'Tap for full match breakdown'
                  }
                  milanValue={
                    kundali?.total
                      ? `${kundali.total.obtained}/${kundali.total.maximum}`
                      : '—'
                  }
                  milanHint={kundali?.total ? 'Ashtakoot guna score' : 'Tap for Kundali Milan'}
                  healthValue={healthBadge.label}
                  healthHint="Tap for Rh blood advisory"
                  onOpen={jumpToSection}
                />
              )}

              {!isOwnProfile && preferenceFit.total > 0 ? (
                <div id={sectionDomId('preference-fit')} className={isCompact ? '' : 'mb-4'}>
                  <ProfilePreferenceFitCard
                    fit={preferenceFit}
                    compact={isCompact}
                    theirLabel={profile?.candidateGender === 'Male' ? 'his' : 'her'}
                  />
                </div>
              ) : null}

              {!isOwnProfile && (
              <CollapsibleSection
                id='compatibility'
                title={PROFILE_SECTION_META.compatibility.title}
                subtitle={PROFILE_SECTION_META.compatibility.hint}
                group={PROFILE_SECTION_META.compatibility.group}
                open={Boolean(openSections.compatibility)}
                onToggle={toggleSection}
                trailing={(
                  <div className='flex items-center gap-1.5 bg-[#6B142812] dark:bg-[#E8D5A325] px-3 py-1.5 rounded-full'>
                    <Sparkles className='w-3.5 h-3.5 text-[#6B1428] dark:text-[#E8D5A3]' />
                    <span className='text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]'>
                      {compatibility != null ? `${compatibility}%` : '—'}
                    </span>
                  </div>
                )}
              >
                <ProfileTrustCallout variant='info' className='mb-4'>
                  {TRUST_COMPATIBILITY_PLAIN}
                </ProfileTrustCallout>
                {!myProfile ? (
                  <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8]'>
                    Complete your own profile to see how well you match with this person.
                  </p>
                ) : (
                  <div className='flex flex-col gap-4'>
                    <div className='flex items-center justify-between gap-3'>
                      <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8]'>
                        {compatibility != null
                          ? `${compatibilityBandLabel(compatibility)} · based on ${compatibilityResult.evaluatedCount} of ${compatibilityResult.totalCount} factors`
                          : 'Not enough shared details to compare yet.'}
                      </p>
                    </div>

                    <div className='flex flex-col gap-3.5'>
                      {compatibilityResult.dimensions.map((item) => {
                        const known = item.score != null;
                        const barColor = item.status === 'strong'
                          ? '#22C55E'
                          : item.status === 'moderate'
                            ? '#F59E0B'
                            : item.status === 'low'
                              ? '#EF4444'
                              : '#D1D5DB';
                        return (
                          <div key={item.key}>
                            <div className='flex justify-between mb-1.5 gap-3'>
                              <span className='text-sm text-[#7A5C20] dark:text-[#8b8fa8]'>{item.label}</span>
                              <span className='text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>
                                {known ? `${item.score}%` : 'N/A'}
                              </span>
                            </div>
                            <div className='h-2 bg-[#F3F4F6] dark:bg-[#2d3148] rounded-full overflow-hidden'>
                              <div
                                className='h-full rounded-full'
                                style={{ width: `${known ? item.score : 0}%`, background: barColor }}
                              />
                            </div>
                            {item.detail && (
                              <p className='text-xs text-[#9CA3AF] mt-1 leading-relaxed'>{item.detail}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <p className='text-[10px] text-[#9CA3AF] leading-relaxed'>
                      Indicative only, based on details both of you filled in. Factors left blank on
                      either profile are marked N/A and excluded from the score. This is not a
                      guarantee of marriage compatibility.
                    </p>
                  </div>
                )}
              </CollapsibleSection>
              )}

              <CollapsibleSection
                id='kundaliMilan'
                title={PROFILE_SECTION_META.kundaliMilan.title}
                subtitle={PROFILE_SECTION_META.kundaliMilan.hint}
                group={PROFILE_SECTION_META.kundaliMilan.group}
                open={Boolean(openSections.kundaliMilan)}
                onToggle={toggleSection}
                trailing={
                  kundali?.total ? (
                    <span className='text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-3 py-1.5 rounded-full'>
                      {kundali.total.obtained}/{kundali.total.maximum}
                    </span>
                  ) : null
                }
              >
                <ProfileTrustCallout variant='cultural' className='mb-4'>
                  {TRUST_KUNDALI_MILAN_PLAIN}
                </ProfileTrustCallout>
                <KundaliMilanSection
                  kundali={kundali}
                  loading={kundaliLoading}
                  error={kundaliError}
                  embedded
                />
              </CollapsibleSection>

              <CollapsibleSection
                id='health'
                title={PROFILE_SECTION_META.health.title}
                subtitle={PROFILE_SECTION_META.health.hint}
                group={PROFILE_SECTION_META.health.group}
                open={Boolean(openSections.health)}
                onToggle={toggleSection}
                trailing={(
                  <span className={`text-sm font-semibold px-3 py-1.5 rounded-full ${healthBadge.bg} ${healthBadge.text}`}>
                    {healthBadge.label}
                  </span>
                )}
              >
                <ProfileTrustCallout variant='medical' className='mb-4'>
                  {TRUST_RH_PLAIN}
                </ProfileTrustCallout>
                <BloodCompatibilitySection
                  myBloodGroup={myProfile?.bloodGroup}
                  myGender={myProfile?.candidateGender}
                  theirBloodGroup={profile?.bloodGroup}
                  theirGender={profile?.candidateGender}
                  embedded
                />
              </CollapsibleSection>
              </div>

              <div className='hidden lg:flex bg-white dark:bg-[#1c1f2e] rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] flex-col gap-3'>
                {hidden ? (
                  <div className='flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#252a3f] px-3 py-2.5'>
                    <span className='inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] dark:text-[#9CA3AF]'>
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
                      className={`min-w-[4.5rem] px-2 flex-shrink-0 flex flex-col items-center justify-center gap-0.5 ${innerWell} ${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] border-r ${shellBorder} transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6B1428] ${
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
                ) : interestReceived && !interestSent && !denied ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      onClick={handleAcceptInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Accept Interest'}
                    </button>
                    <button
                      onClick={handleDenyInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base text-[#6B7280] dark:text-[#9CA3AF] bg-[#F3F4F6] dark:bg-[#2d3148] hover:bg-[#E5E7EB] dark:hover:bg-[#3d4460] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Deny'}
                    </button>
                  </div>
                ) : interestDenied ? (
                  <button
                    disabled
                    className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] disabled:opacity-90 disabled:cursor-default'
                  >
                    <X className='w-4 h-4' />
                    {`Interest Denied by ${derived.fullName}`}
                  </button>
                ) : denied && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      disabled
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#F3F4F6] dark:bg-[#2d3148] text-[#6B7280] dark:text-[#9CA3AF] border border-[#E5E7EB] dark:border-[#2d3148] disabled:opacity-90 disabled:cursor-default'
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
                    onClick={() => navigate(`/chat/${profile.id}`)}
                    disabled={blocked || hidden || (!isOwnProfile && !(interestSent && interestReceived))}
                    className='w-full min-h-[48px] py-3 rounded-xl font-semibold text-base flex items-center justify-center gap-2 border border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] hover:bg-[#6B142812] dark:hover:bg-[#E8D5A325] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    <MessageCircle className='w-4 h-4' />
                    {blocked ? 'Blocked' : hidden || (!isOwnProfile && !(interestSent && interestReceived)) ? 'Chat Locked' : 'Send Message'}
                  </button>
                )}
                <div className='grid grid-cols-3 gap-2'>
                  <button
                    type='button'
                    onClick={handleLike}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] ${liked ? 'border-[#E84393] bg-[#E8439315] text-[#E84393]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#E84393] hover:bg-[#E8439310]'}`}
                  >
                    <motion.span
                      key={`like-desk-${likeBurst}`}
                      initial={reducedMotion || !liked ? false : { scale: 0.7 }}
                      animate={{ scale: 1 }}
                      transition={reducedMotion ? { duration: 0.01 } : { type: 'spring', stiffness: 420, damping: 14 }}
                      className='inline-flex'
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    </motion.span>
                    {liked ? t('profileView.likedLabel') : t('profileView.likeLabel')}
                  </button>
                  <button
                    onClick={handleShortlist}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${shortlisted ? 'border-[#F59E0B] bg-[#F59E0B15] text-[#F59E0B]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#F59E0B] hover:bg-[#F59E0B10]'}`}
                  >
                    <BookmarkPlus className='w-4 h-4' />
                    {shortlisted ? 'Shortlisted' : 'Shortlist'}
                  </button>
                  <button
                    onClick={hidden ? handleUnhideProfile : handleHideProfile}
                    disabled={interactionLoading || isOwnProfile || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${hidden ? 'border-[#6B7280] bg-[#6B728015] text-[#374151] dark:text-[#9CA3AF]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#DC2626] hover:bg-[#FEF2F2]'}`}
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

              <div className={`${isCompact ? 'hidden' : ''} bg-white dark:bg-[#1c1f2e] rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]`}>
                <div className='flex justify-end gap-2'>
                  <div className='relative' ref={moreRef}>
                    <button
                      type='button'
                      onClick={() => setMoreOpen((v) => !v)}
                      aria-haspopup='menu'
                      aria-expanded={moreOpen}
                      className='min-h-[44px] py-2.5 px-3.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors border border-[#E5E7EB] dark:border-[#2d3148] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]'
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
                          className='absolute bottom-full right-0 mb-2 w-52 bg-white dark:bg-[#1c1f2e] rounded-xl shadow-[0px_8px_32px_rgba(0,0,0,0.12)] border border-[#E5E7EB] dark:border-[#2d3148] overflow-hidden z-20'
                        >
                          <button type='button' role='menuitem' onClick={requestBlockToggle} disabled={blockLoading} className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm transition-colors disabled:opacity-60 ${blocked ? 'text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#374151] dark:text-[#e8e9f3] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]'}`}>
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
              {isCompact ? (
                <ProfileCompactDossierIntro
                  onExpandAll={() => setOpenSections(expandAllSections())}
                  onJump={jumpToSection}
                  expandLabel={t('profileView.expandAll', { defaultValue: 'Expand all' })}
                />
              ) : null}
              <div className={`bg-white dark:bg-[#1c1f2e] rounded-3xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] border border-[#E5E7EB] dark:border-[#2d3148] ${isCompact ? 'hidden' : ''}`}>
                <div className='flex items-start justify-between mb-4'>
                  <div>
                    <p className={`text-xs font-semibold uppercase tracking-wide text-[#9CA3AF] mb-1 ${isCompact ? 'hidden' : ''}`}>{t('profileView.profileDetails')}</p>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h2 className={`text-[#4A0D1C] dark:text-[#e8e9f3] text-xl sm:text-2xl font-semibold ${isCompact ? 'sr-only' : ''}`}>{derived.title} {derived.fullName}</h2>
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
                            resolvedOnlineStatus ? 'bg-[#22C55E15] dark:bg-[#163227]' : 'bg-[#F3F4F6] dark:bg-[#2d3148]'
                          }`}
                          title={TRUST_PRESENCE_PLAIN}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${resolvedOnlineStatus ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'} ${
                              resolvedOnlineStatus && !reducedMotion ? 'animate-pulse' : ''
                            }`}
                          />
                          <span className={`text-sm font-medium ${resolvedOnlineStatus ? 'text-[#22C55E]' : 'text-[#6B7280] dark:text-[#9CA3AF]'}`}>
                            {presenceLabel}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className='flex items-center gap-2 mt-2 flex-wrap text-sm sm:text-base text-[#7A5C20] dark:text-[#8b8fa8]'>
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
                    <p className='text-[#4A0D1C]/80 dark:text-[#e8e9f3]/90 leading-relaxed text-base'>
                      {cleanText(profile.about) || t('profileView.emptyBio')}
                    </p>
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

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <SectionHeading>Languages Known</SectionHeading>
                      <ProfileChipRow>
                        {derived.languagesKnown.length > 0 ? derived.languagesKnown.map((lang, i) => (
                          <ProfileChip key={`${lang}-${i}`} variant='muted'>
                            {lang}
                          </ProfileChip>
                        )) : <span className={`text-sm ${textMuted}`}>{t('profileView.emptyValue')}</span>}
                      </ProfileChipRow>
                    </div>
                    <div>
                      <SectionHeading>Family Type</SectionHeading>
                      <p className={`text-base font-medium ${textValue}`}>
                        {cleanText(profile.familyType) || t('profileView.emptyValue')}
                      </p>
                    </div>
                  </div>
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                id='career'
                title={PROFILE_SECTION_META.career.title}
                subtitle={PROFILE_SECTION_META.career.hint}
                group={PROFILE_SECTION_META.career.group}
                open={Boolean(openSections.career)}
                onToggle={toggleSection}
              >
                <ProfileTrustCallout variant='info' className='mb-4'>
                  {TRUST_INCOME_PLAIN}
                </ProfileTrustCallout>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-5'>
                  <InfoRow label='Employment Status' value={cleanText(profile.employmentStatus)} />
                  <InfoRow label='Employer Type' value={cleanText(profile.employerType)} />
                  <div>
                    <InfoRow label='Annual Income' value={formatMoney(profile.annualIncome, profile.annualIncomeCurrency)} />
                    {formatMoney(profile.annualIncome, profile.annualIncomeCurrency) ? (
                      <p className='text-[11px] text-[#9CA3AF] mt-1'>{incomeRowCaption()}</p>
                    ) : null}
                  </div>
                  <InfoRow label='Work Location' value={formatFullLocation({
                    city: profile.workCity, cityOther: profile.workCityOther,
                    state: profile.workState, stateOther: profile.workStateOther,
                    country: profile.workCountry, countryOther: profile.workCountryOther,
                  })} />
                  <InfoRow label='Work Type' value={cleanText(profile.workType)} />
                  <InfoRow label='Weekly Off' value={Array.isArray(profile.leaveDaysCustom) && profile.leaveDaysCustom.length > 0 ? profile.leaveDaysCustom.join(', ') : cleanText(profile.leaveDays)} />
                </div>

                {Array.isArray(profile.employments) && profile.employments.length > 0 && (
                  <div className='mb-5'>
                    <SectionHeading>Employment History</SectionHeading>
                    <div className='flex flex-col gap-3'>
                      {profile.employments.map((emp, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <div className='flex items-start justify-between gap-2 mb-1.5'>
                            <div>
                              <p className='text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>
                                {cleanText(emp.designation) || 'Employee'}
                              </p>
                              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF]'>
                                {[cleanText(emp.companyName), formatFullLocation({
                                  city: emp.workCity, cityOther: emp.workCityOther,
                                  state: emp.workState, stateOther: emp.workStateOther,
                                  country: emp.workCountry, countryOther: emp.workCountryOther,
                                })].filter(Boolean).join(', ') || 'Company not specified'}
                              </p>
                              {cleanText(emp.employerType) && <p className='text-sm text-[#9CA3AF]'>{emp.employerType}</p>}
                            </div>
                            {cleanText(emp.annualIncome) && (
                              <span className='flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full' title={incomeRowCaption()}>
                                {formatMoney(emp.annualIncome, emp.annualIncomeCurrency)}
                              </span>
                            )}
                          </div>
                          {emp.isCurrent && <p className='text-sm text-[#10B981] font-medium'>Current Job</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(profile.businesses) && profile.businesses.length > 0 && (
                  <div className='mb-5'>
                    <SectionHeading>Business</SectionHeading>
                    <div className='flex flex-col gap-3'>
                      {profile.businesses.map((biz, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <div className='flex items-start justify-between gap-2 mb-1.5'>
                            <div>
                              <p className='text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>
                                {cleanText(biz.businessName) || 'Business'}
                              </p>
                              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF]'>
                                {(cleanText(biz.businessType) === 'Other'
                                  ? cleanText(biz.businessTypeOther)
                                  : cleanText(biz.businessType))
                                  || cleanText(biz.businessNature)
                                  || 'Type not specified'}
                              </p>
                            </div>
                            {cleanText(biz.annualTurnover) && (
                              <span className='flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full' title={incomeRowCaption()}>
                                {formatMoney(biz.annualTurnover, biz.annualTurnoverCurrency)}
                              </span>
                            )}
                          </div>
                          {biz.isCurrent && <p className='text-sm text-[#10B981] font-medium'>Current Business</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(profile.incomeSources) && profile.incomeSources.length > 0 && (
                  <div className='mb-5'>
                    <SectionHeading>Income Sources</SectionHeading>
                    <div className='flex flex-col gap-2'>
                      {profile.incomeSources.map((src, i) => (
                        <div key={i} className='flex items-center justify-between p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <p className='text-base font-medium text-[#1A1A1A] dark:text-[#e8e9f3]'>
                            {src.source === 'Other' ? (cleanText(src.sourceOther) || 'Other') : cleanText(src.source) || 'Income Source'}
                          </p>
                          {cleanText(src.amount) && (
                            <span className='text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full' title={incomeRowCaption()}>
                              {formatMoney(src.amount, src.amountCurrency)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(profile.educations) && profile.educations.length > 0 && (
                  <div>
                    <SectionHeading>Education History</SectionHeading>
                    <div className='flex flex-col gap-3'>
                      {profile.educations.map((edu, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <div className='flex items-start justify-between gap-2 mb-1.5'>
                            <div>
                              <p className='text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>
                                {[resolveEducationOption(edu.degreeType, edu.degreeTypeOther), cleanText(edu.fieldOfStudy)].filter(Boolean).join(' - ')
                                  || resolveEducationOption(edu.level, edu.levelOther)
                                  || 'Education'}
                              </p>
                              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF]'>
                                {[cleanText(edu.collegeName), formatFullLocation({
                                  city: edu.collegeCity, cityOther: edu.collegeCityOther,
                                  state: edu.collegeState, stateOther: edu.collegeStateOther,
                                  country: edu.collegeCountry, countryOther: edu.collegeCountryOther,
                                })].filter(Boolean).join(', ') || cleanText(edu.universityName) || 'Institute not specified'}
                              </p>
                              {cleanText(edu.universityName) && <p className='text-sm text-[#9CA3AF]'>{edu.universityName}</p>}
                            </div>
                            {resolveEducationOption(edu.level, edu.levelOther) && <span className='flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full'>{resolveEducationOption(edu.level, edu.levelOther)}</span>}
                          </div>
                          {cleanText(edu.cgpa) && <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF]'>CGPA / Score: <span className='font-medium text-[#1A1A1A] dark:text-[#e8e9f3]'>{edu.cgpa}</span></p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CollapsibleSection>

              <CollapsibleSection
                id='preferences'
                title={PROFILE_SECTION_META.preferences.title}
                subtitle={PROFILE_SECTION_META.preferences.hint}
                group={PROFILE_SECTION_META.preferences.group}
                open={Boolean(openSections.preferences)}
                onToggle={toggleSection}
              >
                <SectionHeading>Looking For</SectionHeading>
                <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-4 -mt-1'>Soft expectations this person has shared</p>
                {lookingForItems.length > 0 ? (
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4'>
                    {lookingForItems.map((item) => (
                      <div key={`${item.label || 'pref'}-${item.value}`} className='flex items-start gap-3 min-w-0'>
                        <span className='mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#22C55E]'>
                          <Check className='w-4 h-4 text-white' strokeWidth={3} />
                        </span>
                        <div className='min-w-0'>
                          {item.label ? (
                            <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] leading-none mb-1'>{item.label}</p>
                          ) : null}
                          <p className='text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug break-words'>{item.value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className='text-base text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed'>
                    No soft expectations specified yet.
                  </p>
                )}
                {profile?.partnerPreferences && typeof profile.partnerPreferences === 'object' ? (
                  <div className='mt-6 pt-4 border-t border-[#E5E7EB] dark:border-[#2d3148]'>
                    <SectionHeading>Partner preferences</SectionHeading>
                    <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-3 -mt-1'>
                      {isOwnProfile ? 'Your public partner preferences' : 'Structured preferences for matching'}
                    </p>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
                      {Object.entries(profile.partnerPreferences)
                        .filter(([, v]) => (Array.isArray(v) ? v.length : v != null && v !== ''))
                        .map(([key, value]) => (
                          <div key={key} className='rounded-xl bg-[#FDF8F3] dark:bg-[#252a3f] px-3 py-2'>
                            <p className='text-xs text-[#9CA3AF] capitalize'>{key.replace(/([A-Z])/g, ' $1')}</p>
                            <p className='text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>
                              {Array.isArray(value) ? value.join(', ') : String(value)}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : null}
              </CollapsibleSection>

              <CollapsibleSection
                id='kundali'
                title={PROFILE_SECTION_META.kundali.title}
                subtitle={PROFILE_SECTION_META.kundali.hint}
                group={PROFILE_SECTION_META.kundali.group}
                open={Boolean(openSections.kundali)}
                onToggle={toggleSection}
              >
                <ProfileTrustCallout variant='cultural' className='mb-4'>
                  {TRUST_KUNDALI_DETAILS_PLAIN}
                </ProfileTrustCallout>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4'>
                  <InfoRow label='Date of Birth' value={profile.candidateDateOfBirth ? new Date(profile.candidateDateOfBirth).toLocaleDateString() : null} />
                  <InfoRow label='Birth Name' value={cleanText(profile.birthName)} />
                  <InfoRow label='Birth Place' value={cleanText(profile.birthPlace)} />
                  <InfoRow label='Birth Time' value={cleanText(profile.birthTime)} />
                  <InfoRow label='Gotra' value={fmt(profile.gotra, profile.gotraOther)} />
                  <InfoRow label='Kuldevi' value={fmt(profile.kuldevi, null)} />
                  <InfoRow label='Manglik' value={cleanText(profile.manglik)} />
                  <InfoRow label='Kundali Available' value={cleanText(profile.kundaliAvailable)} />
                  <InfoRow label='Rashi' value={cleanText(profile.rashi)} />
                  <InfoRow label='Nakshatra' value={cleanText(profile.nakshatra)} />
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                id='lifestyle'
                title={PROFILE_SECTION_META.lifestyle.title}
                subtitle={PROFILE_SECTION_META.lifestyle.hint}
                group={PROFILE_SECTION_META.lifestyle.group}
                open={Boolean(openSections.lifestyle)}
                onToggle={toggleSection}
                className={isCompact ? 'border-[#E8DDD4] dark:border-[#2d3148]' : ''}
              >
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-4'>
                  <InfoRow label='Exercise' value={cleanText(profile.exercise)} />
                  <InfoRow label='Smoking' value={cleanText(profile.smoking)} />
                  <InfoRow label='Drinking' value={cleanText(profile.drinking)} />
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-[#F3F4F6] dark:border-[#2d3148]'>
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
                className={isCompact ? 'border-[#E8DDD4] dark:border-[#2d3148]' : ''}
              >
                <ProfileTrustCallout variant='privacy' className='mb-4'>
                  {TRUST_FAMILY_CONTACT_PLAIN}
                </ProfileTrustCallout>
                <SectionHeading>Parents</SectionHeading>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                  <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                    <p className='text-sm text-[#9CA3AF] mb-2'>Father</p>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                      <InfoRow label='Name' value={formatPersonName(profile.fatherTitle, profile.fatherName, profile.fatherIsDeceased)} />
                      <InfoRow label='Occupation' value={cleanText(profile.fatherOccupation)} />
                      <InfoRow label='City' value={cleanText(profile.fatherCity)} />
                      {!profile.fatherIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.fatherMobile)} />}
                    </div>
                  </div>
                  <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                    <p className='text-sm text-[#9CA3AF] mb-2'>Mother</p>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                      <InfoRow label='Name' value={formatPersonName(profile.motherTitle, profile.motherName, profile.motherIsDeceased)} />
                      <InfoRow label='Occupation' value={cleanText(profile.motherOccupation)} />
                      <InfoRow label='City' value={cleanText(profile.motherCity)} />
                      {!profile.motherIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.motherMobile)} />}
                    </div>
                  </div>
                </div>

                {(profile.paternalGrandName || profile.maternalGrandName) && (
                  <>
                    <SectionHeading>Grandparents</SectionHeading>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                      {profile.paternalGrandName && (
                        <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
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
                        <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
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
                  </>
                )}

                {derived.siblings.length > 0 && (
                  <>
                    <SectionHeading>Siblings</SectionHeading>
                    <SiblingDetailsCards siblings={derived.siblings} className='mb-5' />
                  </>
                )}

                {Array.isArray(profile.relatives) && profile.relatives.length > 0 && (
                  <>
                    <SectionHeading>Extended Family</SectionHeading>
                    <RelativeDetailsCards relatives={profile.relatives} className='mb-5' />
                  </>
                )}

                {Array.isArray(profile.addresses) && profile.addresses.length > 0 && (
                  <>
                    <SectionHeading>Addresses</SectionHeading>
                    <div className='flex flex-col gap-2'>
                      {profile.addresses.map((addr, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] flex items-start gap-3'>
                          <MapPin className='w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3] mt-0.5 flex-shrink-0' />
                          <div>
                            <p className='text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3] mb-0.5'>{cleanText(addr.label) || `Address ${i + 1}`}</p>
                            <p className='text-base text-[#1A1A1A] dark:text-[#e8e9f3]'>{cleanText(addr.line1) || '-'}</p>
                            <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8]'>
                              {[cleanText(addr.city), cleanText(addr.state), cleanText(addr.pincode)].filter(Boolean).join(', ')}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CollapsibleSection>

            </div>
          </div>
        </motion.main>
      </div>

      <AppNavbar />

      {!isOwnProfile && (
        isCompact ? (
          <ProfilePwaFabBar
            interestArm={interestArm}
            clearInterestArm={clearInterestArm}
            confirmArmedInterest={confirmArmedInterest}
            interactionLoading={interactionLoading}
            armCancel={t('profileView.armCancel')}
            armConfirmSend={t('profileView.armConfirmSend')}
            armConfirmRevoke={t('profileView.armConfirmRevoke')}
            armSending={t('profileView.armSending')}
            armRemoving={t('profileView.armRemoving')}
            onHideProfile={handleHideProfile}
            onUnhideProfile={handleUnhideProfile}
            hideProfileDisabled={interactionLoading || blocked}
            showMessage={user?.role !== 'CREATOR'}
            onMessage={() => navigate(`/chat/${profile.id}`)}
            messageDisabled={blocked || hidden || !chatUnlocked}
            interestReceived={interestReceived}
            interestSent={interestSent}
            interestAccepted={interestAccepted}
            interestDenied={interestDenied}
            denied={denied}
            onAcceptInterest={handleAcceptInterest}
            onToggleInterest={() => armInterestConfirm(!interestSent)}
            blocked={blocked}
            profileHidden={hidden}
            barHidden={fabHidden && !interestArm && !moreOpen}
            interestPulseKey={interestPulseKey}
            onOpenMore={() => setMoreOpen(true)}
            moreLabel={t('profileView.more')}
          />
        ) : (
        <div className='lg:hidden fixed inset-x-0 z-30 px-3 pointer-events-none bottom-[calc(3.75rem+env(safe-area-inset-bottom))]'>
          <div className='pointer-events-auto mx-auto max-w-md' ref={compactMoreRef}>
            {interestArm ? (
              <div className='mb-2 rounded-2xl border border-[#6B1428]/30 dark:border-[#E8D5A350] bg-white/95 dark:bg-[#1c1f2e]/95 backdrop-blur-md shadow-[0px_8px_28px_rgba(0,0,0,0.14)] p-2'>
                <p className={`text-xs ${textMuted} px-1 mb-1.5`} role='status'>
                  {interestArm.nextActive
                    ? t('profileView.armHintSend')
                    : t('profileView.armHintRevoke')}
                </p>
                <div className='flex gap-2'>
                  <button
                    type='button'
                    onClick={clearInterestArm}
                    disabled={interactionLoading}
                    className='min-h-[44px] px-4 rounded-full border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-semibold text-[#4B5563] dark:text-[#9CA3AF] disabled:opacity-60'
                  >
                    {t('profileView.armCancel')}
                  </button>
                  <button
                    type='button'
                    onClick={confirmArmedInterest}
                    disabled={interactionLoading}
                    className='flex-1 min-h-[44px] rounded-full text-sm font-semibold text-white disabled:opacity-60'
                    style={{ background: PRIMARY_BTN_GRADIENT }}
                  >
                    {interactionLoading
                      ? (interestArm.nextActive ? t('profileView.armSending') : t('profileView.armRemoving'))
                      : interestArm.nextActive
                        ? t('profileView.armConfirmSend')
                        : t('profileView.armConfirmRevoke')}
                  </button>
                </div>
              </div>
            ) : null}

            <div className='flex items-center justify-center gap-3 py-1'>
              <button
                type='button'
                onClick={() => setMoreOpen((v) => !v)}
                aria-label={t('profileView.more')}
                className='w-12 h-12 rounded-full bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] shadow-md inline-flex items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] active:scale-90 transition-transform'
              >
                <MoreHorizontal className='w-5 h-5' />
              </button>

              {user?.role !== 'CREATOR' && (
                <button
                  type='button'
                  onClick={() => navigate(`/chat/${profile.id}`)}
                  disabled={blocked || hidden || !(interestSent && interestReceived)}
                  className='w-12 h-12 rounded-full bg-white dark:bg-[#1c1f2e] border border-[#6B1428] dark:border-[#E8D5A3] shadow-md inline-flex items-center justify-center text-[#6B1428] dark:text-[#E8D5A3] disabled:opacity-40 active:scale-90 transition-transform'
                  aria-label='Send Message'
                >
                  <MessageCircle className='w-5 h-5' />
                </button>
              )}

              {interestReceived && !interestSent && !denied ? (
                <button
                  type='button'
                  onClick={handleAcceptInterest}
                  disabled={interactionLoading || blocked || hidden}
                  className='w-16 h-16 rounded-full bg-[#22C55E] text-white shadow-lg inline-flex items-center justify-center font-semibold text-sm disabled:opacity-60 active:scale-90 transition-transform'
                  aria-label='Accept interest'
                >
                  <Check className='w-7 h-7' />
                </button>
              ) : (
                <button
                  type='button'
                  onClick={() => armInterestConfirm(!interestSent)}
                  disabled={interactionLoading || blocked || hidden || interestDenied}
                  className={`w-16 h-16 rounded-full shadow-lg inline-flex items-center justify-center text-white disabled:opacity-60 active:scale-90 transition-transform ${
                    interestSent ? 'bg-[#22C55E]' : ''
                  }`}
                  style={interestSent ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                  aria-label={interestSent ? (interestAccepted ? 'Matched' : 'Interest sent') : 'Send interest'}
                >
                  <Handshake className='w-7 h-7' />
                </button>
              )}

              <button
                type='button'
                onClick={handleLike}
                disabled={interactionLoading || hidden || blocked}
                className={`w-14 h-14 rounded-full bg-white dark:bg-[#1c1f2e] border shadow-md inline-flex items-center justify-center disabled:opacity-60 active:scale-90 transition-transform ${
                  liked ? 'border-[#E84393] text-[#E84393]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#E84393]'
                }`}
                aria-label={liked ? t('profileView.likedLabel') : t('profileView.likeLabel')}
              >
                <motion.span
                  key={`like-mob-${likeBurst}`}
                  initial={reducedMotion || !liked ? false : { scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={reducedMotion ? { duration: 0.01 } : { type: 'spring', stiffness: 420, damping: 14 }}
                  className='inline-flex'
                >
                  <Heart className={`w-6 h-6 ${liked ? 'fill-current' : ''}`} />
                </motion.span>
              </button>

              <button
                type='button'
                onClick={handleShortlist}
                disabled={interactionLoading || hidden || blocked}
                className={`w-12 h-12 rounded-full bg-white dark:bg-[#1c1f2e] border shadow-md inline-flex items-center justify-center disabled:opacity-60 active:scale-90 transition-transform ${
                  shortlisted ? 'border-[#F59E0B] text-[#F59E0B]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#F59E0B]'
                }`}
                aria-label={shortlisted ? 'Shortlisted' : 'Shortlist'}
              >
                <BookmarkPlus className='w-5 h-5' />
              </button>
            </div>

            {moreOpen && (
              <div className='mt-2 mx-auto max-w-xs rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] shadow-[0px_8px_28px_rgba(0,0,0,0.14)] overflow-hidden'>
                <button
                  type='button'
                  onClick={() => { setMoreOpen(false); requestBlockToggle(); }}
                  disabled={blockLoading}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm disabled:opacity-60 ${
                    blocked ? 'text-[#EF4444]' : 'text-[#374151] dark:text-[#e8e9f3]'
                  } hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]`}
                >
                  <UserX className='w-4 h-4' />
                  {blocked ? t('profileView.unblockProfile') : t('profileView.blockProfile')}
                </button>
                <button
                  type='button'
                  onClick={() => { setMoreOpen(false); setReportOpen(true); }}
                  disabled={blocked}
                  className='w-full flex items-center gap-2.5 px-4 py-3 text-sm text-[#EF4444] hover:bg-[#FEF2F2] disabled:opacity-60'
                >
                  <Flag className='w-4 h-4' />
                  {t('profileView.reportProfile')}
                </button>
              </div>
            )}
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
        open={blockConfirmOpen}
        onClose={() => setBlockConfirmOpen(false)}
        title={blocked ? 'Unblock this profile?' : 'Block this profile?'}
        labelledBy='profile-block-sheet-title'
      >
        <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-5 leading-relaxed'>
          {blocked
            ? 'You will restore actions and can interact with this profile again.'
            : 'You will block this profile and all actions (interest, like, shortlist, hide, share, report, and chat) will be disabled until you unblock.'}
        </p>
        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() => setBlockConfirmOpen(false)}
            className='flex-1 min-h-[48px] border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]'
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
            : 'border-[#E8DDD4] bg-[#FDF8F3] dark:border-[#2d3148] dark:bg-[#252a3f]'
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
                  : 'bg-white/80 text-[#6B1428] dark:bg-[#1c1f2e] dark:text-[#E8D5A3]'
              }`}>
                {derived?.verified ? 'Verified' : 'Pending'}
              </p>
              <h4 className='mt-2 text-lg font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]'>
                {derived?.verified ? 'This profile is fully verified' : 'Complete these checks to verify the profile'}
              </h4>
              {!derived?.verified ? (
                <p className='mt-1.5 text-sm text-[#6B7280] dark:text-[#9CA3AF] leading-relaxed'>
                  Verification on WaniConnect requires profile completion, phone OTP, email OTP, and masked Aadhaar approval.
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className='mt-4 grid grid-cols-1 gap-3'>
          <div className='rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] p-4'>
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
                        : 'bg-[#F3F4F6] text-[#6B7280] dark:bg-[#1c1f2e] dark:text-[#9CA3AF]'
                    }`}>
                      {item.ok ? <Check className='w-4 h-4' /> : <X className='w-4 h-4' />}
                    </span>
                    <div className='min-w-0'>
                      <p className='text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3]'>{item.label}</p>
                      <p className='text-xs text-[#9CA3AF]'>{item.detail}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold ${
                    item.ok ? 'text-[#166534] dark:text-[#86EFAC]' : 'text-[#6B7280] dark:text-[#9CA3AF]'
                  }`}>
                    {item.ok ? 'Done' : 'Pending'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {!derived?.verified && (derived?.unmetVerificationChecks || []).length > 0 ? (
            <div className='rounded-2xl border border-[#F3E8D8] dark:border-[#3d4460] bg-[#FFFBF5] dark:bg-[#1c1f2e] p-4'>
              <p className='text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] mb-2'>
                {derived?.verificationHintTitle || 'What is still missing'}
              </p>
              <ul className='space-y-2'>
                {(derived?.unmetVerificationChecks || []).map((item) => (
                  <li key={item} className='flex items-start gap-2 text-sm text-[#374151] dark:text-[#e8e9f3] leading-5'>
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
              navigate('/settings');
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
        <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-4'>Share {derived.fullName}&apos;s profile with family and friends.</p>

        <div className='grid grid-cols-2 gap-2 mb-4'>
          <button
            type='button'
            onClick={() => handleSelectShareMode('normal')}
            className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'normal' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#9CA3AF]'}`}
          >
            Normal Link
          </button>
          <button
            type='button'
            onClick={() => handleSelectShareMode('expiring')}
            className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'expiring' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#9CA3AF]'}`}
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
            <span className='text-xs text-[#4B5563] dark:text-[#9CA3AF] text-center'>WhatsApp</span>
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
              <span className='text-xs text-[#4B5563] dark:text-[#9CA3AF] text-center'>Device</span>
            </button>
          )}
        </div>

        <div className='rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#252a3f] p-2 flex items-center gap-2'>
          <input
            value={shareLoading && shareMode === 'expiring' ? 'Generating link...' : (activeShareUrl || '')}
            readOnly
            className='flex-1 bg-transparent text-sm text-[#1A1A1A] dark:text-[#e8e9f3] px-2 py-2 outline-none'
            placeholder='Share link will appear here'
          />
          <button
            type='button'
            onClick={handleCopyShareLink}
            disabled={!activeShareUrl || (shareLoading && shareMode === 'expiring')}
            className='px-4 py-2 rounded-xl bg-white dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] disabled:opacity-50'
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {shareError && <p className='text-sm text-[#EF4444] mt-3'>{shareError}</p>}

        <p className='mt-4 text-xs leading-relaxed text-[#6B7280] dark:text-[#9CA3AF] bg-[#F8F9FB] dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl p-3'>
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
        <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-3'>Share your email and reason so admin can review this profile properly.</p>
        <div className='mb-3'>
          <label className='text-xs font-semibold text-[#374151] dark:text-[#9CA3AF] mb-1 block'>Your Email</label>
          <input
            type='email'
            value={reporterEmail}
            onChange={(e) => setReporterEmail(e.target.value)}
            placeholder='you@example.com'
            className='w-full h-11 rounded-xl bg-white dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#2d3148] px-3 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] focus:outline-none focus:border-[#6B1428]'
          />
        </div>
        <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-2'>Choose a quick reason (optional):</p>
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
              className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors min-h-[44px] ${selectedReason === reason ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#1A1A1A] dark:text-[#e8e9f3]'}`}
            >
              {reason}
            </button>
          ))}
        </div>
        <div className='mb-5'>
          <label className='text-xs font-semibold text-[#374151] dark:text-[#9CA3AF] mb-1 block'>Reason Details</label>
          <textarea
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            rows={4}
            placeholder='Write what happened...'
            className='w-full rounded-xl bg-white dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#2d3148] px-3 py-2 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] focus:outline-none focus:border-[#6B1428]'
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
        <ul className='mb-5 space-y-2 text-sm text-[#4B5563] dark:text-[#9CA3AF] list-disc pl-5'>
          <li>You will not be able to chat with this profile.</li>
          <li>You will need to send interest again if you unhide later.</li>
          <li>Liked and shortlisted status will be removed.</li>
        </ul>
        <div className='flex gap-3'>
          <button
            type='button'
            onClick={() => setHideConfirmOpen(false)}
            className='flex-1 min-h-[48px] border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]'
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
              className='bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <div className='w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center'>
                  <LogOut className='w-5 h-5 text-[#EF4444]' />
                </div>
                <button onClick={() => setShowLogout(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <h3 className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base mb-1'>Log out of Wani Connect?</h3>
              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-5 leading-relaxed'>
                You will be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className='flex gap-3'>
                <button onClick={() => setShowLogout(false)} className='flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors'>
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
    </div>
  );
}
