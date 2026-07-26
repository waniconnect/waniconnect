import { City, Country, State } from 'country-state-city';

let searchableCitiesCache = null;

/** Full city catalog used by autocomplete and auto-resolution. */
export function getSearchableCities() {
  if (searchableCitiesCache) return searchableCitiesCache;

  const countryNames = new Map(Country.getAllCountries().map((country) => [country.isoCode, country.name]));
  const stateNames = new Map(
    State.getAllStates().map((state) => [`${state.countryCode}:${state.isoCode}`, state.name]),
  );

  searchableCitiesCache = City.getAllCities().map((city) => {
    const state = stateNames.get(`${city.countryCode}:${city.stateCode}`) || '';
    const country = countryNames.get(city.countryCode) || city.countryCode;
    const label = [city.name, state, country].filter(Boolean).join(', ');
    return {
      city: city.name,
      state,
      country,
      latitude: Number(city.latitude),
      longitude: Number(city.longitude),
      label,
      search: label.toLowerCase(),
    };
  });

  return searchableCitiesCache;
}

export function normalizeLocationQuery(text) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/[./]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Resolve free-text place names (from biodata OCR) to a canonical city row.
 * - high: unique exact / disambiguated match — safe to auto-apply
 * - low: multiple candidates — user must confirm in autocomplete
 * - none: no usable match
 */
export function resolveLocationText(rawText) {
  const text = String(rawText || '').trim();
  if (text.length < 2) {
    return { confidence: 'none', match: null, candidates: [] };
  }

  const normalized = normalizeLocationQuery(text);
  const parts = text.split(',').map((part) => part.trim()).filter(Boolean);
  const cityHint = parts[0] || text;
  const stateHint = parts[1] || '';
  const countryHint = parts[2] || '';
  const cityNorm = normalizeLocationQuery(cityHint);
  const stateNorm = normalizeLocationQuery(stateHint);
  const countryNorm = normalizeLocationQuery(countryHint);
  const cities = getSearchableCities();

  const labelExact = cities.filter((city) => city.search === normalized);
  if (labelExact.length === 1) {
    return { confidence: 'high', match: labelExact[0], candidates: labelExact };
  }

  let matches = cities.filter((city) => city.city.toLowerCase() === cityNorm);

  if (matches.length > 1 && stateNorm) {
    const byState = matches.filter((city) => {
      const state = city.state.toLowerCase();
      return state === stateNorm || state.includes(stateNorm) || stateNorm.includes(state);
    });
    if (byState.length) matches = byState;
  }

  if (matches.length > 1 && countryNorm) {
    const byCountry = matches.filter((city) => {
      const country = city.country.toLowerCase();
      return country === countryNorm || country.includes(countryNorm) || countryNorm.includes(country);
    });
    if (byCountry.length) matches = byCountry;
  }

  if (matches.length === 1) {
    return { confidence: 'high', match: matches[0], candidates: matches };
  }

  if (cityNorm.length >= 3) {
    let prefix = cities.filter((city) => city.city.toLowerCase().startsWith(cityNorm));
    if (stateNorm) {
      const byState = prefix.filter((city) => {
        const state = city.state.toLowerCase();
        return state.includes(stateNorm) || stateNorm.includes(state);
      });
      if (byState.length) prefix = byState;
    }
    if (prefix.length === 1) {
      return { confidence: 'high', match: prefix[0], candidates: prefix };
    }
    if (prefix.length > 1 && prefix.length <= 8) {
      return { confidence: 'low', match: null, candidates: prefix.slice(0, 8) };
    }
  }

  if (matches.length > 1) {
    return { confidence: 'low', match: null, candidates: matches.slice(0, 8) };
  }

  return { confidence: 'none', match: null, candidates: [] };
}
