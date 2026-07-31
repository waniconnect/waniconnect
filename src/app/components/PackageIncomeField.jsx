import { useEffect, useRef, useState } from 'react';
import {
  currencyUsesLpa,
  currencySymbol,
  sanitizeAmountInput,
  getCurrencyOption,
} from '../../config/currencyOptions';
import { CurrencySelect } from './CurrencySelect';
import { cn } from './ui/utils';

/** Matches signup OTP / DOB selected-row boldness. */
const boldBoxCls = cn(
  'w-full h-14 text-center text-[22px] font-bold rounded-2xl border bg-white text-[#1A1A1A]',
  'border-[#E8DDD4] placeholder:text-[#C4B5A8] placeholder:font-semibold',
  'focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all',
  'dark:bg-muted dark:border-border dark:text-foreground dark:placeholder:text-muted-foreground',
  'tabular-nums',
);

const boldBoxEditCls = cn(
  'w-full min-h-[54px] text-center text-[22px] font-bold rounded-2xl border',
  'border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-muted text-foreground',
  'placeholder:text-[#C4B5A8] placeholder:font-semibold',
  'focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10 transition-all',
  'tabular-nums',
);

const absoluteInputCls = 'w-full py-4 px-4 rounded-2xl border border-[#E8DDD4] bg-white text-base text-[#1A1A1A] placeholder:text-[#A69384] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all dark:bg-muted dark:border-border dark:text-foreground';

function splitLpaValue(raw) {
  const s = String(raw || '').trim();
  if (!s) return { whole: '', frac: '' };
  const [w, f = ''] = s.split('.');
  return {
    whole: String(w || '').replace(/\D/g, '').slice(0, 3),
    frac: String(f || '').replace(/\D/g, '').slice(0, 2),
  };
}

function joinLpaParts(whole, frac) {
  const w = String(whole || '').replace(/\D/g, '').slice(0, 3);
  const f = String(frac || '').replace(/\D/g, '').slice(0, 2);
  // Empty left box must stay empty — never coerce to "0.…" or revive a default
  if (!w) return '';
  if (!f) return w;
  return `${w}.${f}`;
}

/**
 * Two bold boxes for India LPA: [12] . [43] — same weight as DOB/OTP fields.
 * Local state is source of truth while focused so parent defaults cannot fight clearing.
 */
function LpaTwinBoxes({
  value,
  onChange,
  invalid = false,
  variant = 'flow',
}) {
  const [whole, setWhole] = useState(() => splitLpaValue(value).whole);
  const [frac, setFrac] = useState(() => splitLpaValue(value).frac);
  const wholeRef = useRef(null);
  const fracRef = useRef(null);
  const focusedRef = useRef(false);
  const lastEmittedRef = useRef(joinLpaParts(
    splitLpaValue(value).whole,
    splitLpaValue(value).frac,
  ));

  // Only accept parent updates when the user is not editing these boxes.
  useEffect(() => {
    if (focusedRef.current) return;
    const incoming = String(value ?? '');
    if (incoming === lastEmittedRef.current) return;
    const next = splitLpaValue(incoming);
    setWhole(next.whole);
    setFrac(next.frac);
    lastEmittedRef.current = joinLpaParts(next.whole, next.frac);
  }, [value]);

  const commit = (nextWhole, nextFrac) => {
    setWhole(nextWhole);
    setFrac(nextFrac);
    const joined = joinLpaParts(nextWhole, nextFrac);
    lastEmittedRef.current = joined;
    onChange?.(joined);
  };

  const onGroupFocus = () => {
    focusedRef.current = true;
  };

  const onGroupBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    focusedRef.current = false;
  };

  const boxCls = variant === 'flow' ? boldBoxCls : boldBoxEditCls;

  return (
    <div
      className={cn(
        'flex items-center gap-2',
        invalid && 'ring-2 ring-[#DC2626]/30 rounded-2xl',
      )}
      data-lpa-twin=""
      onFocus={onGroupFocus}
      onBlur={onGroupBlur}
    >
      <div className="flex-1 min-w-0">
        <input
          ref={wholeRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={whole}
          placeholder="12"
          aria-label="LPA whole number"
          onChange={(e) => {
            const raw = e.target.value;
            if (raw.includes('.') || raw.includes(',')) {
              const digits = raw.replace(/[^\d]/g, '').slice(0, 3);
              commit(digits, frac);
              fracRef.current?.focus();
              return;
            }
            const next = raw.replace(/\D/g, '').slice(0, 3);
            // Clearing the left box clears the whole package value
            if (!next) {
              commit('', '');
              return;
            }
            commit(next, frac);
          }}
          className={boxCls}
        />
      </div>
      <span
        className="text-[28px] font-bold text-[#1A1A1A] dark:text-foreground leading-none px-0.5"
        aria-hidden
      >
        .
      </span>
      <div className="w-[38%] max-w-[120px] flex-shrink-0">
        <input
          ref={fracRef}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={frac}
          placeholder="43"
          aria-label="LPA decimals"
          maxLength={2}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, '').slice(0, 2);
            commit(whole, next);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !frac) {
              e.preventDefault();
              wholeRef.current?.focus();
            }
          }}
          className={boxCls}
        />
      </div>
      <span className="text-[15px] font-bold text-[#6B1428] dark:text-[#E8D5A3] pl-1 flex-shrink-0">
        LPA
      </span>
    </div>
  );
}

