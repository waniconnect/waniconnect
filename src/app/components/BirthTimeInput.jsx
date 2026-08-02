import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Clock, X } from 'lucide-react';

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const MERIDIANS = ['AM', 'PM'];

const ITEM_H = 44;
const VISIBLE = 5;
const WHEEL_H = ITEM_H * VISIBLE;
const PAD_Y = ITEM_H * 2;

function parseBirthTime(value) {
  const text = String(value || '').trim();
  const twelveHour = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec(text);
  if (twelveHour) {
    return {
      hour: String(Number(twelveHour[1])).padStart(2, '0'),
      minute: twelveHour[2],
      meridian: twelveHour[3].toUpperCase(),
    };
  }

  const twentyFourHour = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (twentyFourHour) {
    const hour24 = Number(twentyFourHour[1]);
    return {
      hour: String(hour24 % 12 || 12).padStart(2, '0'),
      minute: twentyFourHour[2],
      meridian: hour24 >= 12 ? 'PM' : 'AM',
    };
  }

  return { hour: '12', minute: '00', meridian: 'AM' };
}

function formatBirthTime({ hour, minute, meridian }) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${meridian}`;
}

function meridianChipClass(active) {
  return active
    ? 'bg-[#6B142814] dark:bg-[#E8D5A325] border-[#6B1428]/40 dark:border-[#E8D5A3]/45 text-[#4A0D1C] dark:text-[#E8D5A3]'
    : 'bg-white dark:bg-card border-[#E8DDD4] dark:border-border text-[#6B7280] dark:text-muted-foreground';
}

/** Snap scroll column — used for hour & minute only (AM/PM is chips). */
function TimeWheel({ options, value, onChange, ariaLabel }) {
  const listRef = useRef(null);
  const settleTimer = useRef(null);
  const ignoreScroll = useRef(false);

  const scrollToValue = useCallback((next, behavior = 'auto') => {
    const el = listRef.current;
    if (!el) return;
    const index = Math.max(0, options.indexOf(next));
    ignoreScroll.current = true;
    el.scrollTo({ top: index * ITEM_H, behavior });
    window.setTimeout(() => {
      ignoreScroll.current = false;
    }, behavior === 'smooth' ? 220 : 40);
  }, [options]);

  useEffect(() => {
    scrollToValue(value, 'auto');
  }, [value, scrollToValue]);

  const settle = () => {
    const el = listRef.current;
    if (!el || ignoreScroll.current) return;
    const index = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_H)));
    const next = options[index];
    el.scrollTo({ top: index * ITEM_H, behavior: 'smooth' });
    if (next && next !== value) onChange(next);
  };

  return (
    <div
      className="relative flex-1 min-w-0"
      style={{ height: WHEEL_H }}
      aria-label={ariaLabel}
      role="listbox"
      aria-activedescendant={`${ariaLabel}-${value}`}
    >
      <div
        ref={listRef}
        className="h-full overflow-y-auto overscroll-contain touch-pan-y [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
        style={{
          scrollSnapType: 'y mandatory',
          WebkitOverflowScrolling: 'touch',
        }}
        onScroll={() => {
          if (ignoreScroll.current) return;
          window.clearTimeout(settleTimer.current);
          settleTimer.current = window.setTimeout(settle, 90);
        }}
      >
        <div style={{ height: PAD_Y }} aria-hidden />
        {options.map((opt) => {
          const selected = opt === value;
          return (
            <button
              key={opt}
              id={`${ariaLabel}-${opt}`}
              type="button"
              role="option"
              aria-selected={selected}
              onClick={() => {
                onChange(opt);
                scrollToValue(opt, 'smooth');
              }}
              className={`w-full flex items-center justify-center snap-center transition-colors ${
                selected
                  ? 'text-[22px] font-bold text-[#4A0D1C] dark:text-[#E8D5A3]'
                  : 'text-[17px] font-medium text-[#9CA3AF] dark:text-muted-foreground/70'
              }`}
              style={{ height: ITEM_H }}
            >
              {opt}
            </button>
          );
        })}
        <div style={{ height: PAD_Y }} aria-hidden />
      </div>
    </div>
  );
}

export function BirthTimeInput({ value = '', onChange }) {
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => parseBirthTime(value));
  const hasValue = /^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(value || '').trim());
  const display = useMemo(() => (hasValue ? String(value).trim() : ''), [hasValue, value]);

  const openPicker = () => {
    setDraft(hasValue ? parseBirthTime(value) : { hour: '12', minute: '00', meridian: 'AM' });
    setOpen(true);
  };

  const closePicker = () => setOpen(false);

  const savePicker = () => {
    onChange(formatBirthTime(draft));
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

  const draftLabel = formatBirthTime(draft);

  const sheet = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {open ? (
          <motion.div
            key="birth-time-sheet"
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
                <div className="flex items-start justify-between gap-3 pb-2">
                  <div>
                    <h3 id={titleId} className="text-[1.15rem] font-bold text-[#4A0D1C] dark:text-foreground leading-tight">
                      Choose birth time
                    </h3>
                    <p className="text-[13px] text-[#8B7355] dark:text-muted-foreground mt-0.5">
                      Scroll the wheels, then save
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closePicker}
                    className="min-h-[44px] min-w-[44px] -mr-1 inline-flex items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F3E8DC] dark:hover:bg-muted"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="px-5 pt-1 pb-5 space-y-5">
                <div className="rounded-2xl bg-white dark:bg-muted/40 border border-[#E8DDD4] dark:border-border px-4 py-4 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#A69384] dark:text-muted-foreground">
                    Selected
                  </p>
                  <p className="mt-1 text-[2rem] font-bold tabular-nums tracking-tight text-[#4A0D1C] dark:text-[#E8D5A3]">
                    {draftLabel}
                  </p>
                </div>

                <div className="relative rounded-2xl bg-white dark:bg-muted/30 border border-[#E8DDD4] dark:border-border px-2 py-2 overflow-hidden">
                  {/* Selection band — cream tint, not grey bar */}
                  <div
                    className="pointer-events-none absolute left-3 right-3 top-1/2 -translate-y-1/2 h-11 rounded-xl bg-[#6B142810] dark:bg-[#E8D5A318] border border-[#6B142822] dark:border-[#E8D5A328] z-[1]"
                    aria-hidden
                  />
                  {/* Soft fades */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-12 z-[2] bg-gradient-to-b from-white dark:from-card to-transparent" aria-hidden />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 z-[2] bg-gradient-to-t from-white dark:from-card to-transparent" aria-hidden />

                  <div className="relative z-[3] flex items-stretch gap-1">
                    <TimeWheel
                      options={HOURS}
                      value={draft.hour}
                      onChange={(hour) => setDraft((d) => ({ ...d, hour }))}
                      ariaLabel="hour"
                    />
                    <div className="flex items-center justify-center w-4 text-[20px] font-bold text-[#A69384]" aria-hidden>
                      :
                    </div>
                    <TimeWheel
                      options={MINUTES}
                      value={draft.minute}
                      onChange={(minute) => setDraft((d) => ({ ...d, minute }))}
                      ariaLabel="minute"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2" role="group" aria-label="AM or PM">
                  {MERIDIANS.map((meridian) => {
                    const active = draft.meridian === meridian;
                    return (
                      <button
                        key={meridian}
                        type="button"
                        onClick={() => setDraft((d) => ({ ...d, meridian }))}
                        aria-pressed={active}
                        className={`min-h-[48px] rounded-2xl border text-[14px] font-semibold transition-colors ${meridianChipClass(active)}`}
                      >
                        {meridian}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={savePicker}
                  className="w-full min-h-[52px] rounded-2xl bg-[#6B1428] text-white text-[15px] font-semibold shadow-[0_8px_20px_rgba(107,20,40,0.28)] hover:opacity-95 active:scale-[0.99] transition"
                >
                  Save time
                </button>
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
        className="w-full min-h-[54px] rounded-2xl border border-[#E8DDD4] dark:border-border bg-white dark:bg-card px-4 flex items-center gap-3 text-left transition-colors hover:border-[#6B1428]/40 dark:hover:border-[#E8D5A3]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]/20"
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Clock className="w-5 h-5 text-[#A69384] dark:text-muted-foreground flex-shrink-0" aria-hidden />
        <span className={`flex-1 text-base tabular-nums ${display ? 'font-semibold text-[#4A0D1C] dark:text-foreground' : 'text-[#A69384] dark:text-muted-foreground'}`}>
          {display || 'Select birth time'}
        </span>
        <ChevronDown className="w-4 h-4 text-[#A69384] dark:text-muted-foreground flex-shrink-0" aria-hidden />
      </button>
      {sheet}
    </>
  );
}
