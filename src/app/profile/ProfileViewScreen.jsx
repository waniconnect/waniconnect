import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, MessageCircle, MapPin, Briefcase, GraduationCap,
  LogOut, Settings, Sparkles, Share2, Flag, MoreHorizontal, BookmarkPlus,
  X, UserX, ChevronLeft, ChevronRight, Eye,
  Camera, Globe, User, CheckCircle, Home, Star, Activity,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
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
import { KundaliMilanSection } from '../kundali/KundaliMilanSection';
import { BloodCompatibilitySection } from '../blood/BloodCompatibilitySection';

const FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1080&q=80';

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

function toTitleCaseLabel(value) {
  if (!value) return '';
  const normalized = String(value).replaceAll('_', ' ').toLowerCase();
  return normalized.replace(/\b\w/g, (m) => m.toUpperCase());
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

export function ProfileViewScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { slug } = useParams();
  const { user, profileId: ctxProfileId } = useAuthContext();

  const moreRef = useRef(null);
  const profileMenuRef = useRef(null);

  const [photoIndex, setPhotoIndex] = useState(0);
  const [shortlisted, setShortlisted] = useState(false);
  const [liked, setLiked] = useState(false);
  const [interestSent, setInterestSent] = useState(false);
  const [interestReceived, setInterestReceived] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [interactionLoading, setInteractionLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [showLogout, setShowLogout] = useState(false);
  const [showRevokeConfirm, setShowRevokeConfirm] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [kundali, setKundali] = useState(null);
  const [kundaliLoading, setKundaliLoading] = useState(false);
  const [kundaliError, setKundaliError] = useState('');
  const [myProfile, setMyProfile] = useState(null);
  const selectedProfileId = location.state?.profileId || '';

  const displayName = user?.fullName || user?.name || 'User';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    const handler = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false);
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (slug === 'view' || !selectedProfileId) {
      navigate('/search', { replace: true });
    }
  }, [navigate, selectedProfileId, slug]);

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
            setBlocked(blockStatus.blocked);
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
    };
  }, [profile]);

  const isOwnProfile = Boolean(profile?.id && ctxProfileId && profile.id === ctxProfileId);
  const interestAccepted = Boolean(interestSent && interestReceived);

  async function handleSendInterest() {
    if (interactionLoading) return;
    setInteractionLoading(true);
    try {
      const newVal = !interestSent;
      const result = await setProfileInteraction(profile.id, 'INTEREST', newVal);
      setInterestSent(Boolean(result.interestSent));
    } catch (err) {
      console.error('Failed to send interest:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleAcceptInterest() {
    if (interactionLoading || !profile?.id) return;
    setInteractionLoading(true);
    try {
      await setProfileInteraction(profile.id, 'SKIP', false);
      const result = await setProfileInteraction(profile.id, 'INTEREST', true);
      setInterestSent(Boolean(result.interestSent));
      setInterestReceived(Boolean(result.interestReceived));
      setHidden(Boolean(result.skipped));
    } catch (err) {
      console.error('Failed to accept interest:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleDenyInterest() {
    if (interactionLoading || !profile?.id) return;
    setInteractionLoading(true);
    try {
      await setProfileInteraction(profile.id, 'INTEREST', false);
      const result = await setProfileInteraction(profile.id, 'SKIP', true);
      setInterestSent(Boolean(result.interestSent));
      setInterestReceived(Boolean(result.interestReceived));
      setHidden(Boolean(result.skipped));
    } catch (err) {
      console.error('Failed to deny interest:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleLike() {
    if (interactionLoading) return;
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
    if (interactionLoading) return;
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

  async function handleHide() {
    if (interactionLoading) return;
    setInteractionLoading(true);
    try {
      const newVal = !hidden;
      const result = await setProfileInteraction(profile.id, 'SKIP', newVal);
      const nowHidden = Boolean(result.skipped);
      setHidden(nowHidden);
      if (nowHidden) {
        sessionStorage.setItem('wani_search_tab', 'Hidden');
      } else {
        sessionStorage.removeItem('wani_search_tab');
      }
    } catch (err) {
      console.error('Failed to hide profile:', err?.response?.data?.message || err.message);
    } finally {
      setInteractionLoading(false);
    }
  }

  async function handleShareProfile() {
    if (!profile?.id) return;

    let url = window.location.href;
    try {
      const linkData = await createSharedProfileLink(profile.id);
      if (linkData?.path) {
        url = `${window.location.origin}${linkData.path}`;
      }
    } catch (err) {
      console.error('Failed to create share link:', err?.response?.data?.message || err.message);
      alert('Unable to generate secure share link right now. Please try again.');
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${derived.fullName} - Wani Connect`,
          text: `Check out ${derived.fullName}'s profile on Wani Connect`,
          url,
        });
      } catch (_) {}
    } else {
      try {
        await navigator.clipboard.writeText(url);
        alert('Profile link copied to clipboard!');
      } catch (_) {
        alert(`Share this link: ${url}`);
      }
    }
  }

  async function handleReport() {
    if (!selectedReason || reportLoading) return;
    setReportLoading(true);
    try {
      await reportProfile(profile.id, selectedReason);
      setReportOpen(false);
      setSelectedReason('');
    } catch (err) {
      console.error('Failed to report:', err?.response?.data?.message || err.message);
    } finally {
      setReportLoading(false);
    }
  }

  async function handleBlock() {
    if (blockLoading) return;
    setBlockLoading(true);
    try {
      const result = await toggleBlock(profile.id);
      setBlocked(result.blocked);
      setMoreOpen(false);
    } catch (err) {
      console.error('Failed to block:', err?.response?.data?.message || err.message);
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
                  <ImageWithFallback src={derived.photos[photoIndex]} alt={derived.fullName} className='w-full h-full object-cover' />
                  <div className='absolute top-3 left-3 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full'>
                    <span className='w-2 h-2 bg-[#22C55E] rounded-full' />
                    <span className='text-xs font-medium text-[#1A1A1A]'>Profile active</span>
                  </div>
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
                  <div className='absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent' />
                  <div className='absolute bottom-4 left-4 right-4'>
                    <h2 className='text-white text-xl font-semibold'>{derived.fullName}{derived.age ? `, ${derived.age}` : ''}</h2>
                    <div className='flex items-center gap-1 mt-1'>
                      <MapPin className='w-3.5 h-3.5 text-white/80' />
                      <span className='text-white/80 text-sm'>{derived.location || 'Location not set'}</span>
                    </div>
                  </div>
                </div>
                {derived.photos.length > 1 && (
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
                {interestReceived && !interestSent ? (
                  <div className='grid grid-cols-2 gap-2'>
                    <button
                      onClick={handleAcceptInterest}
                      disabled={interactionLoading || isOwnProfile}
                      className='w-full py-3 rounded-xl font-medium text-sm text-white bg-[#22C55E] hover:bg-[#16A34A] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Accept Interest'}
                    </button>
                    <button
                      onClick={handleDenyInterest}
                      disabled={interactionLoading || isOwnProfile}
                      className='w-full py-3 rounded-xl font-medium text-sm text-[#6B7280] bg-[#F3F4F6] hover:bg-[#E5E7EB] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                    >
                      {interactionLoading ? 'Updating...' : 'Deny'}
                    </button>
                  </div>
                ) : (
                  interestSent ? (
                    <div className='grid grid-cols-2 gap-2'>
                      <button
                        disabled
                        className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-[#22C55E] text-white disabled:opacity-80 disabled:cursor-default'
                      >
                        <Heart className='w-4 h-4 fill-white' />
                        {interestAccepted ? 'Interest Accepted' : 'Interest Sent'}
                      </button>
                      <button
                        onClick={() => setShowRevokeConfirm(true)}
                        disabled={interactionLoading || isOwnProfile}
                        className='w-full py-3 rounded-xl font-medium text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] transition-colors disabled:opacity-60 disabled:cursor-not-allowed'
                      >
                        Revoke Interest
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={handleSendInterest}
                      disabled={interactionLoading || isOwnProfile}
                      className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white hover:opacity-90'
                    >
                      <Heart className='w-4 h-4' />
                      {interactionLoading ? 'Updating...' : 'Send Interest'}
                    </button>
                  )
                )}
                <button
                  onClick={() => navigate(`/chat/${profile.id}`)}
                  disabled={!isOwnProfile && !(interestSent && interestReceived)}
                  className='w-full py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 border border-[#6C5CE7] text-[#6C5CE7] hover:bg-[#6C5CE715] transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
                >
                  <MessageCircle className='w-4 h-4' />
                  {!isOwnProfile && !(interestSent && interestReceived) ? 'Chat Locked' : 'Send Message'}
                </button>
                <div className='grid grid-cols-3 gap-2'>
                  <button
                    onClick={handleLike}
                    disabled={interactionLoading || isOwnProfile}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${liked ? 'border-[#E84393] bg-[#E8439315] text-[#E84393]' : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#E84393] hover:text-[#E84393]'}`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                    {liked ? 'Liked' : 'Like'}
                  </button>
                  <button
                    onClick={handleShortlist}
                    disabled={interactionLoading || isOwnProfile}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${shortlisted ? 'border-[#F59E0B] bg-[#F59E0B15] text-[#F59E0B]' : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#F59E0B] hover:text-[#F59E0B]'}`}
                  >
                    <BookmarkPlus className='w-4 h-4' />
                    {shortlisted ? 'Shortlisted' : 'Shortlist'}
                  </button>
                  <button
                    onClick={handleHide}
                    disabled={interactionLoading || isOwnProfile}
                    className={`py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${hidden ? 'border-[#6B7280] bg-[#6B728015] text-[#374151]' : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#6B7280] hover:text-[#374151]'}`}
                  >
                    <Eye className='w-4 h-4' />
                    {hidden ? 'Hidden' : 'Hide'}
                  </button>
                </div>
              </div>

              <div className='bg-white rounded-2xl p-4 shadow-[0px_2px_12px_rgba(0,0,0,0.05)]'>
                <div className='flex gap-2'>
                  <button onClick={handleShareProfile} className='flex-1 py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5 text-[#6B7280] hover:bg-[#F8F9FB] transition-colors border border-[#E5E7EB]'>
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
                          <button onClick={handleBlock} disabled={blockLoading} className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors disabled:opacity-60 ${blocked ? 'text-[#EF4444] hover:bg-[#FEF2F2]' : 'text-[#6B7280] hover:bg-[#F8F9FB]'}`}>
                            <UserX className='w-4 h-4' />
                            {blocked ? 'Unblock Profile' : 'Block Profile'}
                          </button>
                          <button onClick={() => { setMoreOpen(false); setReportOpen(true); }} className='w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] transition-colors'>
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
                      <div className='flex items-center gap-1 bg-[#22C55E15] px-2 py-0.5 rounded-full'>
                        <CheckCircle className='w-3.5 h-3.5 text-[#22C55E]' />
                        <span className='text-xs font-medium text-[#22C55E]'>Verified</span>
                      </div>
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
              <p className='text-sm text-[#6B7280] mb-4'>Why are you reporting this profile?</p>
              <div className='flex flex-col gap-2 mb-5'>
                {['Fake Profile', 'Inappropriate Content', 'Harassment', 'Scam / Fraud', 'Other'].map((reason) => (
                  <button
                    key={reason}
                    onClick={() => setSelectedReason(reason)}
                    className={`text-left px-4 py-3 rounded-xl border text-sm transition-colors ${selectedReason === reason ? 'border-[#EF4444] bg-[#FEF2F2] text-[#EF4444]' : 'border-[#E5E7EB] text-[#1A1A1A] hover:border-[#EF4444] hover:bg-[#FEF2F2]'}`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
              <button
                onClick={handleReport}
                disabled={!selectedReason || reportLoading}
                className='w-full py-3 rounded-xl bg-[#EF4444] text-white font-medium text-sm hover:bg-[#DC2626] transition-colors disabled:opacity-40 disabled:cursor-not-allowed'
              >
                {reportLoading ? 'Submitting...' : 'Submit Report'}
              </button>
            </motion.div>
          </motion.div>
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
