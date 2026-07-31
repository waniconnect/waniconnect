import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search } from 'lucide-react';
import {
  getCurrencyOption,
  sortedCurrencyOptions,
} from '../../config/currencyOptions';
import { cn } from './ui/utils';

/**
 * Currency picker — flag + country name in the list (like phone country code).
 * Closed trigger shows flag + symbol only.
 */
export function CurrencySelect({
  value = 'INR',
  onChange,
  wrapperClassName = 'relative w-[88px] flex-shrink-0',
  triggerClassName,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 300, maxHeight: 320 });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const selected = getCurrencyOption(value);
  const { popular, rest, all } = useMemo(() => sortedCurrencyOptions(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { popular, rest };
    const match = all.filter((c) => (
      `${c.code} ${c.country} ${c.symbol} ${c.iso}`.toLowerCase().includes(q)
    ));
    return { popular: match, rest: [] };
  }, [query, popular, rest, all]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return undefined;
    }
    const id = window.requestAnimationFrame(() => searchRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open || !triggerRef.current) return undefined;
    const updatePos = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      const menuWidth = Math.min(window.innerWidth - 24, Math.max(280, rect.width + 200));
      const spaceBelow = window.innerHeight - rect.bottom - 16;
      const spaceAbove = rect.top - 16;
      const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(200, Math.min(340, openUp ? spaceAbove - 8 : spaceBelow - 8));
      let left = rect.left;
      if (left + menuWidth > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - menuWidth - 12);
      }
      setMenuPos({
        top: openUp ? undefined : rect.bottom + 6,
        bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
        left,
        width: menuWidth,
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
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (rootRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pick = (code) => {
    onChange?.(code);
    setOpen(false);
  };

  const renderGroup = (items, title) => {
    if (!items.length) return null;
    return (
      <div className="py-1">
        {title ? (
          <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#9CA3AF]">
            {title}
          </p>
        ) : null}
        {items.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => pick(c.code)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-[#FDF8F3] dark:hover:bg-muted',
              c.code === selected.code && 'bg-[#6B142808] dark:bg-[#E8D5A315]',
            )}
          >
            <span className="text-xl leading-none w-7 text-center" aria-hidden>{c.flag}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-medium text-foreground truncate">{c.country}</span>
              <span className="block text-xs text-muted-foreground">{c.code} · {c.symbol}</span>
            </span>
            {c.code === selected.code ? (
              <span className="text-[#6B1428] dark:text-[#E8D5A3] text-sm font-bold">✓</span>
            ) : null}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div ref={rootRef} className={wrapperClassName}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Currency ${selected.code}`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'w-full flex items-center justify-center gap-1 px-2 min-h-[54px] rounded-2xl',
          'border border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-muted',
          'text-sm font-semibold text-foreground',
          'hover:border-[#6B1428] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10',
          'disabled:opacity-50',
          triggerClassName,
        )}
      >
        <span className="text-base leading-none" aria-hidden>{selected.flag}</span>
        <span className="tabular-nums">{selected.symbol}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          className="fixed z-[80] rounded-2xl border border-[#E8DDD4] dark:border-border bg-card shadow-xl overflow-hidden"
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
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country or currency"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-muted text-sm focus:outline-none focus:border-[#6B1428]"
              />
            </div>
          </div>
          <div className="overflow-y-auto" style={{ maxHeight: menuPos.maxHeight - 64 }}>
            {query.trim() ? (
              renderGroup(filtered.popular, null)
            ) : (
              <>
                {renderGroup(filtered.popular, 'Popular')}
                {renderGroup(filtered.rest, 'More')}
              </>
            )}
            {!filtered.popular.length && !filtered.rest.length ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No matches</p>
            ) : null}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
