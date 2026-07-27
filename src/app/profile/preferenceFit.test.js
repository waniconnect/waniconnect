import {
  computePreferenceFit,
  discoveryFiltersToPartnerPreferences,
  isPartnerPreferencesEmpty,
  sanitizePartnerPreferences,
} from './preferenceFit';

describe('preferenceFit', () => {
  it('sanitizes and detects empty prefs', () => {
    expect(isPartnerPreferencesEmpty(null)).toBe(true);
    expect(sanitizePartnerPreferences({ ageMin: 24, ageMax: 30 })).toEqual({
      ageMin: 24,
      ageMax: 30,
    });
  });

  it('maps discovery filters to partner preferences', () => {
    const prefs = discoveryFiltersToPartnerPreferences({
      ageMin: '25',
      ageMax: '32',
      marital: ['Never Married'],
      locations: ['Pune'],
      diet: [],
    });
    expect(prefs).toEqual({
      ageMin: 25,
      ageMax: 32,
      marital: ['Never Married'],
      locations: ['Pune'],
    });
  });

  it('scores preference fit against viewer biodata', () => {
    const fit = computePreferenceFit(
      {
        candidateDateOfBirth: '1998-01-15',
        maritalStatus: 'Never Married',
        currentCity: 'Pune',
        diet: 'Vegetarian',
      },
      {
        ageMin: 24,
        ageMax: 30,
        marital: ['Never Married'],
        locations: ['Pune'],
        diet: ['Vegetarian'],
      },
    );
    expect(fit.total).toBe(4);
    expect(fit.met).toBe(4);
    expect(fit.rows.every((r) => r.matched === true)).toBe(true);
  });
});
