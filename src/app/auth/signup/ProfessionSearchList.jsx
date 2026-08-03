import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { flowInputCls, flowInputErrorCls } from './SignupFlowShell';

function isGenericOtherLabel(value) {
  return /^(others?)$/i.test(String(value || '').trim());
}

function flattenProfessionOptions(groups = []) {
  return groups.flatMap((group) => group.options || []);
}

/**
 * Profession combobox — results expand inline under the input (no fixed portal).
 * Avoids keyboard / overflow clipping issues in Edit Profile sheets.
 * Selecting "Other" / "Others" reveals a free-text field for a custom profession.
 */
export function ProfessionSearchList({ groups, value, onChange, error, inputClassName }) {
  const listId = useId();
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [customOther, setCustomOther] = useState('');

  const allOptions = useMemo(() => flattenProfessionOptions(groups), [groups]);
  const listedValue = allOptions.includes(value);
  const otherMode = Boolean(value) && (isGenericOtherLabel(value) || !listedValue);
  const otherAnchor = allOptions.find((opt) => isGenericOtherLabel(opt)) || 'Others';

  useEffect(() => {
    if (otherMode && value && !isGenericOtherLabel(value)) {
      setCustomOther(value);
    }
    if (!value) setCustomOther('');
  }, [value, otherMode]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => ({
        ...group,
        options: group.options.filter((opt) => opt.toLowerCase().includes(q)),
      }))
      .filter((group) => group.options.length > 0);
  }, [groups, query]);

  const showList = open;

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close, { passive: true });
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
    };
  }, []);

  useEffect(() => {
    if (!showList || !rootRef.current) return;
    // Keep the search field visible above the keyboard / save bar.
    const id = window.requestAnimationFrame(() => {
      rootRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(id);
  }, [showList]);

  function pickOption(opt) {
    if (isGenericOtherLabel(opt)) {
      setCustomOther('');
      onChange?.(opt);
      setQuery('');
      setOpen(false);
      return;
    }
    setCustomOther('');
    onChange?.(opt);
    setQuery('');
    setOpen(false);
  }

  function clear() {
    setQuery('');
    setCustomOther('');
    setOpen(false);
    onChange?.('');
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  function openSearch() {
    setOpen(true);
    setQuery('');
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }

  const triggerLabel = otherMode
    ? (customOther || (isGenericOtherLabel(value) ? '' : value) || otherAnchor)
    : value;

  return (
    <div ref={rootRef} className="relative space-y-3">
      {value && !open ? (
        <button
          type="button"
          onClick={openSearch}
          className="w-full flex items-center justify-between gap-2 min-h-[48px] px-0 border-b border-[#D1D5DB] dark:border-border text-left"
        >
          <span className="text-[15px] font-medium text-foreground truncate">
            {triggerLabel || 'Type to search'}
          </span>
          <span className="text-[13px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] flex-shrink-0">Change</span>
        </button>
      ) : (
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-[#9CA3AF] pointer-events-none" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder={value || 'Type to search'}
            className={`${inputClassName || flowInputCls} pl-11 pr-10 ${error ? flowInputErrorCls : ''}`}
            aria-label="Search profession"
            aria-expanded={showList}
            aria-controls={listId}
            autoComplete="off"
            enterKeyHint="search"
          />
          {query || value ? (
            <button
              type="button"
              onClick={clear}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A69384] hover:text-foreground"
              aria-label="Clear profession"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
      )}

      {error ? <p className="text-[13px] text-[#DC2626]" role="alert">{error}</p> : null}

      {showList ? (
        <div
          id={listId}
          role="listbox"
          className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-white dark:bg-[#1C1618] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#F0E8E0] dark:border-border px-3 py-2 bg-[#FDF8F3] dark:bg-[#241C20]">
            <p className="text-[12px] font-medium text-[#6B5344] dark:text-muted-foreground">
              {query.trim() ? 'Matching professions' : 'Select a profession'}
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[12px] font-semibold text-[#6B1428] dark:text-[#E8D5A3] px-1 py-0.5"
            >
              Done
            </button>
          </div>
          <div className="overflow-y-auto overscroll-contain max-h-[min(40dvh,260px)] py-1">
            {filteredGroups.map((group) => (
              <div key={group.category} className="py-1">
                <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {group.category}
                </p>
                {group.options.map((opt) => {
                  const selected = value === opt
                    || (otherMode && isGenericOtherLabel(opt));
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => pickOption(opt)}
                      className={`w-full text-left px-3 py-3 text-[15px] transition-colors ${
                        selected
                          ? 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#4A0D1C] dark:text-[#E8D5A3] font-medium'
                          : 'text-foreground active:bg-[#FDF8F3] dark:active:bg-muted'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            ))}
            {filteredGroups.length === 0 ? (
              <p className="px-3 py-4 text-center text-[14px] text-muted-foreground">No matches</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {otherMode ? (
        <div>
          <label className="block text-[13px] font-medium text-[#6B7280] dark:text-muted-foreground mb-1.5">
            Your profession
          </label>
          <input
            type="text"
            value={isGenericOtherLabel(value) ? customOther : (customOther || value)}
            onChange={(e) => {
              const next = e.target.value;
              setCustomOther(next);
              onChange?.(next.trim() ? next : otherAnchor);
            }}
            placeholder="e.g. Family business manager"
            className={inputClassName || flowInputCls}
            aria-label="Custom profession"
          />
        </div>
      ) : null}
    </div>
  );
}
