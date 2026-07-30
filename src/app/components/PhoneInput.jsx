import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Phone, Search } from 'lucide-react';
import {
  getPhoneCountryCodes,
  normalizeCountryCodeDigits,
  normalizePhoneDigits,
  isValidInternationalPhone,
  parseStoredPhone,
  combinePhoneParts,
  getWhatsAppFormatHint,
} from '../utils/phoneData';
import { cn } from './ui/utils';

/** Default form-row input (edit profile, community join, etc.). */
const inputCls = cn(
  'w-full py-3 px-4 rounded-xl border border-[#E8DDD4] text-sm text-[#4A0D1C]',
  'placeholder:text-[#A69384] bg-white',
  'focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12 transition-all',
);

/** Default country-code trigger for form layouts. */
export const phoneCodeTriggerCls = cn(
  'w-full flex-1 flex items-center justify-center gap-1 px-2 rounded-xl',
  'border border-[#E8DDD4] bg-white text-sm font-semibold tabular-nums text-[#4A0D1C]',
  'hover:border-[#6B1428] focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12',
  'transition-all touch-manipulation shadow-none',
);

const POPULAR_CODES = new Set(['91', '1', '44', '971', '61', '65', '49', '33', '81', '974', '966']);

function getMaxNationalDigits(countryCode) {
  const code = normalizeCountryCodeDigits(countryCode);
  // E.164 allows at most 15 digits including the country calling code.
  return Math.max(4, 15 - code.length);
}

function limitNationalDigits(value, countryCode) {
  const digits = normalizePhoneDigits(value);
  return digits.slice(0, getMaxNationalDigits(countryCode));
}

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#6B5344] mb-1.5">{children}</label>;
}

function primaryCountryName(opt) {
  if (!opt?.names?.length) return '';
  return opt.names[0];
}

function countrySubtitle(opt) {
  if (!opt?.names || opt.names.length <= 1) return '';
  const extra = opt.names.length - 1;
  return extra === 1 ? `+ ${opt.names[1]}` : `+${extra} more`;
}

