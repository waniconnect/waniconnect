import { formatFullLocation, resolveLocationPart, LOCATION_OTHER } from '../app/utils/locationData';
import { formatPackageDisplay, getCurrencyOption } from './currencyOptions';

export { formatFullLocation, resolveLocationPart, LOCATION_OTHER };

export const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';
export const selectCls = `${inputCls} appearance-none`;

export const HEIGHTS = ["4'6\"","4'8\"","4'10\"","5'0\"","5'1\"","5'2\"","5'3\"","5'4\"","5'5\"","5'6\"","5'7\"","5'8\"","5'9\"","5'10\"","5'11\"","6'0\"","6'1\"","6'2\"","6'3\"","6'4\"","6'5\""];

export const WEIGHTS = Array.from({ length: 24 }, (_, i) => `${35 + i * 5} kg`);


export const KuldeviOptions = [
  'Shri Sulai',
  'Shri Annapurna',
  'Shri Jogeshwari',
  'Shri Ashapuri',
  'Shri Manumata',
  'Shri Sarja-Barja',
  'Shri Dhanai Punai',
  'Shri Khambika',
  'Shri Bhawani',
  'Shri Ekvira',
  'Shri Pedkai',
  'Shri Mhalsa',
  'Shri Mathamba',
  'Shri Laxmi',
  'Shri Kanubai',
  'Shri Ranubai',
];

export const PROFILE_FOR_OPTIONS = ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Other'];

export const CREATOR_RELATION_OPTIONS = [
  'Father', 'Mother', 'Brother', 'Sister', 'Uncle (Kaka)', 'Uncle (Mama)',
  'Aunt (Kaki)', 'Aunt (Mami)', 'Friend', 'Other',
];

export const GENDER_OPTIONS = ['Male', 'Female'];

export const COMMUNITY_OPTIONS = [
  'Ladshakhiya Wani',
];

export const MARITAL_STATUS_OPTIONS = [
  'Never Married',
  'Divorced',
  'Widowed',
  'Separated',
  'Nominal Divorce',
];

export const GOTRA_OPTIONS = ['Khaalap', 'Kaashyap', 'Gahilam', 'Gautam', 'Mandav', 'Lokaksha', 'Other'];

export const MOTHER_TONGUE_OPTIONS = [
  'Marathi', 'Hindi', 'English', 'Gujarati', 'Punjabi', 'Bengali',
  'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Odia', 'Other',
];

export const RELIGIOUS_PRACTICE_OPTIONS = [
  'Very Religious',
  'Moderately Religious',
  'Not Religious',
  'Spiritual but not Religious',
];

export const MANGLIK_OPTIONS = ['Yes', 'No', 'Partial', 'Do not know'];

export const KUNDALI_AVAILABLE_OPTIONS = ['Yes', 'No', 'Can arrange'];

export const RASHI_OPTIONS = [
  'Mesh (Aries)', 'Vrishabh (Taurus)', 'Mithun (Gemini)', 'Kark (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchik (Scorpio)',
  'Dhanu (Sagittarius)', 'Makar (Capricorn)', 'Kumbh (Aquarius)', 'Meen (Pisces)',
];

export const NAKSHATRA_OPTIONS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu',
  'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta',
  'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha',
  'Uttara Ashadha', 'Shravana', 'Dhanishtha', 'Shatabhisha', 'Purva Bhadrapada',
  'Uttara Bhadrapada', 'Revati',
];

export const COMPLEXION_OPTIONS = ['Very Fair', 'Fair', 'Wheatish', 'Olive', 'Dusky'];

export const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const DISABILITY_OPTIONS = ['None', 'Hearing', 'Vision', 'Physical', 'Other'];

export const DIET_OPTIONS = ['Vegetarian', 'Non-Veg', 'Eggetarian'];

export const EXERCISE_OPTIONS = ['Never', 'Sometimes', 'Regularly'];

export const SMOKING_OPTIONS = ['Non-Smoker', 'Occasionally', 'Regular Smoker'];

export const DRINKING_OPTIONS = ['Non-Drinker', 'Occasionally', 'Regular Drinker'];

