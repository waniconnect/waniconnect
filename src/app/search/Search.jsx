import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Star, MapPin, Briefcase, GraduationCap,
  Users, MessageCircle, Settings,
  LogOut, User, Search, SlidersHorizontal, X, ChevronDown, Check, Lock,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { PhotoVisibilityPlaceholder } from '../components/PhotoVisibilityPlaceholder';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import { usePresence } from '../../context/PresenceContext';
import { setProfileInteraction } from '../../services/interactionsService';
import { searchProfiles } from '../../services/searchService';
import {
  KuldeviOptions,
  MANGLIK_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  GOTRA_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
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

/* ─── Sort options ───────────────────────────────────────────────────────── */
const sortOptions = SEARCH_SORT_OPTIONS;

/* ─── Filter options (mirrors PreferencesScreen) ────────────────────────── */
const ageOptions          = SEARCH_AGE_OPTIONS;
const heightOptions       = SEARCH_HEIGHT_OPTIONS;
const maritalOptions          = MARITAL_STATUS_OPTIONS;
const indianCities            = SEARCH_CITY_OPTIONS;
const gotraOptions            = GOTRA_OPTIONS.filter((option) => option !== 'Other');
const kuldeviOptions          = KuldeviOptions;
const motherTongueOptions     = MOTHER_TONGUE_OPTIONS;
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

const FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1080&q=80';
const PAGE_SIZE_OPTIONS = [12, 24, 36, 48];

const tabs = ['All Matches', 'Liked', 'Shortlisted', 'Hidden'];

const tabIconMap = {
  'All Matches': Users,
  Liked: Heart,
  Shortlisted: Star,
  Hidden: Lock,
};

function getTabIcon(tab) {
  return tabIconMap[tab] || Users;
}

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

const EMPTY_FILTERS = {
  ageMin: '',
  ageMax: '',
  heightMin: '',
  heightMax: '',
  locations: [],
  marital: [],
  gotra: [],
  kuldevi: [],
  motherTongue: [],
  manglik: '',
  complexion: [],
  bloodGroup: [],
  education: [],
  occupation: [],
  empStatus: [],
  income: '',
  diet: [],
  smoking: '',
  drinking: '',
  exercise: '',
  hobbies: [],
  familyType: [],
};

const DEFAULT_FILTER_DRAFT = {
  ...EMPTY_FILTERS,
  ageMin: '21',
  ageMax: '50',
  heightMin: '147',
  heightMax: '191',
};

/* ─── Chip button ────────────────────────────────────────────────────────── */
function FilterChip({ label, active, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
        active
          ? 'bg-[#6C5CE7] text-white border-[#6C5CE7]'
          : 'bg-[#F8F9FB] text-[#6B7280] border-[#E5E7EB] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
      }`}
    >
      {label}
    </button>
  );
}

function SingleSelect({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(value === opt ? '' : opt)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            value === opt
              ? 'bg-[#6C5CE7] text-white border-[#6C5CE7]'
              : 'bg-[#F8F9FB] text-[#6B7280] border-[#E5E7EB] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function RangeRow({ label, minVal, maxVal, options, onMin, onMax, allowEmpty = false }) {
  return (
    <div>
      <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">{label}</p>
      <div className="flex items-center gap-2">
        <select
          value={minVal}
          onChange={(e) => onMin(e.target.value)}
          className="flex-1 px-3 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-xs text-[#1A1A1A] focus:outline-none focus:border-[#6C5CE7]"
        >
          {allowEmpty && <option value="">Any</option>}
          {options.map((o) => (
            <option key={typeof o === 'object' ? o.value : o} value={typeof o === 'object' ? o.value : o}>
              {typeof o === 'object' ? o.label : o}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#9CA3AF]">to</span>
        <select
          value={maxVal}
          onChange={(e) => onMax(e.target.value)}
          className="flex-1 px-3 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-xs text-[#1A1A1A] focus:outline-none focus:border-[#6C5CE7]"
        >
          {allowEmpty && <option value="">Any</option>}
          {options.map((o) => (
            <option key={typeof o === 'object' ? o.value : o} value={typeof o === 'object' ? o.value : o}>
              {typeof o === 'object' ? o.label : o}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

/* ─── Filter Modal ───────────────────────────────────────────────────────── */
function FilterModal({ filters, onToggleChip, onSingleSelect, onRangeChange, onClear, onClose, onApply, totalCount }) {
  const sections = [
    {
      id: 'basic', title: 'Basic',
      content: (
        <div className="space-y-4">
          <RangeRow label="Age" minVal={filters.ageMin} maxVal={filters.ageMax}
            options={ageOptions} onMin={(v) => onRangeChange('ageMin', v)} onMax={(v) => onRangeChange('ageMax', v)} allowEmpty />
          <RangeRow label="Height" minVal={filters.heightMin} maxVal={filters.heightMax}
            options={heightOptions} onMin={(v) => onRangeChange('heightMin', v)} onMax={(v) => onRangeChange('heightMax', v)} allowEmpty />
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Location</p>
            <div className="flex flex-wrap gap-2">
              {indianCities.map((c) => (
                <FilterChip key={c} label={c} active={filters.locations.includes(c)}
                  onToggle={() => onToggleChip('locations', c)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Marital Status</p>
            <div className="flex flex-wrap gap-2">
              {maritalOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.marital.includes(o)}
                  onToggle={() => onToggleChip('marital', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'heritage', title: 'Heritage',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Gotra</p>
            <div className="flex flex-wrap gap-2">
              {gotraOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.gotra.includes(o)}
                  onToggle={() => onToggleChip('gotra', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Kuldevi</p>
            <div className="flex flex-wrap gap-2">
              {kuldeviOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.kuldevi.includes(o)}
                  onToggle={() => onToggleChip('kuldevi', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Mother Tongue</p>
            <div className="flex flex-wrap gap-2">
              {motherTongueOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.motherTongue.includes(o)}
                  onToggle={() => onToggleChip('motherTongue', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Manglik</p>
            <SingleSelect options={manglikOptions} value={filters.manglik}
              onChange={(v) => onSingleSelect('manglik', v)} />
          </div>
        </div>
      ),
    },
    {
      id: 'physical', title: 'Physical',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Complexion</p>
            <div className="flex flex-wrap gap-2">
              {complexionOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.complexion.includes(o)}
                  onToggle={() => onToggleChip('complexion', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Blood Group</p>
            <div className="flex flex-wrap gap-2">
              {bloodGroupOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.bloodGroup.includes(o)}
                  onToggle={() => onToggleChip('bloodGroup', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'education', title: 'Education & Career',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Education</p>
            <div className="flex flex-wrap gap-2">
              {educationLevels.map((o) => (
                <FilterChip key={o} label={o} active={filters.education.includes(o)}
                  onToggle={() => onToggleChip('education', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Occupation</p>
            <div className="flex flex-wrap gap-2">
              {occupations.map((o) => (
                <FilterChip key={o} label={o} active={filters.occupation.includes(o)}
                  onToggle={() => onToggleChip('occupation', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Employment Status</p>
            <div className="flex flex-wrap gap-2">
              {employmentStatusOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.empStatus.includes(o)}
                  onToggle={() => onToggleChip('empStatus', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Income</p>
            <SingleSelect options={incomeRanges} value={filters.income}
              onChange={(v) => onSingleSelect('income', v)} />
          </div>
        </div>
      ),
    },
    {
      id: 'lifestyle', title: 'Lifestyle',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Diet</p>
            <div className="flex flex-wrap gap-2">
              {dietOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.diet.includes(o)}
                  onToggle={() => onToggleChip('diet', o)} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Smoking</p>
            <SingleSelect options={smokingOptions} value={filters.smoking}
              onChange={(v) => onSingleSelect('smoking', v)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Drinking</p>
            <SingleSelect options={drinkingOptions} value={filters.drinking}
              onChange={(v) => onSingleSelect('drinking', v)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Exercise</p>
            <SingleSelect options={exerciseOptions} value={filters.exercise}
              onChange={(v) => onSingleSelect('exercise', v)} />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Hobbies & Interests</p>
            <div className="flex flex-wrap gap-2">
              {hobbiesOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.hobbies.includes(o)}
                  onToggle={() => onToggleChip('hobbies', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'family', title: 'Family',
      content: (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-2">Family Type</p>
            <div className="flex flex-wrap gap-2">
              {familyTypeOptions.map((o) => (
                <FilterChip key={o} label={o} active={filters.familyType.includes(o)}
                  onToggle={() => onToggleChip('familyType', o)} />
              ))}
            </div>
          </div>
        </div>
      ),
    },
  ];

  const [activeSection, setActiveSection] = useState('basic');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backdropFilter: 'blur(6px)', backgroundColor: 'rgba(0,0,0,0.45)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.18 }}
        className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)] w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5E7EB] flex-shrink-0">
          <div>
            <h3 className="font-semibold text-[#1A1A1A] text-lg">Filters</h3>
            <p className="text-xs text-[#9CA3AF] mt-0.5">{totalCount} profiles match current filters</p>
          </div>
          <button onClick={onClose} className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Section tabs (left column) */}
          <div className="w-40 flex-shrink-0 border-r border-[#E5E7EB] py-3 overflow-y-auto">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                  activeSection === s.id
                    ? 'bg-[#6C5CE715] text-[#6C5CE7] border-r-2 border-[#6C5CE7]'
                    : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
                }`}
              >
                {s.title}
              </button>
            ))}
          </div>

          {/* Section content (right column) */}
          <div className="flex-1 overflow-y-auto p-6">
            {sections.find((s) => s.id === activeSection)?.content}
          </div>
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 border-t border-[#E5E7EB] px-6 py-4 flex items-center justify-between gap-3">
          <button
            onClick={onClear}
            className="text-sm font-medium text-[#EF4444] hover:underline transition-colors"
          >
            Clear All Filters
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onApply}
              className="px-5 py-2.5 bg-[#6C5CE7] text-white rounded-xl text-sm font-medium hover:bg-[#5B4CD6] transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Main screen ────────────────────────────────────────────────────────── */
