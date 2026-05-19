import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import {
  Heart, MapPin, Briefcase, GraduationCap,
  LogOut, Settings, Sparkles, Share2, Flag, MoreHorizontal, BookmarkPlus,
  X, UserX, ChevronLeft, ChevronRight, Eye, Handshake,
  Camera, Globe, User, CheckCircle, Home, Star, Activity, MessageCircle, Info,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { PhotoVisibilityPlaceholder } from '../components/PhotoVisibilityPlaceholder';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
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

const FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1080&q=80';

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
      <p className='text-xs text-[#9CA3AF] mb-0.5'>{label}</p>
      <p className='text-sm font-medium text-[#1A1A1A] leading-snug'>{value}</p>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }) {
  return (
    <div className='bg-white rounded-2xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
      <h3 className='text-[#1A1A1A] text-sm font-semibold mb-4 pb-2 border-b border-[#F3F4F6] flex items-center gap-2'>
        {Icon && <Icon className='w-4 h-4 text-[#6C5CE7]' />}
        {title}
      </h3>
      {children}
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

  const [photoIndex, setPhotoIndex] = useState(0);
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
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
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
      : [FALLBACK_PHOTO];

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

    const occupationPrimary = [cleanText(profile.occupation), cleanText(profile.workCity)].filter(Boolean).join(', ');

    // Determine photo visibility
    const photoVisibility = profile.candidateUser?.settings?.photoVisibility || profile.createdByUser?.settings?.photoVisibility || 'MATCHES';
    const showLastSeen = (profile.candidateUser?.settings?.showOnlineStatus ?? profile.createdByUser?.settings?.showOnlineStatus) ?? false;
    const rawLastSeenAt = profile.candidateUser?.lastSeenAt || profile.createdByUser?.lastSeenAt || null;
    const lastSeenAt = showLastSeen ? rawLastSeenAt : null;
    const ownerUser = profile.candidateUser || profile.createdByUser || null;
    const phoneVerified = Boolean(ownerUser?.phoneVerified || profile.candidatePhoneVerified);
    const emailVerified = Boolean(ownerUser?.email || profile.candidateEmail);
    const profileCompletionScore = computeProfileCompletion(profile);
    const verified = profileCompletionScore >= 100 && phoneVerified && emailVerified;
    const unmetVerificationChecks = [];
    if (profileCompletionScore < 100) unmetVerificationChecks.push('Profile completion is not 100%');
    if (!phoneVerified) unmetVerificationChecks.push('Phone is not OTP verified');
    if (!emailVerified) unmetVerificationChecks.push('Email is not OTP verified');
    const verificationHint = verified
      ? 'Verified profile'
      : `Not Verified: ${unmetVerificationChecks.join('; ')}`;

    return {
      photos,
      fullName,
      age,
      title,
      location: cleanText(profile.currentCity) || cleanText(profile.nativePlace),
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

  async function handleSendInterest() {
    if (interactionLoading || hidden || actionsDisabledByBlock) return;
    setInteractionLoading(true);
    try {
      const newVal = !interestSent;
      const result = await setProfileInteraction(profile.id, 'INTEREST', newVal);
      setInterestSent(Boolean(result.interestSent));
      setInterestReceived(Boolean(result.interestReceived));
      setHidden(Boolean(result.skipped));
      setDenied(Boolean(result.denied));
      setInterestDenied(Boolean(result.interestDenied));
    } catch (err) {
      console.error('Failed to send interest:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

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
      <div className='flex h-screen items-center justify-center bg-[#F8F9FB]'>
        <div className='flex flex-col items-center gap-3'>
          <div className='w-10 h-10 border-4 border-[#6C5CE7] border-t-transparent rounded-full animate-spin' />
          <p className='text-sm text-[#6B7280]'>Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error || !profile || !derived) {
    return (
      <div className='flex h-screen items-center justify-center bg-[#F8F9FB] px-4'>
        <div className='text-center'>
          <p className='text-[#EF4444] font-semibold mb-2'>{error || 'Profile not found'}</p>
          <button onClick={() => window.location.reload()} className='text-sm text-[#6C5CE7] underline'>Retry</button>
        </div>
      </div>
    );
  }

  const quickFacts = [
    { icon: GraduationCap, text: derived.educationPrimary },
    { icon: Briefcase, text: derived.occupationPrimary || cleanText(profile.designation) },
    { icon: User, text: [cleanText(profile.maritalStatus), cleanText(profile.familyType)].filter(Boolean).join(' • ') || null },
    { icon: Globe, text: derived.motherTongue },
  ].filter((x) => x.text);

  const compatibilityBreakdown = [
    { label: 'Culture Match', score: profile.community && profile.motherTongue ? 95 : 78 },
    { label: 'Lifestyle Match', score: profile.diet && profile.exercise ? 90 : 72 },
    { label: 'Family Match', score: profile.familyType ? 92 : 75 },
    { label: 'Career Match', score: profile.employmentStatus ? 88 : 70 },
  ];

  const compatibility = Math.round(compatibilityBreakdown.reduce((sum, it) => sum + it.score, 0) / compatibilityBreakdown.length);

  const relativesSections = [
    { key: 'KAKA', label: 'Kaka (Paternal Uncle)' },
    { key: 'MAMA', label: 'Mama (Maternal Uncle)' },
    { key: 'FUVA', label: 'Fuva (Paternal Aunt\'s Husband)' },
    { key: 'MAVSA', label: 'Mavsa (Maternal Aunt\'s Husband)' },
    { key: 'CUSTOM', label: 'Other Relatives' },
  ];

  return (
    <div className='flex h-screen bg-[#F8F9FB] overflow-hidden'>
      <div className='hidden lg:flex h-full flex-shrink-0'>
        <AppSidebar />
      </div>

      <div className='flex-1 flex flex-col min-w-0 overflow-hidden'>
        <header className='bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-5 flex items-center justify-between flex-shrink-0'>
          <div className='flex items-center gap-3 sm:gap-4'>
            <button onClick={() => navigate('/home')} className='hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0'>
              <Heart className='w-5 h-5 text-white fill-white' />
            </button>
            <button
              onClick={() => navigate('/search', { state: { activeTab: hidden ? 'Hidden' : undefined, refreshAt: Date.now() } })}
              className='flex items-center gap-1.5 text-[#6B7280] hover:text-[#1A1A1A] transition-colors'
            >
              <ChevronLeft className='w-4 h-4' />
              <span className='text-sm font-medium hidden sm:inline'>Back</span>
            </button>
            <span className='text-[#E5E7EB] select-none hidden sm:inline'>|</span>
            <h1 className='text-[#1A1A1A] text-base sm:text-lg font-semibold'>{derived.title} {derived.fullName} Profile</h1>
          </div>

          <div className='flex items-center gap-2 sm:gap-3'>
            {isOwnProfile && (
              <button
                onClick={() => navigate('/profile/me/edit')}
                className='hidden sm:flex items-center gap-2 text-sm font-medium text-white px-4 py-2 rounded-xl bg-[#6C5CE7] hover:bg-[#5b4bd4] transition-colors'
              >
                Edit Profile
              </button>
            )}
            <NavbarUtils />
            <div className='hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative' ref={profileMenuRef}>
              <button onClick={() => setProfileMenuOpen((v) => !v)} className='flex items-center gap-2.5 hover:opacity-80 transition-opacity'>
                <div className='w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0'>
                  {displayInitials}
                </div>
                <div className='text-left leading-tight'>
                  <p className='text-sm font-semibold text-[#1A1A1A]'>{displayName}</p>
                  <p className='text-xs text-[#6B7280]'>{user?.role || 'User'}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className='absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40'
                  >
                    <div className='px-4 py-3 border-b border-[#E5E7EB]'>
                      <p className='text-sm font-semibold text-[#1A1A1A]'>{displayName}</p>
                      <p className='text-xs text-[#6B7280]'>{user?.email || ''}</p>
                    </div>
                    <div className='py-1'>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors'
                      >
                        <User className='w-4 h-4 text-[#6B7280]' />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className='w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors'
                      >
                        <Settings className='w-4 h-4 text-[#6B7280]' />
                        Settings
                      </button>
                    </div>
                    <div className='border-t border-[#E5E7EB] py-1'>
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
              <div className='bg-white rounded-2xl overflow-hidden shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='relative' style={{ aspectRatio: '3/4' }}>
                  {canShowPhotos ? (
                    <ImageWithFallback src={derived.photos[photoIndex]} alt={derived.fullName} className='w-full h-full object-cover' />
                  ) : (
                    <PhotoVisibilityPlaceholder
                      photoVisibility={derived.photoVisibility}
                      isMatch={hasMatch}
                      className='w-full h-full'
                    />
                  )}
                  {canShowPhotos && (
                    <>
                      <div className='absolute top-3 right-3 flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1 rounded-full'>
                        <Camera className='w-3 h-3 text-white' />
                        <span className='text-xs text-white'>{photoIndex + 1}/{derived.photos.length}</span>
                      </div>
                      {derived.photos.length > 1 && (
                        <>
                          <button
                            onClick={() => setPhotoIndex((i) => (i - 1 + derived.photos.length) % derived.photos.length)}
                            className='absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors'
                          >
                            <ChevronLeft className='w-4 h-4' />
                          </button>
                          <button
                            onClick={() => setPhotoIndex((i) => (i + 1) % derived.photos.length)}
                            className='absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/40 hover:bg-black/60 rounded-full flex items-center justify-center text-white transition-colors'
                          >
                            <ChevronRight className='w-4 h-4' />
                          </button>
                        </>
                      )}
                    </>
                  )}
                  <div className='absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent' />
                  <div className='absolute bottom-4 left-4 right-4'>
                    <h2 className='text-white text-xl font-semibold'>{derived.fullName}{derived.age ? `, ${derived.age}` : ''}</h2>
                    <div className='flex items-center gap-1 mt-1'>
                      <MapPin className='w-3.5 h-3.5 text-white/80' />
                      <span className='text-white/80 text-sm'>{derived.location || 'Location not set'}</span>
                    </div>
                  </div>
                </div>
                {canShowPhotos && derived.photos.length > 1 && (
                  <div className='flex gap-2 p-3'>
                    {derived.photos.map((photo, i) => (
                      <button
                        key={i}
                        onClick={() => setPhotoIndex(i)}
                        className={`relative flex-1 rounded-lg overflow-hidden border-2 transition-colors ${i === photoIndex ? 'border-[#6C5CE7]' : 'border-transparent opacity-60 hover:opacity-100'}`}
                        style={{ aspectRatio: '1' }}
                      >
                        <ImageWithFallback src={photo} alt='' className='w-full h-full object-cover' />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className='bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='grid grid-cols-3 divide-x divide-[#E5E7EB] text-center mb-2'>
                  <div className='py-1'>
                    <p className='text-sm font-semibold text-[#1A1A1A]'>{derived.age ? `${derived.age} yrs` : '--'}</p>
                    <p className='text-xs text-[#6B7280] mt-0.5'>Age</p>
                  </div>
                  <div className='py-1'>
                    <p className='text-sm font-semibold text-[#1A1A1A]'>{cleanText(profile.height) || '--'}</p>
                    <p className='text-xs text-[#6B7280] mt-0.5'>Height</p>
                  </div>
                  <div className='py-1'>
                    <p className='text-sm font-semibold text-[#1A1A1A]'>{cleanText(profile.diet) || '--'}</p>
                    <p className='text-xs text-[#6B7280] mt-0.5'>Diet</p>
                  </div>
                </div>
                <div className='grid grid-cols-2 divide-x divide-[#E5E7EB] text-center border-t border-[#E5E7EB] pt-2'>
                  <div className='py-1'>
                    <p className='text-sm font-semibold text-[#1A1A1A]'>{cleanText(profile.complexion) || '--'}</p>
                    <p className='text-xs text-[#6B7280] mt-0.5'>Complexion</p>
                  </div>
                  <div className='py-1'>
                    <p className='text-sm font-semibold text-[#1A1A1A]'>{cleanText(profile.bloodGroup) || '--'}</p>
                    <p className='text-xs text-[#6B7280] mt-0.5'>Blood Group</p>
                  </div>
                </div>
              </div>

              <div className='bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='flex items-center justify-between mb-4'>
                  <h3 className='text-[#1A1A1A] text-sm font-semibold'>Compatibility Snapshot</h3>
                  <div className='flex items-center gap-1.5 bg-[#6C5CE715] px-2.5 py-1 rounded-full'>
                    <Sparkles className='w-3 h-3 text-[#6C5CE7]' />
                    <span className='text-sm font-semibold text-[#6C5CE7]'>{compatibility}%</span>
                  </div>
                </div>
                <div className='flex flex-col gap-3'>
                  {compatibilityBreakdown.map((item) => (
                    <div key={item.label}>
                      <div className='flex justify-between mb-1'>
                        <span className='text-xs text-[#6B7280]'>{item.label}</span>
                        <span className='text-xs font-medium text-[#1A1A1A]'>{item.score}%</span>
                      </div>
                      <div className='h-1.5 bg-[#F3F4F6] rounded-full overflow-hidden'>
                        <div className='h-full bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] rounded-full' style={{ width: `${item.score}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <KundaliMilanSection kundali={kundali} loading={kundaliLoading} error={kundaliError} />

              <BloodCompatibilitySection
                myBloodGroup={myProfile?.bloodGroup}
                myGender={myProfile?.gender}
                theirBloodGroup={profile?.bloodGroup}
                theirGender={profile?.gender}
              />

              <div className='bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] flex flex-col gap-3'>
                {hidden ? (
                  <div className='flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-3 py-2.5'>
                    <span className='inline-flex items-center gap-1.5 text-sm font-medium text-[#374151]'>
                      <Eye className='w-4 h-4' />
                      Hidden
                    </span>
                  </div>
                ) : interestReceived && !interestSent && !denied ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      onClick={handleAcceptInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full py-3 rounded-xl font-medium text-sm text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Accept Interest'}
                    </button>
                    <button
                      onClick={handleDenyInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full py-3 rounded-xl font-medium text-sm text-[#6B7280] bg-[#F3F4F6] hover:bg-[#E5E7EB] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Deny'}
                    </button>
                  </div>
                ) : interestDenied ? (
                  <button
                    disabled
                    className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] disabled:opacity-90 disabled:cursor-default'
                  >
                    <X className='w-4 h-4' />
                    {`Interest Denied by ${derived.fullName}`}
                  </button>
                ) : denied && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      disabled
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#F3F4F6] text-[#6B7280] border border-[#E5E7EB] disabled:opacity-90 disabled:cursor-default'
                    >
                      <X className='w-4 h-4' />
                      You Denied
                    </button>
                    <button
                      onClick={handleSendInterest}
                      disabled={interactionLoading || isOwnProfile || hidden || blocked}
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white hover:opacity-90'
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
                        className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#22C55E] text-white disabled:opacity-80 disabled:cursor-default'
                      >
                        <Handshake className='w-4 h-4' />
                        {interestAccepted ? 'Interest Accepted' : 'Interest Sent'}
                      </button>
                      <button
                        onClick={() => setShowRevokeConfirm(true)}
                        disabled={interactionLoading || isOwnProfile || blocked}
                        className='w-full py-3 rounded-xl font-medium text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                      >
                        Revoke Interest
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleSendInterest}
                      disabled={interactionLoading || isOwnProfile || blocked}
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white hover:opacity-90'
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
                    className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 border border-[#6C5CE7] text-[#6C5CE7] hover:bg-[#6C5CE715] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                  >
                    <MessageCircle className='w-4 h-4' />
                    {blocked ? 'Blocked' : hidden || (!isOwnProfile && !(interestSent && interestReceived)) ? 'Chat Locked' : 'Send Message'}
                  </button>
                )}
                <div className='grid grid-cols-3 gap-2'>
                  <button
                    onClick={handleLike}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${liked ? 'border-[#E84393] bg-[#E8439315] text-[#E84393]' : 'border-[#E5E7EB] text-[#E84393] hover:bg-[#E8439310]'}`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    {liked ? 'Liked' : 'Like'}
                  </button>
                  <button
                    onClick={handleShortlist}
                    disabled={interactionLoading || isOwnProfile || hidden || blocked}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${shortlisted ? 'border-[#F59E0B] bg-[#F59E0B15] text-[#F59E0B]' : 'border-[#E5E7EB] text-[#F59E0B] hover:bg-[#F59E0B10]'}`}
                  >
                    <BookmarkPlus className='w-4 h-4' />
                    {shortlisted ? 'Shortlisted' : 'Shortlist'}
                  </button>
                  <button
                    onClick={hidden ? handleUnhideProfile : handleHideProfile}
                    disabled={interactionLoading || isOwnProfile || blocked}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${hidden ? 'border-[#6B7280] bg-[#6B728015] text-[#374151]' : 'border-[#E5E7EB] text-[#DC2626] hover:bg-[#FEF2F2]'}`}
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

              <div className='bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='flex gap-2'>
                  <button onClick={handleShareProfile} disabled={blocked} className='flex-1 py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5 text-[#6B7280] hover:bg-[#F8F9FB] transition-colors border border-[#E5E7EB] disabled:opacity-60 disabled:cursor-not-allowed'>
                    <Share2 className='w-4 h-4' />
                    Share Profile
                  </button>
                  <div className='relative' ref={moreRef}>
                    <button
                      onClick={() => setMoreOpen((v) => !v)}
                      className='py-2.5 px-3.5 rounded-xl text-sm flex items-center justify-center text-[#6B7280] hover:bg-[#F8F9FB] transition-colors border border-[#E5E7EB]'
                    >
                      <MoreHorizontal className='w-4 h-4' />
                    </button>
                    <AnimatePresence>
                      {moreOpen && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -4 }}
                          className='absolute bottom-full right-0 mb-2 w-44 bg-white rounded-xl shadow-[0px_8px_32px_rgba(0,0,0,0.12)] border border-[#E5E7EB] overflow-hidden z-20'
                        >
                          <button onClick={requestBlockToggle} disabled={blockLoading} className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors disabled:opacity-60 ${blocked ? 'text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#6B7280] hover:bg-[#F8F9FB]'}`}>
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
              <div className='bg-white rounded-2xl p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='flex items-start justify-between mb-4'>
                  <div>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h2 className='text-[#1A1A1A] text-xl sm:text-2xl font-semibold'>{derived.title} {derived.fullName}</h2>
                      {derived?.verified ? (
                        <div className='flex items-center gap-1 bg-[#22C55E15] px-2 py-0.5 rounded-full'>
                          <CheckCircle className='w-3.5 h-3.5 text-[#22C55E]' />
                          <span className='text-xs font-medium text-[#22C55E]'>Verified</span>
                        </div>
                      ) : (
                        <div className='relative inline-flex items-center gap-1.5' ref={verificationHintRef}>
                          {isOwnProfile ? (
                            <button
                              type='button'
                              onClick={() => navigate('/settings')}
                              className='text-xs font-medium text-[#6C5CE7] bg-[#EEF2FF] px-2 py-0.5 rounded-full hover:bg-[#E0E7FF] transition-colors'
                            >
                              Verify Profile
                            </button>
                          ) : (
                            <div className='flex items-center gap-1 bg-[#F59E0B1A] px-2 py-0.5 rounded-full'>
                              <span className='text-xs font-medium text-[#B45309]'>Not Verified</span>
                            </div>
                          )}
                          <button
                            type='button'
                            onClick={() => setShowVerificationHint((v) => !v)}
                            className='text-[#B45309] hover:text-[#92400E] transition-colors'
                            aria-label='Show verification details'
                            title={derived?.verificationHint}
                          >
                            <Info className='w-3.5 h-3.5' />
                          </button>
                          <AnimatePresence>
                            {showVerificationHint && (
                              <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                                className='absolute top-full mt-1 left-0 z-20 w-64 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-2.5 shadow-[0px_8px_24px_rgba(180,83,9,0.16)]'
                              >
                                <p className='text-[11px] font-semibold text-[#92400E] mb-1'>Not Verified Because</p>
                                <ul className='space-y-1'>
                                  {(derived?.unmetVerificationChecks || []).map((item) => (
                                    <li key={item} className='text-[11px] text-[#78350F] leading-4'>
                                      - {item}
                                    </li>
                                  ))}
                                </ul>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                      {canRenderPresenceBadge && (
                        <div
                          className={`flex items-center gap-1 px-2 py-0.5 rounded-full ${
                            resolvedOnlineStatus ? 'bg-[#22C55E15]' : 'bg-[#F3F4F6]'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${resolvedOnlineStatus ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'}`} />
                          <span className={`text-xs font-medium ${resolvedOnlineStatus ? 'text-[#22C55E]' : 'text-[#6B7280]'}`}>
                            {resolvedOnlineStatus ? 'Live Now' : formatLastSeen(derived?.lastSeenAt)}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className='flex items-center gap-2 mt-1 flex-wrap text-sm text-[#6B7280]'>
                      <span>
                        {derived.age ? `${derived.age} yrs` : 'Age hidden'}
                        {cleanText(profile.height) ? ` • ${profile.height}` : ''}
                        {cleanText(profile.candidateGender) ? ` • ${profile.candidateGender}` : ''}
                      </span>
                      {derived.location && (
                        <>
                          <span className='text-[#D1D5DB]'>•</span>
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
                    <div key={fact.text} className='flex items-center gap-1.5 bg-[#F8F9FB] px-3 py-1.5 rounded-full text-sm text-[#6B7280] border border-[#E5E7EB]'>
                      <fact.icon className='w-3.5 h-3.5 text-[#6C5CE7] flex-shrink-0' />
                      <span>{fact.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <SectionCard title='About' icon={User}>
                <div className='space-y-5'>
                  <div>
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2'>About Me</h4>
                    <p className='text-[#6B7280] leading-relaxed text-sm'>{cleanText(profile.about) || 'No bio added yet.'}</p>
                  </div>

                  {derived.hobbies.length > 0 && (
                    <div>
                      <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2'>Interests and Hobbies</h4>
                      <div className='flex flex-wrap gap-2'>
                        {derived.hobbies.map((interest, i) => (
                          <span key={`${interest}-${i}`} className='bg-[#6C5CE715] text-[#6C5CE7] px-3 py-1.5 rounded-full text-sm font-medium'>
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2'>Languages Known</h4>
                      <div className='flex flex-wrap gap-2'>
                        {derived.languagesKnown.length > 0 ? derived.languagesKnown.map((lang, i) => (
                          <span key={`${lang}-${i}`} className='bg-[#F8F9FB] border border-[#E5E7EB] text-[#6B7280] px-3 py-1.5 rounded-full text-sm'>
                            {lang}
                          </span>
                        )) : <span className='text-sm text-[#9CA3AF]'>Not specified</span>}
                      </div>
                    </div>
                    <div>
                      <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2'>Family Type</h4>
                      <p className='text-sm font-medium text-[#1A1A1A]'>{cleanText(profile.familyType) || 'Not specified'}</p>
                    </div>
                  </div>
                </div>
              </SectionCard>

              <SectionCard title='Career and Education' icon={Briefcase}>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-5'>
                  <InfoRow label='Employment Status' value={cleanText(profile.employmentStatus)} />
                  <InfoRow label='Employer Type' value={cleanText(profile.employerType)} />
                  <InfoRow label='Annual Income' value={cleanText(profile.annualIncome)} />
                  <InfoRow label='Work City' value={cleanText(profile.workCity)} />
                  <InfoRow label='Work Type' value={cleanText(profile.workType)} />
                  <InfoRow label='Weekly Off' value={Array.isArray(profile.leaveDaysCustom) && profile.leaveDaysCustom.length > 0 ? profile.leaveDaysCustom.join(', ') : cleanText(profile.leaveDays)} />
                </div>

                {Array.isArray(profile.employments) && profile.employments.length > 0 && (
                  <div className='mb-5'>
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Employment History</h4>
                    <div className='flex flex-col gap-3'>
                      {profile.employments.map((emp, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <div className='flex items-start justify-between gap-2 mb-1.5'>
                            <div>
                              <p className='text-sm font-semibold text-[#1A1A1A]'>
                                {cleanText(emp.designation) || 'Employee'}
                              </p>
                              <p className='text-xs text-[#6B7280]'>
                                {[cleanText(emp.companyName), cleanText(emp.workCity)].filter(Boolean).join(', ') || 'Company not specified'}
                              </p>
                              {cleanText(emp.employerType) && <p className='text-xs text-[#9CA3AF]'>{emp.employerType}</p>}
                            </div>
                            {cleanText(emp.annualIncome) && (
                              <span className='flex-shrink-0 text-xs font-medium text-[#6C5CE7] bg-[#6C5CE715] px-2 py-0.5 rounded-full'>
                                {emp.annualIncome} LPA
                              </span>
                            )}
                          </div>
                          {emp.isCurrent && <p className='text-xs text-[#10B981] font-medium'>Current Job</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(profile.businesses) && profile.businesses.length > 0 && (
                  <div className='mb-5'>
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Business</h4>
                    <div className='flex flex-col gap-3'>
                      {profile.businesses.map((biz, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <div className='flex items-start justify-between gap-2 mb-1.5'>
                            <div>
                              <p className='text-sm font-semibold text-[#1A1A1A]'>
                                {cleanText(biz.businessName) || 'Business'}
                              </p>
                              <p className='text-xs text-[#6B7280]'>
                                {cleanText(biz.businessType) || cleanText(biz.businessNature) || 'Type not specified'}
                              </p>
                            </div>
                            {cleanText(biz.annualTurnover) && (
                              <span className='flex-shrink-0 text-xs font-medium text-[#6C5CE7] bg-[#6C5CE715] px-2 py-0.5 rounded-full'>
                                ₹{biz.annualTurnover} Turnover
                              </span>
                            )}
                          </div>
                          {biz.isCurrent && <p className='text-xs text-[#10B981] font-medium'>Current Business</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {Array.isArray(profile.incomeSources) && profile.incomeSources.length > 0 && (
                  <div className='mb-5'>
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Income Sources</h4>
                    <div className='flex flex-col gap-2'>
                      {profile.incomeSources.map((src, i) => (
                        <div key={i} className='flex items-center justify-between p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <p className='text-sm font-medium text-[#1A1A1A]'>
                            {src.source === 'Other' ? (cleanText(src.sourceOther) || 'Other') : cleanText(src.source) || 'Income Source'}
                          </p>
                          {cleanText(src.amount) && (
                            <span className='text-xs font-medium text-[#6C5CE7] bg-[#6C5CE715] px-2 py-0.5 rounded-full'>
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
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Education History</h4>
                    <div className='flex flex-col gap-3'>
                      {profile.educations.map((edu, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <div className='flex items-start justify-between gap-2 mb-1.5'>
                            <div>
                              <p className='text-sm font-semibold text-[#1A1A1A]'>
                                {[cleanText(edu.degreeType), cleanText(edu.fieldOfStudy)].filter(Boolean).join(' - ') || 'Education'}
                              </p>
                              <p className='text-xs text-[#6B7280]'>
                                {[cleanText(edu.collegeName), cleanText(edu.collegeCity)].filter(Boolean).join(', ') || cleanText(edu.universityName) || 'Institute not specified'}
                              </p>
                              {cleanText(edu.universityName) && <p className='text-xs text-[#9CA3AF]'>{edu.universityName}</p>}
                            </div>
                            {cleanText(edu.level) && <span className='flex-shrink-0 text-xs font-medium text-[#6C5CE7] bg-[#6C5CE715] px-2 py-0.5 rounded-full'>{edu.level}</span>}
                          </div>
                          {cleanText(edu.cgpa) && <p className='text-xs text-[#6B7280]'>CGPA / Score: <span className='font-medium text-[#1A1A1A]'>{edu.cgpa}</span></p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </SectionCard>

              <SectionCard title='Lifestyle and Habits' icon={Activity}>
                <div className='grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 mb-4'>
                  <InfoRow label='Diet' value={cleanText(profile.diet)} />
                  <InfoRow label='Exercise' value={cleanText(profile.exercise)} />
                  <InfoRow label='Mother Tongue' value={derived.motherTongue} />
                  <InfoRow label='Marital Status' value={cleanText(profile.maritalStatus)} />
                  <InfoRow label='Smoking' value={cleanText(profile.smoking)} />
                  <InfoRow label='Drinking' value={cleanText(profile.drinking)} />
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-[#F3F4F6]'>
                  <InfoRow label='Favourite Cuisine' value={derived.favCuisine.join(', ')} />
                  <InfoRow label='Favourite Music' value={derived.favMusic.join(', ')} />
                  <InfoRow label='Favourite Sports' value={derived.favSports.join(', ')} />
                  <InfoRow label='Favourite Movies' value={derived.favMovies.join(', ')} />
                  <InfoRow label='Travel Preferences' value={derived.favTravel.join(', ')} />
                </div>
              </SectionCard>

              <SectionCard title='Birth and Horoscope' icon={Star}>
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
              </SectionCard>

              <SectionCard title='Family Details' icon={Home}>
                <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Parents</h4>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                  <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                    <p className='text-xs text-[#9CA3AF] mb-2'>Father</p>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                      <InfoRow label='Name' value={[cleanText(profile.fatherTitle), cleanText(profile.fatherName)].filter(Boolean).join(' ')} />
                      <InfoRow label='Occupation' value={cleanText(profile.fatherOccupation)} />
                      <InfoRow label='City' value={cleanText(profile.fatherCity)} />
                      <InfoRow label='Mobile' value={cleanText(profile.fatherMobile)} />
                    </div>
                  </div>
                  <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                    <p className='text-xs text-[#9CA3AF] mb-2'>Mother</p>
                    <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                      <InfoRow label='Name' value={[cleanText(profile.motherTitle), cleanText(profile.motherName)].filter(Boolean).join(' ')} />
                      <InfoRow label='Occupation' value={cleanText(profile.motherOccupation)} />
                      <InfoRow label='City' value={cleanText(profile.motherCity)} />
                      <InfoRow label='Mobile' value={cleanText(profile.motherMobile)} />
                    </div>
                  </div>
                </div>

                {(profile.paternalGrandName || profile.maternalGrandName) && (
                  <>
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Grandparents</h4>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                      {profile.paternalGrandName && (
                        <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <p className='text-xs text-[#9CA3AF] mb-2'>Paternal Grandfather</p>
                          <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                            <InfoRow label='Name' value={[cleanText(profile.paternalGrandTitle), cleanText(profile.paternalGrandName)].filter(Boolean).join(' ')} />
                            <InfoRow label='Occupation' value={cleanText(profile.paternalGrandOccupation)} />
                            <InfoRow label='City' value={cleanText(profile.paternalGrandCity)} />
                            <InfoRow label='Mobile' value={cleanText(profile.paternalGrandMobile)} />
                          </div>
                        </div>
                      )}
                      {profile.maternalGrandName && (
                        <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <p className='text-xs text-[#9CA3AF] mb-2'>Maternal Grandfather</p>
                          <div className='grid grid-cols-2 gap-x-3 gap-y-1.5'>
                            <InfoRow label='Name' value={[cleanText(profile.maternalGrandTitle), cleanText(profile.maternalGrandName)].filter(Boolean).join(' ')} />
                            <InfoRow label='Occupation' value={cleanText(profile.maternalGrandOccupation)} />
                            <InfoRow label='City' value={cleanText(profile.maternalGrandCity)} />
                            <InfoRow label='Mobile' value={cleanText(profile.maternalGrandMobile)} />
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {derived.siblings.length > 0 && (
                  <>
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Siblings</h4>
                    <div className='flex flex-col gap-3 mb-5'>
                      {derived.siblings.map((sib, i) => (
                        <div key={i} className='flex flex-col gap-2'>
                          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
                            <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                              <div className='flex items-center justify-between mb-2'>
                                <p className='text-xs text-[#9CA3AF]'>{sib.typeLabel}</p>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${sib.isMarried ? 'bg-green-50 text-green-700' : 'bg-white text-[#6B7280] border border-[#E5E7EB]'}`}>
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
                              <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                                <p className='text-xs text-[#9CA3AF] mb-2'>Spouse</p>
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
                            <div className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                              <p className='text-xs text-[#9CA3AF] mb-2'>Father-in-law</p>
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
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Extended Family</h4>
                    <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5'>
                      {relativesSections.map((sec) => (derived.relativesByCategory[sec.key] || []).map((r, i) => (
                        <div key={`${sec.key}-${i}`} className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB]'>
                          <p className='text-xs text-[#9CA3AF] mb-2'>{sec.label}</p>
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
                    <h4 className='text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-3'>Addresses</h4>
                    <div className='flex flex-col gap-2'>
                      {profile.addresses.map((addr, i) => (
                        <div key={i} className='p-3 bg-[#F8F9FB] rounded-xl border border-[#E5E7EB] flex items-start gap-3'>
                          <MapPin className='w-3.5 h-3.5 text-[#6C5CE7] mt-0.5 flex-shrink-0' />
                          <div>
                            <p className='text-xs font-semibold text-[#6C5CE7] mb-0.5'>{cleanText(addr.label) || `Address ${i + 1}`}</p>
                            <p className='text-sm text-[#1A1A1A]'>{cleanText(addr.line1) || '-'}</p>
                            <p className='text-xs text-[#6B7280]'>
                              {[cleanText(addr.city), cleanText(addr.state), cleanText(addr.pincode)].filter(Boolean).join(', ')}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </SectionCard>

              {derived.expectations.length > 0 && (
                <SectionCard title='Partner Expectations' icon={Heart}>
                  <p className='text-sm text-[#6B7280] leading-relaxed'>{derived.expectations.join(', ')}</p>
                </SectionCard>
              )}
            </div>
          </div>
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
              className='bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] font-semibold text-base'>{blocked ? 'Unblock this profile?' : 'Block this profile?'}</h3>
                <button onClick={() => setBlockConfirmOpen(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <p className='text-sm text-[#6B7280] mb-5 leading-relaxed'>
                {blocked
                  ? 'You will restore actions and can interact with this profile again.'
                  : 'You will block this profile and all actions (interest, like, shortlist, hide, share, report, and chat) will be disabled until you unblock.'}
              </p>
              <div className='flex gap-3'>
                <button
                  onClick={() => setBlockConfirmOpen(false)}
                  className='flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors'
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
              className='bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 w-full sm:max-w-xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)]'
              onClick={(e) => e.stopPropagation()}
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] font-semibold text-lg'>Share profile</h3>
                <button onClick={() => setShareOpen(false)} className='text-[#6B7280] hover:text-[#1A1A1A] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>

              <p className='text-sm text-[#6B7280] mb-4'>Share {derived.fullName}'s profile with family and friends.</p>

              <div className='grid grid-cols-2 gap-2 mb-4'>
                <button
                  onClick={() => handleSelectShareMode('normal')}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${shareMode === 'normal' ? 'border-[#6C5CE7] bg-[#6C5CE715] text-[#6C5CE7]' : 'border-[#E5E7EB] text-[#6B7280] hover:bg-[#F8F9FB]'}`}
                >
                  Normal Link
                </button>
                <button
                  onClick={() => handleSelectShareMode('expiring')}
                  className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${shareMode === 'expiring' ? 'border-[#6C5CE7] bg-[#6C5CE715] text-[#6C5CE7]' : 'border-[#E5E7EB] text-[#6B7280] hover:bg-[#F8F9FB]'}`}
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
                  <span className='text-xs text-[#4B5563] text-center'>WhatsApp</span>
                </a>
              </div>

              <div className='rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-2 flex items-center gap-2'>
                <input
                  value={shareLoading && shareMode === 'expiring' ? 'Generating link...' : (activeShareUrl || '')}
                  readOnly
                  className='flex-1 bg-transparent text-sm text-[#1A1A1A] px-2 py-2 outline-none'
                  placeholder='Share link will appear here'
                />
                <button
                  onClick={handleCopyShareLink}
                  disabled={!activeShareUrl || (shareLoading && shareMode === 'expiring')}
                  className='px-4 py-2 rounded-xl bg-white border border-[#E5E7EB] text-sm font-medium text-[#1A1A1A] hover:bg-[#F3F4F6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              {shareError && <p className='text-sm text-[#EF4444] mt-3'>{shareError}</p>}

              <p className='mt-4 text-xs leading-relaxed text-[#6B7280] bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl p-3'>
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
              className='bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl'
              onClick={(e) => e.stopPropagation()}
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] font-semibold'>Report Profile</h3>
                <button onClick={() => setReportOpen(false)} className='text-[#6B7280] hover:text-[#1A1A1A] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <p className='text-sm text-[#6B7280] mb-3'>Share your email and reason so admin can review this profile properly.</p>
              <div className='mb-3'>
                <label className='text-xs font-semibold text-[#374151] mb-1 block'>Your Email</label>
                <input
                  type='email'
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder='you@example.com'
                  className='w-full h-10 rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#6C5CE7]'
                />
              </div>
              <p className='text-sm text-[#6B7280] mb-2'>Choose a quick reason (optional):</p>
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
                    className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${selectedReason === reason ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]' : 'border-[#E5E7EB] text-[#1A1A1A] hover:border-[#EF4444] hover:bg-[#FEF2F2]'}`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <div className='mb-5'>
                <label className='text-xs font-semibold text-[#374151] mb-1 block'>Reason Details</label>
                <textarea
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  rows={4}
                  placeholder='Write what happened...'
                  className='w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#6C5CE7]'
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
              className='bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] font-semibold text-base'>Hide this profile?</h3>
                <button onClick={() => setHideConfirmOpen(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors'>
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
                  className='flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors'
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
        {showRevokeConfirm && (
          <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/40'>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className='bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <h3 className='text-[#1A1A1A] font-semibold text-base'>Revoke Interest?</h3>
                <button onClick={() => setShowRevokeConfirm(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <p className='text-sm text-[#6B7280] mb-5 leading-relaxed'>
                This will withdraw your interest from this profile. You can send interest again later.
              </p>
              <div className='flex gap-3'>
                <button
                  onClick={() => setShowRevokeConfirm(false)}
                  className='flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors'
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    setShowRevokeConfirm(false);
                    await handleSendInterest();
                  }}
                  disabled={interactionLoading}
                  className='flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                >
                  {interactionLoading ? 'Updating...' : 'Revoke'}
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
              className='bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4'
            >
              <div className='flex items-center justify-between mb-4'>
                <div className='w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center'>
                  <LogOut className='w-5 h-5 text-[#EF4444]' />
                </div>
                <button onClick={() => setShowLogout(false)} className='text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors'>
                  <X className='w-5 h-5' />
                </button>
              </div>
              <h3 className='text-[#1A1A1A] font-semibold text-base mb-1'>Log out of Wani Connect?</h3>
              <p className='text-sm text-[#6B7280] mb-5 leading-relaxed'>
                You will be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className='flex gap-3'>
                <button onClick={() => setShowLogout(false)} className='flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors'>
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