export const PRESET_HOBBIES = [
  'Reading', 'Cooking', 'Travelling', 'Music', 'Sports', 'Gardening',
  'Fitness / Gym', 'Photography', 'Painting / Art', 'Movies', 'Gaming',
  'Social Work', 'Writing', 'Dancing', 'Yoga / Meditation', 'Hiking / Trekking',
  'Cycling', 'Swimming', 'Baking', 'DIY / Crafts', 'Bird Watching', 'Astronomy',
  'Camping', 'Theatre / Drama', 'Pottery', 'Podcasts / Audiobooks', 'Chess',
  'Calligraphy', 'Volunteering', 'Fashion / Shopping', 'Watching Documentaries',
  'Singing', 'Playing Instruments', 'Blogging', 'Tech / Gadgets', 'Car / Bike Riding',
  'Poetry', 'Board Games', 'Animation / Design', 'Vlogging', 'Cooking Experiments',
  'Interior Decor', 'Community Events', 'Pet Care', 'Collecting', 'Meditation Retreats',
];

export const FAVOURITE_CUISINE_OPTIONS = [
  'Maharashtrian', 'North Indian', 'South Indian', 'Kashmiri', 'Punjabi',
  'Gujarati', 'Rajasthani', 'Mughlai', 'Chinese', 'Italian', 'Mexican',
  'Continental', 'Japanese', 'Thai', 'Street Food', 'Seafood', 'Vegan',
  'Desserts', 'Other',
];

export const FAVOURITE_MUSIC_OPTIONS = [
  'Classical', 'Sufi', 'Bollywood', 'Ghazal', 'Qawwali', 'Pop', 'Rock',
  'Jazz', 'Hip-Hop', 'EDM', 'Indie', 'Folk', 'Bhajans / Devotional',
  'Instrumental', 'Lo-fi', 'Retro', 'Other',
];

export const FAVOURITE_SPORTS_OPTIONS = [
  'Cricket', 'Football', 'Badminton', 'Tennis', 'Table Tennis', 'Kabaddi',
  'Volleyball', 'Basketball', 'Running', 'Gym / Fitness', 'Yoga', 'Trekking',
  'Cycling', 'Swimming', 'Martial Arts', 'Chess', 'Other',
];

export const LANGUAGES_KNOWN_OPTIONS = [
  'Marathi', 'Hindi', 'English', 'Kashmiri', 'Gujarati', 'Punjabi',
  'Bengali', 'Kannada', 'Tamil', 'Telugu', 'Malayalam', 'Odia', 'Sanskrit',
  'Arabic', 'German', 'French', 'Spanish', 'Other',
];

export const FAVOURITE_MOVIES_OPTIONS = [
  'Drama', 'Romance', 'Comedy', 'Action', 'Thriller', 'Sci-Fi', 'Mystery',
  'Biography', 'Historical', 'Documentary', 'Anime', 'Regional Cinema',
  'Bollywood', 'Hollywood', 'Web Series', 'Other',
];

export const FAVOURITE_TRAVEL_OPTIONS = [
  'Mountains', 'Beaches', 'Pilgrimage Sites', 'Nature / Wildlife',
  'Adventure Destinations', 'Heritage Places', 'International Travel',
  'Road Trips', 'Staycations', 'Hill Stations', 'Cultural Festivals', 'Other',
];

/**
 * Soft “Looking for” qualities — 5 categories, 1 pick each (total 5).
 * No emojis; display-only (not scored filters).
 */
export const PARTNER_EXPECTATION_CATEGORIES = [
  {
    id: 'character',
    label: 'Character',
    max: 1,
    options: ['Caring & Supportive', 'Respectful', 'Humble', 'Mature', 'Positive'],
  },
  {
    id: 'family',
    label: 'Family values',
    max: 1,
    options: ['Family-Oriented', 'Traditional', 'Modern', 'Spiritual', 'Homely'],
  },
  {
    id: 'mindset',
    label: 'Mindset',
    max: 1,
    options: ['Open-Minded', 'Responsible', 'Patient', 'Independent'],
  },
  {
    id: 'ambition',
    label: 'Ambition',
    max: 1,
    options: ['Well Educated', 'Career Focused', 'Professionally Stable', 'Entrepreneurial'],
  },
  {
    id: 'lifestyle',
    label: 'Lifestyle',
    max: 1,
    options: ['Active Lifestyle', 'Fitness Conscious', 'Loves Travelling', 'Cultured'],
  },
];

