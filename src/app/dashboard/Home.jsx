import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Settings,
  Eye, TrendingUp, Star, MapPin, Briefcase, ChevronRight, ChevronLeft,
  Sparkles, LogOut, X, User, Lock,
  MessageCircle, BookmarkPlus, Ban, Crown,
  BadgeCheck, Timer, BarChart3,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { getHomeDashboard } from '../../services/dashboardService';
import { setProfileInteraction } from '../../services/interactionsService';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { BiodataImportButton } from '../components/biodata-import/BiodataImportDialog';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { MATCHING_FIELD_LABELS } from '../profile/matchingRequiredFields';
import { resendMyInvite } from '../../services/inviteService';
import toast from 'react-hot-toast';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';

const brandMaroon = '#6B1428';
const brandMaroonDark = '#4A0D1C';
const brandMaroonDeep = '#3D0F1A';
const brandMaroonLight = '#8B2540';
const brandGold = '#C4A052';
const brandGoldLight = '#E8D5A3';
const brandGoldDark = '#B8860B';
const brandCream = '#FDF8F3';
const brandCreamDark = '#F5EDE4';
const brandRose = '#E84393';

const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const premiumGradient = `linear-gradient(135deg, ${brandMaroonDeep} 0%, ${brandMaroon} 45%, ${brandGoldDark} 100%)`;

/* Shell + card surfaces (aligned with sidebar/navbar border system) */
const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const boxCard = `${surfaceCard} rounded-2xl`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textAccent = 'text-[#9A7229] dark:text-[#C4A052]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';
const innerWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';
const borderSubtle = shellBorder;
const divideSubtle = `divide-[#E5E7EB] dark:divide-[#2d3148]`;

const statsMeta = [
  { key: 'profileViews', icon: Eye, color: brandMaroon, bg: '#6B142812', labelKey: 'home.stats.profileViews', hintKey: 'home.stats.profileViewsHint' },
  { key: 'totalMatches', icon: Heart, color: brandRose, bg: '#E8439315', labelKey: 'home.stats.totalMatches', hintKey: 'home.stats.totalMatchesHint' },
  { key: 'interestsSent', icon: Star, color: brandGoldDark, bg: '#C4A05218', labelKey: 'home.stats.interestsSent', hintKey: 'home.stats.interestsSentHint' },
  { key: 'profileScore', icon: TrendingUp, color: brandMaroonLight, bg: '#8B254015', labelKey: 'home.stats.profileScore', hintKey: 'home.stats.profileScoreHint' },
];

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

function formatFriendlyActivityTime(label, iso, t) {
  const raw = iso || label;
  const date = raw ? new Date(raw) : null;
  if (date && !Number.isNaN(date.getTime())) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfThatDay = new Date(date);
    startOfThatDay.setHours(0, 0, 0, 0);
    const dayDiff = Math.round((startOfToday - startOfThatDay) / (1000 * 60 * 60 * 24));
    if (dayDiff <= 0) return t('home.activityToday');
    if (dayDiff === 1) return t('home.activityYesterday');
    if (dayDiff < 7) return t('home.profileVisitors.viewedDaysAgo', { count: dayDiff });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  if (typeof label === 'string' && label.trim()) {
    const lower = label.toLowerCase();
    if (lower.includes('just now') || lower.includes('min')) return label;
    if (lower.includes('58 days') || /\d+\s*days?\s*ago/.test(lower)) {
      const days = Number((lower.match(/(\d+)\s*days?/) || [])[1]);
      if (Number.isFinite(days) && days > 14) return label.replace(/\s*\(.*\)\s*$/, '').trim() || label;
    }
    return label;
  }
  return '';
}

function formatMatchActivity(match, isOnline) {
  if (!match) return '';
  if (isOnline) {
    return 'Live Now';
  }
  if (match.showLastSeen && match.lastSeenAt) {
    return formatLastSeen(match.lastSeenAt);
  }
  if (typeof match.activeMinutes === 'number') {
    const fallbackIso = new Date(Date.now() - Math.max(1, match.activeMinutes) * 60 * 1000).toISOString();
    return formatLastSeen(fallbackIso);
  }
  return '';
}

function formatRequestActivity(request, isOnline) {
  if (isOnline && !request?.lastSeenAt) return 'Online';
  if (request?.lastSeenAt) return formatLastSeen(request.lastSeenAt);
  return '';
}

