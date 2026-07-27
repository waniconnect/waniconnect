import { EMPTY_FILTERS } from './filterConstants';

const ARRAY_KEYS = [
  'locations',
  'countries',
  'marital',
  'gotra',
  'kuldevi',
  'complexion',
  'bloodGroup',
  'education',
  'occupation',
  'empStatus',
  'diet',
  'hobbies',
  'familyType',
];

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
];

export function sanitizeFilters(input) {
  const src = input && typeof input === 'object' ? input : {};
  const out = { ...EMPTY_FILTERS };
  for (const key of STRING_KEYS) {
    out[key] = src[key] == null ? '' : String(src[key]).trim();
  }
  for (const key of ARRAY_KEYS) {
    out[key] = Array.isArray(src[key])
      ? src[key].map((v) => String(v ?? '').trim()).filter(Boolean).slice(0, 50)
      : [];
  }
  out.softExpandAge = Boolean(src.softExpandAge);
  out.softExpandLocation = Boolean(src.softExpandLocation);
  return out;
}

export function isFiltersEmpty(filters) {
  const f = sanitizeFilters(filters);
  return (
    !f.ageMin &&
    !f.ageMax &&
    !f.heightMin &&
    !f.heightMax &&
    !f.manglik &&
    !f.income &&
    !f.smoking &&
    !f.drinking &&
    !f.exercise &&
    ARRAY_KEYS.every((key) => f[key].length === 0)
  );
}

export function summarizeFilters(filters) {
  const f = sanitizeFilters(filters);
  const parts = [];
  if (f.ageMin || f.ageMax) parts.push(`Age ${f.ageMin || 'Any'}-${f.ageMax || 'Any'}`);
  if (f.locations.length) parts.push(f.locations.slice(0, 2).join(', '));
  if (f.countries.length) parts.push(f.countries.slice(0, 2).join(', '));
  if (f.marital.length) parts.push(f.marital[0]);
  if (f.education.length) parts.push(f.education[0]);
  if (f.gotra.length) parts.push(f.gotra[0]);
  if (f.diet.length) parts.push(f.diet[0]);
  if (!parts.length && !isFiltersEmpty(f)) parts.push('Custom filters');
  return parts.slice(0, 3).join(' | ') || 'Filters';
}

export function defaultPresetName(filters) {
  const summary = summarizeFilters(filters);
  return summary.slice(0, 80);
}

export function lastAppliedStorageKey(userId) {
  return `wani_search_last_filters_${userId || 'anon'}`;
}

export function savedFiltersStorageKey(userId) {
  return `wani_search_saved_filters_${userId || 'anon'}`;
}

export function loadLastAppliedFilters(userId) {
  try {
    const raw = localStorage.getItem(lastAppliedStorageKey(userId));
    if (!raw) return null;
    return sanitizeFilters(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLastAppliedFilters(userId, filters) {
  try {
    localStorage.setItem(lastAppliedStorageKey(userId), JSON.stringify(sanitizeFilters(filters)));
  } catch {
    /* ignore quota */
  }
}

export function clearLastAppliedFilters(userId) {
  try {
    localStorage.removeItem(lastAppliedStorageKey(userId));
  } catch {
    /* ignore */
  }
}

export function loadSavedFilters(userId) {
  try {
    const raw = localStorage.getItem(savedFiltersStorageKey(userId));
    if (!raw) return null;
    const parsed = sanitizeFilters(JSON.parse(raw));
    return isFiltersEmpty(parsed) ? null : parsed;
  } catch {
    return null;
  }
}

export function saveSavedFilters(userId, filters) {
  try {
    const next = sanitizeFilters(filters);
    if (isFiltersEmpty(next)) {
      localStorage.removeItem(savedFiltersStorageKey(userId));
      return;
    }
    localStorage.setItem(savedFiltersStorageKey(userId), JSON.stringify(next));
  } catch {
    /* ignore quota */
  }
}

export function clearSavedFilters(userId) {
  try {
    localStorage.removeItem(savedFiltersStorageKey(userId));
  } catch {
    /* ignore */
  }
}

export function filtersAreEqual(a, b) {
  return JSON.stringify(sanitizeFilters(a)) === JSON.stringify(sanitizeFilters(b));
}

