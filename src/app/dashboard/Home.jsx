import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Settings,
  Eye, TrendingUp, Star, MapPin, Briefcase, ChevronRight,
  Sparkles, LogOut, X, User, Lock,
  MessageCircle, BookmarkPlus, Ban,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { PhotoVisibilityPlaceholder } from '../components/PhotoVisibilityPlaceholder';
import { useTranslation } from 'react-i18next';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { getHomeDashboard } from '../../services/dashboardService';
import { setProfileInteraction } from '../../services/interactionsService';

const statsMeta = [
  { key: 'profileViews', icon: Eye, color: '#6C5CE7', bg: '#6C5CE715', labelKey: 'home.stats.profileViews', hintKey: 'home.stats.profileViewsHint' },
  { key: 'totalMatches', icon: Heart, color: '#E84393', bg: '#E8439315', labelKey: 'home.stats.totalMatches', hintKey: 'home.stats.totalMatchesHint' },
  { key: 'interestsSent', icon: Star, color: '#22C55E', bg: '#22C55E15', labelKey: 'home.stats.interestsSent', hintKey: 'home.stats.interestsSentHint' },
  { key: 'profileScore', icon: TrendingUp, color: '#F59E0B', bg: '#F59E0B15', labelKey: 'home.stats.profileScore', hintKey: 'home.stats.profileScoreHint' },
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

export function HomeScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, logout } = useAuthContext();
  const [showLogout,   setShowLogout]  = useState(false);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [viewAllModal, setViewAllModal] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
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
  const recentMatches = Array.isArray(dashboard?.recentMatches) ? dashboard.recentMatches : [];
  const interestRequests = Array.isArray(dashboard?.interestRequests) ? dashboard.interestRequests : [];
  const acceptedRequests = Array.isArray(dashboard?.acceptedRequests) ? dashboard.acceptedRequests : [];
  const interestRequestsPreview = interestRequests.slice(0, 3);
  const acceptedRequestsPreview = acceptedRequests.slice(0, 3);
  const modalInterestRequests = viewAllModal === 'interest' ? interestRequests : interestRequestsPreview;
  const modalAcceptedRequests = viewAllModal === 'accepted' ? acceptedRequests : acceptedRequestsPreview;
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
  const profileStrengthLabel =
    profileScore >= 80
      ? t('home.profileStrengthLevels.strong', { defaultValue: 'Strong' })
      : profileScore >= 60
      ? t('home.profileStrengthLevels.good', { defaultValue: 'Good' })
      : profileScore >= 40
      ? t('home.profileStrengthLevels.fair', { defaultValue: 'Fair' })
      : t('home.profileStrengthLevels.weak', { defaultValue: 'Weak' });

  const openEditStep = (item) => {
    navigate(`/profile/me/edit?step=${item.step}`);
  };

  const refreshDashboard = async () => {
    const data = await getHomeDashboard();
    setDashboard(data);
  };

  const toggleRecentMatchLike = async (event, match) => {
    event.stopPropagation();
    setError('');
    setPendingLikeId(match.id);

    try {
      await setProfileInteraction(match.id, 'LIKE', !match.liked);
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

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              onClick={() => navigate('/home')}
              className="hidden lg:flex items-center justify-center w-9 h-9 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-xl flex-shrink-0"
            >
              <Heart className="w-5 h-5 text-white fill-white" />
            </button>
            <div>
              <h1 className="text-[#1A1A1A] font-semibold text-base sm:text-xl leading-tight">{t(greetingKey, { name: displayName })}</h1>
              <p className="text-[#6B7280] text-xs sm:text-sm hidden sm:block">{t(role === 'CREATOR' ? 'home.subtitleCreator' : 'home.subtitleCandidate')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className="hidden sm:flex items-center pl-3 border-l border-[#E5E7EB] relative" ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {initials}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">{displayName}</p>
                  <p className="text-xs text-[#6B7280]">{t(`home.role.${role.toLowerCase()}`, { defaultValue: role })}</p>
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
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    {/* Profile header */}
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">{displayName}</p>
                      <p className="text-xs text-[#6B7280]">{displayEmail}</p>
                    </div>
                    {/* Menu items */}
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        {t('home.viewProfile')}
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        {t('home.settings')}
                      </button>
                    </div>
                    <div className="border-t border-[#E5E7EB] py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors"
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
        <main className="flex-1 overflow-y-auto px-3 pt-3 sm:px-6 sm:pt-6 pb-20 lg:pb-6">
          {loading && (
            <div className="bg-white rounded-2xl p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] mb-4 text-sm text-[#6B7280]">
              {t('home.loading')}
            </div>
          )}

          {error && (
            <div className="bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] rounded-2xl p-4 mb-4 text-sm">
              {error}
            </div>
          )}

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.key}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: stat.bg }}>
                    <stat.icon className="w-5 h-5" style={{ color: stat.color }} />
                  </div>
                  <span className="text-xs text-[#6B7280]">{stat.key === 'interestsSent' ? interestsLabel : stat.hint}</span>
                </div>
                <p className="text-2xl font-semibold text-[#1A1A1A]">{stat.value}</p>
                <p className="text-sm text-[#6B7280] mt-0.5">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          {/* Two-column content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

            {/* Left: Recent Matches */}
            <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-6">
              <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
                  <h2 className="text-[#1A1A1A] text-base font-semibold">{t('home.recentMatches')}</h2>
                  <button
                    onClick={() => navigate('/search')}
                    className="text-sm text-[#6C5CE7] font-medium flex items-center gap-1 hover:underline"
                  >
                    {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="divide-y divide-[#E5E7EB]">
                  {recentMatches.length === 0 && (
                    <div className="px-6 py-8 text-sm text-[#6B7280]">{t('home.noMatches')}</div>
                  )}
                  {recentMatches.map((match, i) => (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.07 }}
                      className="flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                      onClick={() => openProfile(match.id, match.name)}
                    >
                      <div className="relative flex-shrink-0">
                        {canShowPhoto(match.photoVisibility, match.liked) ? (
                          <ImageWithFallback
                            src={match.photo}
                            alt={match.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                            <Lock className="w-4 h-4 text-[#6B7280]" />
                          </div>
                        )}
                        <span className="absolute -bottom-1 -right-1 bg-[#22C55E] w-3.5 h-3.5 rounded-full border-2 border-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#1A1A1A] text-sm">{match.name}, {match.age}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <MapPin className="w-3 h-3" /> {match.location}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <Briefcase className="w-3 h-3" /> {match.occupation}
                          </span>
                        </div>
                        {match.showLastSeen && (
                          <p className="text-[11px] text-[#9CA3AF] mt-1">{formatLastSeen(match.lastSeenAt)}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <div className="flex items-center gap-1.5 bg-[#6C5CE715] px-2.5 py-1 rounded-full">
                          <Sparkles className="w-3 h-3 text-[#6C5CE7]" />
                          <span className="text-xs font-medium text-[#6C5CE7]">{match.compatibility}%</span>
                        </div>
                        <button
                          type="button"
                          disabled={pendingLikeId === match.id}
                          onClick={(e) => toggleRecentMatchLike(e, match)}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                            match.liked
                              ? 'bg-[#E84393] text-white'
                              : 'bg-[#E8439315] text-[#E84393] hover:bg-[#E84393] hover:text-white'
                          } ${pendingLikeId === match.id ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <Heart className={`w-4 h-4 ${match.liked ? 'fill-white' : ''}`} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>             

              <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
                  <h2 className="text-[#1A1A1A] text-base font-semibold">Interest Requests</h2>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-[#6B7280]">{interestRequests.length} received</span>
                    <button
                      onClick={() => setViewAllModal('interest')}
                      className="text-sm text-[#6C5CE7] font-medium flex items-center gap-1 hover:underline"
                    >
                      {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-[#E5E7EB]">
                  {interestRequestsPreview.length === 0 && (
                    <div className="px-6 py-8 text-sm text-[#6B7280]">
                      Incoming interests appear here. Accept an interest to unlock chat.
                    </div>
                  )}
                  {interestRequestsPreview.map((request, i) => (
                    <motion.div
                      key={`${request.profileId}-${request.receivedAt}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.28 + i * 0.06 }}
                      className="flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                      onClick={() => openProfile(request.profileId, request.name)}
                    >
                      <div className="relative flex-shrink-0">
                        {canShowPhoto(request.photoVisibility, false) ? (
                          <ImageWithFallback
                            src={request.photo}
                            alt={request.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-[#FEF3C7] flex items-center justify-center">
                            <Lock className="w-4 h-4 text-[#92400E]" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#1A1A1A] text-sm">{request.name}{request.age ? `, ${request.age}` : ''}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <MapPin className="w-3 h-3" /> {request.location}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <Briefcase className="w-3 h-3" /> {request.occupation}
                          </span>
                        </div>
                        {request.showLastSeen && (
                          <p className="text-[11px] text-[#9CA3AF] mt-1">{formatLastSeen(request.lastSeenAt)}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={(event) => handleAcceptRequest(event, request)}
                          disabled={pendingRequestId === request.profileId}
                          className={`h-8 px-3 rounded-xl text-xs font-medium transition-colors ${
                            pendingRequestId === request.profileId
                              ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                              : 'bg-[#22C55E] text-white hover:bg-[#16A34A]'
                          }`}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={(event) => handleDenyRequest(event, request)}
                          disabled={pendingRequestId === request.profileId}
                          className={`h-8 px-3 rounded-xl text-xs font-medium transition-colors ${
                            pendingRequestId === request.profileId
                              ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                              : 'bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]'
                          }`}
                        >
                          Deny
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.05)] overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB]">
                  <h2 className="text-[#1A1A1A] text-base font-semibold">Accepted Requests</h2>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium text-[#6B7280]">{acceptedRequests.length} active</span>
                    <button
                      onClick={() => setViewAllModal('accepted')}
                      className="text-sm text-[#6C5CE7] font-medium flex items-center gap-1 hover:underline"
                    >
                      {t('home.viewAll')} <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-[#E5E7EB]">
                  {acceptedRequestsPreview.length === 0 && (
                    <div className="px-6 py-8 text-sm text-[#6B7280]">
                      Profiles with mutually accepted interest will appear here.
                    </div>
                  )}
                  {acceptedRequestsPreview.map((request, i) => {
                    const likeAction = `${request.profileId}:LIKE`;
                    const shortlistAction = `${request.profileId}:SHORTLIST`;
                    const revokeAction = `${request.profileId}:INTEREST`;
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
                        className="flex items-center gap-3 px-6 py-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                        onClick={() => openProfile(request.profileId, request.name)}
                      >
                        <div className="relative flex-shrink-0">
                          {canShowPhoto(request.photoVisibility, true) ? (
                            <ImageWithFallback
                              src={request.photo}
                              alt={request.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                              <Lock className="w-4 h-4 text-[#6B7280]" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[#1A1A1A] text-sm truncate">{request.name}{request.age ? `, ${request.age}` : ''}</p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                              <MapPin className="w-3 h-3" /> {request.location}
                            </span>
                            <span className="flex items-center gap-1 text-xs text-[#6B7280] truncate">
                              <Briefcase className="w-3 h-3" /> {request.occupation}
                            </span>
                          </div>
                          {request.showLastSeen && (
                            <p className="text-[11px] text-[#9CA3AF] mt-1">{formatLastSeen(request.lastSeenAt)}</p>
                          )}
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
                              title="Chat"
                              className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                                isBusy
                                  ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                                  : 'bg-[#6C5CE7] text-white hover:opacity-90'
                              }`}
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(event) => handleAcceptedLike(event, request)}
                            disabled={isBusy}
                            title={request.liked ? 'Unlike' : 'Like'}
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
                            title={request.shortlisted ? 'Remove shortlist' : 'Shortlist'}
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
                            title="Revoke interest"
                            className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                              isBusy
                                ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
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
            </div>

            {/* Right: Activity + Profile Strength */}
            <div className="flex flex-col gap-4 sm:gap-6">

              {/* Profile Strength */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]"
              >
                <h2 className="text-[#1A1A1A] text-base font-semibold mb-4">{t('home.profileStrength')}</h2>
                <div className="flex items-center justify-center mb-4">
                  <div className="relative w-28 h-28">
                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                      <circle cx="50" cy="50" r="40" fill="none" stroke="#E5E7EB" strokeWidth="8" />
                      <circle
                        cx="50" cy="50" r="40" fill="none"
                        stroke="#6C5CE7" strokeWidth="8"
                        strokeDasharray="251.2"
                        strokeDashoffset={251.2 - (251.2 * profileScore) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-semibold text-[#1A1A1A]">{profileScore}%</span>
                      <span className="text-xs text-[#6B7280]">{profileStrengthLabel}</span>
                    </div>
                  </div>
                </div>
                {completeness.map((item) => (
                  <div key={item.key} className="flex items-center justify-between py-1.5 gap-3">
                    <span className="text-sm text-[#6B7280]">{t(`home.completeness.${item.key}`)}</span>
                    {item.done ? (
                      <span className="text-xs font-medium text-[#22C55E]">{t('home.done')}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openEditStep(item)}
                        className="text-xs font-medium text-[#F59E0B] hover:text-[#D97706] transition-colors"
                      >
                        {t('home.add')}
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={() => navigate('/profile/me/edit')}
                  className="mt-3 w-full border border-[#6C5CE7] text-[#6C5CE7] rounded-xl py-2 text-sm font-medium hover:bg-[#6C5CE715] transition-colors"
                >
                  {t('home.editProfile')}
                </button>
              </motion.div>

              {/* Recent Activity */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="bg-white rounded-2xl p-5 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] flex-1"
              >
                <h2 className="text-[#1A1A1A] text-base font-semibold mb-4">{t('home.recentActivity')}</h2>
                <div className="flex flex-col gap-3">
                  {activities.length === 0 && (
                    <p className="text-sm text-[#6B7280]">{t('home.noActivities')}</p>
                  )}
                  {activities.map((act, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: act.dot }} />
                      <div>
                        <p className="text-sm text-[#1A1A1A] leading-snug">{act.text}</p>
                        <p className="text-xs text-[#6B7280] mt-0.5">{act.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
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
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] w-full max-w-2xl max-h-[80vh] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
                <h3 className="text-[#1A1A1A] font-semibold text-base">
                  {viewAllModal === 'interest' ? 'All Interest Requests' : 'All Accepted Requests'}
                </h3>
                <button
                  onClick={() => setViewAllModal('')}
                  className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto max-h-[calc(80vh-72px)] divide-y divide-[#E5E7EB]">
                {viewAllModal === 'interest' && modalInterestRequests.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#6B7280]">No pending interest requests.</div>
                )}
                {viewAllModal === 'interest' && modalInterestRequests.map((request) => (
                  <div
                    key={`modal-${request.profileId}-${request.receivedAt}`}
                    className="flex items-center gap-4 px-6 py-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                    onClick={() => openProfile(request.profileId, request.name)}
                  >
                    <ImageWithFallback
                      src={request.photo}
                      alt={request.name}
                      className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#1A1A1A] text-sm">{request.name}{request.age ? `, ${request.age}` : ''}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                          <MapPin className="w-3 h-3" /> {request.location}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-[#6B7280]">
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
                            ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                            : 'bg-[#22C55E] text-white hover:bg-[#16A34A]'
                        }`}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={(event) => handleDenyRequest(event, request)}
                        disabled={pendingRequestId === request.profileId}
                        className={`h-8 px-3 rounded-xl text-xs font-medium transition-colors ${
                          pendingRequestId === request.profileId
                            ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                            : 'bg-[#F3F4F6] text-[#6B7280] hover:bg-[#E5E7EB]'
                        }`}
                      >
                        Deny
                      </button>
                    </div>
                  </div>
                ))}

                {viewAllModal === 'accepted' && modalAcceptedRequests.length === 0 && (
                  <div className="px-6 py-8 text-sm text-[#6B7280]">No accepted requests yet.</div>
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
                      className="flex items-center gap-3 px-6 py-4 hover:bg-[#F8F9FB] transition-colors cursor-pointer"
                      onClick={() => openProfile(request.profileId, request.name)}
                    >
                      <ImageWithFallback
                        src={request.photo}
                        alt={request.name}
                        className="w-12 h-12 rounded-full object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-[#1A1A1A] text-sm truncate">{request.name}{request.age ? `, ${request.age}` : ''}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                            <MapPin className="w-3 h-3" /> {request.location}
                          </span>
                          <span className="flex items-center gap-1 text-xs text-[#6B7280] truncate">
                            <Briefcase className="w-3 h-3" /> {request.occupation}
                          </span>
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
                            title="Chat"
                            className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                              isBusy
                                ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                                : 'bg-[#6C5CE7] text-white hover:opacity-90'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(event) => handleAcceptedLike(event, request)}
                          disabled={isBusy}
                          title={request.liked ? 'Unlike' : 'Like'}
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
                          title={request.shortlisted ? 'Remove shortlist' : 'Shortlist'}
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
                          title="Revoke interest"
                          className={`w-8 h-8 rounded-full text-xs font-medium transition-colors flex items-center justify-center ${
                            isBusy
                              ? 'bg-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
                              : 'bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]'
                          }`}
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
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
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[#1A1A1A] font-semibold text-base">Revoke Interest?</h3>
                <button
                  onClick={() => {
                    setShowRevokeConfirm(false);
                    setRevokeTarget(null);
                  }}
                  className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                This will withdraw your interest from {revokeTarget?.name || 'this profile'}. You can send it again later.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowRevokeConfirm(false);
                    setRevokeTarget(null);
                  }}
                  className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmRevokeInterest}
                  disabled={!revokeTarget || pendingAcceptedAction === `${revokeTarget?.profileId}:INTEREST`}
                  className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {pendingAcceptedAction === `${revokeTarget?.profileId}:INTEREST` ? 'Updating...' : 'Revoke'}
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
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">{t('home.logout.title')}</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                {t('home.logout.message')}
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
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