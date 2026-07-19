import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import {
  LOCATION_OTHER,
  getCountryNames,
  getStateNamesForCountry,
  getCityNamesForLocation,
} from '../utils/locationData';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
}

function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder,
  disabled = false,
  emptyMessage = 'No matches found',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const rootRef = useRef(null);

  const allOptions = useMemo(() => {
    const base = [...options];
    if (!base.includes(LOCATION_OTHER)) base.push(LOCATION_OTHER);
    return base;
  }, [options]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOptions.slice(0, 200);
    return allOptions.filter((o) => o.toLowerCase().includes(q)).slice(0, 200);
  }, [allOptions, query]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const display = value || '';

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 py-3 px-4 rounded-xl border text-sm text-left transition-all ${
          disabled
            ? 'bg-[#F3F4F6] border-[#E5E7EB] text-[#9CA3AF] cursor-not-allowed'
            : 'bg-[#F8F9FB] border-[#E5E7EB] text-[#1A1A1A] hover:border-[#6C5CE7] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10'
        }`}
      >
        <span className={`truncate ${display ? '' : 'text-[#9CA3AF]'}`}>{display || placeholder}</span>
        <ChevronDown className={`w-4 h-4 text-[#9CA3AF] flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-[#E5E7EB] rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden">
          <div className="p-2 border-b border-[#F3F4F6]">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9CA3AF]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7]"
                autoFocus
              />
            </div>
          </div>
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-xs text-[#9CA3AF]">{emptyMessage}</p>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onValueChange(opt);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-[#F5F3FF] transition-colors ${
                    value === opt ? 'text-[#6C5CE7] font-medium bg-[#F5F3FF]' : 'text-[#374151]'
                  }`}
                >
                  {opt}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CityField({ prefix, state, city, cityOther, cityOptions, set }) {
  if (state === LOCATION_OTHER) {
    return (
      <input
        type="text"
        value={cityOther}
        onChange={(e) => set(`${prefix}CityOther`, e.target.value)}
        placeholder="Enter city"
        className={inputCls}
      />
    );
  }

  if (cityOptions.length > 0) {
    return (
      <>
        <SearchableSelect
          value={city}
          onValueChange={(next) => {
            set(`${prefix}City`, next);
            set(`${prefix}CityOther`, '');
          }}
          options={cityOptions}
          placeholder="Select city"
        />
        {city === LOCATION_OTHER && (
          <input
            type="text"
            value={cityOther}
            onChange={(e) => set(`${prefix}CityOther`, e.target.value)}
            placeholder="Enter city"
            className={`${inputCls} mt-2`}
          />
        )}
      </>
    );
  }

  return (
    <input
      type="text"
      value={cityOther || city}
      onChange={(e) => {
        set(`${prefix}City`, LOCATION_OTHER);
        set(`${prefix}CityOther`, e.target.value);
      }}
      placeholder="Enter city"
      className={inputCls}
    />
  );
}

export function LocationSelect({ prefix, values, onChange, className = '' }) {
  const country = values[`${prefix}Country`] || '';
  const countryOther = values[`${prefix}CountryOther`] || '';
  const state = values[`${prefix}State`] || '';
  const stateOther = values[`${prefix}StateOther`] || '';
  const city = values[`${prefix}City`] || '';
  const cityOther = values[`${prefix}CityOther`] || '';

  const set = (field, value) => onChange(field, value);

  const countryOptions = useMemo(() => getCountryNames(), []);
  const stateOptions = useMemo(
    () => (country && country !== LOCATION_OTHER ? getStateNamesForCountry(country) : []),
    [country],
  );
  const cityOptions = useMemo(() => {
    if (!country || country === LOCATION_OTHER) return [];
    if (state && state !== LOCATION_OTHER) return getCityNamesForLocation(country, state);
    if (stateOptions.length === 0) return getCityNamesForLocation(country, '');
    return [];
  }, [country, state, stateOptions.length]);

  const handleCountryChange = (next) => {
    set(`${prefix}Country`, next);
    set(`${prefix}CountryOther`, '');
    set(`${prefix}State`, '');
    set(`${prefix}StateOther`, '');
    set(`${prefix}City`, '');
    set(`${prefix}CityOther`, '');
  };

  const handleStateChange = (next) => {
    set(`${prefix}State`, next);
    set(`${prefix}StateOther`, '');
    set(`${prefix}City`, '');
    set(`${prefix}CityOther`, '');
  };

  const showStateSelect = country && country !== LOCATION_OTHER && stateOptions.length > 0;
  const showCitySelect = country && country !== LOCATION_OTHER && (showStateSelect ? Boolean(state) : true);

  if (country === LOCATION_OTHER) {
    return (
      <div className={`space-y-3 ${className}`}>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Country</Label>
            <SearchableSelect value={country} onValueChange={handleCountryChange} options={countryOptions} placeholder="Select country" />
          </div>
          <div className="col-span-2">
            <input type="text" value={countryOther} onChange={(e) => set(`${prefix}CountryOther`, e.target.value)} placeholder="Enter country name" className={inputCls} />
          </div>
          <div>
            <Label>State / Province</Label>
            <input type="text" value={stateOther} onChange={(e) => set(`${prefix}StateOther`, e.target.value)} placeholder="State" className={inputCls} />
          </div>
          <div>
            <Label>City</Label>
            <input type="text" value={cityOther} onChange={(e) => set(`${prefix}CityOther`, e.target.value)} placeholder="City" className={inputCls} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Country</Label>
          <SearchableSelect value={country} onValueChange={handleCountryChange} options={countryOptions} placeholder="Select country" />
        </div>

        {showStateSelect ? (
          <div>
            <Label>State / Province</Label>
            <SearchableSelect value={state} onValueChange={handleStateChange} options={stateOptions} placeholder="Select state" />
            {state === LOCATION_OTHER && (
              <input type="text" value={stateOther} onChange={(e) => set(`${prefix}StateOther`, e.target.value)} placeholder="Enter state" className={`${inputCls} mt-2`} />
            )}
          </div>
        ) : showCitySelect ? (
          <div>
            <Label>City</Label>
            <CityField prefix={prefix} state={state} city={city} cityOther={cityOther} cityOptions={cityOptions} set={set} />
          </div>
        ) : (
          <div />
        )}
      </div>

      {showStateSelect && showCitySelect && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>City</Label>
            <CityField prefix={prefix} state={state} city={city} cityOther={cityOther} cityOptions={cityOptions} set={set} />
          </div>
        </div>
      )}
    </div>
  );
}

export { SearchableSelect };
