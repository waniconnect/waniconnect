import { useEffect, useId, useRef, useState } from 'react';
import { Building2, Search, X } from 'lucide-react';
import { mirrorCompanyLogo, searchCompanies } from '../../services/companiesService';
import { flowInputCls, flowInputErrorCls } from '../auth/signup/SignupFlowShell';

const DEBOUNCE_MS = 350;

/** Any https logo URL (S3 or Logo.dev preview) is fine to render in the picker. */
export function isDisplayableCompanyLogo(url) {
  const u = String(url || '').trim();
  return /^https?:\/\//i.test(u);
}

/** @deprecated use isDisplayableCompanyLogo — kept for callers that filtered out logo.dev */
export function isHostedCompanyLogo(url) {
  return isDisplayableCompanyLogo(url);
}

/**
 * Logo.dev-backed company combobox via /api/companies/search.
 * Dropdown shows Logo.dev preview logos; on pick, mirrors to S3 when available.
 */
export default function CompanyAutocomplete({
  value = '',
  domain = '',
  logoUrl = '',
  onChange,
  placeholder = 'Type to search your company',
  ariaLabel = 'Company name',
  resultsLabel = 'Select a company',
  error = '',
  disabled = false,
}) {
  const listId = useId();
  const rootRef = useRef(null);
  const [query, setQuery] = useState(value || '');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mirroring, setMirroring] = useState(false);
  const [results, setResults] = useState([]);
  const [highlight, setHighlight] = useState(-1);
  const [limited, setLimited] = useState(false);
  const [limitMessage, setLimitMessage] = useState('');
  const [brokenLogos, setBrokenLogos] = useState(() => new Set());
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  const displayLogo = isDisplayableCompanyLogo(logoUrl) ? logoUrl : '';

  useEffect(() => {
    if (!focused) setQuery(value || '');
  }, [value, focused]);

  useEffect(() => {
    const close = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
        setFocused(false);
        setHighlight(-1);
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
    if (q.length < 3 || limited) {
      setResults([]);
      setLoading(false);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      try {
        const payload = await searchCompanies(q, { signal: controller.signal, limit: 6 });
        if (controller.signal.aborted) return;
        if (payload.limited) {
          setLimited(true);
          setLimitMessage(payload.message || 'Company search temporarily unavailable. Type the name instead.');
          setResults([]);
          setOpen(false);
          return;
        }
        setBrokenLogos(new Set());
        setResults(payload.results);
        setHighlight(payload.results.length ? 0 : -1);
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || controller.signal.aborted) return;
        setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);
  }

  async function applySelection(row) {
    const name = String(row?.name || '').trim();
    const nextDomain = String(row?.domain || '').trim();
    const previewLogo = String(row?.logoUrl || '').trim();
    setQuery(name);
    setOpen(false);
    setFocused(false);
    setHighlight(-1);
    // Show Logo.dev preview immediately; replace with S3 URL after mirror when available.
    onChange?.(name, { domain: nextDomain, logoUrl: previewLogo });

    if (!nextDomain) return;
    setMirroring(true);
    try {
      const mirrored = await mirrorCompanyLogo({
        domain: nextDomain,
        name,
        logoUrl: previewLogo,
      });
      if (mirrored.logoUrl) {
        onChange?.(name, {
          domain: mirrored.domain || nextDomain,
          logoUrl: mirrored.logoUrl,
        });
      }
    } catch {
      // Keep preview logo / name + domain
    } finally {
      setMirroring(false);
    }
  }

  function applyCustom() {
    const name = String(query || '').trim();
    setOpen(false);
    setFocused(false);
    setHighlight(-1);
    onChange?.(name, null);
  }

  function clear() {
    setQuery('');
    setResults([]);
    setOpen(false);
    onChange?.('', null);
  }

  function markBroken(src) {
    if (!src) return;
    setBrokenLogos((prev) => {
      if (prev.has(src)) return prev;
      const next = new Set(prev);
      next.add(src);
      return next;
    });
  }

  const showList = !limited && open && (loading || results.length > 0 || String(query).trim().length >= 3);

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        {displayLogo && !brokenLogos.has(displayLogo) ? (
          <img
            src={displayLogo}
            alt=""
            width={48}
            height={48}
            className="absolute left-3 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-md object-contain bg-white"
            onError={() => markBroken(displayLogo)}
          />
        ) : (
          <Building2 className="absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-[#9CA3AF] pointer-events-none" />
        )}
        <input
          type="text"
          value={query}
          disabled={disabled || mirroring}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setFocused(true);
            onChange?.(next, null);
            if (!limited) {
              setOpen(true);
              runSearch(next);
            }
          }}
          onFocus={() => {
            setFocused(true);
            if (!limited && String(query).trim().length >= 3) {
              setOpen(true);
              runSearch(query);
            }
          }}
          onKeyDown={(event) => {
            if (limited) return;
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              if (!showList) setOpen(true);
              setHighlight((i) => Math.min((results.length || 1) - 1, Math.max(0, i + 1)));
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              setHighlight((i) => Math.max(0, i - 1));
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (highlight >= 0 && results[highlight]) applySelection(results[highlight]);
              else applyCustom();
            } else if (event.key === 'Escape') {
              setOpen(false);
              setHighlight(-1);
              setQuery(value || '');
              event.currentTarget.blur();
            }
          }}
          placeholder={limited ? 'Type your company name' : placeholder}
          className={`${flowInputCls} ${displayLogo && !brokenLogos.has(displayLogo) ? 'pl-14' : 'pl-11'} pr-10 ${error ? flowInputErrorCls : ''}`}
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
            aria-label="Clear company"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {error ? <p className="mt-1.5 text-[13px] text-[#DC2626]" role="alert">{error}</p> : null}

      {limited ? (
        <p className="mt-1.5 text-[12px] text-[#6B5344]" role="status">
          {limitMessage || 'Company search paused — enter the name manually.'}
        </p>
      ) : null}

      {domain && !showList && !limited ? (
        <p className="mt-1.5 text-[12px] text-[#6B5344]">{domain}{mirroring ? ' · saving logo…' : ''}</p>
      ) : null}

      {showList ? (
        <div
          id={listId}
          role="listbox"
          className="absolute z-[100] mt-1 w-full overflow-hidden rounded-2xl border border-[#E8DDD4] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
        >
          <div className="flex items-center gap-2 border-b border-[#F0E8E0] px-3 py-2 text-[12px] text-[#6B5344]">
            <Search className="size-3.5" />
            {loading ? 'Searching…' : resultsLabel}
          </div>
          <ul className="max-h-64 overflow-y-auto py-1">
            {results.map((row, index) => {
              const active = index === highlight;
              const rowLogo = String(row.logoUrl || '').trim();
              const showRowLogo = rowLogo && !brokenLogos.has(rowLogo);
              return (
                <li key={`${row.domain}-${row.name}`}>
                  <button
                    type="button"
                    id={`${listId}-opt-${index}`}
                    role="option"
                    aria-selected={active}
                    onMouseEnter={() => setHighlight(index)}
                    onClick={() => applySelection(row)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left ${
                      active ? 'bg-[#6B1428]/8' : 'hover:bg-[#FFF9F5]'
                    }`}
                  >
                    {showRowLogo ? (
                      <img
                        src={rowLogo}
                        alt=""
                        width={48}
                        height={48}
                        className="h-12 w-12 flex-shrink-0 rounded-lg object-contain bg-white border border-[#F0E8E0] p-1"
                        onError={() => markBroken(rowLogo)}
                      />
                    ) : (
                      <span className="h-12 w-12 flex-shrink-0 rounded-lg bg-[#F7EFE6] border border-[#F0E8E0] flex items-center justify-center">
                        <Building2 className="size-5 text-[#9CA3AF]" aria-hidden />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-[#1A1A1A] truncate">{row.name}</span>
                      <span className="block text-[12px] text-[#6B5344] truncate">{row.domain}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!loading && results.length === 0 && String(query).trim().length >= 3 ? (
              <li className="px-3 py-3 text-[13px] text-[#6B5344]">
                No matches. Press Enter to use “{String(query).trim()}”.
              </li>
            ) : null}
          </ul>
          <div className="border-t border-[#F0E8E0] px-3 py-2 text-[11px] text-[#8C7A6B]">
            Logos by{' '}
            <a
              href="https://logo.dev"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-2 hover:text-[#6B1428]"
            >
              Logo.dev
            </a>
          </div>
        </div>
      ) : !limited ? (
        <p className="mt-2 text-[11px] text-[#8C7A6B]">
          Logos by{' '}
          <a href="https://logo.dev" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            Logo.dev
          </a>
        </p>
      ) : null}
    </div>
  );
}
