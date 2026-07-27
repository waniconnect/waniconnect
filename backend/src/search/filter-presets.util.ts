import { createHash } from 'crypto';

export const MAX_FILTER_PRESETS = 8;

const ARRAY_KEYS = [
  'locations',
  'invitationCities',
  'countries',
  'marital',
  'gotra',
  'kuldevi',
  'complexion',
  'bloodGroup',
  'education',
  'occupation',
  'empStatus',
  'workType',
  'diet',
  'hobbies',
  'familyType',
] as const;

const STRING_KEYS = [
  'ageMin',
  'ageMax',
  'heightMin',
  'heightMax',
  'manglik',
  'income',
  'smoking',
  'drinking',
  'exercise',
] as const;

export type SanitizedSearchFilters = {
  ageMin: string;
  ageMax: string;
  heightMin: string;
  heightMax: string;
  locations: string[];
  invitationCities: string[];
  countries: string[];
  marital: string[];
  gotra: string[];
  kuldevi: string[];
  manglik: string;
  complexion: string[];
  bloodGroup: string[];
  education: string[];
  occupation: string[];
  empStatus: string[];
  workType: string[];
  income: string;
  diet: string[];
  smoking: string;
  drinking: string;
  exercise: string;
  hobbies: string[];
  familyType: string[];
};

export function emptySearchFilters(): SanitizedSearchFilters {
  return {
    ageMin: '',
    ageMax: '',
    heightMin: '',
    heightMax: '',
    locations: [],
    invitationCities: [],
    countries: [],
    marital: [],
    gotra: [],
    kuldevi: [],
    manglik: '',
    complexion: [],
    bloodGroup: [],
    education: [],
    occupation: [],
    empStatus: [],
    workType: [],
    income: '',
    diet: [],
    smoking: '',
    drinking: '',
    exercise: '',
    hobbies: [],
    familyType: [],
  };
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item ?? '').trim())
    .filter(Boolean)
    .slice(0, 50);
}

function asString(value: unknown): string {
  if (value == null) return '';
  return String(value).trim();
}

export function sanitizeSearchFilters(input: unknown): SanitizedSearchFilters {
  const src = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const out = emptySearchFilters();

  for (const key of STRING_KEYS) {
    out[key] = asString(src[key]);
  }
  for (const key of ARRAY_KEYS) {
    out[key] = asStringArray(src[key]);
  }

  // Older presets stored work city under workLocations — map to invitation cities.
  if (!out.invitationCities.length) {
    out.invitationCities = asStringArray(src.workLocations);
  }

  return out;
}

export function isSearchFiltersEmpty(filters: SanitizedSearchFilters): boolean {
  return (
    !filters.ageMin &&
    !filters.ageMax &&
    !filters.heightMin &&
    !filters.heightMax &&
    !filters.manglik &&
    !filters.income &&
    !filters.smoking &&
    !filters.drinking &&
    !filters.exercise &&
    ARRAY_KEYS.every((key) => filters[key].length === 0)
  );
}

export function fingerprintSearchFilters(filters: SanitizedSearchFilters): string {
  const normalized: Record<string, unknown> = {};
  for (const key of STRING_KEYS) {
    normalized[key] = filters[key] || '';
  }
  for (const key of ARRAY_KEYS) {
    normalized[key] = [...filters[key]].map(String).sort();
  }
  const payload = JSON.stringify(normalized);
  return createHash('sha256').update(payload).digest('hex');
}
