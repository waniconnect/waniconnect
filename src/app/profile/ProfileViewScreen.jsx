import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import {
  Heart, MapPin, Briefcase, GraduationCap,
  LogOut, Settings, Sparkles, Share2, Flag, MoreHorizontal, BookmarkPlus,
  X, UserX, ChevronLeft, ChevronRight, ChevronDown, Eye, Handshake,
  Camera, User, Check, BadgeCheck, Home, Star, Activity, MessageCircle, Info,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { PhotoVisibilityPlaceholder } from '../components/PhotoVisibilityPlaceholder';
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
import { computeRhPregnancyAdvisory } from '../blood/bloodCompatibility';
import { computeCompatibility, compatibilityBandLabel } from './compatibility';
import { getRecommendedMatches } from '../../services/searchService';
import { formatFullLocation, formatPersonName, formatMoney } from '../../config/constants';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textValue = 'text-[#1A1A1A] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textMuted = 'text-[#6B7280] dark:text-[#9CA3AF]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#F8F9FB] dark:bg-[#252a3f]';
const softWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';
const brandChip = 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';

const HEALTH_BADGE_STYLES = {
  good: { bg: 'bg-[#DCFCE7] dark:bg-[#163227]', text: 'text-[#166534] dark:text-[#86EFAC]', label: 'No Rh flag' },
  attention: { bg: 'bg-[#FEF9C3] dark:bg-[#3f2e15]', text: 'text-[#92400E] dark:text-[#FCD34D]', label: 'Advisory' },
  unknown: { bg: 'bg-[#F3F4F6] dark:bg-[#2d3148]', text: 'text-[#6B7280] dark:text-[#9CA3AF]', label: 'Needs data' },
};

function SectionHeading({ children }) {
  return (
    <h4 className={`text-sm font-semibold ${textBody} tracking-wide mb-3`}>
      {children}
    </h4>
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

function formatSimilarProfileName(fullName, age) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return age != null ? `Profile, ${age}` : 'Profile';
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const short = last ? `${first} ${last.charAt(0).toUpperCase()}.` : first;
  return age != null ? `${short}, ${age}` : short;
}

function toProfileNavSlug(name) {
  if (!name) return 'profile';
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'profile';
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

function formatLastSeen(value) {
  if (!value) return 'Last seen recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Last seen recently';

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

function toTitleCaseLabel(value) {
  if (!value) return '';
  const normalized = String(value).replaceAll('_', ' ').toLowerCase();
  return normalized.replace(/\b\w/g, (m) => m.toUpperCase());
}

function slugifyName(value) {
  const text = String(value || 'profile').trim().toLowerCase();
  return text
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'profile';
}

function encodeProfileIdToken(profileId) {
  try {
    return btoa(profileId)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  } catch {
    return '';
  }
}

function decodeProfileIdToken(token) {
  if (!token) return '';
  try {
    const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return atob(padded);
  } catch {
    return '';
  }
}

function extractProfileIdFromSlugParam(routeSlug) {
  if (!routeSlug || routeSlug === 'view') return '';
  const separatorIndex = routeSlug.lastIndexOf('~');
  if (separatorIndex === -1) return routeSlug;

  const token = routeSlug.slice(separatorIndex + 1);
  return decodeProfileIdToken(token);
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

function CollapsibleSection({ id, title, open, onToggle, children, trailing = null }) {
  return (
    <div className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
      <button
        type='button'
        onClick={() => onToggle(id)}
        aria-expanded={open}
        className={`w-full min-h-[56px] flex items-center justify-between gap-3 px-5 py-4 sm:px-6 text-left ${hoverRow} transition-colors`}
      >
        <span className={`${textHeading} text-base sm:text-lg font-semibold`}>{title}</span>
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
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className='overflow-hidden'
          >
            <div className='px-5 pb-5 sm:px-6 sm:pb-6 pt-1 border-t border-[#F3F4F6]'>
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
    (profile.currentCity || profile.nativePlace) &&
    (profile.maritalStatus || profile.community || profile.motherTongue),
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
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const { user, profileId: ctxProfileId, token } = useAuthContext();

  const moreRef = useRef(null);
  const profileMenuRef = useRef(null);
  const verificationHintRef = useRef(null);
  const interestArmTimerRef = useRef(null);
  const commitInterestRef = useRef(null);
  const interestCommitInFlightRef = useRef(false);
  const INTEREST_ARM_MS = 4000;

  const [photoIndex, setPhotoIndex] = useState(0);
  const [openSections, setOpenSections] = useState({ about: true, career: true });
  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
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
  const [hidden, setHidden] = useState(false);
  const [showVerificationHint, setShowVerificationHint] = useState(false);
  const [denied, setDenied] = useState(false);
  const [interestDenied, setInterestDenied] = useState(false);
  const [hideConfirmOpen, setHideConfirmOpen] = useState(false);
  const [blockConfirmOpen, setBlockConfirmOpen] = useState(false);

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

  const displayName = user?.fullName || user?.name || 'User';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    const handler = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) setProfileMenuOpen(false);
      if (verificationHintRef.current && !verificationHintRef.current.contains(e.target)) setShowVerificationHint(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!selectedProfileId) {
      navigate('/search', { replace: true });
    }
  }, [navigate, selectedProfileId]);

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
          const [interactionStatus, blockStatus, ownProfile] = await Promise.all([
            getProfileInteractionStatus(selectedProfileId),
            getBlockStatus(selectedProfileId),
            getMyProfile(),
          ]);
          if (!cancelled) {
            setInterestSent(Boolean(interactionStatus.interestSent));
            setInterestReceived(Boolean(interactionStatus.interestReceived));
            setLiked(Boolean(interactionStatus.liked));
            setShortlisted(interactionStatus.shortlisted);
            setHidden(Boolean(interactionStatus.skipped));
            setDenied(Boolean(interactionStatus.denied));
            setInterestDenied(Boolean(interactionStatus.interestDenied));
            const isBlocked = Boolean(blockStatus.blocked);
            setBlocked(isBlocked);
            if (isBlocked) {
              toast('This profile is blocked. Unblock to enable actions.', {
                position: 'top-center',
              });
            }
            setMyProfile(ownProfile);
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
      if (!selectedProfileId) {
        setSimilarProfiles([]);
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
  }, [selectedProfileId]);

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
      ? `${cleanText(profile.educations[0].degreeType) || ''}${profile.educations[0].collegeName ? `, ${profile.educations[0].collegeName}` : ''}`.trim().replace(/^,\s*/, '')
      : null;

    const occupationPrimary = [cleanText(profile.occupation), formatFullLocation({
      city: profile.workCity, cityOther: profile.workCityOther,
      state: profile.workState, stateOther: profile.workStateOther,
      country: profile.workCountry, countryOther: profile.workCountryOther,
    })].filter(Boolean).join(', ');

    // Determine photo visibility
    const photoVisibility = profile.candidateUser?.settings?.photoVisibility || profile.createdByUser?.settings?.photoVisibility || 'MATCHES';
    const showLastSeen = (profile.candidateUser?.settings?.showOnlineStatus ?? profile.createdByUser?.settings?.showOnlineStatus) ?? false;
    const rawLastSeenAt = profile.candidateUser?.lastSeenAt || profile.createdByUser?.lastSeenAt || null;
    const lastSeenAt = showLastSeen ? rawLastSeenAt : null;
    const ownerUser = profile.candidateUser || profile.createdByUser || null;
    const phoneVerified = Boolean(ownerUser?.phoneVerified || profile.candidatePhoneVerified);
    const emailVerified = Boolean(ownerUser?.emailVerified);
    const profileCompletionScore = computeProfileCompletion(profile);
    const verified = profileCompletionScore >= 100 && phoneVerified && emailVerified;
    const unmetVerificationChecks = [];
    if (profileCompletionScore < 100) unmetVerificationChecks.push('Profile completion is not 100%');
    if (!phoneVerified) unmetVerificationChecks.push('Phone is not OTP verified');
    if (!emailVerified) unmetVerificationChecks.push('Email is not OTP verified');
    const verificationHint = verified
      ? 'Verified'
      : `Not Verified: ${unmetVerificationChecks.join('; ')}`;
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
      }) || cleanText(profile.nativePlace),
      motherTongue: fmt(profile.motherTongue, profile.motherTongueOther),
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
      photoVisibility,
      showLastSeen,
      lastSeenAt,
      profileCompletionScore,
      phoneVerified,
      emailVerified,
      verified,
      verificationHint,
      unmetVerificationChecks,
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
  const hasMatch = interestAccepted || liked || shortlisted;
  const actionsDisabledByBlock = blocked;
  
  // Determine if photos can be shown based on visibility setting
  const canShowPhotos = isOwnProfile || derived?.photoVisibility === 'ALL' || (derived?.photoVisibility === 'MATCHES' && hasMatch);
  
  // Respect the viewed profile's activity visibility setting for both online and last-seen.
  const canRenderPresenceBadge = (
    !isOwnProfile &&
    user?.role === 'CANDIDATE' &&
    Boolean(derived?.showLastSeen) &&
    (resolvedOnlineStatus !== null || Boolean(derived?.lastSeenAt))
  );
  const normalShareSlug = profile?.id ? `${slugifyName(profile?.candidateFullName || 'profile')}~${encodeProfileIdToken(profile.id)}` : '';
  const normalShareUrl = normalShareSlug ? `${window.location.origin}/profile/${normalShareSlug}` : '';
  const activeShareUrl = shareMode === 'expiring' ? expiringShareUrl : normalShareUrl;

  async function commitInterestChange(nextActive) {
    if (!profile?.id || interactionLoading || hidden || actionsDisabledByBlock || interestCommitInFlightRef.current) return;
    interestCommitInFlightRef.current = true;

    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }

    setInteractionLoading(true);
    try {
      const result = await setProfileInteraction(profile.id, 'INTEREST', nextActive);
      setInterestSent(Boolean(result.interestSent));
      setInterestReceived(Boolean(result.interestReceived));
      setHidden(Boolean(result.skipped));
      setDenied(Boolean(result.denied));
      setInterestDenied(Boolean(result.interestDenied));
    } catch (err) {
      console.error('Failed to update interest:', err?.response?.data?.message || err.message);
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

  const armInterestConfirm = (nextActive) => {
    if (interactionLoading || hidden || actionsDisabledByBlock || isOwnProfile || blocked) return;
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    setInterestArm({ nextActive: Boolean(nextActive) });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      commitInterestRef.current?.(Boolean(nextActive));
    }, INTEREST_ARM_MS);
  };

  useEffect(() => () => {
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
  }, []);

  const confirmArmedInterest = () => {
    if (!interestArm) return;
    commitInterestChange(interestArm.nextActive);
  };

  async function handleAcceptInterest() {
    if (interactionLoading || !profile?.id || hidden || actionsDisabledByBlock) return;
    setInteractionLoading(true);
    try {
      await setProfileInteraction(profile.id, 'SKIP', false);
      await setProfileInteraction(profile.id, 'DENY', false);
      const result = await setProfileInteraction(profile.id, 'INTEREST', true);
      setInterestSent(Boolean(result.interestSent));
      setInterestReceived(Boolean(result.interestReceived));
      setHidden(Boolean(result.skipped));
      setDenied(Boolean(result.denied));
      setInterestDenied(Boolean(result.interestDenied));
    } catch (err) {
      console.error('Failed to accept interest:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleDenyInterest() {
    if (interactionLoading || !profile?.id || hidden || actionsDisabledByBlock) return;
    setInteractionLoading(true);
    try {
      // Deny incoming request without hiding the profile.
      await setProfileInteraction(profile.id, 'INTEREST', false);
      await setProfileInteraction(profile.id, 'SKIP', false);
      const result = await setProfileInteraction(profile.id, 'DENY', true);

      setInterestSent(Boolean(result.interestSent));
      setInterestReceived(Boolean(result.interestReceived));
      setLiked(Boolean(result.liked));
      setShortlisted(Boolean(result.shortlisted));
      setHidden(Boolean(result.skipped));
      setDenied(Boolean(result.denied));
      setInterestDenied(Boolean(result.interestDenied));
    } catch (err) {
      console.error('Failed to deny interest:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleLike() {
    if (interactionLoading || actionsDisabledByBlock) return;
    setInteractionLoading(true);
    try {
      const newVal = !liked;
      const result = await setProfileInteraction(profile.id, 'LIKE', newVal);
      setLiked(Boolean(result.liked));
    } catch (err) {
      console.error('Failed to like:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleShortlist() {
    if (interactionLoading || actionsDisabledByBlock) return;
    setInteractionLoading(true);
    try {
      const newVal = !shortlisted;
      const result = await setProfileInteraction(profile.id, 'SHORTLIST', newVal);
      setShortlisted(result.shortlisted);
    } catch (err) {
      console.error('Failed to shortlist:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  function handleHideProfile() {
    if (actionsDisabledByBlock) return;
    setHideConfirmOpen(true);
  }

  async function setHiddenState(nextHidden) {
    if (interactionLoading || actionsDisabledByBlock) return;
    setInteractionLoading(true);
    try {
      const result = await setProfileInteraction(profile.id, 'SKIP', nextHidden);
      const nowHidden = Boolean(result.skipped);
      setHidden(nowHidden);
      setDenied(Boolean(result.denied));
      setInterestDenied(Boolean(result.interestDenied));
      
      if (nowHidden) {
        // Backend hides + resets interaction state for both profiles.
        setLiked(false);
        setShortlisted(false);
        setInterestSent(false);
        setInterestReceived(false);
        setDenied(false);
        setInterestDenied(false);
        sessionStorage.setItem('wani_search_tab', 'Hidden');
      } else {
        sessionStorage.removeItem('wani_search_tab');
      }
    } catch (err) {
      console.error('Failed to update hidden status:', err?.response?.data?.message || err.message);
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
      <div className='flex h-screen items-center justify-center bg-[#F8F9FB] dark:bg-[#141726]'>
        <div className='flex flex-col items-center gap-3'>
          <div className='w-10 h-10 border-4 border-[#6B1428] border-t-transparent rounded-full animate-spin' />
          <p className='text-base text-[#7A5C20] dark:text-[#8b8fa8]'>Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !profile || !derived) {
    return (
      <div className='flex h-screen items-center justify-center bg-[#F8F9FB] dark:bg-[#141726] px-4'>
        <div className='text-center'>
          <p className='text-[#EF4444] font-semibold mb-2'>{error || 'Profile not found'}</p>
          <button onClick={() => window.location.reload()} className='text-base text-[#6B1428] dark:text-[#E8D5A3] font-medium underline'>Retry</button>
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

  const relativesSections = [
    { key: 'KAKA', label: 'Kaka (Paternal Uncle)' },
    { key: 'MAMA', label: 'Mama (Maternal Uncle)' },
    { key: 'FUVA', label: 'Fuva (Paternal Aunt\'s Husband)' },
    { key: 'MAVSA', label: 'Mavsa (Maternal Aunt\'s Husband)' },
    { key: 'CUSTOM', label: 'Other Relatives' },
  ];

  return (
    <div className='flex h-screen bg-[#F8F9FB] dark:bg-[#141726] overflow-hidden'>
      <div className='hidden lg:flex h-full flex-shrink-0'>
        <AppSidebar />
      </div>

      <div className='flex-1 flex flex-col min-w-0 overflow-hidden'>
        <header className='bg-white dark:bg-[#1c1f2e] border-b border-[#E5E7EB] dark:border-[#2d3148] px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0'>
          <div className='min-w-0'>
            <h1 className='text-[#1A1A1A] dark:text-[#e8e9f3] text-base sm:text-lg font-semibold truncate'>
              {derived.title} {derived.fullName} Profile
            </h1>
          </div>

          <div className='flex items-center gap-2 sm:gap-3'>
            {isOwnProfile && (
              <button
                onClick={() => navigate('/profile/me/edit')}
                className='hidden sm:flex items-center gap-2 text-sm font-semibold text-white min-h-[40px] px-4 py-2 rounded-xl hover:opacity-90 transition-opacity'
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                Edit Profile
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

        <main className='flex-1 overflow-y-auto p-3 sm:p-6 pb-20 lg:pb-6'>
          <div className='grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6 items-start'>
            <div className='lg:col-span-2 flex flex-col gap-4 sm:gap-5'>
              <div className='bg-white dark:bg-[#1c1f2e] rounded-2xl overflow-hidden shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='relative' style={{ aspectRatio: '3/4' }}>
                  {canShowPhotos ? (
                    derived.photos.length > 0 ? (
                      <ImageWithFallback src={derived.photos[photoIndex]} alt={derived.fullName} className='w-full h-full object-cover' />
                    ) : (
                      <NoPhotoPlaceholder className='w-full h-full' iconClassName='w-14 h-14' />
                    )
                  ) : (
                    <PhotoVisibilityPlaceholder
                      photoVisibility={derived.photoVisibility}
                      isMatch={hasMatch}
                      className='w-full h-full'
                    />
                  )}
                  {canShowPhotos && derived.photos.length > 0 && (
                    <>
                      <div className='absolute top-3 right-3 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full'>
                        <Camera className='w-3 h-3 text-white' />
                        <span className='text-xs text-white'>{photoIndex + 1}/{derived.photos.length}</span>
                      </div>
                      {derived.photos.length > 1 && (
                        <>
                          <button
                            onClick={() => setPhotoIndex((i) => (i - 1 + derived.photos.length) % derived.photos.length)}
                            className='absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors'
                            aria-label='Previous photo'
                          >
                            <ChevronLeft className='w-5 h-5' />
                          </button>
                          <button
                            onClick={() => setPhotoIndex((i) => (i + 1) % derived.photos.length)}
                            className='absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors'
                            aria-label='Next photo'
                          >
                            <ChevronRight className='w-5 h-5' />
                          </button>
                        </>
                      )}
                    </>
                  )}
                  <div className='absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent' />
                  <div className='absolute bottom-4 left-4 right-4'>
                    <h2 className='text-white text-xl sm:text-2xl font-semibold'>{derived.fullName}{derived.age ? `, ${derived.age}` : ''}</h2>
                    <div className='flex items-center gap-1.5 mt-1.5'>
                      <MapPin className='w-4 h-4 text-white/85' />
                      <span className='text-white/85 text-sm sm:text-base'>{derived.location || 'Location not set'}</span>
                    </div>
                  </div>
                </div>
                {canShowPhotos && derived.photos.length > 1 && (
                  <div className='flex gap-2 p-3'>
                    {derived.photos.map((photo, i) => (
                      <button
                        key={i}
                        onClick={() => setPhotoIndex(i)}
                        className={`relative flex-1 rounded-lg overflow-hidden border-2 transition-colors ${i === photoIndex ? 'border-[#6B1428] dark:border-[#E8D5A3]' : 'border-transparent opacity-60 hover:opacity-100'}`}
                        style={{ aspectRatio: '1' }}
                      >
                        <ImageWithFallback src={photo} alt='' className='w-full h-full object-cover' />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className='bg-white dark:bg-[#1c1f2e] rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] dark:border-[#2d3148] shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='grid grid-cols-3 divide-x divide-[#E5E7EB] dark:divide-[#2d3148] text-center mb-2'>
                  <div className='py-1.5'>
                    <p className='text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]'>{derived.age ? `${derived.age} yrs` : '--'}</p>
                    <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1'>Age</p>
                  </div>
                  <div className='py-1.5'>
                    <p className='text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]'>{cleanText(profile.height) || '--'}</p>
                    <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1'>Height</p>
                  </div>
                  <div className='py-1.5'>
                    <p className='text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]'>{cleanText(profile.diet) || '--'}</p>
                    <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1'>Diet</p>
                  </div>
                </div>
                <div className='grid grid-cols-2 divide-x divide-[#E5E7EB] dark:divide-[#2d3148] text-center border-t border-[#E5E7EB] dark:border-[#2d3148] pt-2'>
                  <div className='py-1.5'>
                    <p className='text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]'>{cleanText(profile.complexion) || '--'}</p>
                    <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1'>Complexion</p>
                  </div>
                  <div className='py-1.5'>
                    <p className='text-base font-semibold text-[#4A0D1C] dark:text-[#e8e9f3]'>{cleanText(profile.bloodGroup) || '--'}</p>
                    <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mt-1'>Blood Group</p>
                  </div>
                </div>
              </div>

              {!isOwnProfile && (
              <CollapsibleSection
                id='compatibility'
                title='Match Compatibility'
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
                      either profile are marked N/A and excluded from the score.
                    </p>
                  </div>
                )}
              </CollapsibleSection>
              )}

              <CollapsibleSection
                id='kundaliMilan'
                title='Kundali Milan'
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
                <KundaliMilanSection
                  kundali={kundali}
                  loading={kundaliLoading}
                  error={kundaliError}
                  embedded
                />
              </CollapsibleSection>

              <CollapsibleSection
                id='health'
                title='Rh Blood Group Advisory'
                open={Boolean(openSections.health)}
                onToggle={toggleSection}
                trailing={(
                  <span className={`text-sm font-semibold px-3 py-1.5 rounded-full ${healthBadge.bg} ${healthBadge.text}`}>
                    {healthBadge.label}
                  </span>
                )}
              >
                <BloodCompatibilitySection
                  myBloodGroup={myProfile?.bloodGroup}
                  myGender={myProfile?.candidateGender}
                  theirBloodGroup={profile?.bloodGroup}
                  theirGender={profile?.candidateGender}
                  embedded
                />
              </CollapsibleSection>

              <div className='bg-white dark:bg-[#1c1f2e] rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] flex flex-col gap-3'>
                {hidden ? (
                  <div className='flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#252a3f] px-3 py-2.5'>
                    <span className='inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] dark:text-[#9CA3AF]'>
                      <Eye className='w-4 h-4' />
                      Hidden
                    </span>
                  </div>
                ) : interestArm ? (
                  <div className={`flex w-full min-h-[48px] rounded-xl overflow-hidden border border-[#6B1428]/35 dark:border-[#E8D5A350] shadow-[0_0_0_1px_rgba(107,20,40,0.08)]`}>
                    <button
                      type="button"
                      disabled={interactionLoading}
                      onClick={clearInterestArm}
                      className={`w-12 flex-shrink-0 flex items-center justify-center ${innerWell} ${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] border-r ${shellBorder} transition-colors ${
                        interactionLoading ? 'opacity-60 cursor-not-allowed' : ''
                      }`}
                      aria-label="Cancel"
                      title="Cancel"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={interactionLoading}
                      onClick={confirmArmedInterest}
                      className={`relative flex-1 min-h-[48px] px-2 text-base font-semibold text-white hover:opacity-95 transition-opacity overflow-hidden ${
                        interactionLoading ? 'opacity-60 cursor-not-allowed' : ''
                      }`}
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      <span className="relative z-10 inline-flex items-center justify-center gap-2">
                        <Handshake className="w-4 h-4" />
                        {interactionLoading
                          ? (interestArm.nextActive ? 'Sending...' : 'Removing...')
                          : interestArm.nextActive
                            ? 'Sending...'
                            : 'Removing...'}
                      </span>
                      {!interactionLoading && (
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
                    onClick={handleLike}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    className={`min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${liked ? 'border-[#E84393] bg-[#E8439315] text-[#E84393]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#E84393] hover:bg-[#E8439310]'}`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    {liked ? 'Liked' : 'Like'}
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

              <div className='bg-white dark:bg-[#1c1f2e] rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='flex gap-2'>
                  <button onClick={handleShareProfile} disabled={blocked} className='flex-1 min-h-[44px] py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors border border-[#E5E7EB] dark:border-[#2d3148] disabled:opacity-60 disabled:cursor-not-allowed'>
                    <Share2 className='w-4 h-4' />
                    Share Profile
                  </button>
                  <div className='relative' ref={moreRef}>
                    <button
                      onClick={() => setMoreOpen((v) => !v)}
                      className='min-h-[44px] py-2.5 px-3.5 rounded-xl text-sm font-semibold flex items-center justify-center text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors border border-[#E5E7EB] dark:border-[#2d3148]'
                    >
                      <MoreHorizontal className='w-4 h-4' />
                    </button>
                    <AnimatePresence>
                      {moreOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -4 }}
                          className='absolute bottom-full right-0 mb-2 w-44 bg-white dark:bg-[#1c1f2e] rounded-xl shadow-[0px_8px_32px_rgba(0,0,0,0.12)] border border-[#E5E7EB] dark:border-[#2d3148] overflow-hidden z-20'
                        >
                          <button onClick={requestBlockToggle} disabled={blockLoading} className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors disabled:opacity-60 ${blocked ? 'text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]'}`}>
                            <UserX className='w-4 h-4' />
                            {blocked ? 'Unblock Profile' : 'Block Profile'}
                          </button>
                          <button onClick={() => { setMoreOpen(false); setReportOpen(true); }} disabled={blocked} className='w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'>
                            <Flag className='w-4 h-4' />
                            Report Profile
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>

            <div className='lg:col-span-3 flex flex-col gap-4 sm:gap-5'>
              <div className='bg-white dark:bg-[#1c1f2e] rounded-2xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='flex items-start justify-between mb-4'>
                  <div>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h2 className='text-[#4A0D1C] dark:text-[#e8e9f3] text-xl sm:text-2xl font-semibold'>{derived.title} {derived.fullName}</h2>
                      {derived?.verified ? (
                        <div className="flex items-center gap-1.5">
                          <BadgeCheck
                            className="w-5 h-5 flex-shrink-0 text-white fill-[#22C55E]"
                            aria-label="Verified"
                            title="Verified"
                          />
                          <span className="text-sm font-medium text-[#22C55E]">Verified</span>
                        </div>
                      ) : (
                        <div className='relative inline-flex items-center gap-1.5' ref={verificationHintRef}>
                          {isOwnProfile ? (
                            <button
                              type='button'
                              onClick={() => navigate('/settings')}
                              className='text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full hover:bg-[#6B142820] transition-colors'
                            >
                              Verify Profile
                            </button>
                          ) : (
                            <div className='flex items-center gap-1 bg-[#F59E0B1A] px-2.5 py-1 rounded-full'>
                              <span className='text-sm font-medium text-[#B45309]'>Not Verified</span>
                            </div>
                          )}
                          <button
                            type='button'
                            onClick={() => setShowVerificationHint((v) => !v)}
                            className='text-[#B45309] hover:text-[#92400E] transition-colors p-1'
                            aria-label='Show verification details'
                            title={derived?.verificationHint}
                          >
                            <Info className='w-4 h-4' />
                          </button>
                          <AnimatePresence>
                            {showVerificationHint && (
                              <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                                className='absolute top-full mt-1 left-0 z-20 w-72 rounded-xl border border-[#FDE68A] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#3f2e15] p-3 shadow-[0px_8px_24px_rgba(180,83,9,0.16)]'
                              >
                                <p className='text-sm font-semibold text-[#92400E] dark:text-[#FCD34D] mb-1.5'>Not verified because</p>
                                <ul className='space-y-1.5'>
                                  {(derived?.unmetVerificationChecks || []).map((item) => (
                                    <li key={item} className='text-sm text-[#78350F] dark:text-[#FDE68A] leading-5'>
                                      - {item}
                                    </li>
                                  ))}
                                </ul>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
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
                        >
                          <span className={`w-2 h-2 rounded-full ${resolvedOnlineStatus ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'}`} />
                          <span className={`text-sm font-medium ${resolvedOnlineStatus ? 'text-[#22C55E]' : 'text-[#6B7280] dark:text-[#9CA3AF]'}`}>
                            {resolvedOnlineStatus ? 'Live Now' : formatLastSeen(derived?.lastSeenAt)}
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
                  <div className='flex flex-col items-end gap-1.5 flex-shrink-0'>
                  </div>
                </div>
                <div className='flex flex-wrap gap-2'>
                  {quickFacts.map((fact) => (
                    <div key={fact.text} className='flex items-center gap-2 bg-[#FDF8F3] dark:bg-[#252a3f] px-3.5 py-2 rounded-full text-sm text-[#4A0D1C] dark:text-[#e8e9f3] border border-[#E8D5A340] dark:border-[#3d4460]'>
                      <fact.icon className='w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0' />
                      <span className='font-medium'>{fact.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <CollapsibleSection
                id='about'
                title='About'
                open={Boolean(openSections.about)}
                onToggle={toggleSection}
              >
                <div className='space-y-5'>
                  <div>
                    <SectionHeading>About Me</SectionHeading>
                    <p className='text-[#4A0D1C]/80 dark:text-[#e8e9f3]/90 leading-relaxed text-base'>{cleanText(profile.about) || 'No bio added yet.'}</p>
                  </div>

                  {derived.hobbies.length > 0 && (
                    <div>
                      <SectionHeading>Interests and Hobbies</SectionHeading>
                      <div className='flex flex-wrap gap-2'>
                        {derived.hobbies.map((interest, i) => (
                          <span key={`${interest}-${i}`} className='bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3] px-3.5 py-2 rounded-full text-sm font-medium'>
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <SectionHeading>Languages Known</SectionHeading>
                      <div className='flex flex-wrap gap-2'>
                        {derived.languagesKnown.length > 0 ? derived.languagesKnown.map((lang, i) => (
                          <span key={`${lang}-${i}`} className='bg-[#F8F9FB] dark:bg-[#2d3148] border border-[#E5E7EB] dark:border-[#3d4460] text-[#4A0D1C] dark:text-[#e8e9f3] px-3.5 py-2 rounded-full text-sm font-medium'>
                            {lang}
                          </span>
                        )) : <span className='text-sm text-[#9CA3AF]'>Not specified</span>}
                      </div>
                    </div>
                    <div>
                      <SectionHeading>Family Type</SectionHeading>
                      <p className='text-base font-medium text-[#1A1A1A] dark:text-[#e8e9f3]'>{cleanText(profile.familyType) || 'Not specified'}</p>
                    </div>
                  </div>
                </div>
              </CollapsibleSection>

              <CollapsibleSection
                id='career'
                title='Career and Education'
                open={Boolean(openSections.career)}
                onToggle={toggleSection}
              >
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-5'>
                  <InfoRow label='Employment Status' value={cleanText(profile.employmentStatus)} />
                  <InfoRow label='Employer Type' value={cleanText(profile.employerType)} />
                  <InfoRow label='Annual Income' value={formatMoney(profile.annualIncome, profile.annualIncomeCurrency)} />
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
                              <span className='flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full'>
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
                                {cleanText(biz.businessType) || cleanText(biz.businessNature) || 'Type not specified'}
                              </p>
                            </div>
                            {cleanText(biz.annualTurnover) && (
                              <span className='flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full'>
                                ₹{biz.annualTurnover} Turnover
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
                            <span className='text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full'>
                              {src.amount} LPA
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
                                {[cleanText(edu.degreeType), cleanText(edu.fieldOfStudy)].filter(Boolean).join(' - ') || 'Education'}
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
                            {cleanText(edu.level) && <span className='flex-shrink-0 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] px-2.5 py-1 rounded-full'>{edu.level}</span>}
                          </div>
                          {cleanText(edu.cgpa) && <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF]'>CGPA / Score: <span className='font-medium text-[#1A1A1A] dark:text-[#e8e9f3]'>{edu.cgpa}</span></p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CollapsibleSection>

              <CollapsibleSection
                id='kundali'
                title='Kundali & Astrology'
                open={Boolean(openSections.kundali)}
                onToggle={toggleSection}
              >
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
                title='Lifestyle'
                open={Boolean(openSections.lifestyle)}
                onToggle={toggleSection}
              >
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-4'>
                  <InfoRow label='Exercise' value={cleanText(profile.exercise)} />
                  <InfoRow label='Mother Tongue' value={derived.motherTongue} />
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
                title='Family Background'
                open={Boolean(openSections.family)}
                onToggle={toggleSection}
              >
                <SectionHeading>Parents</SectionHeading>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                  <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                    <p className='text-sm text-[#9CA3AF] mb-2'>Father</p>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                      <InfoRow label='Name' value={[cleanText(profile.fatherTitle), cleanText(profile.fatherName)].filter(Boolean).join(' ')} />
                      <InfoRow label='Occupation' value={cleanText(profile.fatherOccupation)} />
                      <InfoRow label='City' value={cleanText(profile.fatherCity)} />
                      <InfoRow label='Mobile' value={cleanText(profile.fatherMobile)} />
                    </div>
                  </div>
                  <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                    <p className='text-sm text-[#9CA3AF] mb-2'>Mother</p>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                      <InfoRow label='Name' value={[cleanText(profile.motherTitle), cleanText(profile.motherName)].filter(Boolean).join(' ')} />
                      <InfoRow label='Occupation' value={cleanText(profile.motherOccupation)} />
                      <InfoRow label='City' value={cleanText(profile.motherCity)} />
                      <InfoRow label='Mobile' value={cleanText(profile.motherMobile)} />
                    </div>
                  </div>
                </div>

                {(profile.paternalGrandName || profile.paternalGrandmotherName || profile.maternalGrandName || profile.maternalGrandmotherName) && (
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
                      {profile.paternalGrandmotherName && (
                        <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <p className='text-sm text-[#9CA3AF] mb-2'>Paternal Grandmother</p>
                          <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                            <InfoRow label='Name' value={formatPersonName(profile.paternalGrandmotherTitle, profile.paternalGrandmotherName, profile.paternalGrandmotherIsDeceased)} />
                            <InfoRow label='Occupation' value={cleanText(profile.paternalGrandmotherOccupation)} />
                            <InfoRow label='City' value={cleanText(profile.paternalGrandmotherCity)} />
                            {!profile.paternalGrandmotherIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.paternalGrandmotherMobile)} />}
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
                      {profile.maternalGrandmotherName && (
                        <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <p className='text-sm text-[#9CA3AF] mb-2'>Maternal Grandmother</p>
                          <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                            <InfoRow label='Name' value={formatPersonName(profile.maternalGrandmotherTitle, profile.maternalGrandmotherName, profile.maternalGrandmotherIsDeceased)} />
                            <InfoRow label='Occupation' value={cleanText(profile.maternalGrandmotherOccupation)} />
                            <InfoRow label='City' value={cleanText(profile.maternalGrandmotherCity)} />
                            {!profile.maternalGrandmotherIsDeceased && <InfoRow label='Mobile' value={cleanText(profile.maternalGrandmotherMobile)} />}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {derived.siblings.length > 0 && (
                  <>
                    <SectionHeading>Siblings</SectionHeading>
                    <div className='flex flex-col gap-3 mb-5'>
                      {derived.siblings.map((sib, i) => (
                        <div key={i} className='flex flex-col gap-2'>
                          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                            <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                              <div className='flex items-center justify-between mb-2'>
                                <p className='text-sm text-[#9CA3AF]'>{sib.typeLabel}</p>
                                <span className={`text-sm px-2.5 py-1 rounded-full font-medium ${sib.isMarried ? 'bg-green-50 dark:bg-[#163227] text-green-700 dark:text-[#86EFAC]' : 'bg-white dark:bg-[#1c1f2e] text-[#6B7280] dark:text-[#9CA3AF] border border-[#E5E7EB] dark:border-[#2d3148]'}`}>
                                  {sib.isMarried ? 'Married' : 'Unmarried'}
                                </span>
                              </div>
                              <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                                <InfoRow label='Name' value={cleanText(sib.name)} />
                                <InfoRow label='Occupation' value={cleanText(sib.occupation)} />
                                <InfoRow label='City' value={cleanText(sib.city)} />
                                <InfoRow label='Mobile' value={cleanText(sib.mobile)} />
                              </div>
                            </div>
                            {sib.isMarried && sib.spouseName && (
                              <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                                <p className='text-sm text-[#9CA3AF] mb-2'>Spouse</p>
                                <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                                  <InfoRow label='Name' value={cleanText(sib.spouseName)} />
                                  <InfoRow label='Occupation' value={cleanText(sib.spouseOccupation)} />
                                  <InfoRow label='Mobile' value={cleanText(sib.spouseMobile)} />
                                  <InfoRow label='City' value={cleanText(sib.spouseCity)} />
                                </div>
                              </div>
                            )}
                          </div>
                          {sib.isMarried && (sib.filName || sib.filOccupation || sib.filCity || sib.filMobile) && (
                            <div className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                              <p className='text-sm text-[#9CA3AF] mb-2'>Father-in-law</p>
                              <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                                <InfoRow label='Name' value={[cleanText(sib.filTitle), cleanText(sib.filName)].filter(Boolean).join(' ')} />
                                <InfoRow label='Occupation' value={cleanText(sib.filOccupation)} />
                                <InfoRow label='City' value={cleanText(sib.filCity)} />
                                <InfoRow label='Mobile' value={cleanText(sib.filMobile)} />
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {relativesSections.some((sec) => (derived.relativesByCategory[sec.key] || []).length > 0) && (
                  <>
                    <SectionHeading>Extended Family</SectionHeading>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                      {relativesSections.map((sec) => (derived.relativesByCategory[sec.key] || []).map((r, i) => (
                        <div key={`${sec.key}-${i}`} className='p-3 bg-[#F8F9FB] dark:bg-[#252a3f] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]'>
                          <p className='text-sm text-[#9CA3AF] mb-2'>{sec.label}</p>
                          <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                            <InfoRow label='Name' value={[cleanText(r.title), cleanText(r.name)].filter(Boolean).join(' ')} />
                            <InfoRow label='Occupation' value={cleanText(r.occupation)} />
                            <InfoRow label='City' value={cleanText(r.city)} />
                            <InfoRow label='Mobile' value={cleanText(r.mobile)} />
                          </div>
                        </div>
                      )))}
                    </div>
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

              <CollapsibleSection
                id='preferences'
                title='Partner Preferences'
                open={Boolean(openSections.preferences)}
                onToggle={toggleSection}
              >
                <SectionHeading>Looking For</SectionHeading>
                <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-4 -mt-1'>Preferences this person has shared</p>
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
                    No partner preferences specified yet.
                  </p>
                )}
              </CollapsibleSection>
            </div>
          </div>

          {(similarLoading || similarProfiles.length > 0) && (
            <div className='mt-4 sm:mt-5 bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] p-4 sm:p-5'>
              <h3 className='text-[#4A0D1C] dark:text-[#e8e9f3] text-lg sm:text-xl font-semibold mb-1'>
                Similar profiles you may like
              </h3>
              <p className='text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-4'>Tap a profile to view details</p>
              {similarLoading && similarProfiles.length === 0 ? (
                <div className='flex sm:grid sm:grid-cols-4 gap-3 overflow-x-auto [scrollbar-width:none]'>
                  {[0, 1, 2, 3].map((key) => (
                    <div
                      key={key}
                      className='min-w-[200px] sm:min-w-0 aspect-[3/4] rounded-2xl bg-[#F3F4F6] dark:bg-[#2d3148] animate-pulse'
                    />
                  ))}
                </div>
              ) : (
                <div className='flex sm:grid sm:grid-cols-4 gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden'>
                  {similarProfiles.map((item) => {
                    const canShowPhoto = item.photoVisibility === 'ALL'
                      || (item.photoVisibility === 'MATCHES' && (item.liked || item.shortlisted || item.interestSent))
                      || item.photoVisibility === undefined;
                    const score = Number.isFinite(Number(item.compatibility))
                      ? Math.round(Number(item.compatibility))
                      : null;

                    return (
                      <button
                        key={item.id}
                        type='button'
                        onClick={() => {
                          navigate(`/profile/${toProfileNavSlug(item.name)}`, {
                            state: { profileId: item.id },
                          });
                        }}
                        className='relative min-w-[200px] sm:min-w-0 aspect-[3/4] rounded-2xl overflow-hidden text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] focus-visible:ring-offset-2'
                      >
                        {canShowPhoto && item.photo ? (
                          <ImageWithFallback
                            src={item.photo}
                            alt={item.name || 'Similar profile'}
                            className='absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]'
                          />
                        ) : (
                          <NoPhotoPlaceholder
                            className='absolute inset-0 w-full h-full'
                            showLabel={false}
                            iconClassName='w-8 h-8 sm:w-10 sm:h-10'
                          />
                        )}
                        <div className='absolute inset-x-0 bottom-0 pt-12 pb-3 px-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent'>
                          <p className='text-white text-sm sm:text-base font-semibold leading-tight truncate'>
                            {formatSimilarProfileName(item.name, item.age)}
                          </p>
                          <div className='mt-2 flex items-center justify-between gap-2'>
                            {score != null ? (
                              <span className='inline-flex items-center rounded-full bg-white dark:bg-[#1c1f2e] px-2.5 py-1 text-sm font-bold text-[#6B1428] dark:text-[#E8D5A3]'>
                                {score}% match
                              </span>
                            ) : <span />}
                            <span className='text-sm font-semibold text-white/95 underline underline-offset-2'>
                              View profile
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      <AppNavbar />

      <AnimatePresence>
        {blockConfirmOpen && (
          <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/40'>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className='bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base'>{blocked ? 'Unblock this profile?' : 'Block this profile?'}</h3>
                <button onClick={() => setBlockConfirmOpen(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-5 leading-relaxed'>
                {blocked
                  ? 'You will restore actions and can interact with this profile again.'
                  : 'You will block this profile and all actions (interest, like, shortlist, hide, share, report, and chat) will be disabled until you unblock.'}
              </p>
              <div className='flex gap-3'>
                <button
                  onClick={() => setBlockConfirmOpen(false)}
                  className='flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors'
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmBlockToggle}
                  disabled={blockLoading}
                  className='flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                >
                  {blockLoading ? 'Updating...' : blocked ? 'Unblock' : 'Block'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shareOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 bg-black/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4'
            onClick={() => setShareOpen(false)}
          >
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 20, opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className='bg-white dark:bg-[#1c1f2e] rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 w-full sm:max-w-xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)]'
              onClick={(e) => e.stopPropagation()}
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-lg'>Share profile</h3>
                <button onClick={() => setShareOpen(false)} className='text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>

              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-4'>Share {derived.fullName}'s profile with family and friends.</p>

              <div className='grid grid-cols-2 gap-2 mb-4'>
                <button
                  onClick={() => handleSelectShareMode('normal')}
                  className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'normal' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]'}`}
                >
                  Normal Link
                </button>
                <button
                  onClick={() => handleSelectShareMode('expiring')}
                  className={`min-h-[44px] py-2.5 rounded-xl border text-sm font-semibold transition-colors ${shareMode === 'expiring' ? 'border-[#6B1428] dark:border-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f]'}`}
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
              </div>

              <div className='rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#252a3f] p-2 flex items-center gap-2'>
                <input
                  value={shareLoading && shareMode === 'expiring' ? 'Generating link...' : (activeShareUrl || '')}
                  readOnly
                  className='flex-1 bg-transparent text-sm text-[#1A1A1A] dark:text-[#e8e9f3] px-2 py-2 outline-none'
                  placeholder='Share link will appear here'
                />
                <button
                  onClick={handleCopyShareLink}
                  disabled={!activeShareUrl || (shareLoading && shareMode === 'expiring')}
                  className='px-4 py-2 rounded-xl bg-white dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-[#F3F4F6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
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

             
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {reportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className='fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4'
            onClick={() => setReportOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className='bg-white dark:bg-[#1c1f2e] rounded-2xl p-6 w-full max-w-md shadow-2xl'
              onClick={(e) => e.stopPropagation()}
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold'>Report Profile</h3>
                <button onClick={() => setReportOpen(false)} className='text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-3'>Share your email and reason so admin can review this profile properly.</p>
              <div className='mb-3'>
                <label className='text-xs font-semibold text-[#374151] dark:text-[#9CA3AF] mb-1 block'>Your Email</label>
                <input
                  type='email'
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder='you@example.com'
                  className='w-full h-10 rounded-xl bg-white dark:bg-[#252a3f] border border-[#E5E7EB] dark:border-[#2d3148] px-3 text-sm text-[#1A1A1A] dark:text-[#e8e9f3] focus:outline-none focus:border-[#6B1428]'
                />
              </div>
              <p className='text-sm text-[#6B7280] dark:text-[#9CA3AF] mb-2'>Choose a quick reason (optional):</p>
              <div className='flex flex-col gap-2 mb-5'>
                {['Fake Profile', 'Inappropriate Content', 'Harassment', 'Scam / Fraud', 'Other'].map((reason) => (
                  <button
                    key={reason}
                    onClick={() => {
                      setSelectedReason(reason);
                      if (!customReason.trim()) {
                        setCustomReason(reason);
                      }
                    }}
                    className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${selectedReason === reason ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]' : 'border-[#E5E7EB] dark:border-[#2d3148] text-[#1A1A1A] dark:text-[#e8e9f3] hover:border-[#EF4444] hover:bg-[#FEF2F2]'}`}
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
                onClick={handleReport}
                disabled={!customReason.trim() || !reporterEmail.trim() || reportLoading}
                className='w-full py-3 rounded-xl bg-[#EF4444] text-white font-medium text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-40 disabled:cursor-not-allowed'
              >
                {reportLoading ? 'Submitting...' : 'Submit Report'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {hideConfirmOpen && (
          <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/40'>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className='bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] dark:text-[#e8e9f3] font-semibold text-base'>Hide this profile?</h3>
                <button onClick={() => setHideConfirmOpen(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#e8e9f3] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <ul className='mb-5 space-y-2 text-sm text-[#4B5563] list-disc pl-5'>
                <li>You will not be able to chat with this profile.</li>
                <li>You will need to send interest again if you unhide later.</li>
                <li>Liked and shortlisted status will be removed.</li>
              </ul>
              <div className='flex gap-3'>
                <button
                  onClick={() => setHideConfirmOpen(false)}
                  className='flex-1 py-2.5 border border-[#E5E7EB] dark:border-[#2d3148] rounded-xl text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF] hover:bg-[#F8F9FB] dark:hover:bg-[#252a3f] transition-colors'
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmHideProfile}
                  disabled={interactionLoading}
                  className='flex-1 py-2.5 rounded-xl bg-[#EF4444] text-white font-medium text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  {interactionLoading ? 'Hiding...' : 'Hide Profile'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