/**
 * International package input:
 * - INR → two bold boxes (12) . (43) LPA — DOB/OTP boldness
 * - Other currencies → absolute annual amount with symbol
 */
export function PackageIncomeField({
  currency = 'INR',
  value = '',
  onCurrencyChange,
  onValueChange,
  error = null,
  label = null,
  className = '',
  variant = 'edit',
}) {
  const usesLpa = currencyUsesLpa(currency);
  const symbol = currencySymbol(currency);
  const opt = getCurrencyOption(currency);

  return (
    <div className={className}>
      {label ? (
        <label className="block text-[15px] font-semibold text-[#374151] dark:text-muted-foreground mb-2">
          {label}
        </label>
      ) : null}

      <div className="flex gap-2 items-stretch" data-package-income-row="">
        <CurrencySelect
          value={currency || 'INR'}
          onChange={onCurrencyChange}
          wrapperClassName="relative w-[88px] flex-shrink-0 self-stretch"
          triggerClassName={variant === 'flow'
            ? 'min-h-0 h-full rounded-2xl border-[#E8DDD4] bg-white'
            : undefined}
        />
        <div className="flex-1 min-w-0">
          {usesLpa ? (
            <LpaTwinBoxes
              value={value}
              onChange={onValueChange}
              invalid={Boolean(error)}
              variant={variant}
            />
          ) : (
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[22px] font-bold text-[#A69384] dark:text-muted-foreground pointer-events-none">
                {symbol}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={value || ''}
                onChange={(e) => onValueChange?.(sanitizeAmountInput(e.target.value))}
                placeholder="120000"
                aria-label={`Annual package in ${opt.code}`}
                className={cn(
                  absoluteInputCls,
                  'pl-10 text-[22px] font-bold h-14',
                  error && 'border-[#DC2626]',
                )}
              />
            </div>
          )}
        </div>
      </div>

      {usesLpa ? (
        <p className="mt-2 text-[13px] text-[#6B5344] dark:text-muted-foreground">
          Package in LPA — e.g. 12 . 43
        </p>
      ) : (
        <p className="mt-2 text-[13px] text-[#6B5344] dark:text-muted-foreground">
          Annual package in {opt.country} ({opt.code})
        </p>
      )}

      {error ? (
        <p className="mt-1.5 text-[13px] text-[#DC2626]" role="alert">{error}</p>
      ) : null}
    </div>
  );
}
