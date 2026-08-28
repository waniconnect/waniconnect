import {
  coercePhoneParts,
  getWhatsAppFormatHint,
  isValidInternationalPhone,
  normalizePhoneDigits,
} from './phoneData';

describe('coercePhoneParts', () => {
  it('strips a duplicated country calling code from pasted numbers', () => {
    expect(coercePhoneParts('44', '447911123456')).toEqual({
      countryCode: '44',
      national: '7911123456',
      iso: 'GG',
    });
  });

  it('parses full E.164 paste and returns country + national', () => {
    expect(coercePhoneParts('91', '+971501234567')).toEqual({
      countryCode: '971',
      national: '501234567',
      iso: 'AE',
    });
  });
});

describe('isValidInternationalPhone', () => {
  it('accepts international numbers when users include the calling code in the field', () => {
    expect(isValidInternationalPhone('971', '971501234567')).toBe(true);
    expect(isValidInternationalPhone('44', '447911123456')).toBe(true);
  });
});

describe('getWhatsAppFormatHint', () => {
  it('returns a digit hint for India (+91)', () => {
    const hint = getWhatsAppFormatHint('91');
    expect(hint.toLowerCase()).toContain('whatsapp');
    expect(hint).toMatch(/\d+/);
  });

  it('returns a hint for US/Canada (+1)', () => {
    const hint = getWhatsAppFormatHint('1');
    expect(hint.toLowerCase()).toContain('whatsapp');
  });
});

describe('normalizePhoneDigits', () => {
  it('strips trunk prefix zeros from national numbers', () => {
    expect(normalizePhoneDigits('07620224341')).toBe('7620224341');
    expect(normalizePhoneDigits('7620224341')).toBe('7620224341');
  });
});