function formatInviteRelativeTime(iso, t) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / (1000 * 60));
  if (mins < 1) return t('home.creatorInvite.timeJustNow', { defaultValue: 'just now' });
  if (mins < 60) {
    return t('home.creatorInvite.timeMinutesAgo', { count: mins, defaultValue: `${mins}m ago` });
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return t('home.creatorInvite.timeHoursAgo', { count: hours, defaultValue: `${hours}h ago` });
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return t('home.creatorInvite.timeDaysAgo', { count: days, defaultValue: `${days}d ago` });
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatInviteExpiryDate(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function resolveProfileId(profile) {
  return profile?.profileId || profile?.id || '';
}

export function HomeScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, logout, profileId } = useAuthContext();
  const { getOnlineStatus } = usePresence();
  const [showLogout,   setShowLogout]  = useState(false);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [viewAllModal, setViewAllModal] = useState('');
  const [visitorsModalPage, setVisitorsModalPage] = useState(1);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [suggestionTab, setSuggestionTab] = useState('todayBestMatches');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resendingInvite, setResendingInvite] = useState(false);

  const openProfile = (profileId, profileName, queueList = null, source = 'home') => {
    if (!profileId) return;
    navigate(
      buildProfilePath(profileName, profileId),
      {
        state: buildProfileNavState({
          profileId,
          matchQueue: queueList,
          matchQueueSource: source,
        }),
      },
    );
  };

  // Shared photo visibility (Settings ALL / MATCHES / NONE) — same rule as Profile & Search
  const canShowPhoto = (photoVisibility = 'MATCHES', hasInteraction = false) => (
    canShowProfilePhotos({
      photoVisibility,
      isMatch: Boolean(hasInteraction),
    })
  );

  const [pendingLikeId, setPendingLikeId] = useState('');
  const [pendingInterestId, setPendingInterestId] = useState('');
  const [pendingRequestId, setPendingRequestId] = useState('');
  const [interestArm, setInterestArm] = useState(null); // { id, nextActive }
  const profileMenuRef = useRef(null);
  const interestArmTimerRef = useRef(null);
  const commitInterestRef = useRef(null);
  const interestCommitInFlightRef = useRef(new Set());
  const INTEREST_ARM_MS = 4000;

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
    verified: Boolean(profile?.verified),
    showLastSeen: Boolean(profile?.showLastSeen),
    lastSeenAt: profile?.lastSeenAt || null,
    activeMinutes: profile?.activeMinutes ?? null,
  });

  const role = user?.role || dashboard?.role || 'CANDIDATE';
  const displayName = user?.fullName || user?.name || 'User';
  const displayEmail = user?.email || '';
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const currentHour = new Date().getHours();
  const greetingKey = currentHour < 12
    ? 'home.greetingMorning'
    : currentHour < 17
    ? 'home.greetingAfternoon'
    : 'home.greetingEvening';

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
    return () => {
      mounted = false;
    };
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

  const stats = statsMeta.map((s) => ({
    ...s,
    rawValue: Number(dashboard?.stats?.[s.key] ?? 0),
    value: s.key === 'profileScore'
      ? `${dashboard?.stats?.[s.key] ?? 0}%`
      : new Intl.NumberFormat().format(Number(dashboard?.stats?.[s.key] ?? 0)),
    label: t(s.labelKey),
    hint: t(s.hintKey),
  }));

  const interestsLabel = role === 'CREATOR'
    ? t('home.stats.interestsSentCreator')
    : t('home.stats.interestsSentCandidate');

  const activities = Array.isArray(dashboard?.activities) ? dashboard.activities : [];
  const statSignals = dashboard?.statSignals || {};
  const profileVisitorsRaw = Array.isArray(dashboard?.profileVisitors) ? dashboard.profileVisitors : [];
  const profileVisitors = profileVisitorsRaw.map(normalizeProfile);
  const profileVisitorsPreviewLimit = 3;
  const profileVisitorsModalPageSize = 8;
  const recentActivityPreviewLimit = 3;
  const profileVisitorsPreview = profileVisitors.slice(0, profileVisitorsPreviewLimit);
  const totalVisitorsModalPages = Math.max(1, Math.ceil(profileVisitors.length / profileVisitorsModalPageSize));
  const visitorsModalStart = (visitorsModalPage - 1) * profileVisitorsModalPageSize;
  const visitorsModalEnd = visitorsModalStart + profileVisitorsModalPageSize;
  const activitiesPreview = activities.slice(0, recentActivityPreviewLimit);
  const profileAnalytics = dashboard?.profileAnalytics || null;
  const suggestions = dashboard?.suggestions || {};
  const suggestionTabs = [
    { key: 'todayBestMatches', label: t('home.suggestionTabs.todayBestMatches') },
    { key: 'newThisWeek', label: t('home.suggestionTabs.newThisWeek') },
    { key: 'mostActiveNearby', label: t('home.suggestionTabs.mostActiveNearby') },
    { key: 'highlyCompatible', label: t('home.suggestionTabs.highlyCompatible') },
    { key: 'interestRequests', label: t('home.interestRequests.title') },
    { key: 'acceptedRequests', label: t('home.acceptedRequests.title') },
  ];
  const smartSuggestionPreviewLimit = 3;
  const matchSuggestionTabKeys = ['todayBestMatches', 'newThisWeek', 'mostActiveNearby', 'highlyCompatible'];
  const isMatchSuggestionTab = matchSuggestionTabKeys.includes(suggestionTab);
  const activeSuggestionsRaw = Array.isArray(suggestions?.[suggestionTab]) ? suggestions[suggestionTab] : [];
  const activeSuggestions = activeSuggestionsRaw.map(normalizeProfile);
  const activeSuggestionsPreview = activeSuggestions.slice(0, smartSuggestionPreviewLimit);
  const interestRequestsRaw = Array.isArray(dashboard?.interestRequests) ? dashboard.interestRequests : [];
  const acceptedRequestsRaw = Array.isArray(dashboard?.acceptedRequests) ? dashboard.acceptedRequests : [];
  const interestRequests = interestRequestsRaw.map(normalizeProfile);
  const acceptedRequests = acceptedRequestsRaw.map(normalizeProfile);
  const interestRequestsPreview = interestRequests.slice(0, smartSuggestionPreviewLimit);
  const acceptedRequestsPreview = acceptedRequests.slice(0, smartSuggestionPreviewLimit);
  const activeSuggestionTabLabel = suggestionTabs.find((tab) => tab.key === suggestionTab)?.label || t('home.smartSuggestions');
  const showSmartSuggestionsViewAll =
    (isMatchSuggestionTab && activeSuggestions.length > smartSuggestionPreviewLimit) ||
    (suggestionTab === 'interestRequests' && interestRequests.length > smartSuggestionPreviewLimit) ||
    (suggestionTab === 'acceptedRequests' && acceptedRequests.length > smartSuggestionPreviewLimit);
  const openSmartSuggestionsViewAll = () => {
    if (isMatchSuggestionTab) {
      setViewAllModal('matches');
      return;
    }
    if (suggestionTab === 'interestRequests') {
      setViewAllModal('interest');
      return;
    }
    if (suggestionTab === 'acceptedRequests') {
      setViewAllModal('accepted');
    }
  };
  const modalInterestRequests = viewAllModal === 'interest' ? interestRequests : interestRequestsPreview;
  const modalAcceptedRequests = viewAllModal === 'accepted' ? acceptedRequests : acceptedRequestsPreview;
  const modalProfileVisitors = viewAllModal === 'visitors'
    ? profileVisitors.slice(visitorsModalStart, visitorsModalEnd)
    : profileVisitorsPreview;
  const modalActivities = viewAllModal === 'activity' ? activities : activitiesPreview;
  const completeness = Array.isArray(dashboard?.completeness)
    ? dashboard.completeness
    : [
        { key: 'about', step: 1, done: false },
        { key: 'photos', step: 2, done: false },
        { key: 'personal', step: 2, done: false },
        { key: 'career', step: 3, done: false },
        { key: 'family', step: 4, done: false },
      ];

  // Sections signup no longer collects — a biodata import fills all of them at once.
  const biodataBackedSections = completeness.filter(
    (item) => ['personal', 'career', 'family'].includes(item.key) && !item.done,
  );
  const pendingBiodataSections = biodataBackedSections
    .map((item) => t(`home.completeness.${item.key}`))
    .join(', ');

  const profileScore = Number(dashboard?.stats?.profileScore ?? 0);
  const matchingGaps = Array.isArray(dashboard?.matchingGaps) ? dashboard.matchingGaps : [];
  const showFinishMatching = matchingGaps.length > 0;
  const matchingGapLabels = matchingGaps
    .map((key) => t(`home.finishProfile.fields.${key}`, { defaultValue: MATCHING_FIELD_LABELS[key] || key }))
    .join(', ');
  const creatorInvite = dashboard?.creatorInvite || null;
  const showCreatorInviteBanner = role === 'CREATOR' && creatorInvite && !creatorInvite.isClaimed;
  // Priority stack: finish matching → biodata → generic score (one primary CTA).
  const showBiodataPrompt = biodataBackedSections.length > 0 && !showFinishMatching;
  const showNeedsAttention = profileScore < 100 && !showFinishMatching && !showBiodataPrompt;
  const totalMatchesCount = Number(dashboard?.stats?.totalMatches ?? 0);
  const guidedLine = interestRequests.length > 0
    ? t(interestRequests.length === 1 ? 'home.guidedSummary' : 'home.guidedSummaryPlural', {
        matches: totalMatchesCount,
        interests: interestRequests.length,
      })
    : t('home.guidedSummaryNoInterest', { matches: totalMatchesCount });
  const analyticsTip = profileScore < 80
    ? t('home.profileAnalytics.tipComplete')
    : Number(profileAnalytics?.weeklyViews ?? 0) < 5
    ? t('home.profileAnalytics.tipPhotos')
    : t('home.profileAnalytics.tipReply');

  const handleStatClick = (key) => {
    if (key === 'profileViews') {
      setVisitorsModalPage(1);
      setViewAllModal('visitors');
      return;
    }
    if (key === 'totalMatches') {
      navigate('/search');
      return;
    }
    if (key === 'interestsSent') {
      navigate('/search', { state: { activeTab: 'Liked' } });
      return;
    }
    if (key === 'profileScore') {
      navigate('/profile/me/edit');
    }
  };

  const profileVisibilityLabel =
    profileScore >= 85
      ? t('home.profileStrengthVisibility.excellent', { defaultValue: 'Excellent' })
      : profileScore >= 70
      ? t('home.profileStrengthVisibility.high', { defaultValue: 'High' })
      : profileScore >= 50
      ? t('home.profileStrengthVisibility.moderate', { defaultValue: 'Moderate' })
      : t('home.profileStrengthVisibility.growing', { defaultValue: 'Growing' });

  const bestMatchReason = (match) => {
    if (!match) return t('home.bestMatch.reasons.default');
    if (match.mutualInterestsCount >= 3) {
      return t('home.bestMatch.reasons.sharedInterests', { count: match.mutualInterestsCount });
    }
    if (match.profileCompletion >= 80) {
      return t('home.bestMatch.reasons.profileQuality');
    }
    if (match.activeMinutes <= 120) {
      return t('home.bestMatch.reasons.activeNow');
    }
    return t('home.bestMatch.reasons.educationBackground');
  };

  const openEditStep = (item) => {
    navigate(`/profile/me/edit?step=${item.step}`);
  };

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

  const toggleRecentMatchLike = async (event, match) => {
    event.stopPropagation();
    const targetProfileId = match?.profileId;
    if (!targetProfileId) return;
    setError('');
    setPendingLikeId(targetProfileId);

    try {
      await setProfileInteraction(targetProfileId, 'LIKE', !match.liked);
      await refreshDashboard();
    } catch (e) {
      if (handleMatchingFieldsRequiredError(e, navigate)) return;
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingLikeId('');
    }
  };

  const clearInterestArm = () => {
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setInterestArm(null);
  };

  const commitInterestChange = async (profileId, nextActive) => {
    if (!profileId || interestCommitInFlightRef.current.has(profileId)) return;
    if (showFinishMatching) {
      handleMatchingFieldsRequiredError(
        { response: { data: { code: 'MATCHING_FIELDS_REQUIRED' } } },
        navigate,
      );
      return;
    }
    interestCommitInFlightRef.current.add(profileId);

    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }

    setError('');
    setPendingInterestId(profileId);
    try {
      await setProfileInteraction(profileId, 'INTEREST', nextActive);
      await refreshDashboard();
    } catch (e) {
      if (handleMatchingFieldsRequiredError(e, navigate)) return;
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      interestCommitInFlightRef.current.delete(profileId);
      setPendingInterestId('');
      clearInterestArm();
    }
  };
  commitInterestRef.current = commitInterestChange;

  const armInterestConfirm = (event, match) => {
    event?.stopPropagation?.();
    const targetProfileId = match?.profileId;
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
    const targetProfileId = match?.profileId;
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

  const [pendingAcceptedAction, setPendingAcceptedAction] = useState('');

  const handleAcceptedLike = async (event, request) => {
    event.stopPropagation();
    if (!request?.profileId || pendingAcceptedAction) return;

    const actionKey = `${request.profileId}:LIKE`;
    setPendingAcceptedAction(actionKey);
    setError('');
    try {
      await setProfileInteraction(request.profileId, 'LIKE', !request.liked);
      await refreshDashboard();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingAcceptedAction('');
    }
  };

  const handleAcceptedShortlist = async (event, request) => {
    event.stopPropagation();
    if (!request?.profileId || pendingAcceptedAction) return;

    const actionKey = `${request.profileId}:SHORTLIST`;
    setPendingAcceptedAction(actionKey);
    setError('');
    try {
      await setProfileInteraction(request.profileId, 'SHORTLIST', !request.shortlisted);
      await refreshDashboard();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingAcceptedAction('');
    }
  };

  const handleAcceptedRevokeInterest = async (request) => {
    if (!request?.profileId || pendingAcceptedAction) return;

    const actionKey = `${request.profileId}:INTEREST`;
    setPendingAcceptedAction(actionKey);
    setError('');
    try {
      await setProfileInteraction(request.profileId, 'INTEREST', false);
      await refreshDashboard();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingAcceptedAction('');
    }
  };

  const openRevokeConfirm = (event, request) => {
    event.stopPropagation();
    if (!request?.profileId || pendingAcceptedAction) return;
    setRevokeTarget(request);
    setShowRevokeConfirm(true);
  };

  const confirmRevokeInterest = async () => {
    if (!revokeTarget) return;
    await handleAcceptedRevokeInterest(revokeTarget);
    setShowRevokeConfirm(false);
    setRevokeTarget(null);
  };

  useEffect(() => {
    const handler = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (viewAllModal !== 'visitors') return;
    setVisitorsModalPage((prev) => Math.min(prev, totalVisitorsModalPages));
  }, [viewAllModal, totalVisitorsModalPages]);

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-[#1c1f2e]">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0 bg-white dark:bg-[#1c1f2e]">
        <AppSidebar />
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white dark:bg-[#1c1f2e]">

        {/* Top bar */}
        <header className={`bg-white dark:bg-[#1c1f2e] border-b ${shellBorder} px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0`}>
          <div className="min-w-0">
            <h1 className={`font-semibold text-base sm:text-xl leading-tight ${textHeading}`}>
              {t(greetingKey, { name: displayName })}
            </h1>
            <p className={`text-sm hidden sm:block ${textBody}`}>
              {role === 'CREATOR' ? t('home.subtitleCreator') : guidedLine}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <BiodataImportButton profileId={profileId} compact onApplied={refreshDashboard} />
            <NavbarUtils />
            <div className={`hidden sm:flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <HeaderUserAvatar initials={initials} />
                <div className="text-left leading-tight">
                  <p className={`text-sm font-semibold ${textHeading}`}>{displayName}</p>
                  <p className={`text-xs ${textBody}`}>{t(`home.role.${role.toLowerCase()}`, { defaultValue: role })}</p>
                </div>
              </button>

              {/* Dropdown menu */}
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    {/* Profile header */}
                    <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-[#2d3148]">
                      <p className={`text-sm font-semibold ${textHeading}`}>{displayName}</p>
                      <p className={`text-xs ${textBody}`}>{displayEmail}</p>
                    </div>
                    {/* Menu items */}
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <User className={`w-4 h-4 ${textBody}`} />
                        {t('home.viewProfile')}
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <Settings className={`w-4 h-4 ${textBody}`} />
                        {t('home.settings')}
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] dark:border-[#2d3148] py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#2a1d26] transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Log Out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Scrollable content */}
        <main className="flex-1 overflow-y-auto bg-[#F8F9FB] dark:bg-[#141726] px-3 pt-3 sm:px-6 sm:pt-6 pb-20 lg:pb-6 flex flex-col">
          <div className="max-w-[1420px] mx-auto w-full flex-1 flex flex-col">
          <ProfileVerificationCard className="mb-4 sm:mb-5" />

          {showCreatorInviteBanner && (
            <div className={`${boxCard} p-4 sm:p-5 mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4`}>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-base font-semibold ${textHeading}`}>{t('home.creatorInvite.title')}</p>
                  <span className={`text-[11px] font-bold uppercase tracking-wide px-2 py-1 rounded-lg ${innerWell} ${textAccent}`}>
                    {t(`home.creatorInvite.status.${String(creatorInvite.status || 'PENDING').toLowerCase()}`, {
                      defaultValue: creatorInvite.status || 'PENDING',
                    })}
                  </span>
                </div>
                <p className={`mt-1 text-sm ${textBody}`}>
                  {t('home.creatorInvite.description', {
                    name: creatorInvite.candidateName || 'the candidate',
                    email: creatorInvite.inviteEmail || t('home.creatorInvite.theirEmail'),
                  })}
                </p>
                <p className={`mt-1 text-xs ${textBody}`}>
                  {t('home.creatorInvite.manageNote', {
                    defaultValue: 'After they join, both of you can access and update the same profile.',
                  })}
                </p>
				<p className={`mt-1 text-xs ${textBody}`}>
                  {t('home.creatorInvite.chatNote')}
                </p>
                {(creatorInvite.lastSentAt || creatorInvite.expiresAt) && (
                  <p className={`mt-2 text-xs ${textBody}`}>
                    {creatorInvite.lastSentAt
                      ? t('home.creatorInvite.lastSent', {
                          time: formatInviteRelativeTime(creatorInvite.lastSentAt, t),
                          defaultValue: `Last sent ${formatInviteRelativeTime(creatorInvite.lastSentAt, t)}`,
                        })
                      : null}
                    {creatorInvite.lastSentAt && creatorInvite.expiresAt ? ' · ' : null}
                    {creatorInvite.expiresAt
                      ? t('home.creatorInvite.expires', {
                          date: formatInviteExpiryDate(creatorInvite.expiresAt),
                          defaultValue: `Expires ${formatInviteExpiryDate(creatorInvite.expiresAt)}`,
                        })
                      : null}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleResendInvite}
                disabled={resendingInvite || !creatorInvite.inviteEmail}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white shrink-0 disabled:opacity-60"
                style={{ background: primaryBtnGradient }}
              >
                {resendingInvite
                  ? t('home.creatorInvite.resending')
                  : String(creatorInvite.status).toUpperCase() === 'EXPIRED'
                    ? t('home.creatorInvite.sendNew')
                    : t('home.creatorInvite.resend')}
              </button>
            </div>
          )}

          {showFinishMatching && (
            <div className={`${boxCard} p-4 sm:p-5 mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 border-[#F5D0C8]`}>
              <div className="flex-1 min-w-0">
                <p className={`text-base font-semibold ${textHeading}`}>{t('home.finishProfile.title')}</p>
                <p className={`mt-1 text-sm ${textBody}`}>
                  {t('home.finishProfile.description', { fields: matchingGapLabels })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const onlyPhoto = matchingGaps.length === 1 && matchingGaps[0] === 'photo';
                  navigate(onlyPhoto ? '/profile/me/edit?step=2' : '/profile/me/edit?step=1');
                }}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white shrink-0"
                style={{ background: primaryBtnGradient }}
              >
                {t('home.finishProfile.cta')}
              </button>
            </div>
          )}

          {loading && (
            <div className={`${surfaceCard} rounded-2xl p-6 mb-4 text-sm ${textBody} flex items-center gap-3`}>
              <Sparkles className={`w-4 h-4 animate-pulse ${textBrand}`} />
              {t('home.loading')}
            </div>
          )}

          {error && (
            <div className="bg-[#FEF2F2] dark:bg-[#2a1d26] border border-[#FCA5A5] dark:border-[#7f1d1d] text-[#B91C1C] dark:text-[#fca5a5] rounded-2xl p-4 mb-4 text-sm">
              {error}
            </div>
          )}

          {/* Signup stops after account + essentials — biodata import is the completion path */}
          {showBiodataPrompt && (
            <div className={`${boxCard} p-4 sm:p-5 mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4`}>
              <div className="flex-1 min-w-0">
                <p className={`text-base font-semibold ${textHeading}`}>{t('home.biodataPrompt.title')}</p>
                <p className={`mt-1 text-sm ${textBody}`}>
                  {t('home.biodataPrompt.description', { sections: pendingBiodataSections })}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 shrink-0">
                <BiodataImportButton
                  profileId={profileId}
                  variant="primary"
                  label={t('home.biodataPrompt.upload')}
                  onApplied={refreshDashboard}
                />
                <button
                  type="button"
                  onClick={() => navigate('/profile/me/edit')}
                  className={`min-h-11 px-3 rounded-xl text-sm font-medium transition-colors ${textAccent}`}
                >
                  {t('home.biodataPrompt.manual')}
                </button>
              </div>
            </div>
          )}

          {/* Incomplete profile only — interest/accepted are in Smart Daily Suggestions */}
          {showNeedsAttention && (
            <div className={`${boxCard} p-4 sm:p-5 mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4`}>
              <div className="flex-1 min-w-0">
                <p className={`text-base font-semibold ${textHeading}`}>{t('home.needsAttention.title')}</p>
                <p className={`mt-1 text-sm ${textBody}`}>{t('home.needsAttention.improveProfile')}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/profile/me/edit')}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-white shrink-0"
                style={{ background: primaryBtnGradient }}
              >
                {t('home.stats.improveProfile')}
              </button>
            </div>
          )}

          {/* Quick stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5 shrink-0">
            {stats.map((stat, i) => (
              <motion.button
                type="button"
                key={stat.key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => handleStatClick(stat.key)}
                className={`${boxCard} p-4 sm:p-5 flex flex-col min-h-[7.5rem] text-left hover:shadow-[0_4px_16px_rgba(107,20,40,0.1)] transition-shadow`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: stat.bg }}>
                    <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                  </div>
                  {statSignals?.[stat.key]?.deltaLabel && (
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${innerWell} ${textBody} hidden sm:inline`}>
                      {statSignals[stat.key].deltaLabel}
                    </span>
                  )}
                </div>
                <p className={`text-3xl font-bold leading-none ${textBrand}`}>{stat.value}</p>
                <p className={`text-sm sm:text-base font-semibold mt-2 ${textHeading}`}>{stat.label}</p>
                <p className={`text-xs mt-1 leading-snug ${textBody}`}>
                  {stat.key === 'interestsSent' ? interestsLabel : stat.hint}
                </p>
                {stat.key === 'profileScore' && (
                  <>
                    <div className="mt-3 h-2 w-full rounded-full bg-[#E5E7EB] dark:bg-[#2d3148] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.max(0, Math.min(100, stat.rawValue))}%`, background: primaryBtnGradient }}
                      />
                    </div>
                    {stat.rawValue < 100 && (
                      <span className={`mt-2 text-xs font-semibold ${textBrand}`}>{t('home.stats.improveProfile')}</span>
                    )}
                  </>
                )}
              </motion.button>
            ))}
          </div>

          {/* Main content — natural height (no stretch/fill that creates uneven gaps) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 items-start">

            {/* Left: Smart Daily Suggestions + Premium */}
            <div className="lg:col-span-2 order-1 flex flex-col gap-3 sm:gap-4 min-w-0">
              <div className={`${boxCard} overflow-hidden shrink-0`}>
                <div className={`flex items-center justify-between px-4 sm:px-6 py-4 border-b ${borderSubtle}`}>
                  <div className="flex items-center min-w-0 gap-2">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#6B142812] dark:bg-[#6B142830]">
                      <Sparkles className={`w-4 h-4 ${textBrand}`} />
                    </div>
                    <div>
                      <h2 className={`text-lg font-semibold ${textHeading}`}>{t('home.smartSuggestions')}</h2>
                      <p className={`text-xs sm:text-sm hidden sm:block ${textAccent}`}>{t('home.smartSuggestionsSubtitle')}</p>
                    </div>
                  </div>
                  {showSmartSuggestionsViewAll && (
                    <button
                      type="button"
                      onClick={openSmartSuggestionsViewAll}
                      className={`text-xs sm:text-sm font-medium inline-flex items-center gap-1 hover:underline ${textBrand}`}
                    >
                      {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className={`px-4 sm:px-6 py-3 border-b ${borderSubtle} flex gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`}>
                  {suggestionTabs.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setSuggestionTab(tab.key)}
                      className={`min-h-[40px] px-4 py-2 rounded-full text-sm font-medium transition-all inline-flex items-center gap-1.5 flex-shrink-0 ${
                        suggestionTab === tab.key
                          ? 'text-white shadow-sm'
                          : `${innerWell} ${textBody} hover:opacity-90 border ${borderSubtle}`
                      }`}
                      style={suggestionTab === tab.key ? { background: primaryBtnGradient } : undefined}
                    >
                      {tab.label}
                      {tab.key === 'interestRequests' && interestRequests.length > 0 && (
                        <span
                          className={`min-w-[18px] h-[18px] rounded-full px-1 text-[10px] font-semibold inline-flex items-center justify-center ${
                            suggestionTab === tab.key ? 'bg-white/25 text-white' : 'text-white'
                          }`}
                          style={suggestionTab !== tab.key ? { background: brandMaroon } : undefined}
                        >
                          {interestRequests.length}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <div className={isMatchSuggestionTab ? 'p-4 sm:p-5' : `divide-y ${divideSubtle}`}>
                  {matchSuggestionTabKeys.includes(suggestionTab) && activeSuggestions.length === 0 && (
                    <div className="px-6 py-12 text-center">
                      <Heart className={`w-10 h-10 mx-auto mb-3 opacity-30 ${textBrand}`} />
                      <p className={`text-sm ${textBody}`}>{t('home.noMatches')}</p>
                    </div>
                  )}

                  {isMatchSuggestionTab && (
                    <div className="flex sm:grid sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto sm:overflow-visible pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                  {activeSuggestionsPreview.map((match, i) => {
                      const matchUserId = match?.candidateUserId || match?.createdByUserId || match?.userId || null;
                      const profileOnline = matchUserId ? getOnlineStatus(matchUserId) : null;
                      const hasActiveNowSignal = Number(match?.activeMinutes ?? 1) <= 0;
                      const hasPresenceIdentity = Boolean(matchUserId);
                      const canUseLivePresence = profileOnline === true || (!hasPresenceIdentity && profileOnline !== false && hasActiveNowSignal);
                      const matchActivity = formatMatchActivity(match, canUseLivePresence);
                      const showPhoto = canShowPhoto(match.photoVisibility, match.liked || match.shortlisted || match.interestSent);

                      return (
                    <motion.div
                      key={match.profileId || `${match.name}-${i}`}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.08 }}
                      className={`group relative rounded-2xl overflow-hidden border border-[#E8D5A340] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] shadow-[0_4px_20px_rgba(107,20,40,0.08)] dark:shadow-none hover:shadow-[0_8px_28px_rgba(107,20,40,0.14)] dark:hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all flex flex-col min-w-[260px] sm:min-w-0`}
                    >
                      <div
                        className={`relative aspect-[4/5] w-full overflow-hidden cursor-pointer ${innerWell}`}
                        onClick={() => openProfile(match.profileId, match.name, activeSuggestions, 'home-suggestions')}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openProfile(match.profileId, match.name, activeSuggestions, 'home-suggestions');
                          }
                        }}
                      >
                        {showPhoto ? (
                          match.photo ? (
                            <ImageWithFallback
                              src={match.photo}
                              alt={match.name}
                              className="absolute inset-0 w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" showLabel={false} iconClassName="w-10 h-10" />
                          )
                        ) : (
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                            <Lock className="w-8 h-8 text-[#C4A052]" />
                            <p className={`text-xs sm:text-sm ${textBody}`}>{t('home.photoPrivate')}</p>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#3D0F1A]/80 via-transparent to-transparent pointer-events-none" />
                        {typeof match.compatibility === 'number' ? (
                          <div
                            className="absolute top-2.5 left-2.5 z-[1] flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-white shadow-sm"
                            style={{ background: 'rgba(196,160,82,0.92)' }}
                          >
                            <Sparkles className="w-3 h-3" />
                            {match.compatibility}% match
                          </div>
                        ) : null}
                        <button
                          type="button"
                          disabled={pendingLikeId === match.profileId}
                          onClick={(event) => toggleRecentMatchLike(event, match)}
                          title={match.liked ? 'Unlike' : 'Like'}
                          aria-label={match.liked ? 'Unlike' : 'Like'}
                          className={`absolute top-2.5 right-2.5 z-[1] w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                            match.liked
                              ? 'bg-[#E84393] text-white'
                              : 'bg-white/95 dark:bg-[#1c1f2e]/95 text-[#E84393] hover:bg-[#E84393] hover:text-white'
                          } ${pendingLikeId === match.profileId ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <Heart className={`w-4 h-4 ${match.liked ? 'fill-white' : ''}`} />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 text-white pointer-events-none">
                          <div className="flex items-end justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-base leading-tight flex items-center gap-1.5 min-w-0">
                                <span className="truncate">
                                  {match.name}{match.age != null ? `, ${match.age}` : ''}
                                </span>
                                {match.verified ? (
                                  <BadgeCheck
                                    className="w-4 h-4 flex-shrink-0 text-white fill-[#22C55E]"
                                    aria-label="Verified"
                                    title="Verified"
                                  />
                                ) : null}
                              </p>
                              {match.location ? (
                                <div className="flex items-center gap-1 mt-1">
                                  <MapPin className="w-3.5 h-3.5 text-white/80 flex-shrink-0" />
                                  <span className="text-sm text-white/85 truncate">{match.location}</span>
                                </div>
                              ) : null}
                            </div>
                            {matchActivity ? (
                              <span
                                className={`flex-shrink-0 inline-flex items-center text-[11px] sm:text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap self-end ${
                                  canUseLivePresence ? 'bg-[#22C55E] text-white' : 'bg-black/40 text-white/90 backdrop-blur-sm'
                                }`}
                              >
                                {matchActivity}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <div className="p-4 flex flex-col flex-1">
                        {match.occupation ? (
                          <p className={`text-sm truncate ${textBody} mb-3`}>
                            <span className="inline-flex items-center gap-1.5 max-w-full">
                              <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="truncate">{match.occupation}</span>
                            </span>
                          </p>
                        ) : (
                          <div className="mb-3" />
                        )}
                        <div className="mt-auto" onClick={(e) => e.stopPropagation()}>
                          {interestArm?.id === match.profileId ? (
                            <div
                              className={`flex w-full min-h-[44px] rounded-xl overflow-hidden border border-[#6B1428]/35 dark:border-[#E8D5A350]`}
                            >
                              <button
                                type="button"
                                disabled={pendingInterestId === match.profileId}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  clearInterestArm();
                                }}
                                className={`w-11 flex-shrink-0 flex items-center justify-center ${innerWell} ${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] border-r ${shellBorder} transition-colors ${
                                  pendingInterestId === match.profileId ? 'opacity-60 cursor-not-allowed' : ''
                                }`}
                                aria-label="Cancel"
                                title="Cancel"
                              >
                                <X className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={pendingInterestId === match.profileId}
                                onClick={(e) => confirmArmedInterest(e, match)}
                                className={`relative flex-1 min-h-[44px] px-2 text-sm font-semibold text-white hover:opacity-95 transition-opacity overflow-hidden ${
                                  pendingInterestId === match.profileId ? 'opacity-60 cursor-not-allowed' : ''
                                }`}
                                style={{ background: primaryBtnGradient }}
                              >
                                <span className="relative z-10">
                                  {pendingInterestId === match.profileId
                                    ? (interestArm.nextActive ? 'Sending...' : 'Removing...')
                                    : interestArm.nextActive
                                      ? 'Sending...'
                                      : 'Removing...'}
                                </span>
                                {pendingInterestId !== match.profileId && (
                                  <motion.span
                                    key={`home-arm-${match.profileId}-${interestArm.nextActive}`}
                                    className="absolute bottom-0 left-0 h-1 bg-white/45"
                                    initial={{ width: '100%' }}
                                    animate={{ width: '0%' }}
                                    transition={{ duration: INTEREST_ARM_MS / 1000, ease: 'linear' }}
                                  />
                                )}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={pendingInterestId === match.profileId}
                              onClick={(e) => armInterestConfirm(e, match)}
                              className={`w-full min-h-[44px] px-3 rounded-xl text-sm font-semibold border transition-colors ${
                                match.interestSent
                                  ? `${innerWell} ${textBrand} border-[#E5E7EB] dark:border-[#2d3148]`
                                  : 'text-white border-transparent hover:opacity-90'
                              } ${pendingInterestId === match.profileId ? 'opacity-60 cursor-not-allowed' : ''}`}
                              style={match.interestSent ? undefined : { background: primaryBtnGradient }}
                            >
                              {pendingInterestId === match.profileId
                                ? 'Updating...'
                                : match.interestSent
                                  ? t('home.interestSent')
                                  : t('home.sendInterest')}
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                      );
                  })}
                    </div>
                  )}

                  {suggestionTab === 'interestRequests' && interestRequestsPreview.length === 0 && (
                    <div className="px-6 py-10 text-center">
                      <div className="w-14 h-14 rounded-full mx-auto mb-3 flex items-center justify-center bg-[#6B142812] dark:bg-[#6B142830]">
                        <Heart className={`w-6 h-6 ${textBrand}`} />
                      </div>
                      <p className={`text-sm sm:text-base ${textBody}`}>{t('home.interestRequests.empty')}</p>
                      <button
                        type="button"
                        onClick={() => navigate('/profile/me/edit')}
                        className={`mt-3 min-h-[40px] px-3 text-sm font-semibold hover:underline ${textBrand}`}
                      >
                        {t('home.interestRequests.improveVisibility')}
                      </button>
                    </div>
                  )}

                  {suggestionTab === 'interestRequests' && interestRequestsPreview.length > 0 && (
                    <div className="flex sm:grid sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto sm:overflow-visible pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {interestRequestsPreview.map((request, i) => {
                        const requestUserId = request?.candidateUserId || request?.createdByUserId || request?.userId || null;
                        const requestOnline = requestUserId ? getOnlineStatus(requestUserId) : null;
                        const requestActivity = formatRequestActivity(request, requestOnline === true);
                        const showPhoto = canShowPhoto(request.photoVisibility, false);
                        const busy = pendingRequestId === request.profileId;

                        return (
                          <motion.div
                            key={`${request.profileId}-${request.receivedAt}`}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15 + i * 0.08 }}
                            className="group relative rounded-2xl overflow-hidden border border-[#E8D5A340] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] shadow-[0_4px_20px_rgba(107,20,40,0.08)] dark:shadow-none hover:shadow-[0_8px_28px_rgba(107,20,40,0.14)] dark:hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all flex flex-col min-w-[260px] sm:min-w-0"
                          >
                            <div
                              className={`relative aspect-[4/5] w-full overflow-hidden cursor-pointer ${innerWell}`}
                              onClick={() => openProfile(request.profileId, request.name, interestRequests, 'home-interests')}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  openProfile(request.profileId, request.name, interestRequests, 'home-interests');
                                }
                              }}
                            >
                              {showPhoto ? (
                                request.photo ? (
                                  <ImageWithFallback
                                    src={request.photo}
                                    alt={request.name}
                                    className="absolute inset-0 w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                                  />
                                ) : (
                                  <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" showLabel={false} iconClassName="w-10 h-10" />
                                )
                              ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                                  <Lock className="w-8 h-8 text-[#C4A052]" />
                                  <p className={`text-xs sm:text-sm ${textBody}`}>{t('home.photoPrivate')}</p>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-[#3D0F1A]/80 via-transparent to-transparent pointer-events-none" />
                              <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 text-white pointer-events-none">
                                <div className="flex items-end justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-base leading-tight flex items-center gap-1.5 min-w-0">
                                      <span className="truncate">
                                        {request.name}{request.age != null ? `, ${request.age}` : ''}
                                      </span>
                                      {request.verified ? (
                                        <BadgeCheck
                                          className="w-4 h-4 flex-shrink-0 text-white fill-[#22C55E]"
                                          aria-label="Verified"
                                          title="Verified"
                                        />
                                      ) : null}
                                    </p>
                                    {request.location ? (
                                      <div className="flex items-center gap-1 mt-1">
                                        <MapPin className="w-3.5 h-3.5 text-white/80 flex-shrink-0" />
                                        <span className="text-sm text-white/85 truncate">{request.location}</span>
                                      </div>
                                    ) : null}
                                  </div>
                                  {requestActivity ? (
                                    <span
                                      className={`flex-shrink-0 inline-flex items-center text-[11px] sm:text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap self-end ${
                                        requestOnline ? 'bg-[#22C55E] text-white' : 'bg-black/40 text-white/90 backdrop-blur-sm'
                                      }`}
                                    >
                                      {requestActivity}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                            <div className="p-4 flex flex-col flex-1">
                              {request.occupation ? (
                                <p className={`text-sm truncate ${textBody} mb-3`}>
                                  <span className="inline-flex items-center gap-1.5 max-w-full">
                                    <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">{request.occupation}</span>
                                  </span>
                                </p>
                              ) : (
                                <div className="mb-3" />
                              )}
                              <div className="mt-auto flex gap-2" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={(event) => handleDenyRequest(event, request)}
                                  disabled={busy}
                                  className={`flex-1 min-h-[44px] px-3 rounded-xl text-sm font-semibold border transition-colors ${
                                    busy
                                      ? 'opacity-60 cursor-not-allowed'
                                      : `${innerWell} ${textBody} ${shellBorder} hover:opacity-90`
                                  }`}
                                >
                                  {t('home.interestRequests.deny')}
                                </button>
                                <button
                                  type="button"
                                  onClick={(event) => handleAcceptRequest(event, request)}
                                  disabled={busy}
                                  className={`flex-[1.4] min-h-[44px] px-3 rounded-xl text-sm font-semibold text-white transition-opacity ${
                                    busy ? 'opacity-60 cursor-not-allowed' : 'hover:opacity-90'
                                  }`}
                                  style={{ background: primaryBtnGradient }}
                                >
                                  {busy ? '...' : t('home.interestRequests.accept')}
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}

                  {suggestionTab === 'acceptedRequests' && acceptedRequestsPreview.length === 0 && (
                    <div className={`px-6 py-8 text-sm sm:text-base ${textBody}`}>
                      {t('home.acceptedRequests.empty')}
                    </div>
                  )}

                  {suggestionTab === 'acceptedRequests' && acceptedRequestsPreview.length > 0 && (
                    <div className="flex sm:grid sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto sm:overflow-visible pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {acceptedRequestsPreview.map((request, i) => {
                        const likeAction = `${request.profileId}:LIKE`;
                        const shortlistAction = `${request.profileId}:SHORTLIST`;
                        const revokeAction = `${request.profileId}:INTEREST`;
                        const requestUserId = request?.candidateUserId || request?.createdByUserId || request?.userId || null;
                        const requestOnline = requestUserId ? getOnlineStatus(requestUserId) : null;
                        const requestActivity = formatRequestActivity(request, requestOnline === true);
                        const showPhoto = canShowPhoto(request.photoVisibility, true);
                        const isBusy = Boolean(pendingAcceptedAction) && (
                          pendingAcceptedAction === likeAction ||
                          pendingAcceptedAction === shortlistAction ||
                          pendingAcceptedAction === revokeAction
                        );

                        return (
                          <motion.div
                            key={`${request.profileId}-${request.acceptedAt}`}
                            initial={{ opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15 + i * 0.08 }}
                            className="group relative rounded-2xl overflow-hidden border border-[#E8D5A340] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] shadow-[0_4px_20px_rgba(107,20,40,0.08)] dark:shadow-none hover:shadow-[0_8px_28px_rgba(107,20,40,0.14)] dark:hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all flex flex-col min-w-[260px] sm:min-w-0"
                          >
                            <div
                              className={`relative aspect-[4/5] w-full overflow-hidden cursor-pointer ${innerWell}`}
                              onClick={() => openProfile(request.profileId, request.name, acceptedRequests, 'home-accepted')}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  openProfile(request.profileId, request.name, acceptedRequests, 'home-accepted');
                                }
                              }}
                            >
                              {showPhoto ? (
                                request.photo ? (
                                  <ImageWithFallback
                                    src={request.photo}
                                    alt={request.name}
                                    className="absolute inset-0 w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                                  />
                                ) : (
                                  <NoPhotoPlaceholder className="absolute inset-0 w-full h-full" showLabel={false} iconClassName="w-10 h-10" />
                                )
                              ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center">
                                  <Lock className="w-8 h-8 text-[#C4A052]" />
                                  <p className={`text-xs sm:text-sm ${textBody}`}>{t('home.photoPrivate')}</p>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-[#3D0F1A]/80 via-transparent to-transparent pointer-events-none" />
                              <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 text-white pointer-events-none">
                                <div className="flex items-end justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-base leading-tight flex items-center gap-1.5 min-w-0">
                                      <span className="truncate">
                                        {request.name}{request.age != null ? `, ${request.age}` : ''}
                                      </span>
                                      {request.verified ? (
                                        <BadgeCheck
                                          className="w-4 h-4 flex-shrink-0 text-white fill-[#22C55E]"
                                          aria-label="Verified"
                                          title="Verified"
                                        />
                                      ) : null}
                                    </p>
                                    {request.location ? (
                                      <div className="flex items-center gap-1 mt-1">
                                        <MapPin className="w-3.5 h-3.5 text-white/80 flex-shrink-0" />
                                        <span className="text-sm text-white/85 truncate">{request.location}</span>
                                      </div>
                                    ) : null}
                                  </div>
                                  {requestActivity ? (
                                    <span
                                      className={`flex-shrink-0 inline-flex items-center text-[11px] sm:text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap self-end ${
                                        requestOnline ? 'bg-[#22C55E] text-white' : 'bg-black/40 text-white/90 backdrop-blur-sm'
                                      }`}
                                    >
                                      {requestActivity}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                            <div className="p-4 flex flex-col flex-1">
                              {request.occupation ? (
                                <p className={`text-sm truncate ${textBody} mb-3`}>
                                  <span className="inline-flex items-center gap-1.5 max-w-full">
                                    <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">{request.occupation}</span>
                                  </span>
                                </p>
                              ) : (
                                <div className="mb-3" />
                              )}
                              <div className="mt-auto space-y-2" onClick={(e) => e.stopPropagation()}>
                                {role !== 'CREATOR' && (
                                  <button
                                    type="button"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      navigate(`/chat/${request.profileId}`);
                                    }}
                                    disabled={isBusy}
                                    className={`w-full min-h-[44px] rounded-xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-opacity ${
                                      isBusy ? 'opacity-60 cursor-not-allowed' : 'hover:opacity-90'
                                    }`}
                                    style={{ background: primaryBtnGradient }}
                                  >
                                    <MessageCircle className="w-4 h-4" />
                                    {t('home.acceptedRequests.chat')}
                                  </button>
                                )}
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={(event) => handleAcceptedLike(event, request)}
                                    disabled={isBusy}
                                    title={request.liked ? t('home.acceptedRequests.unlike') : t('home.acceptedRequests.like')}
                                    className={`flex-1 min-h-[40px] rounded-xl text-sm font-medium transition-colors inline-flex items-center justify-center ${
                                      request.liked
                                        ? 'bg-[#E84393] text-white'
                                        : 'bg-[#E8439315] text-[#E84393] hover:bg-[#E84393] hover:text-white'
                                    } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                                  >
                                    <Heart className={`w-4 h-4 ${request.liked ? 'fill-white' : ''}`} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => handleAcceptedShortlist(event, request)}
                                    disabled={isBusy}
                                    title={request.shortlisted ? t('home.acceptedRequests.removeShortlist') : t('home.acceptedRequests.shortlist')}
                                    className={`flex-1 min-h-[40px] rounded-xl text-sm font-medium transition-colors inline-flex items-center justify-center ${
                                      request.shortlisted
                                        ? 'bg-[#F59E0B] text-white'
                                        : 'bg-[#F59E0B15] text-[#B45309] hover:bg-[#F59E0B] hover:text-white'
                                    } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                                  >
                                    <BookmarkPlus className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(event) => openRevokeConfirm(event, request)}
                                    disabled={isBusy}
                                    title={t('home.acceptedRequests.revokeInterest')}
                                    className={`flex-1 min-h-[40px] rounded-xl text-sm font-medium transition-colors inline-flex items-center justify-center ${
                                      isBusy
                                        ? 'bg-[#E5E7EB] dark:bg-[#2d3148] text-[#9CA3AF] cursor-not-allowed'
                                        : 'bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                                    }`}
                                  >
                                    <Ban className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Premium — content-sized, does not stretch to fill column height */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="shrink-0 rounded-2xl p-5 sm:p-6 relative overflow-hidden shadow-[0_4px_16px_rgba(107,20,40,0.15)]"
                style={{ background: premiumGradient }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20" style={{ background: brandGoldLight, transform: 'translate(30%, -30%)' }} />
                <div className="absolute bottom-0 left-0 w-24 h-24 rounded-full opacity-10" style={{ background: brandGoldLight, transform: 'translate(-30%, 30%)' }} />
                <div className="relative flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10">
                        <Crown className="w-5 h-5 text-[#E8D5A3]" />
                      </div>
                      <h3 className="text-base sm:text-lg font-semibold text-white">{t('home.premium.title')}</h3>
                    </div>
                    <p className="text-sm text-[#E8D5A3]/90 leading-relaxed max-w-xl">
                      {t('home.premium.description')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="w-full sm:w-auto sm:min-w-[11rem] h-11 px-6 rounded-xl text-sm font-semibold transition-colors hover:bg-[#F5EDE4] shrink-0"
                    style={{ background: brandGoldLight, color: brandMaroonDeep }}
                  >
                    {t('home.premium.cta')}
                  </button>
                </div>
              </motion.div>
            </div>

            {/* Right sidebar widgets — consistent gap, no mt-auto push */}
            <div className="lg:col-span-1 order-2 flex flex-col gap-4 min-w-0">

              {/* Who viewed you */}
              <div className={`${boxCard} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#C4A05218] dark:bg-[#C4A05225]">
                      <Eye className={`w-5 h-5 ${textAccent}`} />
                    </div>
                    <h3 className={`text-base font-semibold ${textHeading}`}>{t('home.profileVisitors.title')}</h3>
                  </div>
                  {profileVisitors.length > 0 && (
                    <button
                      type="button"
                      onClick={() => { setVisitorsModalPage(1); setViewAllModal('visitors'); }}
                      className={`text-sm font-medium inline-flex items-center gap-0.5 hover:underline ${textBrand}`}
                    >
                      {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {profileVisitors.length === 0 ? (
                  <p className={`text-sm ${textBody}`}>{t('home.profileVisitors.empty')}</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {profileVisitorsPreview.map((visitor) => {
                      const visitorPhotoVisible = canShowPhoto(visitor.photoVisibility, visitor.liked || visitor.shortlisted || visitor.interestSent);
                      return (
                        <div
                          key={`${visitor.profileId}-${visitor.viewedAt}`}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl ${innerWell}`}
                        >
                          {visitorPhotoVisible && visitor.photo ? (
                            <ImageWithFallback src={visitor.photo} alt={visitor.name} className="w-11 h-11 rounded-full object-cover flex-shrink-0 ring-2 ring-[#E8D5A3]/30 dark:ring-[#C4A052]/30" />
                          ) : (
                            <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 bg-[#C4A05220]">
                              <Lock className={`w-4 h-4 ${textAccent}`} />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className={`text-sm sm:text-base font-medium truncate ${textHeading}`}>
                              {visitor.name}{visitor.age ? `, ${visitor.age}` : ''}
                            </p>
                            <p className={`text-xs sm:text-sm truncate ${textAccent}`}>{formatViewedAt(visitor.viewedAt, t)}</p>
                            {!visitorPhotoVisible && (
                              <p className={`text-xs mt-0.5 ${textBody}`}>{t('home.profileVisitors.photoPrivate')}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openProfile(visitor.profileId, visitor.name, profileVisitors, 'home-visitors')}
                            className="min-h-[40px] px-3 rounded-xl text-sm font-semibold text-white shrink-0"
                            style={{ background: primaryBtnGradient }}
                          >
                            {t('home.profileVisitors.view')}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* How you're doing */}
              <div className={`${boxCard} p-4 sm:p-5`}>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#6B142812] dark:bg-[#6B142830]">
                    <BarChart3 className={`w-5 h-5 ${textBrand}`} />
                  </div>
                  <h3 className={`text-base font-semibold ${textHeading}`}>{t('home.profileAnalytics.title')}</h3>
                </div>
                <div className="flex items-end gap-3 mb-3">
                  <p className={`text-3xl font-bold ${textBrand}`}>{profileAnalytics?.weeklyViews ?? 0}</p>
                  <p className={`text-sm pb-1 ${textBody}`}>{t('home.profileAnalytics.weeklyViews')}</p>
                </div>
                <p className={`text-sm leading-relaxed ${textBody}`}>{analyticsTip}</p>
              </div>

              {/* Profile Strength */}
              {profileScore < 100 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className={`${boxCard} p-4 sm:p-5`}
                >
                  <h2 className={`text-base font-semibold mb-3 ${textHeading}`}>{t('home.profileStrength')}</h2>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="relative w-16 h-16 flex-shrink-0">
                      <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                        <circle cx="50" cy="50" r="40" fill="none" className="stroke-[#E8D5A3] dark:stroke-[#2d3148]" strokeWidth="8" />
                        <circle
                          cx="50" cy="50" r="40" fill="none"
                          className="stroke-[#6B1428] dark:stroke-[#E8D5A3]"
                          strokeWidth="8"
                          strokeDasharray="251.2"
                          strokeDashoffset={251.2 - (251.2 * profileScore) / 100}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-sm font-bold ${textBrand}`}>{profileScore}%</span>
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${textHeading}`}>{profileVisibilityLabel}</p>
                      <p className={`text-xs mt-0.5 ${textBody}`}>{t('home.profileStrengthPotential')}</p>
                    </div>
                  </div>
                  {completeness.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-1.5 gap-2">
                      <span className={`text-sm ${textBody}`}>{t(`home.completeness.${item.key}`)}</span>
                      {item.done ? (
                        <span className="text-sm font-medium text-[#22C55E]">{t('home.done')}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditStep(item)}
                          className={`text-sm font-medium transition-colors ${textAccent}`}
                        >
                          {t('home.add')}
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => navigate('/profile/me/edit')}
                    className="mt-2 w-full min-h-[44px] rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ background: primaryBtnGradient }}
                  >
                    {t('home.editProfile')}
                  </button>
                </motion.div>
              )}

              {/* Recent Activity — compact secondary */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className={`${boxCard} p-4 sm:p-5`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#C4A05218] dark:bg-[#C4A05225]">
                      <Timer className={`w-5 h-5 ${textAccent}`} />
                    </div>
                    <h2 className={`text-base font-semibold ${textHeading}`}>{t('home.recentActivity')}</h2>
                  </div>
                  {activities.length > recentActivityPreviewLimit && (
                    <button
                      type="button"
                      onClick={() => setViewAllModal('activity')}
                      className={`text-sm font-medium inline-flex items-center gap-0.5 hover:underline ${textBrand}`}
                    >
                      {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {activities.length === 0 && (
                    <p className={`text-sm ${textBody}`}>{t('home.noActivities')}</p>
                  )}
                  {activitiesPreview.map((act, i) => (
                    <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${hoverRow} transition-colors`}>
                      <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-[#6B142812] dark:bg-[#6B142830]">
                        <Heart className={`w-4 h-4 ${textBrand}`} />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-sm leading-snug ${textHeading}`}>{act.text}</p>
                        <p className={`text-sm mt-0.5 ${textAccent}`}>{formatFriendlyActivityTime(act.time, act.at || act.createdAt, t)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
          </div>
        </main>
      </div>
      <AppNavbar />

      <AnimatePresence>
        {Boolean(viewAllModal) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] w-full max-w-2xl max-h-[80vh] overflow-hidden"
            >
              <div className={`px-5 py-4 border-b ${borderSubtle} flex items-center justify-between`}>
                <h3 className="text-[#4A0D1C] dark:text-[#e8e9f3] font-semibold text-base">
                  {viewAllModal === 'interest'
                    ? t('home.modals.allInterestRequests')
                    : viewAllModal === 'accepted'
                    ? t('home.modals.allAcceptedRequests')
                    : viewAllModal === 'visitors'
                    ? t('home.profileVisitors.title')
                    : viewAllModal === 'activity'
                    ? t('home.recentActivity')
                    : `${activeSuggestionTabLabel}`}
                </h3>
                <button
                  onClick={() => {
                    setViewAllModal('');
                    setVisitorsModalPage(1);
                  }}
                  className="text-[#9CA3AF] hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className={`overflow-y-auto max-h-[calc(80vh-72px)] divide-y ${divideSubtle}`}>
                {viewAllModal === 'matches' && activeSuggestions.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#7A5C20] dark:text-[#8b8fa8]">{t('home.noMatches')}</div>
                )}
                {viewAllModal === 'matches' && activeSuggestions.map((match, i) => (
                  <motion.div
                    key={`modal-match-${match.profileId || `${match.name}-${i}`}`}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + i * 0.04 }}
                    className="flex items-start sm:items-center gap-3 px-4 sm:px-6 py-3.5 hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors cursor-pointer"
                    onClick={() => openProfile(match.profileId, match.name, activeSuggestions, 'home-suggestions')}
                  >
                    <div className="relative flex-shrink-0">
                      {canShowPhoto(match.photoVisibility, match.liked || match.shortlisted || match.interestSent) ? (
                        <ImageWithFallback
                          src={match.photo}
                          alt={match.name}
                          className="w-11 h-11 rounded-full object-cover"
                        />
                      ) : (
                        <div className={`w-11 h-11 rounded-full flex items-center justify-center ${innerWell}`}>
                          <Lock className={`w-4 h-4 ${textBody}`} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#4A0D1C] dark:text-[#e8e9f3] text-sm">{match.name}, {match.age}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                          <MapPin className="w-3 h-3" /> {match.location}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                          <Briefcase className="w-3 h-3" /> {match.occupation}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5 items-center">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] dark:bg-[#1E293B] dark:text-[#C4B5FD]">{t('home.suggestionMeta.completion', { count: match.profileCompletion || 0 })}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC]">{t('home.suggestionMeta.shared', { count: match.mutualInterestsCount || 0 })}</span>
                        {match.verified ? (
                          <BadgeCheck className="w-3.5 h-3.5 text-white fill-[#22C55E]" aria-label="Verified" title="Verified" />
                        ) : null}
                      </div>
                      <p className={`mt-1 text-[11px] ${textBody}`}>{bestMatchReason(match)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={pendingLikeId === match.profileId}
                      onClick={(event) => toggleRecentMatchLike(event, match)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                        match.liked
                          ? 'bg-[#E84393] text-white'
                          : 'bg-[#E8439315] text-[#E84393] hover:bg-[#E84393] hover:text-white'
                      } ${pendingLikeId === match.profileId ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      <Heart className={`w-4 h-4 ${match.liked ? 'fill-white' : ''}`} />
                    </button>
                  </motion.div>
                ))}
                {viewAllModal === 'interest' && modalInterestRequests.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#7A5C20] dark:text-[#8b8fa8]">{t('home.modals.noPendingInterestRequests')}</div>
                )}
                {viewAllModal === 'interest' && modalInterestRequests.map((request) => (
                  <div
                    key={`modal-${request.profileId}-${request.receivedAt}`}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors cursor-pointer"
                    onClick={() => openProfile(request.profileId, request.name, interestRequests, 'home-interests')}
                  >
                    <ImageWithFallback
                      src={request.photo}
                      alt={request.name}
                      className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#4A0D1C] dark:text-[#e8e9f3] text-sm">{request.name}{request.age ? `, ${request.age}` : ''}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                          <MapPin className="w-3 h-3" /> {request.location}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                          <Briefcase className="w-3 h-3" /> {request.occupation}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={(event) => handleAcceptRequest(event, request)}
                        disabled={pendingRequestId === request.profileId}
                        className={`h-8 px-3 rounded-xl text-xs font-medium transition-colors ${
                          pendingRequestId === request.profileId
                            ? 'bg-[#E5E7EB] dark:bg-[#2d3148] text-[#9CA3AF] dark:text-[#6b7280] cursor-not-allowed'
                            : 'text-white hover:opacity-90'
                        }`}
                        style={pendingRequestId !== request.profileId ? { background: primaryBtnGradient } : undefined}
                      >
                        {t('home.interestRequests.accept')}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => handleDenyRequest(event, request)}
                        disabled={pendingRequestId === request.profileId}
                        className={`h-8 px-3 rounded-xl text-xs font-medium transition-colors ${
                          pendingRequestId === request.profileId
                            ? 'bg-[#E5E7EB] dark:bg-[#2d3148] text-[#9CA3AF] dark:text-[#6b7280] cursor-not-allowed'
                            : 'bg-[#FDF8F3] text-[#7A5C20] hover:bg-[#F5EDE4] border border-[#E8D5A340]'
                        }`}
                      >
                        {t('home.interestRequests.deny')}
                      </button>
                    </div>
                  </div>
                ))}

                {viewAllModal === 'accepted' && modalAcceptedRequests.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#7A5C20] dark:text-[#8b8fa8]">{t('home.modals.noAcceptedRequests')}</div>
                )}
                {viewAllModal === 'accepted' && modalAcceptedRequests.map((request) => {
                  const likeAction = `${request.profileId}:LIKE`;
                  const shortlistAction = `${request.profileId}:SHORTLIST`;
                  const revokeAction = `${request.profileId}:INTEREST`;
                  const isBusy = Boolean(pendingAcceptedAction) && (
                    pendingAcceptedAction === likeAction ||
                    pendingAcceptedAction === shortlistAction ||
                    pendingAcceptedAction === revokeAction
                  );

                  return (
                    <div
                      key={`modal-${request.profileId}-${request.acceptedAt}`}
                      className="flex items-center gap-3 px-6 py-4 hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors cursor-pointer"
                      onClick={() => openProfile(request.profileId, request.name, acceptedRequests, 'home-accepted')}
                    >
                      <ImageWithFallback
                        src={request.photo}
                        alt={request.name}
                        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#4A0D1C] dark:text-[#e8e9f3] text-sm truncate">{request.name}{request.age ? `, ${request.age}` : ''}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                            {!!request.location && (
                              <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                                <MapPin className="w-3 h-3" /> {request.location}
                              </span>
                            )}
                            {!!request.occupation && (
                              <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8] truncate">
                                <Briefcase className="w-3 h-3" /> {request.occupation}
                              </span>
                            )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {role !== 'CREATOR' && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/chat/${request.profileId}`);
                            }}
                            disabled={isBusy}
                            title={t('home.acceptedRequests.chat')}
                            className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                              isBusy
                                ? 'bg-[#E5E7EB] dark:bg-[#2d3148] text-[#9CA3AF] dark:text-[#6b7280] cursor-not-allowed'
                                : 'bg-[#6B1428] text-white hover:opacity-90'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(event) => handleAcceptedLike(event, request)}
                          disabled={isBusy}
                          title={request.liked ? t('home.acceptedRequests.unlike') : t('home.acceptedRequests.like')}
                          className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                            request.liked
                              ? 'bg-[#E84393] text-white'
                              : 'bg-[#E8439315] text-[#E84393] hover:bg-[#E84393] hover:text-white'
                          } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${request.liked ? 'fill-white' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => handleAcceptedShortlist(event, request)}
                          disabled={isBusy}
                          title={request.shortlisted ? t('home.acceptedRequests.removeShortlist') : t('home.acceptedRequests.shortlist')}
                          className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                            request.shortlisted
                              ? 'bg-[#F59E0B] text-white'
                              : 'bg-[#F59E0B15] text-[#B45309] hover:bg-[#F59E0B] hover:text-white'
                          } ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => openRevokeConfirm(event, request)}
                          disabled={isBusy}
                          title={t('home.acceptedRequests.revokeInterest')}
                          className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                            isBusy
                              ? 'bg-[#E5E7EB] dark:bg-[#2d3148] text-[#9CA3AF] dark:text-[#6b7280] cursor-not-allowed'
                              : 'bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {viewAllModal === 'visitors' && modalProfileVisitors.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#7A5C20] dark:text-[#8b8fa8]">{t('home.profileVisitors.empty')}</div>
                )}
                {viewAllModal === 'visitors' && modalProfileVisitors.map((visitor) => (
                  <button
                    key={`modal-visitor-${visitor.profileId}-${visitor.viewedAt}`}
                    type="button"
                    onClick={() => openProfile(visitor.profileId, visitor.name, profileVisitors, 'home-visitors')}
                    className="w-full text-left flex items-center gap-3 px-6 py-4 hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors"
                  >
                    <ImageWithFallback
                      src={visitor.photo}
                      alt={visitor.name}
                      className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#4A0D1C] dark:text-[#e8e9f3] truncate">{visitor.name}{visitor.age ? `, ${visitor.age}` : ''}</p>
                      {!!visitor.location && <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8] truncate">{visitor.location}</p>}
                      {!!visitor.occupation && <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8] truncate">{visitor.occupation}</p>}
                      <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">{formatViewedAt(visitor.viewedAt, t)}</p>
                    </div>
                  </button>
                ))}
                {viewAllModal === 'visitors' && profileVisitors.length > profileVisitorsModalPageSize && (
                  <div className="px-6 py-3 flex items-center justify-between bg-white dark:bg-[#1c1f2e]">
                    <button
                      type="button"
                      onClick={() => setVisitorsModalPage((prev) => Math.max(1, prev - 1))}
                      disabled={visitorsModalPage <= 1}
                      className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                        visitorsModalPage <= 1
                          ? 'text-[#9CA3AF] cursor-not-allowed'
                          : 'text-[#6B1428] hover:text-[#4A0D1C]'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous
                    </button>
                    <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                      Page {visitorsModalPage} of {totalVisitorsModalPages}
                    </p>
                    <button
                      type="button"
                      onClick={() => setVisitorsModalPage((prev) => Math.min(totalVisitorsModalPages, prev + 1))}
                      disabled={visitorsModalPage >= totalVisitorsModalPages}
                      className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                        visitorsModalPage >= totalVisitorsModalPages
                          ? 'text-[#9CA3AF] cursor-not-allowed'
                          : 'text-[#6B1428] hover:text-[#4A0D1C]'
                      }`}
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {viewAllModal === 'activity' && modalActivities.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#7A5C20] dark:text-[#8b8fa8]">{t('home.noActivities')}</div>
                )}
                {viewAllModal === 'activity' && modalActivities.map((act, i) => (
                  <div key={`modal-activity-${i}`} className="flex items-start gap-3 px-6 py-4 hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f] transition-colors">
                    <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: act.dot }} />
                    <div>
                      <p className="text-sm text-[#4A0D1C] dark:text-[#e8e9f3] leading-snug">{act.text}</p>
                      <p className="text-xs text-[#7A5C20] dark:text-[#8b8fa8] mt-0.5">{act.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRevokeConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className={`font-semibold text-base ${textHeading}`}>{t('home.modals.revokeTitle')}</h3>
                <button
                  onClick={() => {
                    setShowRevokeConfirm(false);
                    setRevokeTarget(null);
                  }}
                  className="text-[#9CA3AF] hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-5 leading-relaxed">
                {t('home.modals.revokeMessage', { name: revokeTarget?.name || t('home.modals.revokeMessageFallbackName') })}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowRevokeConfirm(false);
                    setRevokeTarget(null);
                  }}
                  className={`flex-1 py-2.5 border rounded-xl text-sm font-medium ${borderSubtle} ${textBody} ${hoverRow} transition-colors`}
                >
                  {t('home.modals.cancel')}
                </button>
                <button
                  onClick={confirmRevokeInterest}
                  disabled={!revokeTarget || pendingAcceptedAction === `${revokeTarget?.profileId}:INTEREST`}
                  className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {pendingAcceptedAction === `${revokeTarget?.profileId}:INTEREST` ? t('home.modals.updating') : t('home.modals.revoke')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Logout modal */}
      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-[#1c1f2e] rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] dark:bg-[#2a1d26] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#4A0D1C] dark:text-[#e8e9f3] font-semibold text-base mb-1">{t('home.logout.title')}</h3>
              <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-5 leading-relaxed">
                {t('home.logout.message')}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className={`flex-1 py-2.5 border rounded-xl text-sm font-medium ${borderSubtle} ${textBody} ${hoverRow} transition-colors`}>
                  {t('home.logout.stay')}
                </button>
                <button onClick={() => { logout(); navigate('/login'); }} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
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
