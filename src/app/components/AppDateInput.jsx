import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, ChevronDown, X } from 'lucide-react';
import { Calendar } from './ui/calendar';

function toIsoDate(value) {
  const text = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  if (!text) return '';
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return '';
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIso(iso) {
  const value = toIsoDate(iso);
  if (!value) return undefined;
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDisplay(iso, locale = 'en-IN') {
  const date = parseIso(iso);
  if (!date) return '';
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function toIsoFromDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Themed date field with the same cream sheet pattern as BirthDateInput. */
export function AppDateInput({
  value = '',
  onChange,
  title = 'Choose a date',
  placeholder = 'Select date',
  saveLabel = 'Save date',
  locale = 'en-IN',
  minDate,
}) {
  const titleId = useId();
  const isoValue = toIsoDate(value);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(isoValue);
  const display = useMemo(() => formatDisplay(isoValue, locale), [isoValue, locale]);
  const selected = parseIso(draft);
  const min = minDate ? parseIso(minDate) : undefined;

  const openPicker = () => {
    setDraft(isoValue || '');
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const sheet = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {open ? (
          <motion.div
            key="app-date-sheet"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[280] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
            onClick={() => setOpen(false)}
            role="presentation"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ y: 56, opacity: 0.96 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 48, opacity: 0 }}
              className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl bg-[#FDF8F3] dark:bg-card shadow-[0_-16px_48px_rgba(74,13,28,0.18)] pb-[max(1rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pt-3 px-5">
                <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D6C8BC] dark:bg-elevated sm:hidden" aria-hidden />
                <div className="flex items-start justify-between gap-3 pb-1">
                  <h3 id={titleId} className="text-[1.35rem] font-bold text-[#4A0D1C] dark:text-foreground leading-tight">
                    {title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3E8DC]"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="px-3 pb-5">
                <Calendar
                  mode="single"
                  selected={selected}
                  onSelect={(date) => setDraft(toIsoFromDate(date))}
                  disabled={min ? { before: min } : undefined}
                  className="mx-auto"
                />
                <p className="px-2 text-center text-sm font-semibold tabular-nums text-[#4A0D1C] dark:text-[#E8D5A3]">
                  {formatDisplay(draft, locale) || placeholder}
                </p>
                <div className="px-2 pt-3">
                  <button
                    type="button"
                    disabled={!draft}
                    onClick={() => {
                      if (!draft) return;
                      onChange?.(draft);
                      setOpen(false);
                    }}
                    className={`w-full min-h-[52px] rounded-2xl text-[15px] font-semibold ${
                      draft
                        ? 'bg-[#6B1428] text-white shadow-[0_8px_20px_rgba(107,20,40,0.28)]'
                        : 'bg-[#E8DDD4] text-[#7A5C20]'
                    }`}
                  >
                    {saveLabel}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>,
      document.body,
    )
    : null;

  return (
    <>
      <button
        type="button"
        onClick={openPicker}
        className="w-full min-h-[54px] rounded-2xl border border-[#E8DDD4] dark:border-border bg-white dark:bg-card px-4 flex items-center gap-3 text-left hover:border-[#6B1428]/40"
      >
        <CalendarDays className="w-5 h-5 text-[#A69384] flex-shrink-0" aria-hidden />
        <span className={`flex-1 text-base tabular-nums ${display ? 'font-semibold text-[#4A0D1C] dark:text-foreground' : 'text-[#A69384]'}`}>
          {display || placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-[#A69384] flex-shrink-0" aria-hidden />
      </button>
      {sheet}
    </>
  );
}
