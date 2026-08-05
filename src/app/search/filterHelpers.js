import { EMPTY_FILTERS } from './filterConstants';

const ARRAY_KEYS = [
  'locations',
  'workType',
  'countries',
  'marital',
  'gotra',
  'kuldevi',
  'education',
  'empStatus',
];

const STRING_KEYS = [
  'ageMin',
  'ageMax',
  'heightMin',
  'heightMax',
  'income',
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
  return out;
}

export function isFiltersEmpty(filters) {
  const f = sanitizeFilters(filters);
  return (
    !f.ageMin &&
    !f.ageMax &&
    !f.heightMin &&
    !f.heightMax &&
    !f.income &&
    ARRAY_KEYS.every((key) => f[key].length === 0)
  );
}

export function summarizeFilters(filters, labels = {}) {
  const any = labels.any || 'Any';
  const age = labels.age || 'Age';
  const livesWorks = labels.livesWorks || 'Lives/works';
  const custom = labels.custom || 'Custom filters';
  const filtersWord = labels.filters || 'Filters';
  const f = sanitizeFilters(filters);
  const parts = [];
  if (f.ageMin || f.ageMax) parts.push(`${age} ${f.ageMin || any}-${f.ageMax || any}`);
  if (f.locations.length) parts.push(`${livesWorks}: ${f.locations.slice(0, 2).join(', ')}`);
  if (f.workType.length) parts.push(f.workType[0]);
  if (f.income) parts.push(f.income);
  if (f.marital.length) parts.push(f.marital[0]);
  if (f.education.length) parts.push(f.education[0]);
  if (f.countries.length) parts.push(f.countries.slice(0, 2).join(', '));
  if (!parts.length && !isFiltersEmpty(f)) parts.push(custom);
  return parts.slice(0, 3).join(' · ') || filtersWord;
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

export function formatRangeSummary(minVal, maxVal, options, unitSuffix = '', labels = {}) {
  const any = labels.any || 'Any';
  const labelFor = (v) => {
    if (!v) return null;
    const hit = (options || []).find((o) => String(typeof o === 'object' ? o.value : o) === String(v));
    if (!hit) return `${v}${unitSuffix}`;
    return typeof hit === 'object' ? hit.label : `${hit}${unitSuffix}`;
  };
  const a = labelFor(minVal);
  const b = labelFor(maxVal);
  if (!a && !b) return any;
  if (a && b) return `${a} – ${b}`;
  if (a) return `${a}+`;
  return labels.upTo ? labels.upTo(b) : `Up to ${b}`;
}

export function formatListSummary(values, emptyLabel = 'Any') {
  if (!Array.isArray(values) || !values.length) return emptyLabel;
  if (values.length === 1) return values[0];
  if (values.length === 2) return values.join(', ');
  return `${values[0]} +${values.length - 1}`;
}
