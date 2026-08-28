import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Phone, Search } from 'lucide-react';
import {
  getPhoneCountryCodes,
  normalizeCountryCodeDigits,
  normalizePhoneDigits,
  isValidInternationalPhone,
  coercePhoneParts,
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
  if (opt?.name) return opt.name;
  if (!opt?.names?.length) return '';
  return opt.names[0];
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
 * Country calling-code picker — flag + name + code list (easy tap targets).
 * Popular countries first; searchable; portal above signup overlays.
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
  const [selectedIso, setSelectedIso] = useState(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 320, maxHeight: 320, openUp: false });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchText.includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!options.some((o) => o.iso === selectedIso && o.code === value)) {
      const match = options.find((o) => o.code === value);
      setSelectedIso(match?.iso || null);
    }
  }, [value, options, selectedIso]);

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
      const row = triggerRef.current.closest('[data-phone-row]');
      const rowRect = row?.getBoundingClientRect();
      const menuWidth = Math.min(
        window.innerWidth - 24,
        Math.max(rowRect?.width || 0, 300, rect.width),
      );
      const preferredHeight = 360;
      const gap = 6;
      const spaceBelow = window.innerHeight - (rowRect?.bottom ?? rect.bottom) - 16;
      const spaceAbove = (rowRect?.top ?? rect.top) - 16;
      const openUp = spaceBelow < 280 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(220, Math.min(preferredHeight, openUp ? spaceAbove - gap : spaceBelow - gap));
      let left = rowRect?.left ?? rect.left;
      if (left + menuWidth > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - menuWidth - 12);
      }
      if (left < 12) left = 12;
      const anchorBottom = rowRect?.bottom ?? rect.bottom;
      const anchorTop = rowRect?.top ?? rect.top;
      setMenuPos({
        top: openUp ? undefined : anchorBottom + gap,
        bottom: openUp ? window.innerHeight - anchorTop + gap : undefined,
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

  const selected = (selectedIso && options.find((o) => o.iso === selectedIso))
    || options.find((o) => o.code === value)
    || null;
  const displayCode = selected?.label || `+${value || '91'}`;
  const displayFlag = selected?.flag || '';

  const renderOption = (opt) => {
    const selectedOpt = selectedIso ? selectedIso === opt.iso : value === opt.code;
    const name = opt.name || primaryCountryName(opt) || `+${opt.code}`;
    return (
      <button
        key={opt.iso || `${opt.code}-${name}`}
        type="button"
        role="option"
        aria-selected={selectedOpt}
        onClick={() => {
          setSelectedIso(opt.iso || null);
          onChange(opt.code, opt.iso || null);
          setOpen(false);
        }}
        className={cn(
          'w-full flex items-center gap-3 px-3.5 py-3.5 text-left transition-colors touch-manipulation min-h-[52px]',
          selectedOpt
            ? 'bg-[#F0F2F5] text-[#1A1A1A]'
            : 'bg-white text-[#1A1A1A] active:bg-[#F5F5F5]',
        )}
      >
        <span className="text-[22px] leading-none w-8 text-center flex-shrink-0" aria-hidden>
          {opt.flag || '🏳️'}
        </span>
        <span className="min-w-0 flex-1 text-[16px] font-medium truncate">{name}</span>
        <span className="tabular-nums text-[15px] font-medium text-[#1A1A1A] flex-shrink-0">
          +{opt.code}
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
          'fixed z-[260] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white',
          'shadow-[0_8px_28px_rgba(0,0,0,0.12)]',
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
        <div className="p-2 border-b border-[#E5E7EB] flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search country or code"
              className={cn(
                'w-full pl-9 pr-3 py-2.5 text-[15px] rounded-xl',
                'border border-[#E5E7EB] bg-[#F9FAFB] text-[#1A1A1A] placeholder:text-[#9CA3AF]',
                'focus:outline-none focus:border-[#9CA3AF] focus:bg-white',
              )}
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          {filtered.length === 0 ? (
            <p className="px-3 py-5 text-[14px] text-center text-[#9CA3AF]">No countries match</p>
          ) : (
            filtered.map(renderOption)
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
        aria-label={`Country code ${displayCode}`}
        className={cn(triggerClassName, open && 'border-[#1A1A1A] ring-2 ring-black/5')}
      >
        {displayFlag ? (
          <span className="text-[18px] leading-none flex-shrink-0" aria-hidden>{displayFlag}</span>
        ) : null}
        <span className="font-semibold tabular-nums leading-none">{displayCode}</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[#9CA3AF] flex-shrink-0 transition-transform duration-200',
            open && 'rotate-180 text-[#1A1A1A]',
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
  countryIso = null,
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

  const handleNationalChange = (value) => {
    const coerced = coercePhoneParts(normalizedCode, value, countryIso);
    if (coerced.countryCode !== normalizedCode) {
      onCountryCodeChange(coerced.countryCode, coerced.iso);
    } else if (coerced.iso && coerced.iso !== countryIso) {
      onCountryCodeChange(normalizedCode, coerced.iso);
    }
    onNationalNumberChange(coerced.national);
  };

  return (
    <div className={className}>
      {label && <Label>{label}</Label>}
      <div className="flex items-stretch gap-2" data-phone-row>
        <PhoneCodeSelect
          value={normalizedCode}
          options={codes}
          onChange={onCountryCodeChange}
          wrapperClassName="relative w-[108px] flex-shrink-0 self-stretch flex"
        />
        <div className="relative flex-1 min-w-0">
          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
          <input
            type="tel"
            inputMode="numeric"
            maxLength={maxDigits}
            value={nationalNumber || ''}
            onChange={(e) => handleNationalChange(e.target.value)}
            placeholder={placeholder}
            className={`${inputCls} pl-10`}
          />
        </div>
      </div>
      <p className="mt-1.5 text-[12px] text-[#6B5344]">{formatHint}</p>
    </div>
  );
}

export function isValidNationalPhone(national, countryCode = '91', countryIso = null) {
  return isValidInternationalPhone(countryCode, national, countryIso);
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
