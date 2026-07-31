import { useState, useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, SlidersHorizontal, X, LogOut, Sparkles,
} from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, HEADER_ACTIONS_CLASS, PAGE_HEADER_SHELL_CLASS, PAGE_HEADER_ROW_CLASS } from '../common/navbar';
import { NotificationsPopup } from '../components/NotificationsPopup';
import { PROFILE_PWA_TAB_NAV_HEIGHT } from '../profile/profilePwaChrome';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { setProfileInteraction } from '../../services/interactionsService';
import { searchProfiles } from '../../services/searchService';
import { getMyProfile } from '../../services/profileService';
import { createFilterPreset } from '../../services/searchFilterPresetsService';
import { listLocationCountries } from '../../services/locationsService';
import { buildProfilePath } from '../profile/profileNavPath';
import { buildProfileNavState } from '../profile/profileMatchQueue';
import { canShowProfilePhotos } from '../profile/profileViewModel';
import { useIsCompact } from '../components/ui/use-mobile';
import { MatchCelebration } from './MatchCelebration';
import { DiscoverGlanceCard } from './DiscoverGlanceCard';
import { DiscoverFeedSkeleton } from './DiscoverSkeleton';
import { rankDiscoverFeed, hasPartnerFitCriteria } from './discoverFeed';
import { handleMatchingFieldsRequiredError, isMatchingEssentialsLocked } from '../utils/matchingAccess';
import { AadhaarBrowseLockCard } from '../components/AadhaarBrowseLockCard';
import { MatchingEssentialsLockCard } from '../components/MatchingEssentialsLockCard';
import {
  getBrowseAccess,
  getAadhaarBrowseLimitPayload,
  getMatchingEssentialsAccess,
  isAadhaarBrowseLimitError,
  recordBrowseView,
} from '../../services/verificationService';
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
/** Collapsed: show this many chips, then “+N more” (flex-wrap, content-sized). */
const COLLAPSED_CHIP_SLOTS = 2;
/** Soft nudge when results are this low (and filters are on). */
const LOW_MATCH_NUDGE_MAX = 3;
const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#7A5C20] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const textMuted = 'text-muted-foreground';
const headerSurface = 'bg-background';
const innerWell = 'bg-[#FDF8F3] dark:bg-muted';
const hoverRow = 'hover:bg-[#FDF8F3] dark:hover:bg-muted';
const brandChipActive = 'bg-[#6B1428] dark:bg-[#8B2540] text-white border-[#6B1428] dark:border-[#8B2540]';
const brandChipIdle = `${innerWell} ${textBody} border-[#E8DDD4] dark:border-border hover:border-[#6B1428] dark:hover:border-[#E8D5A3] hover:text-[#6B1428] dark:hover:text-[#E8D5A3]`;

/** Compact removable chips — one per filter field (multi-select collapsed). */
function summarizeMultiSelect(values) {
  if (!values.length) return '';
  if (values.length === 1) return String(values[0]);
  if (values.length === 2) return `${values[0]}, ${values[1]}`;
  return `${values[0]} +${values.length - 1}`;
}

