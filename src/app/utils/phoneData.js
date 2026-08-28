import {
  getCountries,
  getCountryCallingCode,
  getExampleNumber,
  parsePhoneNumberFromString,
} from 'libphonenumber-js/max';
import examples from 'libphonenumber-js/mobile/examples';

let phoneCodesCache = null;

/** Preferred country ISO when several share a calling code (shown first / default flag). */
const PREFERRED_ISO_BY_CODE = {
  1: 'US',
  7: 'RU',
  44: 'GB',
};

const POPULAR_ISOS = ['IN', 'US', 'CA', 'GB', 'AE', 'AU', 'SG', 'DE', 'FR', 'JP', 'QA', 'SA'];

let regionNames = null;
function countryDisplayName(iso) {
  try {
    if (!regionNames) {
      regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    }
    return regionNames.of(iso) || iso;
  } catch {
    return iso;
  }
}

function isoToFlag(iso) {
  const code = String(iso || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return [...code].map((ch) => String.fromCodePoint(127397 + ch.charCodeAt(0))).join('');
}

export function normalizeCountryCodeDigits(code) {
  const digits = String(code || '91').replace(/\D/g, '');
  return digits || '91';
}

/**
 * One row per country (screenshot-style picker).
 * Built from libphonenumber metadata — no country-state-city dependency.
 */
export function getPhoneCountryCodes() {
  if (phoneCodesCache) return phoneCodesCache;

  const rows = [];
  for (const iso of getCountries()) {
    let callingCode;
    try {
      callingCode = getCountryCallingCode(iso);
    } catch {
      continue;
    }
    const code = normalizeCountryCodeDigits(callingCode);
    const name = countryDisplayName(iso);
    rows.push({
      code,
      iso,
      name,
      flag: isoToFlag(iso),
      label: `+${code}`,
      names: [name],
      searchText: `+${code} ${code} ${name} ${iso}`.toLowerCase(),
    });
  }

  rows.sort((a, b) => {
    if (a.code !== b.code) return Number(a.code) - Number(b.code);
    const preferred = PREFERRED_ISO_BY_CODE[a.code];
    if (preferred) {
      if (a.iso === preferred) return -1;
      if (b.iso === preferred) return 1;
    }
    return a.name.localeCompare(b.name);
  });

  const popular = POPULAR_ISOS
    .map((iso) => rows.find((item) => item.iso === iso))
    .filter(Boolean);
  const rest = rows.filter((item) => !popular.some((p) => p.iso === item.iso));
  phoneCodesCache = [...popular, ...rest];
  return phoneCodesCache;
}

export function normalizePhoneDigits(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.replace(/^0+/, '') || digits;
}

/**
 * Normalize user input before validation — international users often paste
 * +E.164 or include the calling code in the national field.
 * @returns {{ countryCode: string, national: string, iso: string|null }}
 */
export function coercePhoneParts(countryCode, nationalInput, countryIso = null) {
  const raw = String(nationalInput || '').trim();
  let code = normalizeCountryCodeDigits(countryCode);
  let iso = countryIso || null;

  if (raw.startsWith('+')) {
    try {
      const parsed = parsePhoneNumberFromString(raw);
      if (parsed?.isValid()) {
        return {
          countryCode: parsed.countryCallingCode,
          national: String(parsed.nationalNumber),
          iso: parsed.country || iso,
        };
      }
    } catch {
      /* fall through */
    }
  }

  let national = normalizePhoneDigits(raw);
  if (!national) {
    return { countryCode: code, national: '', iso };
  }

  if (national.startsWith(code) && national.length > code.length + 4) {
    const stripped = national.slice(code.length);
    try {
      const parsed = parsePhoneNumberFromString(
        `+${code}${stripped}`,
        iso || undefined,
      );
      if (parsed?.isValid() && parsed.countryCallingCode === code) {
        national = String(parsed.nationalNumber);
        iso = parsed.country || iso;
      }
    } catch {
      /* keep original national */
    }
  }

  if (iso) {
    try {
      const parsed = parsePhoneNumberFromString(national, iso);
      if (parsed?.isValid() && parsed.countryCallingCode === code) {
        return {
          countryCode: parsed.countryCallingCode,
          national: String(parsed.nationalNumber),
          iso: parsed.country || iso,
        };
      }
    } catch {
      /* fall through */
    }
  }

  return { countryCode: code, national, iso };
}

export function parseInternationalPhone(countryCode, nationalNumber, countryIso = null) {
  const coerced = coercePhoneParts(countryCode, nationalNumber, countryIso);
  const { countryCode: code, national, iso } = coerced;
  if (!code || !national) return null;

  try {
    const parsed = iso
      ? parsePhoneNumberFromString(national, iso)
      : parsePhoneNumberFromString(`+${code}${national}`);
    if (!parsed || !parsed.isValid() || parsed.countryCallingCode !== code) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isValidInternationalPhone(countryCode, nationalNumber, countryIso = null) {
  return Boolean(parseInternationalPhone(countryCode, nationalNumber, countryIso));
}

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
    // National format often includes a trunk "0" (e.g. India) — omit it in the hint.
    const sample = String(example.formatNational() || '')
      .replace(/^0[\s-]*/, '')
      .trim();
    return digits
      ? `WhatsApp · usually ${digits} digits (e.g. ${sample})`
      : `WhatsApp · e.g. ${sample}`;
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

  const codes = [...new Set(getPhoneCountryCodes().map((c) => c.code))]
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
