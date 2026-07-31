import { useEffect, useRef, useState } from 'react';
import { Check, MapPin, Search, X } from 'lucide-react';
import { searchCities } from '../utils/locationResolve';

const DEBOUNCE_MS = 250;
const inputCls = 'w-full py-3 pl-10 pr-10 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] dark:border-border dark:bg-muted dark:text-foreground focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all';

/** City picker with live DB search. Suggestions show city name only (no state/country). */
export function CityOnlyAutocomplete({
  value = '',
  onChange,
  placeholder = 'Type at least 2 characters, e.g. Pune',
  ariaLabel = 'City',
}) {
  const [query, setQuery] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const rootRef = useRef(null);
  const queryRef = useRef(query);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  queryRef.current = query;
  valueRef.current = value;
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!focused) setQuery(value || '');
  }, [value, focused]);

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
        setFocused(false);
        const next = String(queryRef.current || '').trim();
        if (next !== String(valueRef.current || '').trim()) {
          onChangeRef.current?.(next, null);
        }
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();
  }, []);

  function runSearch(nextQuery) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();
    const q = String(nextQuery || '').trim();
    if (q.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const rows = await searchCities(q, { limit: 20, signal: controller.signal });
        if (controller.signal.aborted) return;
        setSuggestions(rows);
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || controller.signal.aborted) return;
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
  }

  const trimmed = query.trim();

  function applyCity(cityName, meta = null) {
    const next = String(cityName || '').trim();
    setQuery(next);
    setOpen(false);
    setFocused(false);
    onChange?.(next, meta);
  }

  const clear = () => {
    setQuery('');
    setSuggestions([]);
    setOpen(false);
    onChange?.('', null);
  };

  return (
    <div ref={rootRef} className="relative">
      <MapPin className="absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-[#9CA3AF] pointer-events-none" />
      <input
        type="text"
        value={query}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          setOpen(next.trim().length >= 2);
          runSearch(next);
        }}
        onFocus={() => {
          setFocused(true);
          if (query.trim().length >= 2) {
            setOpen(true);
            runSearch(query);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            if (suggestions[0]) applyCity(suggestions[0].city, suggestions[0]);
            else if (trimmed) applyCity(trimmed, null);
          }
          if (event.key === 'Escape') {
            setOpen(false);
            setQuery(value || '');
            setFocused(false);
            event.currentTarget.blur();
          }
        }}
        placeholder={placeholder}
        className={inputCls}
        autoComplete="off"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-autocomplete="list"
      />

      {query ? (
        <button
          type="button"
          onClick={clear}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9CA3AF] hover:text-[#374151]"
          aria-label={`Clear ${ariaLabel.toLowerCase()}`}
        >
          <X className="size-4" />
        </button>
      ) : null}

      {value && !open ? (
        <Check className="absolute right-10 top-1/2 size-4 -translate-y-1/2 text-[#22C55E]" />
      ) : null}

      {open ? (
        <div className="absolute z-[100] mt-1 w-full min-w-[260px] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.14)]">
          <div className="flex items-center gap-2 border-b border-[#F3F4F6] px-3 py-2 text-xs text-[#6B7280]">
            <Search className="size-3.5" />
            {loading ? 'Searching…' : 'Select a city'}
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {!loading && suggestions.length === 0 ? (
              <p className="px-3 py-3 text-xs text-[#9CA3AF]">
                No matching city found. Try a nearby major city.
              </p>
            ) : (
              suggestions.map((city) => (
                <button
                  key={city.id || `${city.label}:${city.latitude}:${city.longitude}`}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyCity(city.city, city)}
                  className="w-full px-3 py-2.5 text-left text-sm font-medium text-[#1A1A1A] transition-colors hover:bg-[#F8ECEF]"
                >
                  {city.city}
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
