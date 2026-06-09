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
import { PhotoVisibilityPlaceholder } from '../components/PhotoVisibilityPlaceholder';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { getHomeDashboard } from '../../services/dashboardService';
import { setProfileInteraction } from '../../services/interactionsService';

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
const sectionBgMaroon = `linear-gradient(165deg, ${brandMaroonDeep} 0%, ${brandMaroon} 45%, ${brandMaroonDark} 100%)`;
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

function toProfileSlug(name) {
  if (!name) return 'profile';
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'profile';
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

function resolveProfileId(profile) {
  return profile?.profileId || profile?.id || '';
}

export function HomeScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, logout } = useAuthContext();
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

  const openProfile = (profileId, profileName) => {
    if (!profileId) return;
    const profileSlug = toProfileSlug(profileName);
    navigate(`/profile/${profileSlug}`, { state: { profileId } });
  };

  // Determine if photos can be shown based on visibility setting
  const canShowPhoto = (photoVisibility = 'MATCHES', hasInteraction = false) => {
    if (photoVisibility === 'ALL') return true;
    if (photoVisibility === 'MATCHES' && hasInteraction) return true;
    if (photoVisibility === 'NONE') return false;
    return true; // default to showing if MATCHES but no interaction yet
  };

  const [pendingLikeId, setPendingLikeId] = useState('');
  const [pendingRequestId, setPendingRequestId] = useState('');
  const profileMenuRef = useRef(null);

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
      profile?.nativePlace,
      profile?.profile?.location,
      profile?.profile?.currentCity,
      profile?.profile?.nativePlace,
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
  const profileVisitorsPreviewLimit = 2;
  const profileVisitorsModalPageSize = 8;
  const recentActivityPreviewLimit = 4;
  const profileVisitorsPreview = profileVisitors.slice(0, profileVisitorsPreviewLimit);
  const totalVisitorsModalPages = Math.max(1, Math.ceil(profileVisitors.length / profileVisitorsModalPageSize));
  const visitorsModalStart = (visitorsModalPage - 1) * profileVisitorsModalPageSize;
  const visitorsModalEnd = visitorsModalStart + profileVisitorsModalPageSize;
  const activitiesPreview = activities.slice(0, recentActivityPreviewLimit);
  const profileAnalytics = dashboard?.profileAnalytics || null;
  const matchQuality = dashboard?.matchQuality || null;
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
  const todayBestSuggestionsRaw = Array.isArray(suggestions?.todayBestMatches) ? suggestions.todayBestMatches : [];
  const todayBestSuggestions = todayBestSuggestionsRaw.map(normalizeProfile);
  const fallbackHeroFromMatchTabs = matchSuggestionTabKeys
    .flatMap((key) => (Array.isArray(suggestions?.[key]) ? suggestions[key] : []))
    .map(normalizeProfile)[0] || null;
  const heroMatch = todayBestSuggestions[0] || fallbackHeroFromMatchTabs;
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

  const profileScore = Number(dashboard?.stats?.profileScore ?? 0);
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
      const msg = e?.response?.data?.message || e?.message || t('home.errors.loadFailed');
      setError(typeof msg === 'string' ? msg : t('home.errors.loadFailed'));
    } finally {
      setPendingLikeId('');
    }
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
            <p className={`text-xs sm:text-sm hidden sm:block ${textBody}`}>
              {t(role === 'CREATOR' ? 'home.subtitleCreator' : 'home.subtitleCandidate')}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className={`hidden sm:flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0 ring-2 ring-[#E8D5A3] dark:ring-[#C4A052]/40"
                  style={{ background: primaryBtnGradient }}
                >
                  {initials}
                </div>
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

          {/* Quick stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-5 shrink-0">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className={`${boxCard} p-4 sm:p-5 flex flex-col min-h-[7.5rem]`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: stat.bg }}>
                    <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                  </div>
                  {statSignals?.[stat.key]?.deltaLabel && (
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${innerWell} ${textBody} hidden sm:inline`}>
                      {statSignals[stat.key].deltaLabel}
                    </span>
                  )}
                </div>
                <p className={`text-2xl sm:text-3xl font-bold leading-none ${textBrand}`}>{stat.value}</p>
                <p className={`text-xs sm:text-sm font-semibold mt-1.5 ${textHeading}`}>{stat.label}</p>
                <p className={`text-[10px] mt-0.5 truncate hidden sm:block ${textBody}`}>
                  {stat.key === 'interestsSent' ? interestsLabel : stat.hint}
                </p>
                {stat.key === 'profileScore' && (
                  <div className="mt-3 h-1.5 w-full rounded-full bg-[#E5E7EB] dark:bg-[#2d3148] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(0, Math.min(100, stat.rawValue))}%`, background: primaryBtnGradient }}
                    />
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Main content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 flex-1 lg:items-stretch">

            {/* Left: Smart Suggestions + Premium (separate cards) */}
            <div className="lg:col-span-2 order-2 lg:order-1 flex flex-col gap-3 sm:gap-4 min-h-0 lg:h-full">
              <div className={`${boxCard} overflow-hidden shrink-0`}>
                <div className={`flex items-center justify-between px-4 sm:px-6 py-4 border-b ${borderSubtle}`}>
                  <div className="flex items-center min-w-0 gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#6B142812] dark:bg-[#6B142830]">
                      <Sparkles className={`w-4 h-4 ${textBrand}`} />
                    </div>
                    <div>
                      <h2 className={`text-base font-semibold ${textHeading}`}>{t('home.smartSuggestions')}</h2>
                      <p className={`text-[10px] hidden sm:block ${textAccent}`}>Curated matches for you</p>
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
                      className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all inline-flex items-center gap-1.5 flex-shrink-0 ${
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                  {activeSuggestionsPreview.map((match, i) => {
                      const matchUserId = match?.candidateUserId || match?.createdByUserId || match?.userId || null;
                      const profileOnline = matchUserId ? getOnlineStatus(matchUserId) : null;
                      const hasActiveNowSignal = Number(match?.activeMinutes ?? 1) <= 0;
                      const hasPresenceIdentity = Boolean(matchUserId);
                      const canUseLivePresence = profileOnline === true || (!hasPresenceIdentity && profileOnline !== false && hasActiveNowSignal);
                      const matchActivity = formatMatchActivity(match, canUseLivePresence);
                      const canRenderPresenceBadge = Boolean(matchActivity);

                      return (
                    <motion.div
                      key={match.profileId || `${match.name}-${i}`}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 + i * 0.08 }}
                      className="group relative rounded-2xl overflow-hidden border border-[#E8D5A340] dark:border-[#2d3148] bg-white dark:bg-[#252a3f] shadow-[0_4px_20px_rgba(107,20,40,0.08)] dark:shadow-none hover:shadow-[0_8px_28px_rgba(107,20,40,0.14)] dark:hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] transition-all cursor-pointer"
                      onClick={() => openProfile(match.profileId, match.name)}
                    >
                      <div className={`relative aspect-[4/5] w-full overflow-hidden ${innerWell}`}>
                        {canShowPhoto(match.photoVisibility, match.liked) ? (
                          <ImageWithFallback
                            src={match.photo}
                            alt={match.name}
                            className="absolute inset-0 w-full h-full object-cover object-[center_20%] group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <Lock className="w-8 h-8 text-[#C4A052]" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#3D0F1A]/70 via-transparent to-transparent" />
                        {canRenderPresenceBadge && (
                          <span className={`absolute top-3 left-3 text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            canUseLivePresence ? 'bg-[#22C55E] text-white' : 'bg-black/40 text-white/90 backdrop-blur-sm'
                          }`}>
                            {matchActivity}
                          </span>
                        )}
                        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold text-white backdrop-blur-sm" style={{ background: 'rgba(196,160,82,0.9)' }}>
                          <Sparkles className="w-3 h-3" /> {match.compatibility}%
                        </div>
                        <button
                          type="button"
                          disabled={pendingLikeId === match.profileId}
                          onClick={(e) => toggleRecentMatchLike(e, match)}
                          className={`absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition-all ${
                            match.liked
                              ? 'bg-[#E84393] text-white scale-110'
                              : 'bg-white/90 dark:bg-[#1c1f2e]/90 text-[#E84393] hover:bg-[#E84393] hover:text-white'
                          } ${pendingLikeId === match.profileId ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <Heart className={`w-4 h-4 ${match.liked ? 'fill-white' : ''}`} />
                        </button>
                      </div>
                      <div className="p-3.5">
                        <p className={`font-semibold text-sm truncate ${textHeading}`}>{match.name}, {match.age}</p>
                        <div className={`flex items-center gap-2 mt-1 text-xs ${textBody}`}>
                          {match.location && <span className="inline-flex items-center gap-0.5 truncate"><MapPin className="w-3 h-3 flex-shrink-0" />{match.location}</span>}
                        </div>
                        {match.occupation && (
                          <p className={`text-xs mt-0.5 truncate flex items-center gap-0.5 ${textAccent}`}><Briefcase className="w-3 h-3" />{match.occupation}</p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-1">
                          {match.verified && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#DCFCE7] dark:bg-[#163227] text-[#14532D] dark:text-[#86EFAC] flex items-center gap-0.5">
                              <BadgeCheck className="w-2.5 h-2.5" /> Verified
                            </span>
                          )}
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full bg-[#6B142810] dark:bg-[#6B142830] ${textBrand}`}>
                            {match.mutualInterestsCount || 0} shared
                          </span>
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
                      <p className={`text-sm ${textBody}`}>{t('home.interestRequests.empty')}</p>
                      <button
                        type="button"
                        onClick={() => navigate('/profile/me/edit')}
                        className={`mt-3 text-xs font-semibold hover:underline ${textBrand}`}
                      >
                        {t('home.interestRequests.improveVisibility')}
                      </button>
                    </div>
                  )}

                  {suggestionTab === 'interestRequests' && interestRequestsPreview.map((request, i) => {
                    const requestUserId = request?.candidateUserId || request?.createdByUserId || request?.userId || null;
                    const requestOnline = requestUserId ? getOnlineStatus(requestUserId) : null;
                    const requestActivity = formatRequestActivity(request, requestOnline === true);

                    return (
                    <motion.div
                      key={`${request.profileId}-${request.receivedAt}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.28 + i * 0.06 }}
                      className={`flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 sm:px-6 py-3.5 ${hoverRow} transition-colors cursor-pointer`}
                      onClick={() => openProfile(request.profileId, request.name)}
                    >
                      <div className="relative flex-shrink-0 self-start sm:self-auto">
                        {canShowPhoto(request.photoVisibility, false) ? (
                          <ImageWithFallback
                            src={request.photo}
                            alt={request.name}
                            className="w-12 h-12 rounded-full object-cover ring-2 ring-[#E8D5A3] dark:ring-[#C4A052]/40"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full flex items-center justify-center bg-[#C4A05220] dark:bg-[#C4A05230]">
                            <Lock className={`w-4 h-4 ${textAccent}`} />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`font-medium text-sm ${textHeading}`}>{request.name}{request.age ? `, ${request.age}` : ''}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                            <MapPin className="w-3 h-3" /> {request.location}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                            <Briefcase className="w-3 h-3" /> {request.occupation}
                          </span>
                        </div>
                        {Boolean(requestActivity) && (
                          <p className={`text-[11px] mt-1 ${requestOnline ? 'text-[#22C55E]' : 'text-[#9CA3AF]'}`}>{requestActivity}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto justify-end">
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
                              : `${innerWell} ${textBody} hover:opacity-90 border ${borderSubtle}`
                          }`}
                        >
                          {t('home.interestRequests.deny')}
                        </button>
                      </div>
                    </motion.div>
                    );
                  })}

                  {suggestionTab === 'acceptedRequests' && acceptedRequestsPreview.length === 0 && (
                    <div className={`px-6 py-8 text-sm ${textBody}`}>
                      {t('home.acceptedRequests.empty')}
                    </div>
                  )}

                  {suggestionTab === 'acceptedRequests' && acceptedRequestsPreview.map((request, i) => {
                    const likeAction = `${request.profileId}:LIKE`;
                    const shortlistAction = `${request.profileId}:SHORTLIST`;
                    const revokeAction = `${request.profileId}:INTEREST`;
                    const requestUserId = request?.candidateUserId || request?.createdByUserId || request?.userId || null;
                    const requestOnline = requestUserId ? getOnlineStatus(requestUserId) : null;
                    const requestActivity = formatRequestActivity(request, requestOnline === true);
                    const isBusy = Boolean(pendingAcceptedAction) && (
                      pendingAcceptedAction === likeAction ||
                      pendingAcceptedAction === shortlistAction ||
                      pendingAcceptedAction === revokeAction
                    );

                    return (
                      <motion.div
                        key={`${request.profileId}-${request.acceptedAt}`}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.32 + i * 0.06 }}
                        className={`flex flex-col sm:flex-row sm:items-center gap-3 px-4 sm:px-6 py-3.5 ${hoverRow} transition-colors cursor-pointer`}
                        onClick={() => openProfile(request.profileId, request.name)}
                      >
                        <div className="relative flex-shrink-0 self-start sm:self-auto">
                          {canShowPhoto(request.photoVisibility, true) ? (
                            <ImageWithFallback
                              src={request.photo}
                              alt={request.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${innerWell}`}>
                              <Lock className={`w-4 h-4 ${textBody}`} />
                            </div>
                          )}
                        </div>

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
                          {Boolean(requestActivity) && (
                            <p className={`text-[11px] mt-1 ${requestOnline ? 'text-[#22C55E]' : 'text-[#9CA3AF]'}`}>{requestActivity}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0 w-full sm:w-auto justify-end">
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
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Premium — separate card, expands to align with Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-auto flex-1 min-h-[7.5rem] lg:min-h-0 rounded-2xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-center shadow-[0_4px_16px_rgba(107,20,40,0.15)]"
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

            {/* Right sidebar widgets */}
            <div className="lg:col-span-1 order-1 lg:order-2 flex flex-col gap-4 lg:h-full">

              {/* Today's best match */}
              {heroMatch && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`${boxCard} overflow-hidden`}
                >
                  <div className="px-4 py-3 border-b border-white/10" style={{ background: sectionBgMaroon }}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#E8D5A3]">{t('home.bestMatch.eyebrow')}</p>
                  </div>
                  <div
                    className="p-4 cursor-pointer"
                    style={{ background: sectionBgMaroon }}
                    onClick={() => openProfile(heroMatch.profileId, heroMatch.name)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        openProfile(heroMatch.profileId, heroMatch.name);
                      }
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 ring-2 ring-[#E8D5A3]/40 bg-white/10">
                        {canShowPhoto(heroMatch.photoVisibility, heroMatch.liked) ? (
                          <ImageWithFallback
                            src={heroMatch.photo}
                            alt={heroMatch.name}
                            className="w-full h-full object-cover object-center"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <PhotoVisibilityPlaceholder className="w-9 h-9 opacity-60" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 pt-0.5">
                        <p className="text-base sm:text-lg font-bold text-white leading-tight truncate">
                          {heroMatch.name}{heroMatch.age ? `, ${heroMatch.age}` : ''}
                        </p>
                        {heroMatch.location && (
                          <p className="text-xs text-[#E8D5A3]/90 mt-1 flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 flex-shrink-0" />{heroMatch.location}
                          </p>
                        )}
                        {heroMatch.occupation && (
                          <p className="text-xs text-[#E8D5A3]/80 mt-0.5 flex items-center gap-1 truncate">
                            <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />{heroMatch.occupation}
                          </p>
                        )}
                        <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 text-[#E8D5A3] text-xs font-bold">
                          <Sparkles className="w-3 h-3" /> {heroMatch.compatibility || 0}% Match
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-4">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); openProfile(heroMatch.profileId, heroMatch.name); }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#3D0F1A]"
                        style={{ background: brandGoldLight }}
                      >
                        View Profile <ChevronRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={pendingLikeId === heroMatch.profileId}
                        onClick={(e) => toggleRecentMatchLike(e, heroMatch)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          heroMatch.liked ? 'bg-[#E84393] text-white' : 'bg-white/15 text-white hover:bg-[#E84393] border border-white/20'
                        } ${pendingLikeId === heroMatch.profileId ? 'opacity-60' : ''}`}
                      >
                        <Heart className={`w-5 h-5 ${heroMatch.liked ? 'fill-white' : ''}`} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Profile analytics */}
              <div className={`${boxCard} p-4 sm:p-5`}>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#6B142812] dark:bg-[#6B142830]">
                    <BarChart3 className={`w-4 h-4 ${textBrand}`} />
                  </div>
                  <h3 className={`text-sm font-semibold ${textHeading}`}>{t('home.profileAnalytics.title')}</h3>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className={`text-center p-3 rounded-xl ${innerWell}`}>
                    <p className={`text-xl font-bold ${textBrand}`}>{profileAnalytics?.weeklyViews ?? 0}</p>
                    <p className={`text-[10px] mt-1 leading-tight ${textBody}`}>{t('home.profileAnalytics.weeklyViews')}</p>
                  </div>
                  <div className={`text-center p-3 rounded-xl ${innerWell}`}>
                    <p className={`text-xl font-bold ${textBrand}`}>{profileAnalytics?.interestAcceptanceRate ?? 0}%</p>
                    <p className={`text-[10px] mt-1 leading-tight ${textBody}`}>{t('home.profileAnalytics.acceptance')}</p>
                  </div>
                  <div className={`text-center p-3 rounded-xl ${innerWell}`}>
                    <p className={`text-xl font-bold ${textBrand}`}>{profileAnalytics?.matchResponseRate ?? 0}%</p>
                    <p className={`text-[10px] mt-1 leading-tight ${textBody}`}>{t('home.profileAnalytics.response')}</p>
                  </div>
                </div>
              </div>

              {/* Profile visitors */}
              <div className={`${boxCard} p-4 sm:p-5`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#C4A05218] dark:bg-[#C4A05225]">
                      <Eye className={`w-4 h-4 ${textAccent}`} />
                    </div>
                    <h3 className={`text-sm font-semibold ${textHeading}`}>{t('home.profileVisitors.title')}</h3>
                  </div>
                  {profileVisitors.length > 0 && (
                    <button
                      type="button"
                      onClick={() => { setVisitorsModalPage(1); setViewAllModal('visitors'); }}
                      className={`text-xs font-medium inline-flex items-center gap-0.5 hover:underline ${textBrand}`}
                    >
                      {t('home.viewAll')} <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {profileVisitors.length === 0 ? (
                  <p className={`text-sm ${textBody}`}>{t('home.profileVisitors.empty')}</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {profileVisitorsPreview.map((visitor) => (
                      <button
                        key={`${visitor.profileId}-${visitor.viewedAt}`}
                        type="button"
                        onClick={() => openProfile(visitor.profileId, visitor.name)}
                        className={`w-full text-left flex items-center gap-3 p-2.5 rounded-xl ${hoverRow} transition-colors`}
                      >
                        <ImageWithFallback src={visitor.photo} alt={visitor.name} className="w-10 h-10 rounded-full object-cover flex-shrink-0 ring-2 ring-[#E8D5A3]/30 dark:ring-[#C4A052]/30" />
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-medium truncate ${textHeading}`}>{visitor.name}{visitor.age ? `, ${visitor.age}` : ''}</p>
                          <p className={`text-xs truncate ${textAccent}`}>{formatViewedAt(visitor.viewedAt, t)}</p>
                        </div>
                        <ChevronRight className={`w-4 h-4 flex-shrink-0 ${textAccent}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-auto flex flex-col gap-4 w-full">
              {/* Profile Strength */}
              {profileScore < 100 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className={`${boxCard} p-4 sm:p-5`}
                >
                  <h2 className={`text-sm font-semibold mb-3 ${textHeading}`}>{t('home.profileStrength')}</h2>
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
                      <p className={`text-xs font-medium ${textHeading}`}>{profileVisibilityLabel}</p>
                      <p className={`text-[10px] mt-0.5 ${textBody}`}>{t('home.profileStrengthPotential')}</p>
                    </div>
                  </div>
                  {completeness.map((item) => (
                    <div key={item.key} className="flex items-center justify-between py-1 gap-2">
                      <span className={`text-xs ${textBody}`}>{t(`home.completeness.${item.key}`)}</span>
                      {item.done ? (
                        <span className="text-xs font-medium text-[#22C55E]">{t('home.done')}</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openEditStep(item)}
                          className={`text-xs font-medium transition-colors ${textAccent}`}
                        >
                          {t('home.add')}
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => navigate('/profile/me/edit')}
                    className="mt-2 w-full rounded-lg py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                    style={{ background: primaryBtnGradient }}
                  >
                    {t('home.editProfile')}
                  </button>
                </motion.div>
              )}

              {/* Recent Activity — bottom-aligned with suggestions column */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className={`${boxCard} p-4 sm:p-5`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#C4A05218] dark:bg-[#C4A05225]">
                      <Timer className={`w-4 h-4 ${textAccent}`} />
                    </div>
                    <h2 className={`text-sm font-semibold ${textHeading}`}>{t('home.recentActivity')}</h2>
                  </div>
                  {activities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setViewAllModal('activity')}
                      className={`text-xs font-medium inline-flex items-center gap-0.5 hover:underline ${textBrand}`}
                    >
                      {t('home.viewAll')} <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  {activities.length === 0 && (
                    <p className={`text-sm ${textBody}`}>{t('home.noActivities')}</p>
                  )}
                  {activitiesPreview.map((act, i) => (
                    <div key={i} className={`flex items-start gap-3 p-2.5 rounded-xl ${hoverRow} transition-colors`}>
                      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-[#6B142812] dark:bg-[#6B142830]">
                        <Heart className={`w-3.5 h-3.5 ${textBrand}`} />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-sm leading-snug ${textHeading}`}>{act.text}</p>
                        <p className={`text-xs mt-0.5 ${textAccent}`}>{act.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
              </div>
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
                    onClick={() => openProfile(match.profileId, match.name)}
                  >
                    <div className="relative flex-shrink-0">
                      {canShowPhoto(match.photoVisibility, match.liked) ? (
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
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] dark:bg-[#1E293B] dark:text-[#C4B5FD]">{t('home.suggestionMeta.completion', { count: match.profileCompletion || 0 })}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#ECFDF3] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC]">{t('home.suggestionMeta.shared', { count: match.mutualInterestsCount || 0 })}</span>
                        {match.verified && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#14532D] flex items-center gap-1">
                            <BadgeCheck className="w-3 h-3" /> {t('home.suggestionMeta.verified')}
                          </span>
                        )}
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
                    onClick={() => openProfile(request.profileId, request.name)}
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
                      onClick={() => openProfile(request.profileId, request.name)}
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
                    onClick={() => openProfile(visitor.profileId, visitor.name)}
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