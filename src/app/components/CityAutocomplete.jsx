import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, Search, X } from 'lucide-react';
import { searchCities } from '../utils/locationResolve';
import { flowInputCls, flowInputErrorCls } from '../auth/signup/SignupFlowShell';

const DEBOUNCE_MS = 250;

/**
 * City combobox — same visual language as CompanyAutocomplete (signup flow inputs).
 * Suggestions render in a portal so parent overflow (Edit Profile cards) cannot clip them.
 */
export function CityAutocomplete({
  value = '',
  onSelect,
  onClear,
  placeholder = 'Type to search your city',
  ariaLabel = 'Search city',
  popularOnly = false,
  cityNameOnly = false,
  countryIso = '',
  minChars = 3,
  error = '',
  disabled = false,
}) {
  const listId = useId();
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [highlight, setHighlight] = useState(-1);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0, maxHeight: 280 });
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!focused) setQuery(value || '');
  }, [value, focused]);

  useEffect(() => {
    const close = (event) => {
      const t = event.target;
      if (rootRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
      setFocused(false);
      setHighlight(-1);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();
  }, []);

  const showList = open && (loading || suggestions.length > 0 || String(query).trim().length >= minChars);

  useEffect(() => {
    if (!showList || !rootRef.current) return undefined;
    const updatePos = () => {
      const rect = rootRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(160, Math.min(280, openUp ? spaceAbove - 8 : spaceBelow - 8));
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
  }, [showList, suggestions.length, loading, query]);

  function runSearch(nextQuery) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    abortRef.current?.abort();

    const q = String(nextQuery || '').trim();
    if (q.length < minChars) {
      setSuggestions([]);
      setLoading(false);
      setHighlight(-1);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const rows = await searchCities(q, {
          limit: 20,
          signal: controller.signal,
          popularOnly,
          countryIso: countryIso || undefined,
        });
        if (controller.signal.aborted) return;
        setSuggestions(rows);
        setHighlight(rows.length ? 0 : -1);
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || controller.signal.aborted) return;
        setSuggestions([]);
        setHighlight(-1);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
  }

  function applySelection(row) {
    setQuery(row.city);
    setOpen(false);
    setFocused(false);
    setHighlight(-1);
    onSelect?.(row);
  }

  function clear() {
    setQuery('');
    setSuggestions([]);
    setOpen(false);
    setHighlight(-1);
    onClear?.();
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <MapPin className="absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-[#9CA3AF] pointer-events-none" />
        <input
          type="text"
          value={query}
          disabled={disabled}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setFocused(true);
            setOpen(true);
            runSearch(next);
          }}
          onFocus={() => {
            setFocused(true);
            if (String(query).trim().length >= minChars) {
              setOpen(true);
              runSearch(query);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              if (!showList) setOpen(true);
              setHighlight((i) => Math.min((suggestions.length || 1) - 1, Math.max(0, i + 1)));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setHighlight((i) => Math.max(0, i - 1));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (highlight >= 0 && suggestions[highlight]) applySelection(suggestions[highlight]);
            } else if (event.key === 'Escape') {
              setOpen(false);
              setHighlight(-1);
              setQuery(value || '');
              event.currentTarget.blur();
            }
          }}
          placeholder={placeholder}
          className={`${flowInputCls} pl-11 pr-10 ${error ? flowInputErrorCls : ''}`}
          autoComplete="off"
          role="combobox"
          aria-label={ariaLabel}
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlight >= 0 ? `${listId}-opt-${highlight}` : undefined}
        />
        {query ? (
          <button
            type="button"
            onClick={clear}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A69384] hover:text-[#1A1A1A]"
            aria-label="Clear location"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {showList && typeof document !== 'undefined'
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
            <div className="flex items-center gap-2 border-b border-[#F0E8E0] dark:border-border px-3 py-2 text-[12px] text-[#6B5344] dark:text-muted-foreground bg-white dark:bg-card">
              <Search className="size-3.5" />
              {loading ? 'Searching…' : 'Select a city'}
            </div>
            <ul className="overflow-y-auto py-1 bg-white dark:bg-card" style={{ maxHeight: Math.max(120, menuPos.maxHeight - 40) }}>
              {suggestions.map((row, index) => {
                const active = index === highlight;
                return (
                  <li key={row.id || `${row.city}-${row.state}-${row.country}`}>
                    <button
                      type="button"
                      id={`${listId}-opt-${index}`}
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setHighlight(index)}
                      onClick={() => applySelection(row)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-left ${
                        active ? 'bg-[#6B1428]/8 dark:bg-[#E8D5A3]/15' : 'hover:bg-[#FFF9F5] dark:hover:bg-muted'
                      }`}
                    >
                      <span className="h-8 w-8 flex-shrink-0 rounded bg-[#F7EFE6] dark:bg-muted border border-[#F0E8E0] dark:border-border flex items-center justify-center">
                        <MapPin className="size-4 text-[#9CA3AF]" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium text-[#1A1A1A] dark:text-foreground truncate">{row.city}</span>
                        {!cityNameOnly ? (
                          <span className="block text-[12px] text-[#6B5344] dark:text-muted-foreground truncate">
                            {[row.district, row.state, row.country].filter(Boolean).join(', ')}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
              {!loading && suggestions.length === 0 && String(query).trim().length >= minChars ? (
                <li className="px-3 py-3 text-[13px] text-[#6B5344] dark:text-muted-foreground">No matches</li>
              ) : null}
            </ul>
          </div>,
          document.body,
        )
        : null}
    </div>
  );
}
