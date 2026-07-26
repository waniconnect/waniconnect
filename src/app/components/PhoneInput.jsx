import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Phone, Search } from 'lucide-react';
import {
  getPhoneCountryCodes,
  normalizeCountryCodeDigits,
  normalizePhoneDigits,
  isValidInternationalPhone,
  parseStoredPhone,
  combinePhoneParts,
  getWhatsAppFormatHint,
} from '../utils/phoneData';

const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

const triggerCls = 'w-full flex items-center justify-center gap-0.5 py-3 px-2 rounded-xl border text-sm transition-all bg-[#F8F9FB] border-[#E5E7EB] text-[#1A1A1A] hover:border-[#6C5CE7] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10';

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
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children}</label>;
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
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-semibold text-[#374151]">
      <span>{title}</span>
      {showOtp && (
        <span className="inline-flex items-center gap-1">
          <span className="font-normal text-[#9CA3AF]"></span>
          <button
            type="button"
            onClick={onSend}
            disabled={disabled}
            className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold leading-none border border-[#25D366] bg-[#25D366] text-white shadow-sm hover:bg-[#128C7E] hover:border-[#128C7E] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 transition-all"
          >
            {otpSent ? 'Resend WhatsApp OTP' : 'Send WhatsApp OTP'}
          </button>
          <span className="font-normal text-[#9CA3AF]"></span>
        </span>
      )}
      {verified && (
        <span className="text-[#25D366] font-semibold">✓ WhatsApp verified</span>
      )}
    </span>
  );
}

export function PhoneCodeSelect({
  value,
  options,
  onChange,
  wrapperClassName = 'relative w-[68px] flex-shrink-0',
  triggerClassName = triggerCls,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, 200);
    return options.filter((opt) => opt.searchText.includes(q)).slice(0, 200);
  }, [options, query]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open || !triggerRef.current) return undefined;
    const updatePos = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      setMenuPos({ top: rect.bottom + 4, left: rect.left });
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

  const menu = open && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={menuRef}
        className="fixed z-[200] w-[220px] bg-white border border-[#E5E7EB] rounded-xl shadow-[0px_8px_24px_rgba(0,0,0,0.12)] overflow-hidden"
        style={{ top: menuPos.top, left: menuPos.left }}
      >
        <div className="p-2 border-b border-[#F3F4F6]">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9CA3AF]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Code or country"
              className="w-full pl-8 pr-3 py-1.5 text-sm rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] focus:outline-none focus:border-[#6B1428]"
              autoFocus
            />
          </div>
        </div>
        <div className="max-h-48 overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#9CA3AF]">No matches found</p>
          ) : (
            filtered.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  onChange(opt.code);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-sm tabular-nums hover:bg-[#FDF8F3] transition-colors ${
                  value === opt.code ? 'text-[#6B1428] font-medium bg-[#FDF8F3]' : 'text-[#374151]'
                }`}
              >
                {opt.label}
              </button>
            ))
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
        className={triggerClassName}
        aria-label="Country code"
      >
        <span className="font-medium tabular-nums">{display}</span>
        <ChevronDown className={`w-3 h-3 text-[#9CA3AF] flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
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
      <div className="flex gap-2">
        <PhoneCodeSelect
          value={normalizedCode}
          options={codes}
          onChange={onCountryCodeChange}
        />
        <div className="relative flex-1 min-w-0">
          <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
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
      <p className="mt-1.5 text-[12px] text-[#6B7280]">{formatHint}</p>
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
