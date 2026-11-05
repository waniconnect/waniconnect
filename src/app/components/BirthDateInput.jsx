import { useEffect, useId, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarDays, ChevronDown, X } from 'lucide-react';
import { DobFields } from '../auth/signup/SignupFlowShell';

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

function formatDisplay(iso) {
  const value = toIsoDate(iso);
  if (!value) return '';
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Edit-profile birth date control.
 * Field trigger opens a signup-style popup with the same Month/Day/Year DobFields wheels.
 */
export function BirthDateInput({
  value = '',
  onChange,
  max = '',
  error = '',
  minAge = 21,
  title = "When's the birthday?",
}) {
  const titleId = useId();
  const isoValue = toIsoDate(value);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(isoValue);
  const [pickerKey, setPickerKey] = useState(0);
  const display = useMemo(() => formatDisplay(isoValue), [isoValue]);

  const openPicker = () => {
    setDraft(isoValue || '');
    setPickerKey((k) => k + 1);
    setOpen(true);
  };

  const closePicker = () => setOpen(false);

  const savePicker = () => {
    const next = toIsoDate(draft);
    if (!next) return;
    if (max && next > max) return;
    onChange(next);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePicker();
      }
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const draftTooYoung = Boolean(max && draft && draft > max);
  const canSave = Boolean(toIsoDate(draft)) && !draftTooYoung;
  const ageHint = `Minimum age: ${minAge} years`;

  const sheet = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {open ? (
          <motion.div
            key="birth-date-sheet"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[280] flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
            onClick={closePicker}
            role="presentation"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ y: 56, opacity: 0.96 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 48, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-3xl bg-[#FDF8F3] dark:bg-card shadow-[0_-16px_48px_rgba(74,13,28,0.18)] pb-[max(1rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="pt-3 px-5">
                <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#D6C8BC] dark:bg-elevated sm:hidden" aria-hidden />
                <div className="flex items-start justify-between gap-3 pb-1">
                  <div className="min-w-0 pr-2">
                    <h3
                      id={titleId}
                      className="text-[1.35rem] sm:text-[1.5rem] font-bold text-[#4A0D1C] dark:text-foreground leading-tight tracking-tight"
                    >
                      {title}
                    </h3>
                    <p className="text-[13px] text-[#8B7355] dark:text-muted-foreground mt-1">
                      {ageHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closePicker}
                    className="min-h-[44px] min-w-[44px] -mr-1 inline-flex items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3E8DC] dark:hover:bg-muted flex-shrink-0"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Same cream canvas as signup DobFields (fade masks match #FDF8F3). */}
              <div className="px-3 sm:px-5 pt-3 pb-5 space-y-4">
                <DobFields
                  key={pickerKey}
                  value={draft}
                  onChange={setDraft}
                  invalid={draftTooYoung}
                />

                {draftTooYoung ? (
                  <p className="px-2 text-sm text-[#DC2626]">
                    {`Minimum age is ${minAge} years.`}
                  </p>
                ) : (
                  <p className="px-2 text-center text-sm font-semibold tabular-nums text-[#4A0D1C] dark:text-[#E8D5A3]">
                    {formatDisplay(draft) || 'Scroll to choose a date'}
                  </p>
                )}

                <div className="px-2 pt-1">
                  <button
                    type="button"
                    onClick={savePicker}
                    disabled={!canSave}
                    className="w-full min-h-[52px] rounded-2xl bg-[#6B1428] text-white text-[15px] font-semibold shadow-[0_8px_20px_rgba(107,20,40,0.28)] hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50"
                  >
                    Save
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
        className={`w-full min-h-[54px] rounded-2xl border bg-white dark:bg-card px-4 flex items-center gap-3 text-left transition-colors hover:border-[#6B1428]/40 dark:hover:border-[#E8D5A3]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]/20 ${
          error
            ? 'border-[#DC2626]/50'
            : 'border-[#E8DDD4] dark:border-border'
        }`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={Boolean(error)}
      >
        <CalendarDays className="w-5 h-5 text-[#A69384] dark:text-muted-foreground flex-shrink-0" aria-hidden />
        <span className={`flex-1 text-base tabular-nums ${display ? 'font-semibold text-[#4A0D1C] dark:text-foreground' : 'text-[#A69384] dark:text-muted-foreground'}`}>
          {display || 'Select birth date'}
        </span>
        <ChevronDown className="w-4 h-4 text-[#A69384] dark:text-muted-foreground flex-shrink-0" aria-hidden />
      </button>
      {error ? <p className="mt-1.5 text-xs text-[#DC2626]">{error}</p> : null}
      {sheet}
    </>
  );
}
