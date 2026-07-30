import { Country } from 'country-state-city';
import {
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/max';
import examples from 'libphonenumber-js/mobile/examples';

let phoneCodesCache = null;

const POPULAR_CODES = ['91', '1', '44', '971', '61', '65', '49', '33', '81', '974', '966'];

export function normalizeCountryCodeDigits(code) {
  const digits = String(code || '91').replace(/\D/g, '');
  return digits || '91';
}

export function getPhoneCountryCodes() {
  if (phoneCodesCache) return phoneCodesCache;

  const byCode = new Map();
  for (const c of Country.getAllCountries()) {
    if (!c.phonecode) continue;
    const code = normalizeCountryCodeDigits(c.phonecode);
    const existing = byCode.get(code);
    if (!existing) {
      byCode.set(code, { code, label: `+${code}`, names: [c.name] });
    } else if (!existing.names.includes(c.name)) {
      existing.names.push(c.name);
    }
  }

  for (const entry of byCode.values()) {
    entry.searchText = `+${entry.code} ${entry.code} ${entry.names.join(' ')}`.toLowerCase();
  }

  const all = [...byCode.values()].sort((a, b) => Number(a.code) - Number(b.code));
  const popular = POPULAR_CODES
    .map((pc) => all.find((item) => item.code === pc))
    .filter(Boolean);
  const rest = all.filter((item) => !popular.some((p) => p.code === item.code));
  phoneCodesCache = [...popular, ...rest];
  return phoneCodesCache;
}

export function normalizePhoneDigits(value) {
  const digits = String(value || '').replace(/\D/g, '');
  // Drop trunk prefix zeros on national numbers (India 07620… → 7620…).
  return digits.replace(/^0+/, '') || digits;
}

/**
 * Parse a country calling code + national number as a real international number.
 * `max` metadata is intentional: it validates mobile/area prefixes, not only length.
 */
export function parseInternationalPhone(countryCode, nationalNumber) {
  const code = normalizeCountryCodeDigits(countryCode);
  const national = normalizePhoneDigits(nationalNumber);
  if (!code || !national) return null;

  try {
    const parsed = parsePhoneNumberFromString(`+${code}${national}`);
    if (!parsed || !parsed.isValid() || parsed.countryCallingCode !== code) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isValidInternationalPhone(countryCode, nationalNumber) {
  return Boolean(parseInternationalPhone(countryCode, nationalNumber));
}

/**
 * Short national-number hint for the selected calling code (WhatsApp / OTP fields).
 */
export function getWhatsAppFormatHint(countryCode) {
  const code = normalizeCountryCodeDigits(countryCode);
  if (!code) return 'Enter a valid WhatsApp number for this country.';

  try {
    const iso = getCountries().find((country) => getCountryCallingCode(country) === code);
    if (!iso) {
      return 'Enter the national WhatsApp number for this country code.';
    }
    const example = getExampleNumber(iso, examples);
    if (!example) {
      return 'Enter a valid WhatsApp number for this country.';
    }
    const digits = String(example.nationalNumber || '').length;
    return digits
      ? `WhatsApp · usually ${digits} digits (e.g. ${example.formatNational()})`
      : `WhatsApp · e.g. ${example.formatNational()}`;
  } catch {
    return 'Enter a valid WhatsApp number for this country.';
  }
}

export function combinePhoneParts(countryCode, nationalNumber) {
  const code = normalizeCountryCodeDigits(countryCode);
  const national = normalizePhoneDigits(nationalNumber);
  if (!national) return '';
  return `${code}${national}`;
}

export function parseStoredPhone(stored, defaultCode = '91') {
  const digits = normalizePhoneDigits(stored);
  if (!digits) {
    return { countryCode: normalizeCountryCodeDigits(defaultCode), national: '' };
  }

  const codes = getPhoneCountryCodes()
    .map((c) => c.code)
    .sort((a, b) => b.length - a.length);

  for (const code of codes) {
    if (digits.startsWith(code) && digits.length > code.length) {
      return { countryCode: code, national: digits.slice(code.length) };
    }
  }

  if (digits.length === 10) {
    return { countryCode: '91', national: digits };
  }

  return { countryCode: normalizeCountryCodeDigits(defaultCode), national: digits };
}

export function formatPhoneDisplay(countryCode, nationalNumber) {
  const code = normalizeCountryCodeDigits(countryCode);
  const national = normalizePhoneDigits(nationalNumber);
  if (!national) return '';
  return `+${code} ${national}`;
}

export function formatStoredPhoneDisplay(stored) {
  const { countryCode, national } = parseStoredPhone(stored);
  return formatPhoneDisplay(countryCode, national);
}
