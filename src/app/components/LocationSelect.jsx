import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0, maxHeight: 224 });
  const rootRef = useRef(null);
  const menuRef = useRef(null);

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
      const t = e.target;
      if (rootRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!open || !rootRef.current) return undefined;
    const updatePos = () => {
      const rect = rootRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(140, Math.min(240, openUp ? spaceAbove - 8 : spaceBelow - 8));
      setMenuPos({
        top: openUp ? undefined : rect.bottom + 6,
        bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
        left: rect.left,
        width: rect.width,
        maxHeight,
      });
    };
    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [open, filtered.length, query]);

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
            : 'bg-[#F8F9FB] border-[#E5E7EB] text-[#1A1A1A] hover:border-[#6B1428] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10'
        }`}
      >
        <span className={`truncate ${display ? '' : 'text-[#9CA3AF]'}`}>{display || placeholder}</span>
        <ChevronDown className={`w-4 h-4 text-[#9CA3AF] flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && typeof document !== 'undefined'
        ? createPortal(
          <div
            ref={menuRef}
            id={listId}
            role="listbox"
            className="fixed z-[200] overflow-hidden rounded-2xl border border-[#E8DDD4] dark:border-border bg-white dark:bg-card shadow-[0_12px_32px_rgba(0,0,0,0.18)]"
            style={{
              top: menuPos.top,
              bottom: menuPos.bottom,
              left: menuPos.left,
              width: menuPos.width,
              maxHeight: menuPos.maxHeight,
            }}
          >
            <div className="p-2 border-b border-[#F0E8E0] dark:border-border">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9CA3AF]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] focus:outline-none focus:border-[#6B1428]"
                  autoFocus
                />
              </div>
            </div>
            <div className="overflow-y-auto py-1" style={{ maxHeight: Math.max(100, menuPos.maxHeight - 52) }}>
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[#9CA3AF]">{emptyMessage}</p>
              ) : (
                filtered.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="option"
                    aria-selected={value === opt}
                    onClick={() => {
                      onValueChange(opt);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 text-sm transition-colors ${
                      value === opt
                        ? 'text-[#6B1428] font-medium bg-[#6B142812]'
                        : 'text-[#374151] hover:bg-[#FDF8F3]'
                    }`}
                  >
                    {opt}
                  </button>
                ))
              )}
            </div>
          </div>,
          document.body,
        )
        : null}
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
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10"
            />
            <input
              type="text"
              value={fields.stateOther}
              onChange={(event) => onChange(`${prefix}StateOther`, event.target.value)}
              placeholder="State / province"
              aria-label={`Other ${prefix} state`}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10"
            />
            <input
              type="text"
              value={fields.countryOther}
              onChange={(event) => onChange(`${prefix}CountryOther`, event.target.value)}
              placeholder="Country"
              aria-label={`Other ${prefix} country`}
              className="w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10"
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
          <button
            type="button"
            onClick={useManualEntry}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] hover:underline"
          >
            Others — enter city manually
          </button>
        </>
      )}
    </div>
  );
}

export { SearchableSelect };
