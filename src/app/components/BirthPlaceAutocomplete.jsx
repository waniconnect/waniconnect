import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { City, Country, State } from 'country-state-city';

const inputCls = 'w-full py-3 pl-10 pr-10 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

let searchableCitiesCache = null;

function getSearchableCities() {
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

export function BirthPlaceAutocomplete({
  value = '',
  latitude = null,
  longitude = null,
  onChange,
  placeholder = 'Type at least 3 characters, e.g. Pune',
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) setQuery(value || '');
  }, [value, open]);

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const suggestions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (normalized.length < 3 || (value && normalized === value.toLowerCase())) return [];

    const startsWith = [];
    const contains = [];
    for (const city of getSearchableCities()) {
      if (city.search.startsWith(normalized)) startsWith.push(city);
      else if (city.search.includes(normalized)) contains.push(city);
      if (startsWith.length >= 20) break;
    }
    return [...startsWith, ...contains].slice(0, 20);
  }, [query, value]);

  const selectCity = (city) => {
    setQuery(city.label);
    setOpen(false);
    onChange({
      birthPlace: city.label,
      birthLatitude: Number.isFinite(city.latitude) ? city.latitude : null,
      birthLongitude: Number.isFinite(city.longitude) ? city.longitude : null,
    });
  };

  const clear = () => {
    setQuery('');
    setOpen(false);
    onChange({ birthPlace: '', birthLatitude: null, birthLongitude: null });
  };

  const hasSelection = Boolean(value && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)));

  return (
    <div ref={rootRef} className="relative">
      <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none z-10" />
      <input
        type="text"
        value={query}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          setOpen(next.trim().length >= 3);
          if (value || latitude != null || longitude != null) {
            onChange({ birthPlace: '', birthLatitude: null, birthLongitude: null });
          }
        }}
        onFocus={() => query.trim().length >= 3 && setOpen(true)}
        placeholder={placeholder}
        className={inputCls}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
      />
      {query && (
        <button
          type="button"
          onClick={clear}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9CA3AF] hover:text-[#374151]"
          aria-label="Clear birth place"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      {hasSelection && !open && (
        <Check className="absolute right-10 top-1/2 -translate-y-1/2 w-4 h-4 text-[#22C55E]" />
      )}

      {open && (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.14)]">
          <div className="flex items-center gap-2 border-b border-[#F3F4F6] px-3 py-2 text-xs text-[#6B7280]">
            <Search className="w-3.5 h-3.5" />
            Select the correct city, state and country
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {query.trim().length < 3 ? (
              <p className="px-3 py-3 text-xs text-[#9CA3AF]">Enter at least 3 characters.</p>
            ) : suggestions.length === 0 ? (
              <p className="px-3 py-3 text-xs text-[#9CA3AF]">No matching city found. Try a nearby major city.</p>
            ) : (
              suggestions.map((city) => (
                <button
                  key={`${city.label}:${city.latitude}:${city.longitude}`}
                  type="button"
                  onClick={() => selectCity(city)}
                  className="w-full px-3 py-2.5 text-left hover:bg-[#F5F3FF] transition-colors"
                >
                  <span className="block text-sm font-medium text-[#1A1A1A]">{city.city}</span>
                  <span className="block text-xs text-[#6B7280]">
                    {[city.state, city.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