export const LOOKING_FOR_TOTAL_MAX = 5;

export const PARTNER_PREFERENCE_OPTIONS = PARTNER_EXPECTATION_CATEGORIES.flatMap((c) => c.options);

/**
 * Profile hobbies — max 7 categories, 1 pick each.
 * Favourites (cuisine/music/movies/travel) folded in as pill categories.
 * Stored as `label` strings (emoji is display-only).
 */
export const HOBBY_CATEGORIES = [
  {
    id: 'creative',
    label: 'Creative',
    options: [
      { label: 'Art', emoji: '🎨' },
      { label: 'Photography', emoji: '📸' },
      { label: 'Writing', emoji: '✍️' },
      { label: 'Dancing', emoji: '💃' },
      { label: 'Singing', emoji: '🎤' },
    ],
  },
  {
    id: 'active',
    label: 'Sports & fitness',
    options: [
      { label: 'Cricket', emoji: '🏏' },
      { label: 'Badminton', emoji: '🏸' },
      { label: 'Gym', emoji: '🏋️' },
      { label: 'Yoga', emoji: '🧘' },
      { label: 'Trekking', emoji: '🥾' },
      { label: 'Swimming', emoji: '🏊' },
    ],
  },
  {
    id: 'food',
    label: 'Food',
    options: [
      { label: 'Cooking', emoji: '🍳' },
      { label: 'Baking', emoji: '🧁' },
      { label: 'Maharashtrian', emoji: '🍛' },
      { label: 'Street food', emoji: '🌮' },
      { label: 'Desserts', emoji: '🍰' },
    ],
  },
  {
    id: 'music',
    label: 'Music',
    options: [
      { label: 'Classical', emoji: '🎻' },
      { label: 'Bollywood', emoji: '🎵' },
      { label: 'Devotional', emoji: '🙏' },
      { label: 'Indie', emoji: '🎸' },
      { label: 'Sufi', emoji: '🎶' },
    ],
  },
  {
    id: 'movies',
    label: 'Movies & shows',
    options: [
      { label: 'Bollywood films', emoji: '🎬' },
      { label: 'Hollywood', emoji: '🎥' },
      { label: 'Web series', emoji: '📺' },
      { label: 'Comedy', emoji: '😂' },
      { label: 'Drama', emoji: '🎭' },
    ],
  },
  {
    id: 'travel',
    label: 'Travel',
    options: [
      { label: 'Mountains', emoji: '🏔️' },
      { label: 'Beaches', emoji: '🏖️' },
      { label: 'Pilgrimage', emoji: '🛕' },
      { label: 'Heritage', emoji: '🏛️' },
      { label: 'Road trips', emoji: '🚗' },
    ],
  },
  {
    id: 'leisure',
    label: 'Leisure & community',
    options: [
      { label: 'Reading', emoji: '📚' },
      { label: 'Gaming', emoji: '🎮' },
      { label: 'Volunteering', emoji: '🤝' },
      { label: 'Spirituality', emoji: '🕉️' },
      { label: 'Festivals', emoji: '🪔' },
    ],
  },
];

export {
  EDUCATION_LEVEL_OPTIONS,
  BASIC_EDUCATION_LEVEL_OPTIONS,
  DEGREE_TYPE_OPTIONS,
  SCHOOL_STREAM_OPTIONS,
  SCHOOL_LEVELS,
  MAX_EDUCATIONS,
  EDUCATION_DEGREES_BY_LEVEL,
  EDUCATION_SPECIALIZATION_OPTIONS,
  EDUCATION_SPECIALIZATION_MOST_SELECTED,
  EDUCATION_MOST_SELECTED_BY_LEVEL,
  isSchoolLevel,
  degreesForLevel,
  mostSelectedDegreesForLevel,
  normalizeEducationLevel,
  passingYearOptions,
} from './educationOptions';

export const EMPLOYMENT_STATUS_OPTIONS = ['Employed', 'Business Owner', 'Self-Employed', 'Student', 'Not Working'];

