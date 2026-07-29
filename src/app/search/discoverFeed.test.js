import {
  filterMatchesByPartnerPrefs,
  matchSatisfiesPartnerPrefs,
  rankDiscoverFeed,
  hasPartnerFitCriteria,
} from './discoverFeed';

describe('discoverFeed partner prefs', () => {
  const prefs = {
    prefAgeMin: 25,
    prefAgeMax: 32,
    prefMaritalStatuses: ['Never Married'],
    prefLocations: ['Pune'],
  };

  it('detects partner fit criteria', () => {
    expect(hasPartnerFitCriteria(prefs)).toBe(true);
    expect(hasPartnerFitCriteria({})).toBe(false);
  });

  it('keeps profiles that satisfy prefs', () => {
    const match = {
      age: 28,
      maritalStatus: 'Never Married',
      location: 'Pune, Maharashtra',
      height: "5'6\"",
      education: "Bachelor's (Completed)",
      income: '8 LPA',
    };
    expect(matchSatisfiesPartnerPrefs(prefs, match)).toBe(true);
  });

  it('rejects age outside range', () => {
    expect(matchSatisfiesPartnerPrefs(prefs, {
      age: 40,
      maritalStatus: 'Never Married',
      location: 'Pune',
    })).toBe(false);
  });

  it('filters and ranks For You list', () => {
    const matches = [
      { id: 'a', name: 'A', age: 28, maritalStatus: 'Never Married', location: 'Pune', compatibility: 40, skipped: false },
      { id: 'b', name: 'B', age: 45, maritalStatus: 'Never Married', location: 'Pune', compatibility: 90, skipped: false },
      { id: 'c', name: 'C', age: 27, maritalStatus: 'Never Married', location: 'Pune', compatibility: 80, skipped: false },
    ];
    const fitted = filterMatchesByPartnerPrefs(prefs, matches);
    expect(fitted.map((m) => m.id)).toEqual(['a', 'c']);
    const ranked = rankDiscoverFeed('For You', fitted, () => null);
    expect(ranked[0].id).toBe('c');
  });
});
