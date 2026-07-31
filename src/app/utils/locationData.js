export const LOCATION_OTHER = 'Other';

export function resolveLocationPart(value, other) {
  if (!value) return '';
  if (value === LOCATION_OTHER) return String(other || '').trim();
  return String(value).trim();
}

export function formatFullLocation({
  city,
  cityOther,
  state,
  stateOther,
  country,
  countryOther,
} = {}) {
  const parts = [
    resolveLocationPart(city, cityOther),
    resolveLocationPart(state, stateOther),
    resolveLocationPart(country, countryOther),
  ].filter(Boolean);
  return parts.join(', ');
}

export function emptyLocationFields(prefix) {
  return {
    [`${prefix}Country`]: '',
    [`${prefix}CountryOther`]: '',
    [`${prefix}State`]: '',
    [`${prefix}StateOther`]: '',
    [`${prefix}City`]: '',
    [`${prefix}CityOther`]: '',
    [`${prefix}Latitude`]: null,
    [`${prefix}Longitude`]: null,
  };
}

function assignCoordPair(target, prefix, source) {
  const latKey = `${prefix}Latitude`;
  const lngKey = `${prefix}Longitude`;
  const lat = source[latKey];
  const lng = source[lngKey];
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    target[latKey] = lat;
    target[lngKey] = lng;
  } else if (lat === null && lng === null) {
    target[latKey] = null;
    target[lngKey] = null;
  }
}

export function assignLocationPayload(target, prefix, source) {
  [
    `${prefix}Country`,
    `${prefix}CountryOther`,
    `${prefix}State`,
    `${prefix}StateOther`,
    `${prefix}City`,
    `${prefix}CityOther`,
  ].forEach((key) => {
    if (source[key]) target[key] = source[key];
  });
  assignCoordPair(target, prefix, source);
}

/** @deprecated Use listLocationCountries() from locationsService — kept for sync call sites during migration. */
export function getCountryNames() {
  return [];
}

/** @deprecated Cascading CSC lists removed — LocationSelect uses city autocomplete only. */
export function getStateNamesForCountry() {
  return [];
}

/** @deprecated Cascading CSC lists removed — LocationSelect uses city autocomplete only. */
export function getCityNamesForLocation() {
  return [];
}