function buildActiveFilterChips(appliedFilters) {
  const chips = [];

  if (appliedFilters.ageMin || appliedFilters.ageMax) {
    const label = `Age ${appliedFilters.ageMin || 'Any'}–${appliedFilters.ageMax || 'Any'}`;
    chips.push({
      id: 'age',
      title: 'Age',
      label,
      values: [label],
      clear: { type: 'fields', fields: { ageMin: '', ageMax: '' } },
    });
  }
  if (appliedFilters.heightMin || appliedFilters.heightMax) {
    const minOpt = heightOptions.find((h) => h.value === appliedFilters.heightMin);
    const maxOpt = heightOptions.find((h) => h.value === appliedFilters.heightMax);
    const label = `Height ${minOpt?.label || 'Any'}–${maxOpt?.label || 'Any'}`;
    chips.push({
      id: 'height',
      title: 'Height',
      label,
      values: [label],
      clear: { type: 'fields', fields: { heightMin: '', heightMax: '' } },
    });
  }

  const arrayFields = [
    ['locations', 'City'],
    ['invitationCities', 'Invitation'],
    ['workType', 'Work'],
    ['countries', 'Country'],
    ['marital', 'Marital'],
    ['gotra', 'Gotra'],
    ['kuldevi', 'Kuldevi'],
    ['complexion', 'Look'],
    ['bloodGroup', 'Blood'],
    ['education', 'Education'],
    ['empStatus', 'Job'],
    ['diet', 'Diet'],
    ['hobbies', 'Hobby'],
    ['familyType', 'Family'],
  ];

  for (const [key, prefix] of arrayFields) {
    const values = appliedFilters[key] || [];
    if (!values.length) continue;
    chips.push({
      id: key,
      title: prefix,
      label: `${prefix}: ${summarizeMultiSelect(values)}`,
      values: values.map(String),
      clear: { type: 'arrayField', key },
    });
  }

  const singles = [
    ['income', 'Income'],
    ['smoking', 'Smoking'],
    ['drinking', 'Drinking'],
    ['exercise', 'Exercise'],
  ];
  for (const [key, prefix] of singles) {
    if (appliedFilters[key]) {
      chips.push({
        id: key,
        title: prefix,
        label: `${prefix}: ${appliedFilters[key]}`,
        values: [String(appliedFilters[key])],
        clear: { type: 'fields', fields: { [key]: '' } },
      });
    }
  }

  return chips;
}

