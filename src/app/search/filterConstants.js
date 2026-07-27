/** Shared empty filter shape for Search + saved presets. Keep in sync with backend sanitizer. */
export const EMPTY_FILTERS = {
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
  softExpandAge: false,
  softExpandLocation: false,
};

export const DEFAULT_FILTER_DRAFT = {
  ...EMPTY_FILTERS,
  ageMin: '21',
  ageMax: '50',
  heightMin: '147',
  heightMax: '191',
};

export const MAX_FILTER_PRESETS = 8;