export {
  SIGNUP_EMPLOYMENT_TYPE,
  SIGNUP_EMPLOYMENT_TYPE_OPTIONS,
  SIGNUP_EMPLOYMENT_WORKING_TYPES,
  SIGNUP_EMPLOYMENT_NON_WORKING_TYPES,
  OCCUPATIONS_BY_EMPLOYMENT_TYPE,
  LPA_SLIDER_MIN,
  LPA_SLIDER_MAX,
  LPA_SLIDER_STEP,
  isWorkingEmploymentType,
  usesCompanyLogoSearch,
  usesCompanyFreeText,
  asksPackage,
  occupationsForType,
  flatOccupationsForType,
  mapSignupEmploymentToProfile,
  mapProfileToSignupEmploymentType,
  lpaToAnnualIncome,
  annualIncomeToLpa,
  clampLpa,
  formatLpaLabel,
} from './employmentOptions';

export const WORK_TYPE_OPTIONS = ['Work from Office', 'Hybrid', 'Work from Home / Remote'];

export const WEEKLY_OFF_OPTIONS = ['Rotating / Variable', 'No Fixed Off'];

export const WEEKDAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const EMPLOYER_TYPE_OPTIONS = [
  'Private Sector',
  'Government / Public Sector',
  'MNC',
  'Defence / Paramilitary',
  'NGO / Non-Profit',
];

/** Older stored values still valid for display / filters. */
export const EMPLOYER_TYPE_LEGACY_VALUES = ['Government / PSU'];

export const INCOME_SOURCE_OPTIONS = [
  'Rental',
  'Agriculture / Farming',
  'Freelance / Consulting',
  'Investments / Dividends',
  'Stocks / Mutual Funds',
  'Fixed Deposit / Interest',
  'Pension',
  'Family Business',
  'Part-time Job',
  'Other',
];

/** Map older stored labels into the current catalog for edit selects. */
export const LEGACY_INCOME_SOURCE_MAP = {
  Rental: 'Rental',
  'Rental Income': 'Rental',
  Agriculture: 'Agriculture / Farming',
  'Agricultural Income': 'Agriculture / Farming',
  'Agricultural Land': 'Agriculture / Farming',
  Investments: 'Investments / Dividends',
  'Investment / Dividends': 'Investments / Dividends',
  'Stock / Mutual Funds': 'Stocks / Mutual Funds',
  'Fixed Deposit / Savings': 'Fixed Deposit / Interest',
  'Pension / Provident Fund': 'Pension',
  'Family Business Profit': 'Family Business',
  Business: 'Family Business',
  'Part-time Job': 'Part-time Job',
  'Freelance / Consulting': 'Freelance / Consulting',
};

export function normalizeIncomeSource(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (INCOME_SOURCE_OPTIONS.includes(s)) return s;
  return LEGACY_INCOME_SOURCE_MAP[s] || s;
}

export const BUSINESS_TYPE_OPTIONS = [
  'Trading / Retail', 'Manufacturing', 'Services', 'Technology / IT', 'Food & Restaurant',
  'Real Estate', 'Healthcare', 'Education', 'Transport / Logistics', 'Other',
];

export const EMPLOYEE_COUNT_OPTIONS = ['Just Me', '2 – 5', '6 – 20', '21 – 50', '51 – 200', '200+'];

export const EXPECTED_COMPLETION_YEAR_OPTIONS = ['2025', '2026', '2027', '2028', '2029', '2030', '2031', '2032'];

export const NOT_WORKING_REASON_OPTIONS = ['Homemaker', 'Looking for Work', 'Taking a Break', 'Health Reasons', 'Prefer Not to Say'];

export const FAMILY_TYPE_OPTIONS = ['Nuclear', 'Joint', 'Extended'];

export const SIBLING_TYPE_OPTIONS = ['Brother', 'Sister'];

export const SEARCH_SORT_OPTIONS = [
  { value: 'age_asc', label: 'Age', sub: 'Youngest First' },
  { value: 'age_desc', label: 'Age', sub: 'Oldest First' },
  { value: 'name_asc', label: 'Name', sub: 'A to Z' },
  { value: 'name_desc', label: 'Name', sub: 'Z to A' },
];

export const SEARCH_AGE_OPTIONS = Array.from({ length: 30 }, (_, i) => String(21 + i));