/* --- Main screen ----------------------------------------------------------- */
export function SearchScreen() {
  const navigate    = useNavigate();
  const { user, logout } = useAuthContext();
  const { getOnlineStatus } = usePresence();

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
  const [filterPreview,       setFilterPreview]       = useState(null); // { id, title, values, clear }
  const [filtersExpanded,     setFiltersExpanded]     = useState(false);
  const [visibleCount,        setVisibleCount]        = useState(LOAD_MORE_STEP);
  const [interestArm,         setInterestArm]         = useState(null); // { id, nextActive, action, armKey }
  const [matchedProfile,      setMatchedProfile]      = useState(null);
  const [activeGlanceIndex,   setActiveGlanceIndex]   = useState(0);
  const [snapPaneHeight,      setSnapPaneHeight]      = useState(0);
  const [feedMode,            setFeedMode]            = useState('Discover'); // 'Discover' | 'For You'
  const [myPartnerPrefs,      setMyPartnerPrefs]      = useState(null);
  const [browseAccess,        setBrowseAccess]        = useState(null);
  const [browseLockActive,    setBrowseLockActive]    = useState(false);
  const [browseRecordedIds,   setBrowseRecordedIds]   = useState([]);
  const [matchingAccess,     setMatchingAccess]      = useState(null);
  const [matchingAccessReady, setMatchingAccessReady] = useState(false);
  const isCompact = useIsCompact();
  const feedRef = useRef(null);
  const interestArmTimerRef = useRef(null);
  const commitInterestRef = useRef(null);
  const acceptInterestRef = useRef(null);
  const denyInterestRef = useRef(null);
  const interestCommitInFlightRef = useRef(new Set());
  const browseRecordedRef = useRef(new Set());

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
    if (match.interestReceived && !match.interestSent) {
      armAcceptInterest(match);
      return;
    }
    const nextActive = !Boolean(match.interestSent);
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    const armKey = Date.now();
    setInterestArm({
      id: match.id,
      nextActive,
      action: nextActive ? 'send' : 'revoke',
      armKey,
    });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      commitInterestRef.current?.(match.id, nextActive, match);
    }, INTEREST_ARM_MS);
  };

  const armAcceptInterest = (match) => {
    if (!match?.id) return;
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    const armKey = Date.now();
    setInterestArm({ id: match.id, nextActive: true, action: 'accept', armKey });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      acceptInterestRef.current?.(match);
    }, INTEREST_ARM_MS);
  };

  const armDenyInterest = (match) => {
    if (!match?.id) return;
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
    const armKey = Date.now();
    setInterestArm({ id: match.id, nextActive: false, action: 'deny', armKey });
    interestArmTimerRef.current = setTimeout(() => {
      interestArmTimerRef.current = null;
      denyInterestRef.current?.(match);
    }, INTEREST_ARM_MS);
  };

  useEffect(() => () => {
    if (interestArmTimerRef.current) clearTimeout(interestArmTimerRef.current);
  }, []);

  const openProfile = (profileId, profileName, queueList = null) => {
    if (!profileId) return;
    if (browseLockActive && browseAccess?.enabled && !browseAccess?.unlocked) {
      navigate('/profile/verification');
      return;
    }
    navigate(buildProfilePath(profileName, profileId), {
      state: buildProfileNavState({
        profileId,
        matchQueue: queueList,
        matchQueueSource: 'search',
        returnTo: '/search',
      }),
    });
  };

  useEffect(() => {
    let cancelled = false;
    setMatchingAccessReady(false);
    getMatchingEssentialsAccess('search')
      .then((next) => {
        if (cancelled) return;
        setMatchingAccess(next);
      })
      .catch(() => {
        if (!cancelled) setMatchingAccess(null);
      })
      .finally(() => {
        if (!cancelled) setMatchingAccessReady(true);
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    let cancelled = false;
    getBrowseAccess()
      .then((next) => {
        if (cancelled) return;
        setBrowseAccess(next);
        if (next?.unlocked || !next?.enabled) {
          setBrowseLockActive(false);
          return;
        }
        if (Number(next?.remaining) === 0) {
          setBrowseLockActive(true);
        }
      })
      .catch(() => {
        if (!cancelled) setBrowseAccess(null);
      });
    return () => { cancelled = true; };
  }, [user?.id]);

  const displayName = user?.fullName || user?.name || 'User';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const [filterDraft, setFilterDraft] = useState(DEFAULT_FILTER_DRAFT);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [allCountries, setAllCountries] = useState([]);

  useEffect(() => {
    let cancelled = false;
    listLocationCountries()
      .then((rows) => {
        if (!cancelled) setAllCountries(rows.map((r) => r.name).filter(Boolean));
      })
      .catch(() => {
        if (!cancelled) setAllCountries([]);
      });
    return () => { cancelled = true; };
  }, []);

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
  }), [allCountries]);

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
    if (!user?.id) {
      setMyPartnerPrefs(null);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const profile = await getMyProfile();
        if (cancelled) return;
        setMyPartnerPrefs(profile || null);
      } catch {
        if (!cancelled) setMyPartnerPrefs(null);
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  useEffect(() => {
    if (!lastAppliedReady || !matchingAccessReady) return;
    if (isMatchingEssentialsLocked(matchingAccess)) {
      setLoading(false);
      setServerMatches([]);
      setServerTotal(0);
      setLoadError('');
      return undefined;
    }
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setLoadError('');

        const params = feedMode === 'For You'
          ? {
              mode: 'forYou',
              sort: 'compatibility_desc',
              page: 1,
              limit: 100,
            }
          : {
              mode: 'discover',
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
          photoCount: Number(m.photoCount) || (m.photo ? 1 : 0),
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
  }, [appliedFilters, retryTick, lastAppliedReady, navigate, feedMode, matchingAccessReady, matchingAccess]);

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
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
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
      clearInterestArm();
    }
  };
  acceptInterestRef.current = acceptIncomingInterest;

  const denyIncomingInterest = async (match) => {
    if (!match?.id || interestCommitInFlightRef.current.has(match.id)) return;
    if (interestArmTimerRef.current) {
      clearTimeout(interestArmTimerRef.current);
      interestArmTimerRef.current = null;
    }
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
      clearInterestArm();
    }
  };
  denyInterestRef.current = denyIncomingInterest;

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
    setAppliedFilters((prev) => {
      let next = prev;
      if (chip.clear.type === 'fields') {
        next = { ...prev, ...chip.clear.fields };
      } else if (chip.clear.type === 'arrayItem') {
        next = {
          ...prev,
          [chip.clear.key]: (prev[chip.clear.key] || []).filter((v) => v !== chip.clear.value),
        };
      } else if (chip.clear.type === 'arrayField') {
        next = {
          ...prev,
          [chip.clear.key]: [],
        };
      }
      const sanitized = sanitizeFilters(next);
      if (user?.id) saveLastAppliedFilters(user.id, sanitized);
      return sanitized;
    });
  };

  const removePreviewValue = (value) => {
    if (!filterPreview) return;
    if (filterPreview.clear.type === 'arrayField') {
      const key = filterPreview.clear.key;
      setAppliedFilters((prev) => {
        const nextValues = (prev[key] || []).filter((v) => String(v) !== String(value));
        const next = { ...prev, [key]: nextValues };
        const sanitized = sanitizeFilters(next);
        if (user?.id) saveLastAppliedFilters(user.id, sanitized);
        return sanitized;
      });
      setFilterPreview((prev) => {
        if (!prev) return null;
        const nextValues = (prev.values || []).filter((v) => String(v) !== String(value));
        if (!nextValues.length) return null;
        return {
          ...prev,
          values: nextValues,
          label: `${prev.title}: ${summarizeMultiSelect(nextValues)}`,
        };
      });
      return;
    }
    // Age / height / single fields — remove clears the whole filter.
    removeActiveChip(filterPreview);
    setFilterPreview(null);
  };

  const openFilterPreview = (chip) => {
    setFilterPreview({
      id: chip.id,
      title: chip.title || chip.label,
      values: Array.isArray(chip.values) ? chip.values : [chip.label],
      clear: chip.clear,
      label: chip.label,
    });
  };

  const clearAllAppliedFilters = () => {
    setAppliedFilters({ ...EMPTY_FILTERS });
    setFilterDraft({ ...EMPTY_FILTERS });
    setFilterPreview(null);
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
    setFeedMode('Discover');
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
    setFeedMode('Discover');
    setAppliedFilters(next);
    setFilterDraft({ ...DEFAULT_FILTER_DRAFT, ...next });
    if (user?.id) saveLastAppliedFilters(user.id, next);
    setShowMyFilters(false);
  };

  const showAllProfiles = () => {
    setFeedMode('Discover');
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

  const activeFilterChips = useMemo(
    () => buildActiveFilterChips(appliedFilters),
    [appliedFilters],
  );

  /** Badge / header count = filter fields (chips), not every multi-select value. */
  const activeFilterCount = activeFilterChips.length;

  useEffect(() => {
    if (activeFilterChips.length <= COLLAPSED_CHIP_SLOTS + 1) {
      setFiltersExpanded(false);
    }
  }, [activeFilterChips.length]);

  const chipsNeedCollapse = activeFilterChips.length > COLLAPSED_CHIP_SLOTS + 1;
  const visibleFilterChips = (!filtersExpanded && chipsNeedCollapse)
    ? activeFilterChips.slice(0, COLLAPSED_CHIP_SLOTS)
    : activeFilterChips;
  const hiddenFilterChipCount = chipsNeedCollapse
    ? Math.max(0, activeFilterChips.length - COLLAPSED_CHIP_SLOTS)
    : 0;

  const hasPartnerPrefs = hasPartnerFitCriteria(myPartnerPrefs);

  const displayedMatches = useMemo(() => {
    const eligible = serverMatches.filter((m) => !m.skipped);
    // Backend already ranks For You; Discover still uses browse ranking locally.
    const ranked = feedMode === 'For You'
      ? eligible
      : rankDiscoverFeed('Discover', eligible, getOnlineStatus);
    if (!browseAccess?.enabled || browseAccess?.unlocked || !browseLockActive) {
      return ranked;
    }
    // Soft lock: keep only profiles already counted toward the free quota.
    const allowed = new Set(browseRecordedIds);
    return ranked.filter((m) => allowed.has(m.id));
  }, [
    serverMatches,
    getOnlineStatus,
    feedMode,
    browseAccess?.enabled,
    browseAccess?.unlocked,
    browseLockActive,
    browseRecordedIds,
  ]);

  const showLowMatchNudge = (
    !loading
    && !loadError
    && activeFilterCount > 0
    && feedMode === 'Discover'
    && displayedMatches.length > 0
    && displayedMatches.length <= LOW_MATCH_NUDGE_MAX
  );
  useEffect(() => {
    // Small community pools: show everyone at once so browse never feels "empty after a few cards".
    const total = displayedMatches.length;
    setVisibleCount(total > 0 && total <= 36 ? total : LOAD_MORE_STEP);
    clearInterestArm();
    setActiveGlanceIndex(0);
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [appliedFilters, displayedMatches.length, feedMode]);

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

  useEffect(() => {
    if (!browseAccess?.enabled || browseAccess?.unlocked || browseLockActive) return undefined;
    const match = visibleMatches[activeGlanceIndex];
    if (!match?.id || browseRecordedRef.current.has(match.id)) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const next = await recordBrowseView(match.id);
        if (cancelled) return;
        browseRecordedRef.current.add(match.id);
        setBrowseRecordedIds((prev) => (prev.includes(match.id) ? prev : [...prev, match.id]));
        setBrowseAccess(next);
        if (next?.enabled && !next?.unlocked && Number(next?.remaining) === 0) {
          // Soft-lock the *next* profile after the free quota is used.
          setBrowseLockActive(true);
        }
      } catch (err) {
        if (cancelled) return;
        if (isAadhaarBrowseLimitError(err)) {
          const payload = getAadhaarBrowseLimitPayload(err);
          setBrowseAccess((prev) => ({ ...(prev || {}), ...payload }));
          setBrowseLockActive(true);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [
    activeGlanceIndex,
    browseAccess?.enabled,
    browseAccess?.unlocked,
    browseLockActive,
    visibleMatches,
  ]);

  const showBrowseLockPane = Boolean(
    browseAccess?.enabled && !browseAccess?.unlocked && browseLockActive,
  );
  const showMatchingLockPane = isMatchingEssentialsLocked(matchingAccess);

  return (
    <div className="flex min-h-[100dvh] h-[100dvh] bg-background overflow-hidden">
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
        <header className={`shrink-0 z-30 ${headerSurface} border-b ${shellBorder}`}>
          <div className={PAGE_HEADER_SHELL_CLASS}>
            <div className={PAGE_HEADER_ROW_CLASS}>
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className={`${textHeading} font-semibold text-[2.15rem] leading-none tracking-tight`}>
                    Discover
                  </h1>
                  <button
                    type="button"
                    aria-pressed={feedMode === 'For You'}
                    onClick={() => setFeedMode((mode) => (mode === 'For You' ? 'Discover' : 'For You'))}
                    className={
                      feedMode === 'For You'
                        ? 'min-h-[34px] px-3.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 bg-[#1A1A1A] text-white dark:bg-foreground dark:text-background transition-colors'
                        : 'rounded-full p-[2px] bg-gradient-to-r from-[#FACC15] via-[#EC4899] to-[#A855F7] transition-colors'
                    }
                  >
                    {feedMode === 'For You' ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
                        For You
                      </>
                    ) : (
                      <span className="min-h-[30px] px-3.5 rounded-full bg-card text-foreground text-[13px] font-semibold inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
                        For You
                      </span>
                    )}
                  </button>
                </div>
                <p className={`${textBody} text-xs mt-1.5`}>
                  {loading
                    ? 'Loading your community…'
                    : feedMode === 'For You'
                      ? (!hasPartnerPrefs
                        ? 'Set partner preferences to personalise this list'
                        : displayedMatches.length > 0
                          ? `${displayedMatches.length} recommendation${displayedMatches.length === 1 ? '' : 's'} for you`
                          : 'No recommendations match your preferences right now')
                      : displayedMatches.length > 0
                        ? (activeFilterCount > 0
                          ? `${displayedMatches.length} profile${displayedMatches.length === 1 ? '' : 's'} match your filters`
                          : `${displayedMatches.length} profile${displayedMatches.length === 1 ? '' : 's'} to explore`)
                        : 'Browse people in your community'}
                </p>
              </div>
              <div className={HEADER_ACTIONS_CLASS}>
                <NotificationsPopup />
                <button
                  type="button"
                  onClick={() => {
                    setFeedMode('Discover');
                    openFilters();
                  }}
                  className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                    showFilterPanel || (feedMode === 'Discover' && activeFilterCount > 0)
                      ? 'bg-[#6B1428] text-white dark:bg-[#E8D5A3] dark:text-background'
                      : `${textHeading} hover:bg-black/[0.06] dark:hover:bg-white/10`
                  }`}
                  aria-label="Filters"
                >
                  <SlidersHorizontal className="w-7 h-7" strokeWidth={1.7} />
                  {feedMode === 'Discover' && activeFilterCount > 0 ? (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C4A052] text-[10px] font-bold text-[#1A1A1A] inline-flex items-center justify-center">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>
              </div>
            </div>
            {feedMode === 'Discover' && activeFilterChips.length > 0 ? (
              <div className={`mt-3 rounded-2xl border ${shellBorder} ${innerWell} px-2.5 py-2.5`}>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <p className={`text-[15px] font-semibold leading-none ${textHeading}`}>
                    Your filters · {activeFilterChips.length}
                  </p>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {filtersExpanded && chipsNeedCollapse ? (
                      <button
                        type="button"
                        onClick={() => setFiltersExpanded(false)}
                        className={`min-h-[32px] px-2.5 rounded-full text-sm font-semibold ${textMuted}`}
                      >
                        Less
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={openFilters}
                      className={`min-h-[32px] px-2.5 rounded-full text-sm font-semibold ${textBrand}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={clearAllAppliedFilters}
                      className="min-h-[32px] px-2.5 rounded-full text-sm font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 content-start">
                  {visibleFilterChips.map((chip) => (
                    <div
                      key={chip.id}
                      className={`inline-flex items-center gap-1 h-[34px] pl-2.5 pr-1 rounded-full bg-card border border-[#6B1428]/30 dark:border-[#E8D5A3]/35 text-[12px] font-semibold ${textHeading}`}
                      style={{ width: 'max-content', maxWidth: '100%' }}
                    >
                      <button
                        type="button"
                        onClick={() => openFilterPreview(chip)}
                        className="truncate text-left leading-none"
                        style={{ maxWidth: '9.5rem' }}
                        aria-label={`Preview ${chip.title || chip.label}`}
                      >
                        {chip.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeActiveChip(chip)}
                        className="w-6 h-6 shrink-0 rounded-full bg-[#F8ECEF] dark:bg-[#3a2430] inline-flex items-center justify-center text-[#6B1428] dark:text-[#E8D5A3]"
                        aria-label={`Remove filter ${chip.label}`}
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </button>
                    </div>
                  ))}
                  {!filtersExpanded && hiddenFilterChipCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setFiltersExpanded(true)}
                      className={`inline-flex items-center justify-center h-[34px] px-2.5 rounded-full border ${shellBorder} text-[12px] font-semibold ${textBrand} bg-card`}
                      style={{ width: 'max-content' }}
                    >
                      +{hiddenFilterChipCount} more
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </header>

        <main
          ref={feedRef}
          onScroll={onFeedScroll}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden snap-y snap-mandatory overscroll-y-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        >
          {!matchingAccessReady || loading ? (
            <DiscoverFeedSkeleton isCompact={isCompact} snapPaneHeight={snapPaneHeight} />
          ) : showMatchingLockPane ? (
            <div
              className={`mx-auto w-full shrink-0 snap-start ${isCompact ? '' : 'max-w-[520px]'}`}
              style={{ height: snapPaneHeight > 0 ? snapPaneHeight : '100%' }}
            >
              <div className="h-full p-3 sm:p-4">
                <MatchingEssentialsLockCard
                  access={matchingAccess}
                  compact={isCompact}
                  onComplete={() => navigate(matchingAccess?.nextRoute || '/profile/me/edit?step=1')}
                />
              </div>
            </div>
          ) : loadError ? (
            <div className={`mx-auto w-full h-full flex flex-col items-center justify-center text-center px-6 ${isCompact ? '' : 'max-w-[520px]'}`}>
              <p className="text-[#EF4444] font-medium mb-2">{loadError}</p>
              <button type="button" onClick={() => setRetryTick((x) => x + 1)} className={`${textBrand} text-sm underline`}>
                Retry
              </button>
            </div>
          ) : displayedMatches.length === 0 && !showBrowseLockPane ? (
            <div className={`mx-auto w-full h-full flex flex-col items-center justify-center text-center px-6 ${isCompact ? '' : 'max-w-[520px]'}`}>
              <div className="w-16 h-16 rounded-full bg-[#6B142812] dark:bg-[#E8D5A325] flex items-center justify-center mb-4">
                {feedMode === 'For You' ? (
                  <Sparkles className={`w-7 h-7 ${textBrand}`} />
                ) : (
                  <Users className={`w-7 h-7 ${textBrand}`} />
                )}
              </div>
              <p className={`${textHeading} font-semibold text-lg mb-2`}>
                {feedMode === 'For You'
                  ? (hasPartnerPrefs ? 'No preference matches yet' : 'Set who you are looking for')
                  : 'No one to discover'}
              </p>
              <p className={`${textBody} text-sm max-w-sm mb-4 leading-relaxed`}>
                {feedMode === 'For You'
                  ? (hasPartnerPrefs
                    ? 'Nobody matches your partner preferences right now. Switch off For You to browse everyone, or update preferences in Edit Profile.'
                    : 'For You recommends people from your partner preferences in Edit Profile (age, height, location, and more).')
                  : (activeFilterCount > 0
                    ? 'These filters are too tight for this community pool. Remove one below or widen your search.'
                    : 'This is a community pool — check back soon for people nearby.')}
              </p>
              {feedMode === 'For You' ? (
                <div className="flex flex-col sm:flex-row items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigate('/profile/me/edit')}
                    className={
                      hasPartnerPrefs
                        ? `min-h-[48px] px-6 rounded-full text-sm font-semibold border ${shellBorder} ${textHeading} bg-card`
                        : 'min-h-[48px] px-6 rounded-full text-sm font-semibold text-white'
                    }
                    style={hasPartnerPrefs ? undefined : { background: PRIMARY_BTN_GRADIENT }}
                  >
                    {hasPartnerPrefs ? 'Edit preferences' : 'Set partner preferences'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedMode('Discover')}
                    className={`min-h-[48px] px-6 rounded-full text-sm font-semibold ${textBrand}`}
                  >
                    Browse Discover
                  </button>
                </div>
              ) : (
                <>
                  {activeFilterChips.length > 0 ? (
                    <div className="w-full max-w-sm mb-5">
                      <p className={`text-xs font-semibold ${textHeading} mb-2 text-left`}>
                        Tap × to remove a filter
                      </p>
                      <div className="flex flex-wrap justify-center gap-1.5">
                        {activeFilterChips.map((chip) => (
                          <div
                            key={`empty-${chip.id}`}
                            className={`inline-flex items-center gap-0.5 min-h-[32px] pl-2.5 pr-1 rounded-full bg-card border border-[#6B1428]/30 dark:border-[#E8D5A3]/35 text-[12px] font-semibold ${textHeading}`}
                          >
                            <span className="max-w-[9.5rem] truncate py-1">{chip.title || chip.label}</span>
                            <button
                              type="button"
                              onClick={() => removeActiveChip(chip)}
                              className="w-6 h-6 rounded-full bg-[#F8ECEF] dark:bg-[#3a2430] inline-flex items-center justify-center text-[#6B1428] dark:text-[#E8D5A3]"
                              aria-label={`Remove filter ${chip.label}`}
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={2.4} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={clearAllAppliedFilters}
                        className="mt-3 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                      >
                        Clear all filters
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    onClick={openFilters}
                    className="min-h-[52px] px-7 rounded-full text-sm font-semibold text-white"
                    style={{ background: PRIMARY_BTN_GRADIENT }}
                  >
                    Adjust filters
                  </button>
                </>
              )}
            </div>
          ) : showBrowseLockPane && visibleMatches.length === 0 ? (
            <div
              className={`mx-auto w-full shrink-0 snap-start ${isCompact ? '' : 'max-w-[520px]'}`}
              style={{ height: snapPaneHeight > 0 ? snapPaneHeight : '100%' }}
            >
              <div className="h-full p-3 sm:p-4">
                <AadhaarBrowseLockCard
                  browseAccess={browseAccess}
                  compact={isCompact}
                  onVerify={() => navigate('/profile/verification')}
                />
              </div>
            </div>
          ) : (
            <>
              {showLowMatchNudge ? (
                <div className={`mx-auto w-full px-4 pt-3 ${isCompact ? '' : 'max-w-[520px]'}`}>
                  <div className={`rounded-2xl border border-[#E8C9A0] bg-[#FFF8EE] dark:bg-[#2a2418] dark:border-[#5a4a30] px-4 py-3 flex items-start justify-between gap-3`}>
                    <p className={`text-sm ${textHeading} text-left leading-snug`}>
                      Only {displayedMatches.length} profile{displayedMatches.length === 1 ? '' : 's'} match — loosen a filter to see more people.
                    </p>
                    <button
                      type="button"
                      onClick={openFilters}
                      className={`shrink-0 text-xs font-semibold ${textBrand} underline underline-offset-2`}
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ) : null}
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

                return (
                  <div
                    key={match.id}
                    className={`mx-auto w-full shrink-0 snap-start snap-always ${isCompact ? '' : 'max-w-[520px]'}`}
                    style={{ height: snapPaneHeight > 0 ? snapPaneHeight : '100%' }}
                  >
                    <DiscoverGlanceCard
                      match={match}
                      index={index}
                      total={visibleMatches.length + (showBrowseLockPane ? 1 : 0)}
                      online={profileOnline}
                      interestPending={interestPending}
                      shortlistPending={shortlistPending}
                      skipPending={skipPending}
                      interestArm={interestArm}
                      onOpen={() => openProfile(match.id, match.name, displayedMatches)}
                      onArmInterest={() => {
                        if (interestPending) return;
                        armInterestConfirm(match);
                      }}
                      onArmAcceptInterest={() => {
                        if (interestPending) return;
                        armAcceptInterest(match);
                      }}
                      onArmDenyInterest={() => {
                        if (interestPending) return;
                        armDenyInterest(match);
                      }}
                      onClearInterestArm={clearInterestArm}
                      onToggleShortlist={() => toggleShortlist(match)}
                      onHide={() => requestHideProfile(match)}
                    />
                  </div>
                );
              })}
              {showBrowseLockPane ? (
                <div
                  key="aadhaar-browse-lock"
                  className={`mx-auto w-full shrink-0 snap-start snap-always ${isCompact ? '' : 'max-w-[520px]'}`}
                  style={{ height: snapPaneHeight > 0 ? snapPaneHeight : '100%' }}
                >
                  <div className="h-full p-3 sm:p-4">
                    <AadhaarBrowseLockCard
                      browseAccess={browseAccess}
                      compact={isCompact}
                      onVerify={() => navigate('/profile/verification')}
                    />
                  </div>
                </div>
              ) : null}
              {!showBrowseLockPane && canLoadMore ? (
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
        {filterPreview ? (
          <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/40">
            <button
              type="button"
              className="absolute inset-0"
              aria-label="Close filter preview"
              onClick={() => setFilterPreview(null)}
            />
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.16 }}
              className={`relative w-full max-w-lg ${surfaceCard} rounded-t-[24px] sm:rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]`}
            >
              <div className="flex justify-center pb-2 sm:hidden">
                <span className="w-10 h-1 rounded-full bg-[#D6CBBF] dark:bg-elevated" />
              </div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <h3 className={`text-lg font-semibold ${textHeading}`}>{filterPreview.title}</h3>
                  <p className={`text-sm ${textBody} mt-0.5`}>
                    {filterPreview.values.length} selected
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterPreview(null)}
                  className={`w-10 h-10 rounded-full ${innerWell} inline-flex items-center justify-center ${textMuted}`}
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="max-h-[50vh] overflow-y-auto space-y-2 mb-4">
                {filterPreview.values.map((value) => (
                  <li
                    key={String(value)}
                    className={`flex items-center justify-between gap-3 min-h-[48px] px-3 rounded-xl border ${shellBorder} bg-[#FBF7F2] dark:bg-muted`}
                  >
                    <span className={`text-[15px] font-medium ${textHeading} break-words`}>{value}</span>
                    <button
                      type="button"
                      onClick={() => removePreviewValue(value)}
                      className="shrink-0 min-h-[40px] px-3 rounded-full text-sm font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    removeActiveChip(filterPreview);
                    setFilterPreview(null);
                  }}
                  className={`flex-1 min-h-[48px] rounded-full border ${shellBorder} text-sm font-semibold ${textHeading}`}
                >
                  Clear this filter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFilterPreview(null);
                    openFilters();
                  }}
                  className="flex-1 min-h-[48px] rounded-full text-sm font-semibold text-white"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  Edit filters
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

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
                  className={`${textBody} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}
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
                <button onClick={() => setShowLogout(false)} className={`${textBody} hover:text-[#4A0D1C] dark:hover:text-foreground transition-colors`}>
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