export function SearchScreen() {
  const navigate    = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthContext();
  const { getOnlineStatus } = usePresence();
  const sortMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  const [activeTab,           setActiveTab]           = useState('All Matches');
  const [search,              setSearch]              = useState('');
  const [sortBy,              setSortBy]              = useState('compatibility_desc');
  const [showSortMenu,        setShowSortMenu]        = useState(false);
  const [showFilterPanel,     setShowFilterPanel]     = useState(false);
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
  const [pageSize,            setPageSize]            = useState(12);
  const [currentPage,         setCurrentPage]         = useState(1);
  const [pageInput,           setPageInput]           = useState('1');

  const openProfile = (profileId, profileName) => {
    if (!profileId) return;
    const profileSlug = toProfileSlug(profileName);
    navigate(`/profile/${profileSlug}`, { state: { profileId } });
  };

  const displayName = user?.fullName || user?.name || 'User';
  const displayEmail = user?.email || '';
  const displayInitials = displayName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const [filterDraft, setFilterDraft] = useState(DEFAULT_FILTER_DRAFT);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);

  /* Close sort menu when clicking outside */
  useEffect(() => {
    const handler = (e) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target)) {
        setShowSortMenu(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setLoadError('');

        const params = {
          q: search.trim() || undefined,
          sort: sortBy,
          ageMin: appliedFilters.ageMin ? Number(appliedFilters.ageMin) : undefined,
          ageMax: appliedFilters.ageMax ? Number(appliedFilters.ageMax) : undefined,
          heightMin: appliedFilters.heightMin ? Number(appliedFilters.heightMin) : undefined,
          heightMax: appliedFilters.heightMax ? Number(appliedFilters.heightMax) : undefined,
          locations: appliedFilters.locations,
          marital: appliedFilters.marital,
          gotra: appliedFilters.gotra,
          kuldevi: appliedFilters.kuldevi,
          motherTongue: appliedFilters.motherTongue,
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
          photo: m.photo || FALLBACK_PHOTO,
          location: m.location || 'Location not set',
          name: m.name || 'Unnamed Profile',
          liked: Boolean(m.liked),
          shortlisted: Boolean(m.shortlisted),
          skipped: Boolean(m.skipped),
        }));

        setServerMatches(items);
        setServerTotal(res?.total ?? items.length);
      } catch (err) {
        if (cancelled) return;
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
  }, [search, sortBy, appliedFilters, retryTick]);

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

  const toggleShortlist = (match) => toggleInteraction(match.id, 'SHORTLIST', !match.shortlisted);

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
    setFilterDraft({ ...DEFAULT_FILTER_DRAFT, ...appliedFilters });
    setShowFilterPanel(true);
  };

  const applyFilters = () => {
    setAppliedFilters({ ...filterDraft });
    setShowFilterPanel(false);
  };

  const activeFilterCount = [
    appliedFilters.locations.length, appliedFilters.marital.length, appliedFilters.gotra.length,
    appliedFilters.kuldevi.length, appliedFilters.motherTongue.length, appliedFilters.manglik ? 1 : 0,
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

  const totalPages = Math.max(1, Math.ceil(displayedMatches.length / pageSize));

  useEffect(() => {
    setCurrentPage(1);
    setPageInput('1');
  }, [activeTab, search, sortBy, appliedFilters, pageSize]);

  useEffect(() => {
    const clampedPage = Math.min(currentPage, totalPages);
    if (clampedPage !== currentPage) {
      setCurrentPage(clampedPage);
      setPageInput(String(clampedPage));
      return;
    }
    setPageInput(String(currentPage));
  }, [currentPage, totalPages]);

  const paginatedMatches = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    const end = start + pageSize;
    return displayedMatches.slice(start, end);
  }, [displayedMatches, currentPage, pageSize]);

  const paginationStart = displayedMatches.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const paginationEnd = Math.min(currentPage * pageSize, displayedMatches.length);

  const pageItems = useMemo(() => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, idx) => idx + 1);
    }

    const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
    const sortedPages = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    const items = [];

    for (let i = 0; i < sortedPages.length; i += 1) {
      const page = sortedPages[i];
      const prev = sortedPages[i - 1];

      if (i > 0 && page - prev > 1) {
        items.push(`ellipsis-${prev}-${page}`);
      }

      items.push(page);
    }

    return items;
  }, [currentPage, totalPages]);

  const goToPage = () => {
    const parsed = Number(pageInput);
    if (!Number.isFinite(parsed)) {
      setPageInput(String(currentPage));
      return;
    }
    const safePage = Math.max(1, Math.min(totalPages, Math.floor(parsed)));
    setCurrentPage(safePage);
    setPageInput(String(safePage));
  };

  const currentSort = sortOptions.find((o) => o.value === sortBy);

  return (
    <div className="flex h-screen bg-[#F8F9FB] overflow-hidden">

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-full flex-shrink-0">
        <AppSidebar />
      </div>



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
              <h1 className="text-[#1A1A1A] font-semibold text-base sm:text-xl leading-tight">Search</h1>
              <p className="text-[#6B7280] text-xs sm:text-sm">
                Showing {paginationStart}-{paginationEnd} of {displayedMatches.length} profiles
              </p>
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
                  {displayInitials}
                </div>
                <div className="text-left leading-tight">
                  <p className="text-sm font-semibold text-[#1A1A1A]">{displayName}</p>
                  <p className="text-xs text-[#6B7280]">{user?.role || 'User'}</p>
                </div>
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden z-40"
                  >
                    <div className="px-4 py-3 border-b border-[#E5E7EB]">
                      <p className="text-sm font-semibold text-[#1A1A1A]">{displayName}</p>
                      <p className="text-xs text-[#6B7280]">{displayEmail}</p>
                    </div>
                    <div className="py-1">
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/profile/me/view'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <User className="w-4 h-4 text-[#6B7280]" />
                        View Profile
                      </button>
                      <button
                        onClick={() => { setProfileMenuOpen(false); navigate('/settings'); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[#1A1A1A] hover:bg-[#F8F9FB] transition-colors"
                      >
                        <Settings className="w-4 h-4 text-[#6B7280]" />
                        Settings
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

        {/* Toolbar */}
        <div className="bg-white border-b border-[#E5E7EB] px-4 sm:px-6 py-3 flex-shrink-0 space-y-2.5">

          {/* Row 1: Tabs */}
          <div
            className="flex items-center gap-1 bg-[#F8F9FB] dark:bg-[#111827] rounded-xl p-1 w-fit max-w-full overflow-x-auto"
            style={{ scrollbarWidth: 'none' }}
          >
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? 'bg-white text-[#6C5CE7] dark:bg-[#1F2937] dark:text-[#C4B5FD] shadow-sm'
                    : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#1A1A1A] dark:hover:text-[#F3F4F6] hover:bg-white dark:hover:bg-[#1F2937]'
                }`}
              >
                {(() => {
                  const TabIcon = getTabIcon(tab);
                  return <TabIcon className="w-3.5 h-3.5" />;
                })()}
                <span>{tab}</span>
                {tab === 'Liked' && likedCount > 0 && (
                  <span className="bg-[#6C5CE7] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {likedCount}
                  </span>
                )}
                {tab === 'Shortlisted' && shortlistedCount > 0 && (
                  <span className="bg-[#6C5CE7] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {shortlistedCount}
                  </span>
                )}
                {tab === 'Hidden' && hiddenCount > 0 && (
                  <span className="bg-[#6B7280] dark:bg-[#374151] text-white text-xs rounded-full px-1.5 py-0.5 leading-none">
                    {hiddenCount}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Row 2: Search + Filter + Sort */}
          <div className="flex items-center gap-2">

            {/* Search */}
            <div className="flex-1 relative min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
              <input
                type="text"
                placeholder="Search name, location, gotra, education..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-xl text-sm text-[#1A1A1A] placeholder-[#9CA3AF] focus:outline-none focus:border-[#6C5CE7] focus:ring-1 focus:ring-[#6C5CE7] transition-colors"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#1A1A1A]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filters button */}
            <button
              onClick={openFilters}
              className={`relative flex items-center gap-1.5 px-3 sm:px-4 py-2 border rounded-xl text-xs sm:text-sm font-medium transition-colors flex-shrink-0 ${
                showFilterPanel || activeFilterCount > 0
                  ? 'border-[#6C5CE7] text-[#6C5CE7] bg-[#6C5CE715]'
                  : 'border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#6C5CE7] text-white text-xs w-4 h-4 rounded-full flex items-center justify-center leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Sort dropdown */}
            <div className="relative flex-shrink-0" ref={sortMenuRef}>
              <button
                onClick={() => setShowSortMenu((v) => !v)}
                className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 border rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                  showSortMenu
                    ? 'border-[#6C5CE7] text-[#6C5CE7] bg-[#6C5CE715]'
                    : 'border-[#E5E7EB] text-[#1A1A1A] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
                }`}
              >
                <span className="hidden sm:inline text-[#6B7280]">Sort:</span>
                <span className="font-semibold hidden sm:inline">{currentSort.label}</span>
                <span className="text-[#9CA3AF] text-xs hidden sm:inline">— {currentSort.sub}</span>
                <span className="sm:hidden font-medium">Sort</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${showSortMenu ? 'rotate-180' : ''}`} />
              </button>

              {showSortMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-1.5 w-56 bg-white border border-[#E5E7EB] rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.1)] overflow-hidden z-30"
                >
                  <p className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider px-4 pt-3 pb-1.5">
                    Sort by
                  </p>
                  {sortOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => { setSortBy(opt.value); setShowSortMenu(false); }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                        sortBy === opt.value
                          ? 'bg-[#6C5CE715] text-[#6C5CE7]'
                          : 'text-[#6B7280] hover:bg-[#F8F9FB] hover:text-[#1A1A1A]'
                      }`}
                    >
                      <span>
                        <span className="font-medium">{opt.label}</span>
                        <span className="text-xs text-[#9CA3AF] ml-1.5">{opt.sub}</span>
                      </span>
                      {sortBy === opt.value && <Check className="w-3.5 h-3.5 text-[#6C5CE7] flex-shrink-0" />}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Matches grid */}
        <main className="flex-1 overflow-y-auto px-3 pt-3 sm:px-6 sm:pt-6 pb-20 lg:pb-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-10 h-10 border-4 border-[#6C5CE7] border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-[#6B7280] text-sm">Loading profiles...</p>
            </div>
          ) : loadError ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <p className="text-[#EF4444] font-medium mb-2">{loadError}</p>
              <button onClick={() => setRetryTick((x) => x + 1)} className="text-[#6C5CE7] text-sm underline">Retry</button>
            </div>
          ) : displayedMatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 bg-[#6C5CE715] rounded-full flex items-center justify-center mb-4">
                <Heart className="w-8 h-8 text-[#6C5CE7]" />
              </div>
              <p className="text-[#1A1A1A] font-medium mb-1">No profiles found</p>
              <p className="text-[#6B7280] text-sm">Try adjusting your filters or search terms</p>
            </div>
          ) : (
            <>
              {actionError && (
                <div className="mb-4 rounded-2xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
                  {actionError}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                {paginatedMatches.map((match, index) => {
                  const likePending = Boolean(pendingInteractions[`${match.id}:LIKE`]);
                  const shortlistPending = Boolean(pendingInteractions[`${match.id}:SHORTLIST`]);
                  const skipPending = Boolean(pendingInteractions[`${match.id}:SKIP`]);
                  const matchUserId = match?.candidateUserId || match?.createdByUserId || match?.userId || null;
                  const profileOnline = matchUserId ? getOnlineStatus(matchUserId) : null;
                  const showActivity = Boolean(match.showLastSeen) && (profileOnline === true || Boolean(match.lastSeenAt));
                  const activityLabel = profileOnline === true ? 'Live Now' : formatLastSeen(match.lastSeenAt);

                  return (
                    <motion.div
                      key={match.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -4 }}
                      className="bg-white rounded-2xl shadow-[0px_2px_12px_rgba(0,0,0,0.06)] overflow-hidden hover:shadow-[0px_8px_24px_rgba(0,0,0,0.1)] transition-all group"
                    >
                      <div
                        className="relative overflow-hidden"
                        style={{ aspectRatio: '3/4' }}
                      >
                        {match.photoVisibility === 'ALL' || (match.photoVisibility === 'MATCHES' && (match.liked || match.shortlisted)) || match.photoVisibility === undefined ? (
                          <ImageWithFallback
                            src={match.photo}
                            alt={match.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 cursor-pointer"
                            onClick={() => openProfile(match.id, match.name)}
                          />
                        ) : (
                          <div className="w-full h-full bg-[#FEF3C7] flex flex-col items-center justify-center cursor-pointer" onClick={() => openProfile(match.id, match.name)}>
                            <Lock className="w-6 h-6 text-[#92400E] mb-2" />
                            <p className="text-xs font-medium text-[#92400E] text-center px-2">Photos locked until match</p>
                          </div>
                        )}

                        <div className="absolute top-2.5 left-2.5 bg-gradient-to-r from-[#6C5CE7] to-[#A29BFE] text-white px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white" />
                          <span className="text-xs font-medium">{match.compatibility}%</span>
                        </div>

                        {!match.skipped && (
                          <button
                            type="button"
                            disabled={shortlistPending}
                            onClick={() => toggleShortlist(match)}
                            className={`absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all ${
                              match.shortlisted
                                ? 'bg-[#F59E0B] text-white shadow-md'
                                : 'bg-white/80 text-[#6B7280] hover:bg-white'
                            } ${shortlistPending ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            <Star
                              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${match.shortlisted ? 'fill-white' : ''}`}
                            />
                          </button>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                        <div
                          className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3 text-white cursor-pointer"
                          onClick={() => openProfile(match.id, match.name)}
                        >
                          <p className="font-semibold text-sm leading-tight">{match.name}, {match.age}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white/80 flex-shrink-0" />
                            <span className="text-xs text-white/80 truncate">{match.location}</span>
                          </div>
                          {showActivity && (
                            <p className={`text-[11px] mt-1 ${profileOnline === true ? 'text-[#22C55E]' : 'text-white/75'}`}>{activityLabel}</p>
                          )}
                        </div>
                      </div>

                      <div className="p-2.5 sm:p-3.5">
                        <div className="space-y-2 mb-2.5">
                          <div className="flex items-center gap-1.5">
                            <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6B7280] flex-shrink-0" />
                            <span className="text-xs font-semibold text-[#1A1A1A]">{match.education}</span>
                            <span className="text-[#D1D5DB] text-xs">·</span>
                            <span className="text-xs font-semibold text-[#1A1A1A] truncate">{match.collegeName}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Briefcase className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#6B7280] flex-shrink-0" />
                            <span className="text-xs font-semibold text-[#1A1A1A] truncate">{match.occupation}</span>
                            <span className="text-[#D1D5DB] text-xs">·</span>
                            <span className="text-xs font-semibold text-[#1A1A1A] flex-shrink-0">{match.income}</span>
                          </div>
                          <div className="flex items-center gap-1 text-xs">
                            <span className="font-semibold text-[#1A1A1A]">{match.height}</span>
                            <span className="text-[#D1D5DB]">·</span>
                            <span className="font-semibold text-[#1A1A1A]">{match.bloodGroup}</span>
                          </div>
                        </div>

                        <div className="flex gap-1.5 sm:gap-2">
                          {!match.skipped && (
                            <button
                              type="button"
                              disabled={likePending}
                              onClick={() => toggleLike(match)}
                              className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 text-xs font-medium transition-all ${
                                match.liked
                                  ? 'bg-[#E84393] text-white'
                                  : 'bg-[#F8F9FB] text-[#6B7280] hover:bg-[#E84393]/10 hover:text-[#E84393]'
                              } ${likePending ? 'opacity-60 cursor-not-allowed' : ''}`}
                            >
                              <Heart
                                className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${match.liked ? 'fill-white' : ''}`}
                              />
                              {match.liked ? 'Liked' : 'Like'}
                            </button>
                          )}
                          <button
                            onClick={() => openProfile(match.id, match.name)}
                            className="flex-1 py-2 rounded-xl bg-[#6C5CE7] text-white text-xs font-medium hover:bg-[#5B4CD6] transition-colors"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            disabled={skipPending}
                            onClick={() => requestHideProfile(match)}
                            className={`flex-1 py-2 rounded-xl text-xs font-medium transition-colors ${
                              match.skipped
                                ? 'bg-[#E5E7EB] text-[#374151] hover:bg-[#D1D5DB]'
                                : 'bg-[#F8F9FB] text-[#6B7280] hover:bg-[#E5E7EB]'
                            } ${skipPending ? 'opacity-60 cursor-not-allowed' : ''}`}
                          >
                            {match.skipped ? 'Unhide' : 'Hide Profile'}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {displayedMatches.length > 0 && (
                <div className="mt-5 rounded-2xl border border-[#E5E7EB] dark:border-[#2A3140] bg-white dark:bg-[#0F172A] px-3 sm:px-4 py-3">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                      Showing {paginationStart}-{paginationEnd} of {displayedMatches.length} results
                    </p>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <div className="flex items-center gap-2">
                        <label className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">Per page</label>
                        <select
                          value={pageSize}
                          onChange={(event) => setPageSize(Number(event.target.value) || 12)}
                          className="h-9 px-2.5 bg-[#F8F9FB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-xs sm:text-sm text-[#1A1A1A] dark:text-[#F3F4F6] focus:outline-none focus:border-[#6C5CE7]"
                        >
                          {PAGE_SIZE_OPTIONS.map((size) => (
                            <option key={size} value={size}>{size}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF]">Page</label>
                        <input
                          type="number"
                          min={1}
                          max={totalPages}
                          value={pageInput}
                          onChange={(event) => setPageInput(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') goToPage();
                          }}
                          className="w-16 h-9 px-2 bg-[#F8F9FB] dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#374151] rounded-xl text-xs sm:text-sm text-[#1A1A1A] dark:text-[#F3F4F6] focus:outline-none focus:border-[#6C5CE7]"
                        />
                        <button
                          type="button"
                          onClick={goToPage}
                          className="h-9 px-3 rounded-xl bg-[#F3F4F6] dark:bg-[#1F2937] text-[#374151] dark:text-[#E5E7EB] text-xs sm:text-sm font-medium hover:bg-[#E5E7EB] dark:hover:bg-[#374151] transition-colors"
                        >
                          Go
                        </button>
                        <span className="text-xs text-[#9CA3AF] dark:text-[#6B7280]">/ {totalPages}</span>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ml-auto md:ml-0">
                        <button
                          type="button"
                          onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                          disabled={currentPage <= 1}
                          className="h-9 px-3 rounded-xl border border-[#E5E7EB] dark:border-[#374151] text-[#374151] dark:text-[#E5E7EB] text-xs sm:text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#111827] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Previous
                        </button>

                        {pageItems.map((item) => {
                          if (typeof item === 'string') {
                            return (
                              <span
                                key={item}
                                className="h-9 px-2 inline-flex items-center justify-center text-[#9CA3AF] dark:text-[#6B7280] text-sm"
                              >
                                ...
                              </span>
                            );
                          }

                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() => setCurrentPage(item)}
                              className={`h-9 min-w-[2.25rem] px-2 rounded-xl text-xs sm:text-sm font-medium transition-colors ${
                                currentPage === item
                                  ? 'bg-[#6C5CE7] text-white'
                                  : 'border border-[#E5E7EB] dark:border-[#374151] text-[#374151] dark:text-[#E5E7EB] hover:bg-[#F8F9FB] dark:hover:bg-[#111827]'
                              }`}
                            >
                              {item}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                          disabled={currentPage >= totalPages}
                          className="h-9 px-3 rounded-xl bg-[#6C5CE7] text-white text-xs sm:text-sm font-medium hover:bg-[#5B4CD6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      <AppNavbar />

      {/* Inline Filter Panel */}
      <AnimatePresence>
        {showFilterPanel && (
          <FilterModal
            filters={filterDraft}
            onToggleChip={toggleFilterChip}
            onSingleSelect={setSingleFilter}
            onRangeChange={setRangeFilter}
            onClear={clearFilters}
            onClose={() => setShowFilterPanel(false)}
            onApply={applyFilters}
            totalCount={displayedMatches.length}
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
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.18)] p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[#1A1A1A] font-semibold text-base">Hide this profile?</h3>
                <button
                  onClick={() => setHideConfirmTarget(null)}
                  className="text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="mb-5 space-y-2 text-sm text-[#4B5563] list-disc pl-5">
                <li>You will not be able to chat with this profile.</li>
                <li>You will need to send interest again if you unhide later.</li>
                <li>Liked and shortlisted status will be removed.</li>
              </ul>
              <div className="flex gap-3">
                <button
                  onClick={() => setHideConfirmTarget(null)}
                  className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmHideProfile}
                  disabled={Boolean(pendingInteractions[`${hideConfirmTarget.id}:SKIP`] || loading)}
                  className="flex-1 py-2.5 rounded-xl bg-[#6C5CE7] text-white font-medium text-sm hover:bg-[#5B4CD6] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
              <h3 className="text-[#1A1A1A] font-semibold text-base mb-1">Log out of Wani Connect?</h3>
              <p className="text-sm text-[#6B7280] mb-5 leading-relaxed">
                You'll be returned to the login screen. Your data and matches will be saved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setShowLogout(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                  Stay
                </button>
                <button onClick={() => { logout(); navigate('/login'); }} className="flex-1 py-2.5 bg-[#EF4444] text-white rounded-xl text-sm font-medium hover:bg-[#DC2626] transition-colors">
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
