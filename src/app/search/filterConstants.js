/** Shared empty filter shape for Search + saved presets. Keep in sync with backend sanitizer. */
export const EMPTY_FILTERS = {
  ageMin: '',
  ageMax: '',
  heightMin: '',
  heightMax: '',
  /** Lives or works in (merged current + work city) */
  locations: [],
  /** Work from Office / Hybrid / WFH */
  workType: [],
  countries: [],
  marital: [],
  gotra: [],
  kuldevi: [],
  education: [],
  empStatus: [],
  income: '',
};

export const DEFAULT_FILTER_DRAFT = {
  ...EMPTY_FILTERS,
  ageMin: '21',
  ageMax: '50',
  heightMin: '147',
  heightMax: '191',
};

export const MAX_FILTER_PRESETS = 8;
