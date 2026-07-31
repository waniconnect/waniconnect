import {
  currencyUsesLpa,
  formatPackageDisplay,
  packageValueToStoredIncome,
  storedIncomeToPackageValue,
  sanitizeAmountInput,
  sanitizeLpaInput,
} from './currencyOptions';

describe('currencyOptions', () => {
  test('INR uses LPA; USD does not', () => {
    expect(currencyUsesLpa('INR')).toBe(true);
    expect(currencyUsesLpa('USD')).toBe(false);
  });

  test('packageValueToStoredIncome converts LPA to rupees', () => {
    expect(packageValueToStoredIncome('18.43', 'INR')).toBe('1843000');
    expect(packageValueToStoredIncome('120000', 'USD')).toBe('120000');
  });

  test('storedIncomeToPackageValue reverses for edit inputs', () => {
    expect(storedIncomeToPackageValue('1843000', 'INR')).toBe('18.43');
    expect(storedIncomeToPackageValue('120000', 'USD')).toBe('120000');
  });

  test('formatPackageDisplay shows symbol + LPA for INR', () => {
    expect(formatPackageDisplay('1843000', 'INR')).toEqual(expect.objectContaining({
      symbol: '₹',
      amountText: '18.43',
      unit: 'LPA',
      label: '₹ 18.43 LPA',
    }));
  });

  test('formatPackageDisplay shows $ absolute for USD', () => {
    expect(formatPackageDisplay('120000', 'USD')).toEqual(expect.objectContaining({
      symbol: '$',
      amountText: '120,000',
      unit: null,
    }));
  });

  test('sanitizeAmountInput keeps decimals', () => {
    expect(sanitizeAmountInput('18.439x')).toBe('18.43');
  });

  test('sanitizeLpaInput caps at 12.43-style precision', () => {
    expect(sanitizeLpaInput('12.439')).toBe('12.43');
    expect(sanitizeLpaInput('₹12.43 LPA')).toBe('12.43');
    expect(sanitizeLpaInput('1234.5')).toBe('123.5');
    expect(sanitizeLpaInput('12.')).toBe('12.');
  });
});
