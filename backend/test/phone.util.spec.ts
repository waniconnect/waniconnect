import { buildE164FromParts, coercePhoneParts } from '../src/common/phone.util';

describe('phone.util', () => {
  it('strips duplicated calling code before building E.164', () => {
    expect(coercePhoneParts('44', '447911123456')).toEqual({
      countryCode: '44',
      national: '7911123456',
      iso: 'GG',
    });
    expect(buildE164FromParts('44', '447911123456')).toBe('447911123456');
  });

  it('builds E.164 from a pasted international number', () => {
    expect(buildE164FromParts('91', '+6591234567')).toBe('6591234567');
  });
});
