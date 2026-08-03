import { createHash } from 'crypto';

export const MAX_FILTER_PRESETS = 8;

const ARRAY_KEYS = [
  'locations',
  'countries',
  'marital',
  'gotra',
  'kuldevi',
  'education',
  'occupation',
  'empStatus',
  'workType',
] as const;

const STRING_KEYS = [
  'ageMin',
  'ageMax',
  'heightMin',
  'heightMax',
  'manglik',
  'income',
] as const;

export type SanitizedSearchFilters = {
  ageMin: string;
  ageMax: string;
  heightMin: string;
  heightMax: string;
  locations: string[];
  countries: string[];
  marital: string[];
  gotra: string[];
  kuldevi: string[];
  manglik: string;
  education: string[];
  occupation: string[];
  empStatus: string[];
  workType: string[];
  income: string;
};

export function emptySearchFilters(): SanitizedSearchFilters {
  return {
    ageMin: '',
    ageMax: '',
    heightMin: '',
    heightMax: '',
    locations: [],
    countries: [],
    marital: [],
    gotra: [],
    kuldevi: [],
    manglik: '',
    education: [],
    occupation: [],
    empStatus: [],
    workType: [],
    income: '',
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
