import { Country, State, City } from 'country-state-city';

export const LOCATION_OTHER = 'Other';

let countriesCache = null;

export function getAllCountries() {
  if (!countriesCache) {
    countriesCache = Country.getAllCountries()
      .map((c) => ({ name: c.name, isoCode: c.isoCode }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  return countriesCache;
}

export function getCountryNames() {
  return getAllCountries().map((c) => c.name);
}

export function findCountryByName(name) {
  if (!name || name === LOCATION_OTHER) return null;
  return getAllCountries().find((c) => c.name === name) || null;
}

export function getStateNamesForCountry(countryName) {
  const country = findCountryByName(countryName);
  if (!country) return [];
  return State.getStatesOfCountry(country.isoCode)
    .map((s) => s.name)
    .sort((a, b) => a.localeCompare(b));
}

export function getCityNamesForLocation(countryName, stateName) {
  const country = findCountryByName(countryName);
  if (!country) return [];

  if (!stateName || stateName === LOCATION_OTHER) {
    const cities = City.getCitiesOfCountry(country.isoCode) || [];
    return [...new Set(cities.map((c) => c.name))].sort((a, b) => a.localeCompare(b));
  }

  const state = State.getStatesOfCountry(country.isoCode).find((s) => s.name === stateName);
  if (!state) {
    const cities = City.getCitiesOfCountry(country.isoCode) || [];
    return [...new Set(cities.map((c) => c.name))].sort((a, b) => a.localeCompare(b));
  }

  const cities = City.getCitiesOfState(country.isoCode, state.isoCode) || [];
  return [...new Set(cities.map((c) => c.name))].sort((a, b) => a.localeCompare(b));
}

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
  };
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
}
