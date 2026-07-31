import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { LOCATION_OTHER, resolveLocationPart } from '../utils/locationData';
import { CityAutocomplete } from './CityAutocomplete';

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

export function LocationSelect({
  prefix,
  values,
  onChange,
  className = '',
  placeholder = 'Type to search your city',
}) {
  const fields = {
    country: values[`${prefix}Country`] || '',
    countryOther: values[`${prefix}CountryOther`] || '',
    state: values[`${prefix}State`] || '',
    stateOther: values[`${prefix}StateOther`] || '',
    city: values[`${prefix}City`] || '',
    cityOther: values[`${prefix}CityOther`] || '',
  };
  const displayValue = resolveLocationPart(fields.city, fields.cityOther);
  const [manualMode, setManualMode] = useState(
    fields.country === LOCATION_OTHER
      || fields.state === LOCATION_OTHER
      || fields.city === LOCATION_OTHER,
  );

  useEffect(() => {
    if (
      fields.country === LOCATION_OTHER
      || fields.state === LOCATION_OTHER
      || fields.city === LOCATION_OTHER
    ) {
      setManualMode(true);
    }
  }, [fields.country, fields.state, fields.city]);

  const clear = () => {
    onChange(`${prefix}Country`, '');
    onChange(`${prefix}CountryOther`, '');
    onChange(`${prefix}State`, '');
    onChange(`${prefix}StateOther`, '');
    onChange(`${prefix}City`, '');
    onChange(`${prefix}CityOther`, '');
    onChange(`${prefix}Latitude`, null);
    onChange(`${prefix}Longitude`, null);
  };

  const useManualEntry = () => {
    clear();
    onChange(`${prefix}Country`, LOCATION_OTHER);
    onChange(`${prefix}State`, LOCATION_OTHER);
    onChange(`${prefix}City`, LOCATION_OTHER);
    onChange(`${prefix}Latitude`, null);
    onChange(`${prefix}Longitude`, null);
    setManualMode(true);
  };

  const useAutocomplete = () => {
    clear();
    setManualMode(false);
  };

  return (
    <div className={className}>
      {manualMode ? (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={fields.cityOther}
              onChange={(event) => onChange(`${prefix}CityOther`, event.target.value)}
              placeholder="City / town"
              aria-label={`Other ${prefix} city`}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10"
            />
            <input
              type="text"
              value={fields.stateOther}
              onChange={(event) => onChange(`${prefix}StateOther`, event.target.value)}
              placeholder="State / province"
              aria-label={`Other ${prefix} state`}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10"
            />
            <input
              type="text"
              value={fields.countryOther}
              onChange={(event) => onChange(`${prefix}CountryOther`, event.target.value)}
              placeholder="Country"
              aria-label={`Other ${prefix} country`}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10"
            />
          </div>
          <button type="button" onClick={useAutocomplete} className="text-xs font-semibold text-[#6B1428] hover:underline">
            Search a listed city instead
          </button>
        </div>
      ) : (
        <>
          <CityAutocomplete
            value={displayValue}
            placeholder={placeholder}
            ariaLabel={`Search ${prefix} location`}
            onClear={clear}
            onSelect={(location) => {
              onChange(`${prefix}Country`, location.country);
              onChange(`${prefix}CountryOther`, '');
              onChange(`${prefix}State`, location.state);
              onChange(`${prefix}StateOther`, '');
              onChange(`${prefix}City`, location.city);
              onChange(`${prefix}CityOther`, '');
              onChange(
                `${prefix}Latitude`,
                Number.isFinite(location.latitude) ? location.latitude : null,
              );
              onChange(
                `${prefix}Longitude`,
                Number.isFinite(location.longitude) ? location.longitude : null,
              );
            }}
          />
          <button type="button" onClick={useManualEntry} className="mt-2 text-xs font-semibold text-[#6B1428] hover:underline">
            Can&apos;t find this location? Enter it manually
          </button>
        </>
      )}
    </div>
  );
}

export { SearchableSelect };
