import {
  PARTNER_EXPECTATION_CATEGORIES,
  PARTNER_PREFERENCE_OPTIONS,
  HEIGHTS,
  MARITAL_STATUS_OPTIONS,
  EDUCATION_LEVEL_OPTIONS,
  SEARCH_CITY_OPTIONS,
} from '../../config/constants';

export { PARTNER_EXPECTATION_CATEGORIES, PARTNER_PREFERENCE_OPTIONS };

/** Flat list used by legacy MultiSelect fallbacks. */
export const PARTNER_PREF_OPTIONS = PARTNER_PREFERENCE_OPTIONS;

export function emptyPartnerFit() {
  return {
    prefAgeMin: '',
    prefAgeMax: '',
    prefHeightMin: '',
    prefHeightMax: '',
    prefIncomeMinLpa: '',
    prefMaritalStatuses: [],
    prefEducationLevels: [],
    prefLocations: [],
  };
}

export function partnerFitFromProfile(p = {}) {
  return {
    prefAgeMin: p.prefAgeMin != null ? String(p.prefAgeMin) : '',
    prefAgeMax: p.prefAgeMax != null ? String(p.prefAgeMax) : '',
    prefHeightMin: p.prefHeightMin || '',
    prefHeightMax: p.prefHeightMax || '',
    prefIncomeMinLpa: p.prefIncomeMinLpa != null ? String(p.prefIncomeMinLpa) : '',
    prefMaritalStatuses: Array.isArray(p.prefMaritalStatuses) ? p.prefMaritalStatuses : [],
    prefEducationLevels: Array.isArray(p.prefEducationLevels) ? p.prefEducationLevels : [],
    prefLocations: Array.isArray(p.prefLocations) ? p.prefLocations : [],
  };
}

export function partnerPreferencesDone(f) {
  if (Array.isArray(f?.expectations) && f.expectations.length > 0) return true;
  if (f?.expectationsOther?.trim()) return true;
  if (f?.prefAgeMin || f?.prefAgeMax) return true;
  if (f?.prefHeightMin || f?.prefHeightMax) return true;
  if (f?.prefIncomeMinLpa) return true;
  if (Array.isArray(f?.prefMaritalStatuses) && f.prefMaritalStatuses.length > 0) return true;
  if (Array.isArray(f?.prefEducationLevels) && f.prefEducationLevels.length > 0) return true;
  if (Array.isArray(f?.prefLocations) && f.prefLocations.length > 0) return true;
  return false;
}

export function parseOptionalInt(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function parseOptionalFloat(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function getPartnerFitPayload(data = {}) {
  return {
    prefAgeMin: parseOptionalInt(data.prefAgeMin),
    prefAgeMax: parseOptionalInt(data.prefAgeMax),
    prefHeightMin: data.prefHeightMin || null,
    prefHeightMax: data.prefHeightMax || null,
    prefIncomeMinLpa: parseOptionalFloat(data.prefIncomeMinLpa),
    prefMaritalStatuses: Array.isArray(data.prefMaritalStatuses) ? data.prefMaritalStatuses : [],
    prefEducationLevels: Array.isArray(data.prefEducationLevels) ? data.prefEducationLevels : [],
    prefLocations: Array.isArray(data.prefLocations) ? data.prefLocations : [],
  };
}

export function toggleCategorisedExpectation(current, option, category) {
  const selected = Array.isArray(current) ? [...current] : [];
  const idx = selected.indexOf(option);
  if (idx >= 0) {
    selected.splice(idx, 1);
    return selected;
  }
  const inCategory = selected.filter((v) => category.options.includes(v));
  if (inCategory.length >= category.max) return selected;
  selected.push(option);
  return selected;
}

export const PARTNER_FIT_EDUCATION_MAX = 2;
export const PARTNER_FIT_LOCATION_MAX = 3;

export function toggleCappedMulti(current, value, max) {
  const cur = Array.isArray(current) ? [...current] : [];
  const idx = cur.indexOf(value);
  if (idx >= 0) {
    cur.splice(idx, 1);
    return cur;
  }
  if (cur.length >= max) return cur;
  cur.push(value);
  return cur;
}

export const PARTNER_FIT_HEIGHT_OPTIONS = HEIGHTS;
export const PARTNER_FIT_MARITAL_OPTIONS = MARITAL_STATUS_OPTIONS;
export const PARTNER_FIT_EDUCATION_OPTIONS = EDUCATION_LEVEL_OPTIONS;
export const PARTNER_FIT_LOCATION_OPTIONS = SEARCH_CITY_OPTIONS;
