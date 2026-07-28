import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, SlidersHorizontal, X, LogOut,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { setProfileInteraction } from '../../services/interactionsService';
import { searchProfiles } from '../../services/searchService';
import { createFilterPreset } from '../../services/searchFilterPresetsService';
import { getCountryNames } from '../utils/locationData';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { useIsCompact } from '../components/ui/use-mobile';
import { MatchCelebration } from './MatchCelebration';
import { DiscoverGlanceCard } from './DiscoverGlanceCard';
import { rankDiscoverFeed } from './discoverFeed';
import { handleMatchingFieldsRequiredError } from '../utils/matchingAccess';
import toast from 'react-hot-toast';
import {
  KuldeviOptions,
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
  SEARCH_AGE_OPTIONS,
  SEARCH_HEIGHT_OPTIONS,
  SEARCH_CITY_OPTIONS,
  SEARCH_INCOME_RANGE_OPTIONS,
  WORK_TYPE_OPTIONS,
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
const employmentStatusOptions = EMPLOYMENT_STATUS_OPTIONS;
const workTypeOptions         = WORK_TYPE_OPTIONS;
const incomeRanges            = SEARCH_INCOME_RANGE_OPTIONS;
const dietOptions             = DIET_OPTIONS;
const exerciseOptions         = EXERCISE_OPTIONS;
const smokingOptions          = SMOKING_OPTIONS;
const drinkingOptions         = DRINKING_OPTIONS;
const hobbiesOptions          = PRESET_HOBBIES;
const familyTypeOptions       = FAMILY_TYPE_OPTIONS;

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

const FEED_TABS = ['Discover', 'For You'];

function normalizeFeedTab(raw) {
  if (raw === 'For You' || raw === 'for_you' || raw === 'ForYou') return 'For You';
  if (
    raw === 'Discover'
    || raw === 'All Matches'
    || raw === 'Liked'
    || raw === 'Interested'
    || raw === 'Shortlisted'
    || raw === 'Hidden'
  ) return 'Discover';
  return null;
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
    ['locations', 'Lives / works'],
    ['invitationCities', 'Invitation'],
    ['workType', 'Work from'],
    ['countries', 'Country'],
    ['marital', 'Marital'],
    ['gotra', 'Gotra'],
    ['kuldevi', 'Kuldevi'],
    ['complexion', 'Complexion'],
    ['bloodGroup', 'Blood'],
    ['education', 'Education'],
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
  const { user, logout } = useAuthContext();
  const { getOnlineStatus } = usePresence();

  const [activeTab,           setActiveTab]           = useState('Discover');
  const [showFilterPanel,     setShowFilterPanel]     = useState(false);
  const [showMyFilters,       setShowMyFilters]       = useState(false);
  const [savedFilters,        setSavedFilters]        = useState(EMPTY_FILTERS);
  const [lastAppliedReady,    setLastAppliedReady]    = useState(false);
  const [showLogout,          setShowLogout]          = useState(false);
  const [serverMatches,       setServerMatches]       = useState([]);
  const [serverTotal,         setServerTotal]         = useState(0);
  const [loading,             setLoading]             = useState(false);
  const [loadError,           setLoadError]           = useState('');
  const [actionError,         setActionError]         = useState('');
  const [pendingInteractions, setPendingInteractions] = useState({});
  const [retryTick,           setRetryTick]           = useState(0);
  const [hideConfirmTarget,   setHideConfirmTarget]   = useState(null);
  const [visibleCount,        setVisibleCount]        = useState(LOAD_MORE_STEP);
  const [interestArm,         setInterestArm]         = useState(null); // { id, nextActive }
  const [matchedProfile,      setMatchedProfile]      = useState(null);
  const [activeGlanceIndex,   setActiveGlanceIndex]   = useState(0);
  const [snapPaneHeight,      setSnapPaneHeight]      = useState(0);
  const isCompact = useIsCompact();
  const feedRef = useRef(null);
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
    // Incoming request: accept directly (same as ProfileView), don't "send".
    if (match.interestReceived && !match.interestSent && !match.denied) {
      acceptIncomingInterest(match);
      return;
    }
    const nextActive = !Boolean(match.interestSent);
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    setInterestArm({ id: match.id, nextActive });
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
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const [filterDraft, setFilterDraft] = useState(DEFAULT_FILTER_DRAFT);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);

  const filterOptions = useMemo(() => ({
    ageOptions,
    heightOptions,
    indianCities,
    // City catalog loaded lazily inside FilterModal when a city picker opens.
    indiaCityNames: [],
    allCountries,
    maritalOptions,
    gotraOptions,
    kuldeviOptions,
    complexionOptions,
    bloodGroupOptions,
    educationLevels,
    employmentStatusOptions,
    workTypeOptions,
    incomeRanges,
    dietOptions,
    smokingOptions,
    drinkingOptions,
    exerciseOptions,
    hobbiesOptions,
    familyTypeOptions,
  }), []);

  /* filters ready */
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
    if (!lastAppliedReady) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setLoadError('');

        const params = {
          sort: 'compatibility_desc',
          ageMin: appliedFilters.ageMin ? Number(appliedFilters.ageMin) : undefined,
          ageMax: appliedFilters.ageMax ? Number(appliedFilters.ageMax) : undefined,
          heightMin: appliedFilters.heightMin ? Number(appliedFilters.heightMin) : undefined,
          heightMax: appliedFilters.heightMax ? Number(appliedFilters.heightMax) : undefined,
          locations: appliedFilters.locations,
          invitationCities: appliedFilters.invitationCities,
          workType: appliedFilters.workType,
          countries: appliedFilters.countries,
          marital: appliedFilters.marital,
          gotra: appliedFilters.gotra,
          kuldevi: appliedFilters.kuldevi,
          complexion: appliedFilters.complexion,
          bloodGroup: appliedFilters.bloodGroup,
          education: appliedFilters.education,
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
          occupation: m.occupation || m.employmentStatus || '',
          companyName: m.companyName || '',
          liked: Boolean(m.liked),
          shortlisted: Boolean(m.shortlisted),
          skipped: Boolean(m.skipped),
          interestSent: Boolean(m.interestSent),
          interestReceived: Boolean(m.interestReceived),
          denied: Boolean(m.denied),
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
        setLoadError(
          err?.response?.status === 429
            ? 'Too many searches — wait a few seconds and try again.'
            : (err?.response?.data?.message || 'Failed to load search results.'),
        );
        setServerMatches([]);
        setServerTotal(0);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [appliedFilters, retryTick, lastAppliedReady, navigate]);

  useEffect(() => {
    const fromState = normalizeFeedTab(location.state?.activeTab);
    if (fromState) {
      setActiveTab(fromState);
      return;
    }
    const fromSession = normalizeFeedTab(sessionStorage.getItem('wani_search_tab'));
    if (fromSession) {
      setActiveTab(fromSession);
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
        interestReceived: Boolean(result?.interestReceived),
        denied: Boolean(result?.denied),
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

  const commitInterestChange = async (profileId, nextActive, matchForCelebration = null) => {
    if (!profileId || interestCommitInFlightRef.current.has(profileId)) return;
    interestCommitInFlightRef.current.add(profileId);

    const pendingKey = `${profileId}:INTEREST`;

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
        interestReceived: Boolean(result?.interestReceived),
        denied: Boolean(result?.denied),
      });
      if (nextActive && result?.interestSent && result?.interestReceived && matchForCelebration) {
        setMatchedProfile(matchForCelebration);
      }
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

  const acceptIncomingInterest = async (match) => {
    if (!match?.id || interestCommitInFlightRef.current.has(match.id)) return;
    clearInterestArm();
    interestCommitInFlightRef.current.add(match.id);
    const pendingKey = `${match.id}:INTEREST`;
    setActionError('');
    setPendingInteractions((prev) => ({ ...prev, [pendingKey]: true }));
    try {
      await setProfileInteraction(match.id, 'SKIP', false);
      await setProfileInteraction(match.id, 'DENY', false);
      const result = await setProfileInteraction(match.id, 'INTEREST', true);
      setMatchInteractionState(match.id, {
        liked: Boolean(result?.liked),
        shortlisted: Boolean(result?.shortlisted),
        skipped: Boolean(result?.skipped),
        interestSent: Boolean(result?.interestSent),
        interestReceived: Boolean(result?.interestReceived),
        denied: Boolean(result?.denied),
      });
      if (result?.interestSent && result?.interestReceived) {
        setMatchedProfile(match);
      }
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Failed to accept interest.');
    } finally {
      interestCommitInFlightRef.current.delete(match.id);
      setPendingInteractions((prev) => {
        const next = { ...prev };
        delete next[pendingKey];
        return next;
      });
    }
  };

  const denyIncomingInterest = async (match) => {
    if (!match?.id || interestCommitInFlightRef.current.has(match.id)) return;
    clearInterestArm();
    interestCommitInFlightRef.current.add(match.id);
    const pendingKey = `${match.id}:INTEREST`;
    setActionError('');
    setPendingInteractions((prev) => ({ ...prev, [pendingKey]: true }));
    try {
      await setProfileInteraction(match.id, 'INTEREST', false);
      await setProfileInteraction(match.id, 'SKIP', false);
      const result = await setProfileInteraction(match.id, 'DENY', true);
      setMatchInteractionState(match.id, {
        liked: Boolean(result?.liked),
        shortlisted: Boolean(result?.shortlisted),
        skipped: Boolean(result?.skipped),
        interestSent: Boolean(result?.interestSent),
        interestReceived: Boolean(result?.interestReceived),
        denied: Boolean(result?.denied),
      });
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Failed to deny interest.');
    } finally {
      interestCommitInFlightRef.current.delete(match.id);
      setPendingInteractions((prev) => {
        const next = { ...prev };
        delete next[pendingKey];
        return next;
      });
    }
  };

  const confirmArmedInterest = (match) => {
    if (!match?.id) return;
    const nextActive = interestArm?.id === match.id
      ? interestArm.nextActive
      : !Boolean(match.interestSent);
    commitInterestChange(match.id, nextActive, match);
  };

  const toggleShortlist = (match) => {
    clearInterestArm();
    toggleInteraction(match.id, 'SHORTLIST', !match.shortlisted);
  };

  const toggleSkip = (match) => toggleInteraction(match.id, 'SKIP', !match.skipped);

  const requestHideProfile = (match) => {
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
        interestReceived: false,
        denied: false,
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
    appliedFilters.ageMin || appliedFilters.ageMax ? 1 : 0,
    appliedFilters.heightMin || appliedFilters.heightMax ? 1 : 0,
    appliedFilters.locations.length, appliedFilters.invitationCities.length, appliedFilters.workType.length, appliedFilters.countries.length,
    appliedFilters.marital.length, appliedFilters.gotra.length,
    appliedFilters.kuldevi.length,
    appliedFilters.complexion.length, appliedFilters.bloodGroup.length, appliedFilters.education.length,
    appliedFilters.empStatus.length, appliedFilters.income ? 1 : 0,
    appliedFilters.diet.length, appliedFilters.smoking ? 1 : 0, appliedFilters.drinking ? 1 : 0,
    appliedFilters.exercise ? 1 : 0, appliedFilters.hobbies.length, appliedFilters.familyType.length,
  ].reduce((a, b) => a + b, 0);

  const displayedMatches = useMemo(() => {
    const eligible = serverMatches.filter((m) => !m.skipped);
    return rankDiscoverFeed(activeTab === 'For You' ? 'For You' : 'Discover', eligible, getOnlineStatus);
  }, [activeTab, serverMatches, getOnlineStatus]);

  useEffect(() => {
    // Small community pools: show everyone at once so browse never feels "empty after a few cards".
    const total = displayedMatches.length;
    setVisibleCount(total > 0 && total <= 36 ? total : LOAD_MORE_STEP);
    clearInterestArm();
    setActiveGlanceIndex(0);
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [activeTab, appliedFilters, displayedMatches.length]);

  const visibleMatches = useMemo(
    () => displayedMatches.slice(0, visibleCount),
    [displayedMatches, visibleCount],
  );

  const canLoadMore = visibleCount < displayedMatches.length;

  useEffect(() => {
    const el = feedRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const apply = () => setSnapPaneHeight(el.clientHeight);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loading, isCompact, activeFilterCount]);

  const onFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const cardH = snapPaneHeight || el.clientHeight || 1;
    const idx = Math.round(el.scrollTop / cardH);
    setActiveGlanceIndex(Math.max(0, Math.min(idx, Math.max(0, visibleMatches.length - 1))));
  };

  return (
    <div className="flex min-h-[100dvh] h-[100dvh] bg-[#F7F3EE] dark:bg-[#141726] overflow-hidden">
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>

      <div
        className="relative flex-1 flex flex-col min-w-0 overflow-hidden"
        style={
          isCompact
            ? { paddingBottom: `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom, 0px))` }
            : undefined
        }
      >
        {/* In-flow chrome so name/identity are never covered */}
        <header className="shrink-0 z-30 bg-[#F7F3EE] dark:bg-[#141726] border-b border-[#E8DDD4]/80 dark:border-[#2d3148] pt-[max(0.35rem,env(safe-area-inset-top))]">
          <div className="mx-auto max-w-[520px] px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {FEED_TABS.map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`min-h-[40px] px-4 rounded-full text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#1A1A1A] text-white dark:bg-[#F3F0EA] dark:text-[#141726]'
                        : 'bg-transparent text-[#1A1A1A] dark:text-[#e8e9f3] border border-[#E8DDD4] dark:border-[#3d4460]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={openFilters}
              className={`relative min-h-[44px] min-w-[44px] rounded-full inline-flex items-center justify-center transition-colors ${
                showFilterPanel || activeFilterCount > 0
                  ? 'bg-[#6B1428] text-white dark:bg-[#E8D5A3] dark:text-[#1A1A1A]'
                  : 'text-[#1A1A1A] dark:text-[#e8e9f3] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
              aria-label="Filters"
            >
              <SlidersHorizontal className="w-5 h-5" />
              {activeFilterCount > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C4A052] text-[10px] font-bold text-[#1A1A1A] inline-flex items-center justify-center">
                  {activeFilterCount}
                </span>
              ) : null}
            </button>
          </div>
          {activeFilterCount > 0 ? (
            <div className="mx-auto max-w-[520px] px-4 pb-2 flex items-center gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
              <button
                type="button"
                onClick={clearAllAppliedFilters}
                className="flex-shrink-0 text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
              >
                Clear filters
              </button>
              <span className="flex-shrink-0 text-xs text-[#7A5C20] dark:text-[#8b8fa8]">
                {activeFilterCount} active · {activeTab === 'For You' ? 'ranked for you' : 'browse order'}
              </span>
            </div>
          ) : null}
        </header>

        <main
          ref={feedRef}
          onScroll={onFeedScroll}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden snap-y snap-mandatory overscroll-y-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {loading ? (
            <div className={`mx-auto w-full h-full flex flex-col items-center justify-center text-center px-6 ${isCompact ? '' : 'max-w-[520px]'}`}>
              <div className="w-11 h-11 border-4 border-[#6B1428] dark:border-[#E8D5A3] border-t-transparent rounded-full animate-spin mb-4" />
              <p className={`${textBody} text-sm`}>
                {activeTab === 'For You' ? 'Finding people for you…' : 'Loading your community…'}
              </p>
            </div>
          ) : loadError ? (
            <div className={`mx-auto w-full h-full flex flex-col items-center justify-center text-center px-6 ${isCompact ? '' : 'max-w-[520px]'}`}>
              <p className="text-[#EF4444] font-medium mb-2">{loadError}</p>
              <button type="button" onClick={() => setRetryTick((x) => x + 1)} className={`${textBrand} text-sm underline`}>
                Retry
              </button>
            </div>
          ) : displayedMatches.length === 0 ? (
            <div className={`mx-auto w-full h-full flex flex-col items-center justify-center text-center px-8 ${isCompact ? '' : 'max-w-[520px]'}`}>
              <div className="w-16 h-16 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center mb-4">
                <Users className={`w-7 h-7 ${textBrand}`} />
              </div>
              <p className={`${textHeading} font-semibold text-lg mb-2`}>
                {activeTab === 'For You' ? 'No recommendations yet' : 'No one to discover'}
              </p>
              <p className={`${textBody} text-sm max-w-sm mb-6 leading-relaxed`}>
                This is a community pool — widen filters so you don’t miss people nearby.
              </p>
              <button
                type="button"
                onClick={openFilters}
                className="min-h-[52px] px-7 rounded-full text-sm font-semibold text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                Adjust filters
              </button>
            </div>
          ) : (
            <>
              {actionError ? (
                <div className={`mx-auto w-full px-4 pt-3 ${isCompact ? '' : 'max-w-[520px]'}`}>
                  <div className="rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#3a1f1f] px-4 py-2.5 text-sm text-[#B91C1C] dark:text-[#fca5a5]">
                    {actionError}
                  </div>
                </div>
              ) : null}
              {visibleMatches.map((match, index) => {
                const interestPending = Boolean(pendingInteractions[`${match.id}:INTEREST`]);
                const shortlistPending = Boolean(pendingInteractions[`${match.id}:SHORTLIST`]);
                const skipPending = Boolean(pendingInteractions[`${match.id}:SKIP`]);
                const matchUserId = match?.candidateUserId || match?.createdByUserId || match?.userId || null;
                const profileOnline = matchUserId ? getOnlineStatus(matchUserId) : null;

                const shareProfile = async () => {
                  const path = buildProfilePath(match.name, match.id);
                  const url = `${window.location.origin}${path}`;
                  try {
                    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                      await navigator.share({ title: match.name, url });
                      return;
                    }
                  } catch {
                    /* user cancelled share sheet */
                    return;
                  }
                  try {
                    if (navigator.clipboard?.writeText) {
                      await navigator.clipboard.writeText(url);
                      toast.success('Profile link copied');
                      return;
                    }
                  } catch {
                    /* fall through */
                  }
                  openProfile(match.id, match.name, displayedMatches);
                };

                return (
                  <div
                    key={match.id}
                    className={`mx-auto w-full shrink-0 snap-start snap-always ${isCompact ? '' : 'max-w-[520px]'}`}
                    style={{ height: snapPaneHeight > 0 ? snapPaneHeight : '100%' }}
                  >
                    <DiscoverGlanceCard
                      match={match}
                      index={index}
                      total={visibleMatches.length}
                      online={profileOnline}
                      interestPending={interestPending}
                      shortlistPending={shortlistPending}
                      skipPending={skipPending}
                      interestArm={interestArm}
                      onOpen={() => openProfile(match.id, match.name, displayedMatches)}
                      onShare={shareProfile}
                      onArmInterest={() => {
                        if (interestPending) return;
                        armInterestConfirm(match);
                      }}
                      onConfirmInterest={() => confirmArmedInterest(match)}
                      onClearInterestArm={clearInterestArm}
                      onAcceptInterest={() => acceptIncomingInterest(match)}
                      onDenyInterest={() => denyIncomingInterest(match)}
                      onToggleShortlist={() => toggleShortlist(match)}
                      onHide={() => requestHideProfile(match)}
                    />
                  </div>
                );
              })}
              {canLoadMore ? (
                <div className={`mx-auto w-full snap-start flex items-center justify-center py-10 ${isCompact ? '' : 'max-w-[520px]'}`}>
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + LOAD_MORE_STEP)}
                    className="min-h-[48px] px-6 rounded-full text-sm font-semibold text-white"
                    style={{ background: PRIMARY_BTN_GRADIENT }}
                  >
                    Show more people
                  </button>
                </div>
              ) : null}
            </>
          )}
        </main>

        {visibleMatches.length > 1 && !loading ? (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 z-20 hidden sm:flex flex-col gap-1.5 pointer-events-none">
            {visibleMatches.slice(0, 12).map((_, i) => (
              <span
                key={i}
                className={`w-1 rounded-full transition-all ${
                  i === activeGlanceIndex
                    ? 'h-5 bg-[#6B1428] dark:bg-[#E8D5A3]'
                    : 'h-1.5 bg-[#C4B5A5] dark:bg-white/25'
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      <AppNavbar />



      {showFilterPanel ? (
          <FilterModal
            filters={filterDraft}
            onToggleChip={toggleFilterChip}
            onSingleSelect={setSingleFilter}
            onRangeChange={setRangeFilter}
            onClear={clearFilters}
            onClose={() => setShowFilterPanel(false)}
            onShowMatches={showMatchesFromFilters}
            rememberDefault={rememberDefault}
            totalCount={displayedMatches.length}
            options={filterOptions}
          />
      ) : null}

      {showMyFilters ? (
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
      ) : null}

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
                <li>Interest and shortlisted status will be removed.</li>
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
