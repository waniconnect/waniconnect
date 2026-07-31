/**
 * Package / income currency catalog + display helpers.
 * INR uses LPA entry; other currencies use absolute annual amounts.
 */

function isoToFlag(iso) {
  const code = String(iso || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return [...code].map((ch) => String.fromCodePoint(127397 + ch.charCodeAt(0))).join('');
}

/** @typedef {{ code: string, symbol: string, country: string, iso: string, flag: string, usesLpa: boolean }} CurrencyOption */

/** @type {CurrencyOption[]} */
export const CURRENCY_OPTIONS = [
  { code: 'INR', symbol: '₹', country: 'India', iso: 'IN', flag: isoToFlag('IN'), usesLpa: true },
  { code: 'USD', symbol: '$', country: 'United States', iso: 'US', flag: isoToFlag('US'), usesLpa: false },
  { code: 'GBP', symbol: '£', country: 'United Kingdom', iso: 'GB', flag: isoToFlag('GB'), usesLpa: false },
  { code: 'EUR', symbol: '€', country: 'Eurozone', iso: 'EU', flag: '🇪🇺', usesLpa: false },
  { code: 'AED', symbol: 'د.إ', country: 'United Arab Emirates', iso: 'AE', flag: isoToFlag('AE'), usesLpa: false },
  { code: 'AUD', symbol: 'A$', country: 'Australia', iso: 'AU', flag: isoToFlag('AU'), usesLpa: false },
  { code: 'CAD', symbol: 'C$', country: 'Canada', iso: 'CA', flag: isoToFlag('CA'), usesLpa: false },
  { code: 'SGD', symbol: 'S$', country: 'Singapore', iso: 'SG', flag: isoToFlag('SG'), usesLpa: false },
  { code: 'CHF', symbol: 'CHF', country: 'Switzerland', iso: 'CH', flag: isoToFlag('CH'), usesLpa: false },
  { code: 'JPY', symbol: '¥', country: 'Japan', iso: 'JP', flag: isoToFlag('JP'), usesLpa: false },
  { code: 'QAR', symbol: 'QR', country: 'Qatar', iso: 'QA', flag: isoToFlag('QA'), usesLpa: false },
  { code: 'SAR', symbol: 'SR', country: 'Saudi Arabia', iso: 'SA', flag: isoToFlag('SA'), usesLpa: false },
  { code: 'NZD', symbol: 'NZ$', country: 'New Zealand', iso: 'NZ', flag: isoToFlag('NZ'), usesLpa: false },
];

/** Popular currencies first in pickers (India first for WaniConnect). */
export const POPULAR_CURRENCY_CODES = ['INR', 'USD', 'AED', 'GBP', 'EUR', 'SGD', 'AUD', 'CAD'];

/** Quick LPA taps for India — no slider. */
export const INDIA_LPA_QUICK_PICKS = [5, 8, 10, 12, 15, 18, 20, 25, 30, 40, 50];

export function getCurrencyOption(code) {
  const normalized = String(code || 'INR').trim().toUpperCase() || 'INR';
  return CURRENCY_OPTIONS.find((c) => c.code === normalized) || CURRENCY_OPTIONS[0];
}

export function currencyUsesLpa(code) {
  return Boolean(getCurrencyOption(code).usesLpa);
}

export function currencySymbol(code) {
  return getCurrencyOption(code).symbol;
}

/** Strip to a decimal-friendly amount string for inputs. */
export function sanitizeAmountInput(raw) {
  const cleaned = String(raw || '').replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

/**
 * India LPA only — e.g. "12.43". Max 3 digits before decimal, 2 after.
 * No currency symbols, no commas.
 */
export function sanitizeLpaInput(raw) {
  const cleaned = String(raw || '').replace(/[^\d.]/g, '');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  const whole = (parts[0] || '').slice(0, 3);
  if (parts.length === 1) return whole;
  const decimals = parts.slice(1).join('').slice(0, 2);
  // Keep trailing dot while typing "12."
  if (cleaned.endsWith('.') && decimals.length === 0) return `${whole}.`;
  return decimals.length ? `${whole}.${decimals}` : whole;
}

export function parseAmountNumber(raw) {
  const n = Number(String(raw || '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

/**
 * Persist value for Profile.annualIncome / employment.annualIncome.
 * INR: store absolute rupees from LPA. Others: store absolute annual figure.
 */
export function packageValueToStoredIncome(packageValue, currency) {
  const n = parseAmountNumber(packageValue);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (currencyUsesLpa(currency)) {
    return String(Math.round(n * 100000));
  }
  return String(Math.round(n));
}

/**
 * Load stored absolute income into the edit/signup input field value.
 * INR → LPA decimal string; others → absolute string.
 */
export function storedIncomeToPackageValue(annualIncome, currency) {
  const n = parseAmountNumber(annualIncome);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (currencyUsesLpa(currency)) {
    const lpa = n / 100000;
    const rounded = Math.round(lpa * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : String(rounded);
  }
  return String(Math.round(n));
}

/**
 * Profile-facing package parts for pills / glance.
 * @returns {{ symbol: string, amountText: string, unit: string | null, label: string } | null}
 */
export function formatPackageDisplay(annualIncome, currency = 'INR') {
  const n = parseAmountNumber(annualIncome);
  if (!Number.isFinite(n) || n <= 0) return null;
  const opt = getCurrencyOption(currency);

  if (opt.usesLpa) {
    // Absolute rupees (>= 1000) or already LPA-scale
    const lpa = Math.abs(n) >= 1000 ? n / 100000 : n;
    const display = Math.round(lpa * 100) / 100;
    const pretty = Number.isInteger(display)
      ? String(display)
      : display.toFixed(2).replace(/\.?0+$/, '');
    return {
      symbol: opt.symbol,
      amountText: pretty,
      unit: 'LPA',
      label: `${opt.symbol} ${pretty} LPA`,
    };
  }

  const locale = opt.code === 'USD' ? 'en-US' : 'en-IN';
  const amountText = Math.round(n).toLocaleString(locale);
  return {
    symbol: opt.symbol,
    amountText,
    unit: null,
    label: `${opt.symbol}${amountText}`,
  };
}

export function sortedCurrencyOptions() {
  const popular = POPULAR_CURRENCY_CODES
    .map((code) => getCurrencyOption(code))
    .filter(Boolean);
  const rest = CURRENCY_OPTIONS.filter((c) => !POPULAR_CURRENCY_CODES.includes(c.code));
  return { popular, rest, all: [...popular, ...rest] };
}
