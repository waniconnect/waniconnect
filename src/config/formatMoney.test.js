import { formatMoney } from './constants';

describe('formatMoney', () => {
  test('formats small INR values as LPA', () => {
    expect(formatMoney('14', 'INR')).toBe('₹ 14 LPA');
    expect(formatMoney('14 LPA', 'INR')).toBe('₹ 14 LPA');
    expect(formatMoney(12, 'INR')).toBe('₹ 12 LPA');
  });

  test('converts absolute rupees to LPA with up to two decimals', () => {
    expect(formatMoney('1455000', 'INR')).toBe('₹ 14.55 LPA');
    expect(formatMoney('1445000', 'INR')).toBe('₹ 14.45 LPA');
    expect(formatMoney('1400000', 'INR')).toBe('₹ 14 LPA');
    expect(formatMoney('1200000', 'INR')).toBe('₹ 12 LPA');
  });

  test('does not double-append LPA when amount already includes it', () => {
    expect(formatMoney('12 LPA', 'INR')).toBe('₹ 12 LPA');
    expect(formatMoney('12.5 lakhs', 'INR')).toBe('₹ 12.5 LPA');
  });

  test('formats non-INR currencies without forcing LPA', () => {
    expect(formatMoney('80000', 'USD')).toBe('$ 80,000');
  });

  test('returns empty for blank amounts', () => {
    expect(formatMoney('', 'INR')).toBe('');
    expect(formatMoney(null, 'INR')).toBe('');
  });
});
