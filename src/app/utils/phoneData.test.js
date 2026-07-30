import { getWhatsAppFormatHint, normalizePhoneDigits } from './phoneData';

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