export function PhoneLabelWithWhatsAppOtp({
  title,
  otpSent,
  verified,
  onSend,
  disabled,
  showOtp = true,
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-[#6B5344]">
      <span>{title}</span>
      {showOtp && (
        <span className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={onSend}
            disabled={disabled}
            className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold leading-none border border-[#25D366] bg-[#25D366] text-white shadow-sm hover:bg-[#128C7E] hover:border-[#128C7E] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
          >
            {otpSent ? 'Resend WhatsApp OTP' : 'Send WhatsApp OTP'}
          </button>
        </span>
      )}
      {verified && (
        <span className="text-[#15803D] font-semibold">✓ WhatsApp verified</span>
      )}
    </span>
  );
}

/**
 * Country calling-code picker — cream/maroon PWA theme, searchable list,
 * popular codes first, portal above signup overlays.
 */
export function PhoneCodeSelect({
  value,
  options,
  onChange,
  wrapperClassName = 'relative w-[76px] flex-shrink-0',
  triggerClassName = phoneCodeTriggerCls,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 280, maxHeight: 320, openUp: false });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchText.includes(q));
  }, [options, query]);

  const { popular, rest } = useMemo(() => {
    if (query.trim()) {
      return { popular: [], rest: filtered };
    }
    const popularList = [];
    const restList = [];
    for (const opt of filtered) {
      if (POPULAR_CODES.has(opt.code)) popularList.push(opt);
      else restList.push(opt);
    }
    // Keep popular in preferred order from options (already sorted that way).
    return { popular: popularList, rest: restList };
  }, [filtered, query]);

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
      const menuWidth = Math.min(300, window.innerWidth - 24);
      const preferredHeight = 340;
      const gap = 8;
      const spaceBelow = window.innerHeight - rect.bottom - 16;
      const spaceAbove = rect.top - 16;
      const openUp = spaceBelow < 260 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(200, Math.min(preferredHeight, openUp ? spaceAbove - gap : spaceBelow - gap));
      let left = rect.left;
      if (left + menuWidth > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - menuWidth - 12);
      }
      if (left < 12) left = 12;
      setMenuPos({
        top: openUp ? undefined : rect.bottom + gap,
        bottom: openUp ? window.innerHeight - rect.top + gap : undefined,
        left,
        width: menuWidth,
        maxHeight,
        openUp,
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
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    const onDocClick = (e) => {
      const inTrigger = rootRef.current?.contains(e.target);
      const inMenu = menuRef.current?.contains(e.target);
      if (!inTrigger && !inMenu) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = options.find((o) => o.code === value);
  const display = selected?.label || '+91';

  const renderOption = (opt) => {
    const selectedOpt = value === opt.code;
    const name = primaryCountryName(opt);
    const extra = countrySubtitle(opt);
    return (
      <button
        key={opt.code}
        type="button"
        onClick={() => {
          onChange(opt.code);
          setOpen(false);
        }}
        className={cn(
          'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors touch-manipulation',
          selectedOpt
            ? 'bg-[#FDF8F3] text-[#6B1428]'
            : 'text-[#1A1A1A] hover:bg-[#FDF8F3] active:bg-[#F7EFE7]',
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium truncate">{name || `+${opt.code}`}</span>
          {extra ? (
            <span className="block text-[11px] text-[#A69384] truncate mt-0.5">{extra}</span>
          ) : null}
        </span>
        <span className={cn(
          'tabular-nums text-[13px] font-semibold flex-shrink-0',
          selectedOpt ? 'text-[#6B1428]' : 'text-[#6B5344]',
        )}
        >
          +{opt.code}
        </span>
        <span className="w-4 flex-shrink-0 flex justify-center">
          {selectedOpt ? <Check className="w-4 h-4 text-[#6B1428]" strokeWidth={2.5} /> : null}
        </span>
      </button>
    );
  };

  const menu = open && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={menuRef}
        role="listbox"
        aria-label="Country calling code"
        className={cn(
          'fixed z-[260] overflow-hidden rounded-2xl border border-[#E8DDD4] bg-white',
          'shadow-[0_12px_36px_rgba(74,13,28,0.16)]',
          'animate-in fade-in-0 zoom-in-95 duration-150',
        )}
        style={{
          top: menuPos.openUp ? undefined : menuPos.top,
          bottom: menuPos.openUp ? menuPos.bottom : undefined,
          left: menuPos.left,
          width: menuPos.width,
          maxHeight: menuPos.maxHeight,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="p-2.5 border-b border-[#E8DDD4] flex-shrink-0 bg-[#FDF8F3]/60">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country or code"
              className={cn(
                'w-full pl-9 pr-3 py-2.5 text-[14px] rounded-xl',
                'border border-[#E8DDD4] bg-white text-[#1A1A1A] placeholder:text-[#A69384]',
                'focus:outline-none focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/12',
              )}
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-1.5">
          {filtered.length === 0 ? (
            <p className="px-3 py-4 text-[13px] text-center text-[#A69384]">No countries match</p>
          ) : (
            <>
              {popular.length > 0 ? (
                <div className="mb-1">
                  <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#9A8470]">
                    Popular
                  </p>
                  {popular.map(renderOption)}
                </div>
              ) : null}
              {rest.length > 0 ? (
                <div>
                  {popular.length > 0 ? (
                    <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#9A8470]">
                      All codes
                    </p>
                  ) : null}
                  {rest.map(renderOption)}
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>,
      document.body,
    )
    : null;

  return (
    <div ref={rootRef} className={wrapperClassName}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Country code ${display}`}
        className={cn(triggerClassName, open && 'border-[#6B1428] ring-2 ring-[#6B1428]/12')}
      >
        <span className="font-semibold tabular-nums leading-none">{display}</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[#A69384] flex-shrink-0 transition-transform duration-200',
            open && 'rotate-180 text-[#6B1428]',
          )}
        />
      </button>
      {menu}
    </div>
  );
}

export function PhoneInput({
  label,
  countryCode,
  nationalNumber,
  onCountryCodeChange,
  onNationalNumberChange,
  placeholder = 'Phone number',
  className = '',
}) {
  const codes = useMemo(() => getPhoneCountryCodes(), []);
  const normalizedCode = normalizeCountryCodeDigits(countryCode);
  const maxDigits = getMaxNationalDigits(normalizedCode);
  const formatHint = useMemo(() => getWhatsAppFormatHint(normalizedCode), [normalizedCode]);

  useEffect(() => {
    const digits = normalizePhoneDigits(nationalNumber || '');
    const limited = digits.slice(0, maxDigits);
    if (limited !== digits) {
      onNationalNumberChange(limited);
    }
  }, [maxDigits, nationalNumber, onNationalNumberChange]);

  return (
    <div className={className}>
      {label && <Label>{label}</Label>}
      <div className="flex items-stretch gap-2">
        <PhoneCodeSelect
          value={normalizedCode}
          options={codes}
          onChange={onCountryCodeChange}
          wrapperClassName="relative w-[84px] flex-shrink-0 self-stretch flex"
        />
        <div className="relative flex-1 min-w-0">
          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
          <input
            type="tel"
            inputMode="numeric"
            maxLength={maxDigits}
            value={nationalNumber || ''}
            onChange={(e) => onNationalNumberChange(limitNationalDigits(e.target.value, normalizedCode))}
            placeholder={placeholder}
            className={`${inputCls} pl-10`}
          />
        </div>
      </div>
      <p className="mt-1.5 text-[12px] text-[#6B5344]">{formatHint}</p>
    </div>
  );
}

export function isValidNationalPhone(national, countryCode = '91') {
  return isValidInternationalPhone(countryCode, national);
}

export function StoredPhoneInput({ label, value, onChange, placeholder, className = '' }) {
  const { countryCode, national } = useMemo(() => parseStoredPhone(value), [value]);

  return (
    <PhoneInput
      label={label}
      countryCode={countryCode}
      nationalNumber={national}
      onCountryCodeChange={(code) => onChange(combinePhoneParts(code, national))}
      onNationalNumberChange={(num) => onChange(combinePhoneParts(countryCode, num))}
      placeholder={placeholder}
      className={className}
    />
  );
}

export function formatPhoneDisplay(countryCode, nationalNumber) {
  const code = normalizeCountryCodeDigits(countryCode);
  const digits = normalizePhoneDigits(nationalNumber);
  if (!digits) return '';
  return `+${code} ${digits}`;
}