export const SEARCH_HEIGHT_OPTIONS = [
  { value: '147', label: "4'10\"" }, { value: '150', label: "4'11\"" },
  { value: '152', label: "5'0\"" }, { value: '155', label: "5'1\"" },
  { value: '157', label: "5'2\"" }, { value: '160', label: "5'3\"" },
  { value: '163', label: "5'4\"" }, { value: '165', label: "5'5\"" },
  { value: '168', label: "5'6\"" }, { value: '170', label: "5'7\"" },
  { value: '173', label: "5'8\"" }, { value: '175', label: "5'9\"" },
  { value: '178', label: "5'10\"" }, { value: '180', label: "5'11\"" },
  { value: '183', label: "6'0\"" }, { value: '185', label: "6'1\"" },
  { value: '188', label: "6'2\"" }, { value: '191', label: "6'3\"" },
];

export const SEARCH_CITY_OPTIONS = [
  'Mumbai', 'Delhi', 'Bangalore', 'Hyderabad', 'Chennai', 'Pune',
  'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat', 'Nagpur', 'Nashik',
];

export const SEARCH_OCCUPATION_OPTIONS = [
  'Business', 'Government Job', 'Private Job', 'Self-Employed', 'Professional',
];

export const SEARCH_INCOME_RANGE_OPTIONS = [
  'Below Rs5L', 'Rs5L-Rs10L', 'Rs10L-Rs20L', 'Rs20L-Rs50L', 'Rs50L+', 'No preference',
];

export const CURRENCY_OPTIONS = [
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'EUR', symbol: '€', label: 'EUR (€)' },
  { code: 'AED', symbol: 'AED', label: 'AED' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$)' },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$)' },
  { code: 'CHF', symbol: 'CHF', label: 'CHF' },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥)' },
  { code: 'QAR', symbol: 'QAR', label: 'QAR' },
  { code: 'SAR', symbol: 'SAR', label: 'SAR' },
  { code: 'NZD', symbol: 'NZ$', label: 'NZD (NZ$)' },
];

export {
  CURRENCY_OPTIONS as CURRENCY_CATALOG,
  POPULAR_CURRENCY_CODES,
  INDIA_LPA_QUICK_PICKS,
  getCurrencyOption,
  currencyUsesLpa,
  currencySymbol,
  sanitizeAmountInput,
  sanitizeLpaInput,
  parseAmountNumber,
  packageValueToStoredIncome,
  storedIncomeToPackageValue,
  formatPackageDisplay,
  sortedCurrencyOptions,
} from './currencyOptions';

export function formatMoney(amount, currency = 'INR') {
  if (amount === null || amount === undefined || amount === '') return '';
  const display = formatPackageDisplay(amount, currency);
  if (display) return display.label;
  const raw = String(amount).trim();
  if (!raw) return '';
  return `${getCurrencyOption(currency).symbol} ${raw}`.trim();
}

/** @deprecated Prefer formatFullLocation with city/state/country + Other fields */
export function formatCityCountry(city, country) {
  return formatFullLocation({ city, country });
}

/**
 * Display a family member name. When deceased, prefixes "Late."
 * (e.g. "Late. Suresh Deshmukh"). Strips a duplicated Late. already in the name.
 * Legacy 3-arg calls (title, name, isDeceased) ignore title.
 */
export function formatPersonName(a, b, c) {
  let name;
  let isDeceased = false;
  if (typeof b === 'boolean' || b == null) {
    name = a;
    isDeceased = Boolean(b);
  } else {
    // Legacy (title, name, isDeceased?) — title ignored
    name = b;
    isDeceased = Boolean(c);
  }
  const raw = String(name || '').trim().replace(/^(Late\.?)\s+/i, '').trim();
  if (!raw) return '';
  return isDeceased ? `Late. ${raw}` : raw;
}

/** Candidate/creator display name from separate first + last (legacy fullName fallback). */
export function formatCandidateDisplayName({
  firstName,
  lastName,
  fullName,
} = {}, fallback = 'Unnamed User') {
  const first = String(firstName || '').trim();
  const last = String(lastName || '').trim();
  const joined = [first, last].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  if (joined) return joined;
  const legacy = String(fullName || '').trim().replace(/\s+/g, ' ');
  return legacy || fallback;
}
