import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Star, MapPin, Briefcase, GraduationCap,
  Users, Settings,
  LogOut, User, Search, SlidersHorizontal, X, ChevronDown, Check, Lock,
  MoreVertical, Sparkles, BadgeCheck,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { NoPhotoPlaceholder } from '../components/NoPhotoPlaceholder';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils, HeaderUserAvatar, formatUserRoleLabel } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { setProfileInteraction } from '../../services/interactionsService';
import { searchProfiles } from '../../services/searchService';
import { createFilterPreset } from '../../services/searchFilterPresetsService';
import { updateStep2 } from '../../services/profileService';
import { discoveryFiltersToPartnerPreferences } from '../profile/preferenceFit';
import { SearchableSelect } from '../components/LocationSelect';
import { getCountryNames } from '../utils/locationData';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { useIsCompact } from '../components/ui/use-mobile';
import { ProfileSwipeDeck } from './ProfileSwipeDeck';
import { DiscoverPeopleFeed } from './DiscoverPeopleFeed';
import { MatchCelebration } from './MatchCelebration';
import toast from 'react-hot-toast';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import {
  KuldeviOptions,
  MANGLIK_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  GOTRA_OPTIONS,
  COMPLEXION_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  DIET_OPTIONS,
  EXERCISE_OPTIONS,
  SMOKING_OPTIONS,
  DRINKING_OPTIONS,
  PRESET_HOBBIES,
  FAMILY_TYPE_OPTIONS,
  SEARCH_SORT_OPTIONS,
  SEARCH_AGE_OPTIONS,
  SEARCH_HEIGHT_OPTIONS,
  SEARCH_CITY_OPTIONS,
  SEARCH_OCCUPATION_OPTIONS,
  SEARCH_INCOME_RANGE_OPTIONS,
} from '../../config/constants';
import { EMPTY_FILTERS, DEFAULT_FILTER_DRAFT } from './filterConstants';
import {
  sanitizeFilters,
  isFiltersEmpty,
  defaultPresetName,
  loadLastAppliedFilters,
  saveLastAppliedFilters,
  clearLastAppliedFilters,
  loadSavedFilters,
  saveSavedFilters,
  clearSavedFilters,
  filtersAreEqual,
} from './filterHelpers';
import { FilterModal, MyFiltersPanel } from './FilterPanels';

/* --- Sort options ----------------------------------------------------------- */
const sortOptions = SEARCH_SORT_OPTIONS;

/* --- Filter options (mirrors PreferencesScreen) ---------------------------- */
const ageOptions          = SEARCH_AGE_OPTIONS;
const heightOptions       = SEARCH_HEIGHT_OPTIONS;
const maritalOptions          = MARITAL_STATUS_OPTIONS;
const indianCities            = SEARCH_CITY_OPTIONS;
const allCountries            = getCountryNames();
const gotraOptions            = GOTRA_OPTIONS.filter((option) => option !== 'Other');
const kuldeviOptions          = KuldeviOptions;
const complexionOptions       = COMPLEXION_OPTIONS;
const bloodGroupOptions       = BLOOD_GROUP_OPTIONS;
const educationLevels         = EDUCATION_LEVEL_OPTIONS;
const occupations             = SEARCH_OCCUPATION_OPTIONS;
const employmentStatusOptions = EMPLOYMENT_STATUS_OPTIONS;
const incomeRanges            = SEARCH_INCOME_RANGE_OPTIONS;
const dietOptions             = DIET_OPTIONS;
const exerciseOptions         = EXERCISE_OPTIONS;
const smokingOptions          = SMOKING_OPTIONS;
const drinkingOptions         = DRINKING_OPTIONS;
const hobbiesOptions          = PRESET_HOBBIES;
const familyTypeOptions       = FAMILY_TYPE_OPTIONS;
const manglikOptions          = MANGLIK_OPTIONS;

const LOAD_MORE_STEP = 12;
const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E5E7EB] dark:border-[#2d3148]';
const surfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
const textBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const innerWell = 'bg-[#F8F9FB] dark:bg-[#252a3f]';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-[#252a3f]';
const brandChipActive = 'bg-[#6B1428] dark:bg-[#8B2540] text-white border-[#6B1428] dark:border-[#8B2540]';
const brandChipIdle = `${innerWell} ${textBody} border-[#E5E7EB] dark:border-[#2d3148] hover:border-[#6B1428] dark:hover:border-[#E8D5A3] hover:text-[#6B1428] dark:hover:text-[#E8D5A3]`;

const tabs = ['For you', 'Liked', 'Shortlisted', 'Hidden'];

const tabIconMap = {
  'For you': Users,
  Liked: Heart,
  Shortlisted: Star,
  Hidden: Lock,
};

function getTabIcon(tab) {
  return tabIconMap[tab] || Users;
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

function formatActivityLabel(isOnline, lastSeenAt) {
  if (isOnline) return 'Active today';
  if (!lastSeenAt) return null;
  const date = new Date(lastSeenAt);
  if (Number.isNaN(date.getTime())) return null;
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 24 * 60 * 60 * 1000) return 'Active today';
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  if (days < 7) return `Active ${days}d ago`;
  return formatLastSeen(lastSeenAt);
}

function buildActiveFilterEntries(appliedFilters, searchText) {
  const entries = [];
  if (searchText?.trim()) {
    entries.push({
      kind: 'chip',
      id: 'search',
      label: `Search: ${searchText.trim()}`,
      clear: { type: 'search' },
    });
  }
  if (appliedFilters.ageMin || appliedFilters.ageMax) {
    entries.push({
      kind: 'chip',
      id: 'age',
      label: `Age: ${appliedFilters.ageMin || 'Any'}-${appliedFilters.ageMax || 'Any'}`,
      clear: { type: 'fields', fields: { ageMin: '', ageMax: '' } },
    });
  }
  if (appliedFilters.heightMin || appliedFilters.heightMax) {
    const minOpt = heightOptions.find((h) => h.value === appliedFilters.heightMin);
    const maxOpt = heightOptions.find((h) => h.value === appliedFilters.heightMax);
    entries.push({
      kind: 'chip',
      id: 'height',
      label: `Height: ${minOpt?.label || 'Any'}-${maxOpt?.label || 'Any'}`,
      clear: { type: 'fields', fields: { heightMin: '', heightMax: '' } },
    });
  }

  const arrayFields = [
    ['locations', 'City'],
    ['countries', 'Country'],
    ['marital', 'Marital'],
    ['gotra', 'Gotra'],
    ['kuldevi', 'Kuldevi'],
    ['complexion', 'Complexion'],
    ['bloodGroup', 'Blood'],
    ['education', 'Education'],
    ['occupation', 'Occupation'],
    ['empStatus', 'Employment'],
    ['diet', 'Diet'],
    ['hobbies', 'Hobby'],
    ['familyType', 'Family'],
  ];

  for (const [key, prefix] of arrayFields) {
    const values = appliedFilters[key] || [];
    if (!values.length) continue;
    entries.push({ kind: 'array', id: key, key, prefix, values });
  }

  const singles = [
    ['manglik', 'Manglik'],
    ['income', 'Income'],
    ['smoking', 'Smoking'],
    ['drinking', 'Drinking'],
    ['exercise', 'Exercise'],
  ];
  for (const [key, prefix] of singles) {
    if (appliedFilters[key]) {
      entries.push({
        kind: 'chip',
        id: key,
        label: `${prefix}: ${appliedFilters[key]}`,
        clear: { type: 'fields', fields: { [key]: '' } },
      });
    }
  }

  return entries;
}

/* --- Main screen ----------------------------------------------------------- */
export function SearchScreen() {
  const navigate    = useNavigate();
  const location = useLocation();
  const { user, logout, profileId } = useAuthContext();
  const { getOnlineStatus } = usePresence();
  const sortMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  const [activeTab,           setActiveTab]           = useState('For you');
  const [search,              setSearch]              = useState('');
  const [sortBy,              setSortBy]              = useState('compatibility_desc');
  const [showSortMenu,        setShowSortMenu]        = useState(false);
  const [showFilterPanel,     setShowFilterPanel]     = useState(false);
  const [showMyFilters,       setShowMyFilters]       = useState(false);
  const [savedFilters,        setSavedFilters]        = useState(EMPTY_FILTERS);
  const [lastAppliedReady,    setLastAppliedReady]    = useState(false);
  const [showLogout,          setShowLogout]          = useState(false);
  const [profileMenuOpen,     setProfileMenuOpen]     = useState(false);
  const [serverMatches,       setServerMatches]       = useState([]);
  const [serverTotal,         setServerTotal]         = useState(0);
  const [loading,             setLoading]             = useState(false);
  const [loadError,           setLoadError]           = useState('');
  const [actionError,         setActionError]         = useState('');
  const [pendingInteractions, setPendingInteractions] = useState({});
  const [retryTick,           setRetryTick]           = useState(0);
  const [hideConfirmTarget,   setHideConfirmTarget]   = useState(null);
  const [visibleCount,        setVisibleCount]        = useState(LOAD_MORE_STEP);
  const [openCardMenuId,      setOpenCardMenuId]      = useState(null);
  const [interestArm,         setInterestArm]         = useState(null); // { id, nextActive }
  const [expandedFilterKeys,  setExpandedFilterKeys]  = useState({});
  const [mobileView,          setMobileView]          = useState('feed'); // 'feed' | 'deck' | 'grid'
  const [matchedProfile,      setMatchedProfile]      = useState(null);
  const [showDiscoverGate,    setShowDiscoverGate]    = useState(false);
  const [discoverGateDismissed, setDiscoverGateDismissed] = useState(false);
  const isCompact = useIsCompact();
  const cardMenuRef = useRef(null);
  const interestArmTimerRef = useRef(null);
  const commitInterestRef = useRef(null);
  const interestCommitInFlightRef = useRef(new Set());

  const INTEREST_ARM_MS = 4000;

  const clearInterestArm = () => {
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
    setInterestArm(null);
  };

  const armInterestConfirm = (match) => {
    if (!match?.id) return;
    const nextActive = !Boolean(match.interestSent);
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    setInterestArm({ id: match.id, nextActive });
    setOpenCardMenuId(null);
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      // Timer finished with no cancel - commit the intended change.
      commitInterestRef.current?.(match.id, nextActive);
    }, INTEREST_ARM_MS);
  };

  useEffect(() => () => {
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
  }, []);

  const openProfile = (profileId, profileName, queueList = null) => {
    if (!profileId) return;
    navigate(buildProfilePath(profileName, profileId), {
      state: buildProfileNavState({
        profileId,
        matchQueue: queueList,
        matchQueueSource: 'search',
      }),
    });
  };

  const displayName = user?.fullName || user?.name || 'User';
  const displayEmail = user?.email || '';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  /* --- Swipe deck (compact / PWA) interactions ---------------------------- */
  const applyDeckResult = (profileId, result, fallback = {}) => {
    setMatchInteractionState(profileId, {
      liked: result?.liked == null ? Boolean(fallback.liked) : Boolean(result.liked),
      shortlisted: result?.shortlisted == null ? Boolean(fallback.shortlisted) : Boolean(result.shortlisted),
      skipped: result?.skipped == null ? Boolean(fallback.skipped) : Boolean(result.skipped),
      interestSent: result?.interestSent == null ? Boolean(fallback.interestSent) : Boolean(result.interestSent),
    });
  };

  const deckSendInterest = async (match) => {
    setActionError('');
    try {
      const result = await setProfileInteraction(match.id, 'INTEREST', true);
      applyDeckResult(match.id, result, { interestSent: true });
      if (!(result?.interestSent && result?.interestReceived)) {
        toast.success(`Interest sent to ${String(match.name || '').split(' ')[0] || 'them'}`);
      }
      return result;
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not send interest. Try again.');
      throw err;
    }
  };

  const deckPass = async (match) => {
    setActionError('');
    try {
      await setProfileInteraction(match.id, 'SKIP', true);
      setMatchInteractionState(match.id, { liked: false, shortlisted: false, skipped: true, interestSent: false });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not skip. Try again.');
      throw err;
    }
  };

  const deckShortlist = async (match) => {
    setActionError('');
    try {
      const result = await setProfileInteraction(match.id, 'SHORTLIST', true);
      applyDeckResult(match.id, result, { shortlisted: true });
      toast.success('Added to shortlist');
      return result;
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not shortlist. Try again.');
      throw err;
    }
  };

  const deckUndo = async (match, action) => {
    const type = action === 'pass' ? 'SKIP' : action === 'shortlist' ? 'SHORTLIST' : 'INTEREST';
    try {
      const result = await setProfileInteraction(match.id, type, false);
      applyDeckResult(match.id, result, {
        skipped: action === 'pass' ? false : undefined,
        shortlisted: action === 'shortlist' ? false : undefined,
        interestSent: action === 'interest' ? false : undefined,
      });
      toast('Undone', { icon: '↩️' });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not undo. Try again.');
    }
  };


  const [filterDraft, setFilterDraft] = useState(DEFAULT_FILTER_DRAFT);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);

  const filterOptions = useMemo(() => ({
    ageOptions,
    heightOptions,
    indianCities,
    allCountries,
    maritalOptions,
    gotraOptions,
    kuldeviOptions,
    manglikOptions,
    complexionOptions,
    bloodGroupOptions,
    educationLevels,
    occupations,
    employmentStatusOptions,
    incomeRanges,
    dietOptions,
    smokingOptions,
    drinkingOptions,
    exerciseOptions,
    hobbiesOptions,
    familyTypeOptions,
  }), []);

  useEffect(() => {
    if (!user?.id) {
      setLastAppliedReady(true);
      return;
    }
    const lastApplied = loadLastAppliedFilters(user.id);
    if (lastApplied && !isFiltersEmpty(lastApplied)) {
      setAppliedFilters(lastApplied);
      setFilterDraft({ ...DEFAULT_FILTER_DRAFT, ...lastApplied });
    }
    const favorite = loadSavedFilters(user.id);
    if (favorite) setSavedFilters(favorite);
    setLastAppliedReady(true);
  }, [user?.id]);

  useEffect(() => {
    if (!lastAppliedReady || !isCompact) return;
    if (isFiltersEmpty(appliedFilters) && !discoverGateDismissed) {
      setShowDiscoverGate(true);
    } else {
      setShowDiscoverGate(false);
    }
  }, [lastAppliedReady, isCompact, appliedFilters, discoverGateDismissed]);

  /* Close sort menu when clicking outside */
  useEffect(() => {
    const handler = (e) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target)) {
        setShowSortMenu(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (cardMenuRef.current && !cardMenuRef.current.contains(e.target)) {
        setOpenCardMenuId(null);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!lastAppliedReady) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setLoadError('');

        const ageMinRaw = appliedFilters.ageMin ? Number(appliedFilters.ageMin) : undefined;
        const ageMaxRaw = appliedFilters.ageMax ? Number(appliedFilters.ageMax) : undefined;
        const softAge = Boolean(appliedFilters.softExpandAge);
        const params = {
          q: search.trim() || undefined,
          sort: sortBy,
          ageMin: ageMinRaw != null && softAge ? Math.max(18, ageMinRaw - 2) : ageMinRaw,
          ageMax: ageMaxRaw != null && softAge ? Math.min(80, ageMaxRaw + 2) : ageMaxRaw,
          heightMin: appliedFilters.heightMin ? Number(appliedFilters.heightMin) : undefined,
          heightMax: appliedFilters.heightMax ? Number(appliedFilters.heightMax) : undefined,
          locations: appliedFilters.locations,
          countries: appliedFilters.countries,
          marital: appliedFilters.marital,
          gotra: appliedFilters.gotra,
          kuldevi: appliedFilters.kuldevi,
          manglik: appliedFilters.manglik || undefined,
          complexion: appliedFilters.complexion,
          bloodGroup: appliedFilters.bloodGroup,
          education: appliedFilters.education,
          occupation: appliedFilters.occupation,
          empStatus: appliedFilters.empStatus,
          income: appliedFilters.income || undefined,
          diet: appliedFilters.diet,
          smoking: appliedFilters.smoking || undefined,
          drinking: appliedFilters.drinking || undefined,
          exercise: appliedFilters.exercise || undefined,
          hobbies: appliedFilters.hobbies,
          familyType: appliedFilters.familyType,
          page: 1,
          limit: 100,
        };

        const res = await searchProfiles(params);
        if (cancelled) return;

        const items = (res?.items || []).map((m) => ({
          ...m,
          photo: m.photo || null,
          location: m.location || 'Location not set',
          name: m.name || 'Unnamed Profile',
          liked: Boolean(m.liked),
          shortlisted: Boolean(m.shortlisted),
          skipped: Boolean(m.skipped),
          interestSent: Boolean(m.interestSent),
          verified: Boolean(m.verified),
        }));

        setServerMatches(items);
        setServerTotal(res?.total ?? items.length);
      } catch (err) {
        if (cancelled) return;
        if (handleMatchingFieldsRequiredError(err, navigate)) {
          setLoadError('Finish your profile essentials to unlock search.');
          setServerMatches([]);
          setServerTotal(0);
          return;
        }
        setLoadError(err?.response?.data?.message || 'Failed to load search results.');
        setServerMatches([]);
        setServerTotal(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [search, sortBy, appliedFilters, retryTick, lastAppliedReady]);

  useEffect(() => {
    const preferredFromState = location.state?.activeTab;
    if (preferredFromState && tabs.includes(preferredFromState)) {
      setActiveTab(preferredFromState);
      setRetryTick((x) => x + 1);
      return;
    }

    const preferredFromSession = sessionStorage.getItem('wani_search_tab');
    if (preferredFromSession && tabs.includes(preferredFromSession)) {
      setActiveTab(preferredFromSession);
      setRetryTick((x) => x + 1);
      sessionStorage.removeItem('wani_search_tab');
    }
  }, [location.state]);

  const setMatchInteractionState = (profileId, patch) => {
    setServerMatches((prev) => prev.map((match) => (
      match.id === profileId ? { ...match, ...patch } : match
    )));
  };

  const toggleInteraction = async (profileId, type, active) => {
    const pendingKey = `${profileId}:${type}`;
    setActionError('');
    setPendingInteractions((prev) => ({ ...prev, [pendingKey]: true }));

    try {
      const result = await setProfileInteraction(profileId, type, active);
      setMatchInteractionState(profileId, {
        liked: Boolean(result?.liked),
        shortlisted: Boolean(result?.shortlisted),
        skipped: Boolean(result?.skipped),
        interestSent: Boolean(result?.interestSent),
      });
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Failed to update profile interaction.');
    } finally {
      setPendingInteractions((prev) => {
        const next = { ...prev };
        delete next[pendingKey];
        return next;
      });
    }
  };

  const toggleLike = (match) => toggleInteraction(match.id, 'LIKE', !match.liked);

  const toggleInterest = (match) => toggleInteraction(match.id, 'INTEREST', !match.interestSent);

  const commitInterestChange = async (profileId, nextActive) => {
    if (!profileId || interestCommitInFlightRef.current.has(profileId)) return;
    interestCommitInFlightRef.current.add(profileId);

    const pendingKey = `${profileId}:INTEREST`;

    // Stop auto-timer; keep arm UI until request finishes.
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }

    setActionError('');
    setPendingInteractions((prev) => ({ ...prev, [pendingKey]: true }));

    try {
      const result = await setProfileInteraction(profileId, 'INTEREST', nextActive);
      setMatchInteractionState(profileId, {
        liked: Boolean(result?.liked),
        shortlisted: Boolean(result?.shortlisted),
        skipped: Boolean(result?.skipped),
        interestSent: result?.interestSent == null ? nextActive : Boolean(result.interestSent),
      });
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Failed to update interest.');
    } finally {
      interestCommitInFlightRef.current.delete(profileId);
      setPendingInteractions((prev) => {
        const next = { ...prev };
        delete next[pendingKey];
        return next;
      });
      clearInterestArm();
    }
  };
  commitInterestRef.current = commitInterestChange;

  const confirmArmedInterest = (match) => {
    if (!match?.id) return;
    const nextActive = interestArm?.id === match.id
      ? interestArm.nextActive
      : !Boolean(match.interestSent);
    commitInterestChange(match.id, nextActive);
  };

  const toggleShortlist = (match) => {
    setOpenCardMenuId(null);
    clearInterestArm();
    toggleInteraction(match.id, 'SHORTLIST', !match.shortlisted);
  };

  const toggleSkip = (match) => toggleInteraction(match.id, 'SKIP', !match.skipped);

  const requestHideProfile = (match) => {
    setOpenCardMenuId(null);
    if (match.skipped) {
      toggleSkip(match);
      return;
    }
    setHideConfirmTarget(match);
  };

  const confirmHideProfile = async () => {
    if (!hideConfirmTarget?.id) return;

    const profileId = hideConfirmTarget.id;
    const pendingKey = `${profileId}:SKIP`;
    setActionError('');
    setPendingInteractions((prev) => ({ ...prev, [pendingKey]: true }));
    setHideConfirmTarget(null);

    try {
      await setProfileInteraction(profileId, 'SKIP', true);

      setMatchInteractionState(profileId, {
        liked: false,
        shortlisted: false,
        skipped: true,
        interestSent: false,
      });
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Failed to hide profile.');
    } finally {
      setPendingInteractions((prev) => {
        const next = { ...prev };
        delete next[pendingKey];
        return next;
      });
    }
  };

  const removeActiveChip = (chip) => {
    if (chip.clear.type === 'search') {
      setSearch('');
      return;
    }
    if (chip.clear.type === 'fields') {
      setAppliedFilters((prev) => ({ ...prev, ...chip.clear.fields }));
      return;
    }
    if (chip.clear.type === 'arrayItem') {
      setAppliedFilters((prev) => ({
        ...prev,
        [chip.clear.key]: (prev[chip.clear.key] || []).filter((v) => v !== chip.clear.value),
      }));
      return;
    }
    if (chip.clear.type === 'arrayField') {
      setAppliedFilters((prev) => ({
        ...prev,
        [chip.clear.key]: [],
      }));
    }
  };

  const clearAllAppliedFilters = () => {
    setAppliedFilters({ ...EMPTY_FILTERS });
    setFilterDraft({ ...EMPTY_FILTERS });
    setSearch('');
    if (user?.id) clearLastAppliedFilters(user.id);
  };

  const toggleFilterChip = (key, value) =>
    setFilterDraft((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((v) => v !== value)
        : [...prev[key], value],
    }));

  const setSingleFilter = (key, value) =>
    setFilterDraft((prev) => ({ ...prev, [key]: value }));

  const setRangeFilter = (key, value) =>
    setFilterDraft((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () => setFilterDraft({ ...EMPTY_FILTERS });

  const openFilters = () => {
    setShowMyFilters(false);
    setFilterDraft({ ...DEFAULT_FILTER_DRAFT, ...sanitizeFilters(appliedFilters) });
    setShowFilterPanel(true);
  };

  const openMyFilters = () => {
    setShowFilterPanel(false);
    setShowMyFilters(true);
  };

  // Apply current draft to search; optionally remember under My filters.
  const showMatchesFromFilters = async (remember) => {
    const next = sanitizeFilters(filterDraft);
    setAppliedFilters(next);
    if (user?.id) saveLastAppliedFilters(user.id, next);
    setShowFilterPanel(false);

    if (remember && !isFiltersEmpty(next)) {
      setSavedFilters(next);
      if (user?.id) saveSavedFilters(user.id, next);
      try {
        await createFilterPreset(defaultPresetName(next), next);
      } catch (err) {
        const msg = err?.response?.data?.message || '';
        if (!/already saved|limit/i.test(msg)) {
          // Local remember already succeeded; ignore backend hiccups for parents.
        }
      }
    }
  };

  const showMatchesFromMyFilters = () => {
    const next = sanitizeFilters(savedFilters);
    setAppliedFilters(next);
    setFilterDraft({ ...DEFAULT_FILTER_DRAFT, ...next });
    if (user?.id) saveLastAppliedFilters(user.id, next);
    setShowMyFilters(false);
  };

  const showAllProfiles = () => {
    clearAllAppliedFilters();
    setShowMyFilters(false);
  };

  const forgetMyFilters = () => {
    setSavedFilters({ ...EMPTY_FILTERS });
    if (user?.id) clearSavedFilters(user.id);
    setShowMyFilters(false);
  };

  const hasMyFilters = !isFiltersEmpty(savedFilters);
  const rememberDefault = filtersAreEqual(sanitizeFilters(filterDraft), sanitizeFilters(savedFilters))
    && !isFiltersEmpty(savedFilters);

  const activeFilterCount = [
    appliedFilters.locations.length, appliedFilters.countries.length, appliedFilters.marital.length, appliedFilters.gotra.length,
    appliedFilters.kuldevi.length, appliedFilters.manglik ? 1 : 0,
    appliedFilters.complexion.length, appliedFilters.bloodGroup.length, appliedFilters.education.length,
    appliedFilters.occupation.length, appliedFilters.empStatus.length, appliedFilters.income ? 1 : 0,
    appliedFilters.diet.length, appliedFilters.smoking ? 1 : 0, appliedFilters.drinking ? 1 : 0,
    appliedFilters.exercise ? 1 : 0, appliedFilters.hobbies.length, appliedFilters.familyType.length,
  ].reduce((a, b) => a + b, 0);

  const likedCount = useMemo(
    () => serverMatches.filter((match) => match.liked).length,
    [serverMatches],
  );
  const shortlistedCount = useMemo(
    () => serverMatches.filter((match) => match.shortlisted).length,
    [serverMatches],
  );
  const hiddenCount = useMemo(
    () => serverMatches.filter((match) => match.skipped).length,
    [serverMatches],
  );

  const displayedMatches = useMemo(() => {
    if (activeTab === 'Liked') {
      return serverMatches.filter((m) => m.liked);
    }
    if (activeTab === 'Shortlisted') {
      return serverMatches.filter((m) => m.shortlisted);
    }
    if (activeTab === 'Hidden') {
      return serverMatches.filter((m) => m.skipped);
    }
    return serverMatches.filter((m) => !m.skipped);
  }, [activeTab, serverMatches]);

  useEffect(() => {
    setVisibleCount(LOAD_MORE_STEP);
    setOpenCardMenuId(null);
    clearInterestArm();
  }, [activeTab, search, sortBy, appliedFilters]);

  const visibleMatches = useMemo(
    () => displayedMatches.slice(0, visibleCount),
    [displayedMatches, visibleCount],
  );

  const canLoadMore = visibleCount < displayedMatches.length;
  const showingCount = Math.min(visibleCount, displayedMatches.length);

  const activeFilterEntries = useMemo(
    () => buildActiveFilterEntries(appliedFilters, search),
    [appliedFilters, search],
  );

  // Swipe deck resets whenever the underlying query changes.
  const deckResetKey = useMemo(
    () => JSON.stringify([activeTab, search, sortBy, appliedFilters]),
    [activeTab, search, sortBy, appliedFilters],
  );

  const deckActive = isCompact && activeTab === 'For you' && mobileView === 'deck';
  const feedActive = isCompact && activeTab === 'For you' && mobileView === 'feed';

  const toggleFilterGroupExpanded = (key) => {
    setExpandedFilterKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const chipShellClass = `flex-shrink-0 inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full text-sm font-medium border ${shellBorder} ${innerWell} ${textHeading}`;
  const chipRemoveBtnClass = 'p-1 rounded-full opacity-60 hover:opacity-100 hover:text-[#EF4444] transition-colors';

  const currentSort = sortOptions.find((o) => o.value === sortBy);

  return (
    <div className="flex h-screen bg-[#F8F9FB] dark:bg-[#141824] overflow-hidden">

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header className={`bg-white dark:bg-[#1c1f2e] border-b ${shellBorder} px-4 sm:px-6 h-[57px] box-border flex items-center justify-between shrink-0`}>
          <div className="min-w-0">
            <h1 className={`${textHeading} font-semibold text-base sm:text-xl leading-tight`}>Discover</h1>
            <p className={`${textBody} text-xs sm:text-sm hidden sm:block`}>
              {displayedMatches.length === 0
                ? 'No profiles'
                : `Showing ${showingCount} of ${displayedMatches.length} profiles`}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <NavbarUtils />
            <div className={`hidden sm:flex items-center pl-3 border-l ${shellBorder} relative`} ref={profileMenuRef}>
              <button
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
              >
                <HeaderUserAvatar initials={displayInitials} />
                <div className="text-left leading-tight">
                  <p className={`text-sm font-semibold ${textHeading}`}>{displayName}</p>
                  <p className={`text-xs ${textBody}`}>{formatUserRoleLabel(user?.role)}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className={`absolute right-0 top-full mt-2 w-52 ${surfaceCard} rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40`}
                  >
                    <div className={`px-4 py-3 border-b ${shellBorder}`}>
                      <p className={`text-sm font-semibold ${textHeading}`}>{displayName}</p>
                      <p className={`text-xs ${textBody}`}>{displayEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <User className={`w-4 h-4 ${textBody}`} />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                      >
                        <Settings className={`w-4 h-4 ${textBody}`} />
                        Settings
                      </button>
                    </div>
                    <div className={`border-t ${shellBorder} py-1`}>
                      <button
                        onClick={() => { setProfileMenuOpen(false); setShowLogout(true); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] hover:bg-[#FEF2F2] dark:hover:bg-[#3a1f1f] transition-colors"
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

        {/* Toolbar */}
        <div className={`bg-white dark:bg-[#1c1f2e] border-b ${shellBorder} px-4 sm:px-6 py-3 flex-shrink-0 space-y-2.5`}>

          {/* Row 1: Tabs */}
          <div
            className={`flex items-center gap-1 ${innerWell} rounded-xl p-1 w-fit max-w-full overflow-x-auto`}
            style={{ scrollbarWidth: 'none' }}
          >
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 sm:px-4 min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-white dark:bg-[#1c1f2e] text-[#6B1428] dark:text-[#E8D5A3] shadow-sm'
                    : `${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] hover:bg-white dark:hover:bg-[#1c1f2e]`
                }`}
              >
                {(() => {
                  const TabIcon = getTabIcon(tab);
                  return <TabIcon className="w-4 h-4" />;
                })()}
                <span>{tab}</span>
                {tab === 'Liked' && likedCount > 0 && (
                  <span className="bg-[#6B1428] dark:bg-[#8B2540] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {likedCount}
                  </span>
                )}
                {tab === 'Shortlisted' && shortlistedCount > 0 && (
                  <span className="bg-[#6B1428] dark:bg-[#8B2540] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {shortlistedCount}
                  </span>
                )}
                {tab === 'Hidden' && hiddenCount > 0 && (
                  <span className="bg-[#7A5C20] dark:bg-[#5c4a18] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {hiddenCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Compact Discover: no Deck/List dual-mode — feed is default; Focus is optional */}

          {/* Row 2: Search + Filter + Sort */}
          <div className="flex items-center gap-2">

            {/* Search */}
            <div className="flex-1 relative min-w-0">
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${textBody}`} />
              <input
                type="text"
                placeholder="Search name, location, gotra, education..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`w-full min-h-[44px] pl-9 pr-8 py-2 ${innerWell} border ${shellBorder} rounded-xl text-sm ${textHeading} placeholder-[#9CA3AF] dark:placeholder-[#6b7280] focus:outline-none focus:border-[#6B1428] focus:ring-1 focus:ring-[#6B1428]/30 transition-colors`}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filters button */}
            <button
              onClick={openFilters}
              className={`relative flex items-center gap-1.5 min-h-[44px] px-3 sm:px-4 border rounded-xl text-sm font-medium transition-colors flex-shrink-0 ${
                showFilterPanel || activeFilterCount > 0
                  ? 'border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                  : `${shellBorder} ${textBody} hover:border-[#6B1428] dark:hover:border-[#E8D5A3] hover:text-[#6B1428] dark:hover:text-[#E8D5A3]`
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#6B1428] dark:bg-[#8B2540] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openMyFilters}
              className={`relative flex items-center gap-1.5 min-h-[44px] px-3 sm:px-4 border rounded-xl text-sm font-medium transition-colors flex-shrink-0 ${
                showMyFilters || hasMyFilters
                  ? 'border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                  : `${shellBorder} ${textBody} hover:border-[#6B1428] dark:hover:border-[#E8D5A3] hover:text-[#6B1428] dark:hover:text-[#E8D5A3]`
              }`}
            >
              <span>Saved filters</span>
            </button>

            {/* Sort dropdown */}
            <div className="relative flex-shrink-0" ref={sortMenuRef}>
              <button
                onClick={() => setShowSortMenu((v) => !v)}
                className={`flex items-center gap-1.5 min-h-[44px] px-3 sm:px-4 border rounded-xl text-sm font-medium transition-colors ${
                  showSortMenu
                    ? 'border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] bg-[#6B142812] dark:bg-[#E8D5A325]'
                    : `${shellBorder} ${textHeading} hover:border-[#6B1428] dark:hover:border-[#E8D5A3] hover:text-[#6B1428] dark:hover:text-[#E8D5A3]`
                }`}
              >
                <span className={`hidden sm:inline ${textBody}`}>Sort:</span>
                <span className="font-semibold hidden sm:inline">{currentSort.label}</span>
                <span className={`${textBody} text-xs hidden sm:inline`}>- {currentSort.sub}</span>
                <span className="sm:hidden font-medium">Sort</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showSortMenu ? 'rotate-180' : ''}`} />
              </button>

              {showSortMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className={`absolute right-0 top-full mt-1.5 w-56 ${surfaceCard} rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.1)] overflow-hidden z-30`}
                >
                  <p className={`text-xs font-semibold ${textBody} px-4 pt-3 pb-1.5`}>
                    Sort by
                  </p>
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => { setSortBy(opt.value); setShowSortMenu(false); }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                        sortBy === opt.value
                          ? 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]'
                          : `${textBody} ${hoverRow} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3]`
                      }`}
                    >
                      <span>
                        <span className="font-medium">{opt.label}</span>
                        <span className={`text-xs ${textBody} ml-1.5`}>{opt.sub}</span>
                      </span>
                      {sortBy === opt.value && <Check className="w-3.5 h-3.5 text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilterEntries.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={clearAllAppliedFilters}
                className={`flex-shrink-0 sticky left-0 z-10 inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1.5 rounded-full text-sm font-semibold border border-[#6B1428] dark:border-[#E8D5A3] text-[#6B1428] dark:text-[#E8D5A3] bg-white dark:bg-[#1c1f2e] hover:bg-[#6B142812] dark:hover:bg-[#E8D5A325] transition-colors shadow-[0_0_0_1px_rgba(0,0,0,0.04)]`}
              >
                <X className="w-3.5 h-3.5" />
                Clear all
              </button>
              {activeFilterEntries.map((entry) => {
                if (entry.kind === 'chip') {
                  return (
                    <div key={entry.id} className={chipShellClass} title={entry.label}>
                      <span className="max-w-[200px] truncate">{entry.label}</span>
                      <button
                        type="button"
                        onClick={() => removeActiveChip(entry)}
                        className={chipRemoveBtnClass}
                        aria-label={`Remove ${entry.label}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                }

                const { key, prefix, values } = entry;
                const isExpanded = Boolean(expandedFilterKeys[key]) || values.length === 1;

                if (!isExpanded) {
                  return (
                    <div key={key} className="flex-shrink-0 inline-flex items-stretch rounded-full overflow-hidden border border-[#E5E7EB] dark:border-[#2d3148]">
                      <button
                        type="button"
                        title={`Tap to edit one by one. ${prefix}: ${values.join(', ')}`}
                        onClick={() => toggleFilterGroupExpanded(key)}
                        className={`inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 text-sm font-medium ${innerWell} ${textHeading} hover:text-[#6B1428] dark:hover:text-[#E8D5A3] transition-colors`}
                      >
                        <span className="max-w-[160px] truncate">
                          {prefix}: {values[0]} +{values.length - 1}
                        </span>
                        <ChevronDown className="w-3.5 h-3.5 flex-shrink-0 opacity-70" />
                      </button>
                      <button
                        type="button"
                        title={`Clear all ${prefix.toLowerCase()} filters`}
                        onClick={() => removeActiveChip({ clear: { type: 'arrayField', key } })}
                        className={`px-2 border-l ${shellBorder} ${innerWell} ${textBody} hover:text-[#EF4444] transition-colors`}
                        aria-label={`Clear all ${prefix}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                }

                return (
                  <div key={key} className="contents">
                    {values.map((value, index) => {
                      const label = index === 0 ? `${prefix}: ${value}` : value;
                      return (
                        <div key={`${key}:${value}`} className={chipShellClass} title={label}>
                          <span className="max-w-[200px] truncate">{label}</span>
                          <button
                            type="button"
                            title={`Remove ${value}`}
                            onClick={() => removeActiveChip({
                              clear: { type: 'arrayItem', key, value },
                            })}
                            className={chipRemoveBtnClass}
                            aria-label={`Remove ${value}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                    {values.length > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleFilterGroupExpanded(key)}
                        className={`flex-shrink-0 text-xs font-medium ${textBrand} hover:underline px-1 min-h-[32px]`}
                      >
                        Show less
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Matches grid */}
        <main className="flex-1 overflow-y-auto px-3 pt-3 sm:px-6 sm:pt-6 pb-20 lg:pb-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-10 h-10 border-4 border-[#6B1428] dark:border-[#E8D5A3] border-t-transparent rounded-full animate-spin mb-4" />
              <p className={`${textBody} text-sm`}>Loading profiles...</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <p className="text-[#EF4444] font-medium mb-2">{loadError}</p>
              <button onClick={() => setRetryTick((x) => x + 1)} className={`${textBrand} text-sm underline`}>Retry</button>
            </div>
          ) : deckActive ? (
            <div className="h-full flex flex-col min-h-0">
              <div className="flex items-center justify-between gap-2 mb-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileView('feed')}
                  className={`min-h-[40px] px-3 rounded-full text-sm font-semibold border ${shellBorder} ${textHeading} bg-white dark:bg-[#1c1f2e]`}
                >
                  Done
                </button>
                <p className={`${textBody} text-xs`}>Focus browse</p>
                <button
                  type="button"
                  onClick={openFilters}
                  className={`min-h-[40px] px-3 rounded-full text-sm font-medium border ${shellBorder} ${textBody}`}
                >
                  Filters
                </button>
              </div>
              {actionError && (
                <div className="mb-2 rounded-2xl border border-[#FCA5A5] dark:border-[#7f1d1d] bg-[#FEF2F2] dark:bg-[#3a1f1f] px-4 py-2.5 text-sm text-[#B91C1C] dark:text-[#fca5a5]">
                  {actionError}
                </div>
              )}
              <ProfileSwipeDeck
                matches={displayedMatches}
                resetKey={deckResetKey}
                getOnlineStatus={getOnlineStatus}
                onOpenProfile={(id, name) => openProfile(id, name, displayedMatches)}
                onInterest={deckSendInterest}
                onPass={deckPass}
                onShortlist={deckShortlist}
                onUndo={deckUndo}
                onMatched={(m) => setMatchedProfile(m)}
                onSwitchToList={() => setMobileView('feed')}
              />
            </div>
          ) : feedActive ? (
            <div className="max-w-lg mx-auto w-full">
              {actionError && (
                <div className="mb-3 rounded-2xl border border-[#FCA5A5] dark:border-[#7f1d1d] bg-[#FEF2F2] dark:bg-[#3a1f1f] px-4 py-2.5 text-sm text-[#B91C1C] dark:text-[#fca5a5]">
                  {actionError}
                </div>
              )}
              {showDiscoverGate && !discoverGateDismissed && isFiltersEmpty(appliedFilters) ? (
                <div className="mb-5 rounded-[24px] border border-[#E8DDD4] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] p-5 shadow-[0_4px_20px_rgba(74,13,28,0.06)]">
                  <h2 className={`${textHeading} text-lg font-bold mb-1`}>Set discovery filters</h2>
                  <p className={`${textBody} text-sm mb-4`}>
                    Choose age, location, and more so Discover shows people who fit what you are browsing for.
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDiscoverGate(false);
                        openFilters();
                      }}
                      className="min-h-[48px] rounded-full text-white font-semibold text-sm"
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      Set filters
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDiscoverGateDismissed(true);
                        setShowDiscoverGate(false);
                      }}
                      className={`min-h-[44px] rounded-full text-sm font-medium border ${shellBorder} ${textBody}`}
                    >
                      Browse without filters
                    </button>
                  </div>
                </div>
              ) : null}
              {displayedMatches.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                  <div className="w-16 h-16 bg-[#6B142812] dark:bg-[#E8D5A325] rounded-full flex items-center justify-center mb-4">
                    <Heart className={`w-8 h-8 ${textBrand}`} />
                  </div>
                  <p className={`${textHeading} font-medium mb-1`}>No profiles found</p>
                  <p className={`${textBody} text-sm mb-4`}>Try adjusting your discovery filters</p>
                  <button
                    type="button"
                    onClick={openFilters}
                    className="min-h-[44px] px-5 rounded-full text-sm font-semibold text-white"
                    style={{ background: PRIMARY_BTN_GRADIENT }}
                  >
                    Open filters
                  </button>
                </div>
              ) : (
                <DiscoverPeopleFeed
                  matches={visibleMatches}
                  presenceMap={Object.fromEntries(
                    visibleMatches.map((m) => {
                      const uid = m?.candidateUserId || m?.createdByUserId || m?.userId || null;
                      return [m.id, uid ? getOnlineStatus(uid) === true : false];
                    }),
                  )}
                  onOpen={(m) => openProfile(m.id, m.name, displayedMatches)}
                  onPass={deckPass}
                  onInterest={deckSendInterest}
                  onShortlist={deckShortlist}
                  onFocusBrowse={() => setMobileView('deck')}
                />
              )}
              {canLoadMore && displayedMatches.length > 0 ? (
                <div className="flex justify-center mt-4 mb-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white"
                    style={{ background: PRIMARY_BTN_GRADIENT }}
                  >
                    Load more
                  </button>
                </div>
              ) : null}
            </div>
          ) : displayedMatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 bg-[#6B142812] dark:bg-[#E8D5A325] rounded-full flex items-center justify-center mb-4">
                <Heart className={`w-8 h-8 ${textBrand}`} />
              </div>
              <p className={`${textHeading} font-medium mb-1`}>No profiles found</p>
              <p className={`${textBody} text-sm`}>Try adjusting your filters or search terms</p>
            </div>
          ) : (
            <>
              {actionError && (
                <div className="mb-4 rounded-2xl border border-[#FCA5A5] dark:border-[#7f1d1d] bg-[#FEF2F2] dark:bg-[#3a1f1f] px-4 py-3 text-sm text-[#B91C1C] dark:text-[#fca5a5]">
                  {actionError}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {visibleMatches.map((match, index) => {
                  const likePending = Boolean(pendingInteractions[`${match.id}:LIKE`]);
                  const interestPending = Boolean(pendingInteractions[`${match.id}:INTEREST`]);
                  const shortlistPending = Boolean(pendingInteractions[`${match.id}:SHORTLIST`]);
                  const skipPending = Boolean(pendingInteractions[`${match.id}:SKIP`]);
                  const matchUserId = match?.candidateUserId || match?.createdByUserId || match?.userId || null;
                  const profileOnline = matchUserId ? getOnlineStatus(matchUserId) : null;
                  const canShowPhoto = canShowProfilePhotos({
                    photoVisibility: match.photoVisibility,
                    liked: match.liked,
                    shortlisted: match.shortlisted,
                    interestSent: match.interestSent,
                  });
                  const activityLabel = formatActivityLabel(profileOnline === true, match.showLastSeen ? match.lastSeenAt : null);
                  const educationLine = [match.education, match.collegeName].filter(Boolean).join(' | ');
                  const menuOpen = openCardMenuId === match.id;

                  return (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(index * 0.04, 0.24) }}
                      whileHover={{ y: -4 }}
                      className={`${surfaceCard} rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.06)] dark:shadow-[0px_2px_12px_rgba(0,0,0,0.25)] overflow-hidden hover:shadow-[0px_8px_24px_rgba(0,0,0,0.1)] transition-all group flex flex-col`}
                    >
                      <div className="relative overflow-hidden" style={{ aspectRatio: '4/5' }}>
                        {canShowPhoto ? (
                          match.photo ? (
                            <ImageWithFallback
                              src={match.photo}
                              alt={match.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                              onClick={() => openProfile(match.id, match.name, displayedMatches)}
                            />
                          ) : (
                            <button type="button" className="w-full h-full cursor-pointer" onClick={() => openProfile(match.id, match.name, displayedMatches)}>
                              <NoPhotoPlaceholder className="w-full h-full" />
                            </button>
                          )
                        ) : (
                          <div className="w-full h-full bg-[#FEF3C7] dark:bg-[#3d3420] flex flex-col items-center justify-center cursor-pointer" onClick={() => openProfile(match.id, match.name, displayedMatches)}>
                            <Lock className="w-5 h-5 text-[#92400E] dark:text-[#E8D5A3] mb-1" />
                            <p className="text-xs font-medium text-[#92400E] dark:text-[#E8D5A3] text-center px-2">Photos locked</p>
                          </div>
                        )}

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
                          disabled={likePending || match.skipped}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (!match.skipped) toggleLike(match);
                          }}
                          title={match.liked ? 'Unlike' : 'Like'}
                          aria-label={match.liked ? 'Unlike' : 'Like'}
                          className={`absolute top-2.5 right-2.5 z-[1] w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                            match.liked
                              ? 'bg-[#E84393] text-white'
                              : 'bg-white/95 dark:bg-[#1c1f2e]/95 text-[#E84393] hover:bg-[#E84393] hover:text-white'
                          } ${likePending || match.skipped ? 'opacity-60 cursor-not-allowed' : ''}`}
                        >
                          <Heart className={`w-4 h-4 ${match.liked ? 'fill-white' : ''}`} />
                        </button>

                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent pointer-events-none" />
                        <div
                          className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 text-white cursor-pointer"
                          onClick={() => openProfile(match.id, match.name, displayedMatches)}
                        >
                          <div className="flex items-end justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-base leading-tight flex items-center gap-1.5 min-w-0">
                                <span className="truncate">
                                  {match.name}{match.age ? `, ${match.age}` : ''}
                                </span>
                                {match.verified ? (
                                  <BadgeCheck
                                    className="w-4 h-4 flex-shrink-0 text-white fill-[#22C55E]"
                                    aria-label="Verified"
                                    title="Verified"
                                  />
                                ) : null}
                              </p>
                              {match.managedByCommunity ? (
                                <p className="text-[11px] text-white/80 mt-0.5 truncate">
                                  Managed by {match.managedByCommunity}
                                </p>
                              ) : null}
                              <div className="flex items-center gap-1 mt-1">
                                <MapPin className="w-3.5 h-3.5 text-white/80 flex-shrink-0" />
                                <span className="text-sm text-white/85 truncate">{match.location}</span>
                              </div>
                            </div>
                            {activityLabel ? (
                              <span
                                className={`flex-shrink-0 inline-flex items-center text-[11px] sm:text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap self-end ${
                                  profileOnline === true
                                    ? 'bg-[#22C55E] text-white'
                                    : 'bg-black/40 text-white/90 backdrop-blur-sm'
                                }`}
                              >
                                {activityLabel}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="p-3 sm:p-4 flex flex-col flex-1">
                        <div className="space-y-2 mb-3">
                          {match.occupation ? (
                            <div className="flex items-center gap-2">
                              <Briefcase className={`w-4 h-4 ${textBody} flex-shrink-0`} />
                              <span className={`text-sm ${textHeading} truncate`}>{match.occupation}</span>
                            </div>
                          ) : null}
                          {educationLine ? (
                            <div className="flex items-center gap-2">
                              <GraduationCap className={`w-4 h-4 ${textBody} flex-shrink-0`} />
                              <span className={`text-sm ${textBody} truncate`}>{educationLine}</span>
                            </div>
                          ) : null}
                        </div>

                        <div className="mt-auto flex items-center gap-2">
                          {!match.skipped ? (
                            <>
                              {interestArm?.id === match.id ? (
                                <div className="flex-1 flex min-h-[44px] rounded-xl overflow-hidden border border-[#6B1428]/35 dark:border-[#E8D5A350] shadow-[0_0_0_1px_rgba(107,20,40,0.08)]">
                                  <button
                                    type="button"
                                    disabled={interestPending}
                                    onClick={clearInterestArm}
                                    className={`w-11 flex-shrink-0 flex items-center justify-center ${innerWell} ${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] border-r ${shellBorder} transition-colors ${
                                      interestPending ? 'opacity-60 cursor-not-allowed' : ''
                                    }`}
                                    aria-label="Cancel"
                                    title="Cancel"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={interestPending}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      confirmArmedInterest(match);
                                    }}
                                    className={`relative flex-1 min-h-[44px] px-2 text-sm font-semibold text-white hover:opacity-95 transition-opacity overflow-hidden ${
                                      interestPending ? 'opacity-60 cursor-not-allowed' : ''
                                    }`}
                                    style={{ background: PRIMARY_BTN_GRADIENT }}
                                  >
                                    <span className="relative z-10">
                                      {interestPending
                                        ? (interestArm.nextActive ? 'Sending...' : 'Removing...')
                                        : interestArm.nextActive
                                          ? 'Sending...'
                                          : 'Removing...'}
                                    </span>
                                    {!interestPending && (
                                      <motion.span
                                        key={`arm-bar-${match.id}-${interestArm.nextActive}`}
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
                                  disabled={interestPending}
                                  onClick={() => {
                                    if (interestPending) return;
                                    armInterestConfirm(match);
                                  }}
                                  className={`flex-1 min-h-[44px] py-2.5 rounded-xl text-sm font-semibold transition-all ${
                                    match.interestSent
                                      ? `${innerWell} ${textBrand} border ${shellBorder}`
                                      : 'text-white hover:opacity-90'
                                  } ${interestPending ? 'opacity-60 cursor-not-allowed' : ''}`}
                                  style={match.interestSent ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                                >
                                  {interestPending ? 'Updating...' : match.interestSent ? 'Interest Sent' : 'Send Interest'}
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={shortlistPending}
                                onClick={() => toggleShortlist(match)}
                                title={match.shortlisted ? 'Remove shortlist' : 'Shortlist'}
                                aria-label={match.shortlisted ? 'Remove shortlist' : 'Shortlist'}
                                className={`w-11 h-11 min-h-[44px] rounded-xl flex-shrink-0 flex items-center justify-center border transition-colors ${
                                  match.shortlisted
                                    ? 'bg-[#FEF3C7] dark:bg-[#3d3420] border-[#F59E0B]/50 text-[#F59E0B]'
                                    : `${innerWell} ${shellBorder} ${textBody} hover:text-[#F59E0B] hover:border-[#F59E0B]/40`
                                } ${shortlistPending ? 'opacity-60 cursor-not-allowed' : ''}`}
                              >
                                <Star className={`w-4 h-4 ${match.shortlisted ? 'fill-[#F59E0B]' : ''}`} />
                              </button>

                              <div className="relative flex-shrink-0" ref={menuOpen ? cardMenuRef : undefined}>
                                <button
                                  type="button"
                                  onClick={() => setOpenCardMenuId(menuOpen ? null : match.id)}
                                  className={`w-11 h-11 min-h-[44px] rounded-xl ${innerWell} ${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] flex items-center justify-center transition-colors border ${shellBorder}`}
                                  aria-label="More actions"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                                <AnimatePresence>
                                  {menuOpen && (
                                    <motion.div
                                      initial={{ opacity: 0, y: -4 }}
                                      animate={{ opacity: 1, y: 0 }}
                                      exit={{ opacity: 0, y: -4 }}
                                      className={`absolute right-0 bottom-full mb-1.5 w-44 ${surfaceCard} rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-20`}
                                    >
                                      <button
                                        type="button"
                                        disabled={skipPending}
                                        onClick={() => requestHideProfile(match)}
                                        className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm ${textHeading} ${hoverRow} transition-colors`}
                                      >
                                        <Lock className={`w-4 h-4 ${textBody}`} />
                                        Hide profile
                                      </button>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={skipPending}
                              onClick={() => requestHideProfile(match)}
                              className={`flex-1 min-h-[44px] py-2.5 rounded-xl text-sm font-semibold ${innerWell} ${textHeading} border ${shellBorder} hover:opacity-90 transition-opacity`}
                            >
                              Unhide
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {displayedMatches.length > 0 && (
                <div className="mt-6 flex flex-col items-center gap-3">
                  <p className={`text-sm ${textBody}`}>
                    Showing {showingCount} of {displayedMatches.length} results
                  </p>
                  {canLoadMore && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                      className="min-h-[44px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                      style={{ background: PRIMARY_BTN_GRADIENT }}
                    >
                      Load more
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {!deckActive ? <AppNavbar /> : null}

      <AnimatePresence>
        {showFilterPanel && (
          <FilterModal
            filters={filterDraft}
            onToggleChip={toggleFilterChip}
            onSingleSelect={setSingleFilter}
            onRangeChange={setRangeFilter}
            onClear={clearFilters}
            onClose={() => setShowFilterPanel(false)}
            onShowMatches={showMatchesFromFilters}
            onPublishAsPreferences={async (filters) => {
              if (!profileId) {
                toast.error('Complete your profile first');
                return;
              }
              const prefs = discoveryFiltersToPartnerPreferences(filters);
              if (!prefs) {
                toast.error('Add age, location, or other criteria first');
                return;
              }
              try {
                await updateStep2(profileId, { partnerPreferences: prefs });
                toast.success('Saved as your public partner preferences');
              } catch (err) {
                toast.error(err?.response?.data?.message || 'Could not save partner preferences');
              }
            }}
            rememberDefault={rememberDefault}
            totalCount={displayedMatches.length}
            options={filterOptions}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMyFilters && (
          <MyFiltersPanel
            filters={sanitizeFilters(savedFilters)}
            options={filterOptions}
            onClose={() => setShowMyFilters(false)}
            onChangeFilters={() => {
              setShowMyFilters(false);
              setFilterDraft({ ...DEFAULT_FILTER_DRAFT, ...sanitizeFilters(savedFilters) });
              setShowFilterPanel(true);
            }}
            onShowMatches={showMatchesFromMyFilters}
            onShowAll={showAllProfiles}
            onForget={forgetMyFilters}
          />
        )}
      </AnimatePresence>

      {/* Logout modal */}
      <AnimatePresence>
        {hideConfirmTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className={`${textHeading} font-semibold text-base`}>Hide this profile?</h3>
                <button
                  onClick={() => setHideConfirmTarget(null)}
                  className={`${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className={`mb-5 space-y-2 text-sm ${textBody} list-disc pl-5`}>
                <li>You will not be able to chat with this profile.</li>
                <li>You will need to send interest again if you unhide later.</li>
                <li>Liked and shortlisted status will be removed.</li>
              </ul>
              <div className="flex gap-3">
                <button
                  onClick={() => setHideConfirmTarget(null)}
                  className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody} ${hoverRow} transition-colors`}
                >
                  Cancel
                </button>
                <button
                  onClick={confirmHideProfile}
                  disabled={Boolean(pendingInteractions[`${hideConfirmTarget.id}:SKIP`] || loading)}
                  className="flex-1 min-h-[44px] py-2.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  Hide Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLogout && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className={`${surfaceCard} rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-sm mx-4`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 bg-[#FEF2F2] dark:bg-[#3a1f1f] rounded-xl flex items-center justify-center">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                </div>
                <button onClick={() => setShowLogout(false)} className={`${textBody} hover:text-[#4A0D1C] dark:hover:text-[#e8e9f3] transition-colors`}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className={`${textHeading} font-semibold text-base mb-1`}>Log out of Wani Connect?</h3>
              <p className={`text-sm ${textBody} mb-5 leading-relaxed`}>
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className={`flex-1 min-h-[44px] py-2.5 border ${shellBorder} rounded-xl text-sm font-medium ${textBody} ${hoverRow} transition-colors`}>
                  Stay
                </button>
                <button onClick={() => { logout(); navigate('/login'); }} className="flex-1 min-h-[44px] py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
                  Log Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <MatchCelebration
        open={Boolean(matchedProfile)}
        otherName={matchedProfile?.name}
        otherPhoto={canShowProfilePhotos({
          photoVisibility: matchedProfile?.photoVisibility,
          liked: matchedProfile?.liked,
          shortlisted: matchedProfile?.shortlisted,
          interestSent: true,
        }) ? matchedProfile?.photo : null}
        myInitials={displayInitials}
        onMessage={() => {
          const target = matchedProfile;
          setMatchedProfile(null);
          if (target?.id) navigate(`/chat/${target.id}`);
        }}
        onClose={() => setMatchedProfile(null)}
      />
    </div>
  );
}
