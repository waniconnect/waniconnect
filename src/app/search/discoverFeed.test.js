import {
  filterMatchesByPartnerPrefs,
  matchSatisfiesPartnerPrefs,
  rankDiscoverFeed,
  hasPartnerFitCriteria,
  scoreProfileQuality,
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

  it('filters and ranks For You list with prefs above quality', () => {
    const matches = [
      {
        id: 'a',
        name: 'A',
        age: 28,
        maritalStatus: 'Never Married',
        location: 'Pune',
        skipped: false,
        profileCompletionScore: 100,
        photoCount: 4,
        verificationTaskCount: 3,
      },
      {
        id: 'b',
        name: 'B',
        age: 45,
        maritalStatus: 'Never Married',
        location: 'Pune',
        skipped: false,
      },
      {
        id: 'c',
        name: 'C',
        age: 27,
        maritalStatus: 'Never Married',
        location: 'Pune',
        verified: true,
        interestReceived: true,
        skipped: false,
        profileCompletionScore: 40,
        photoCount: 0,
        verificationTaskCount: 1,
      },
    ];
    const fitted = filterMatchesByPartnerPrefs(prefs, matches);
    expect(fitted.map((m) => m.id)).toEqual(['a', 'c']);
    // Interest-received engagement outranks higher completion/photos.
    const ranked = rankDiscoverFeed('forYou', fitted, () => null);
    expect(ranked[0].id).toBe('c');
    expect(ranked[1].id).toBe('a');
  });
});

describe('discoverFeed profile quality ranking', () => {
  it('scores completion above photos and verification tasks', () => {
    const highCompletion = scoreProfileQuality({
      profileCompletionScore: 100,
      photoCount: 1,
      verificationTaskCount: 0,
    });
    const manyPhotos = scoreProfileQuality({
      profileCompletionScore: 80,
      photoCount: 5,
      verificationTaskCount: 3,
    });
    expect(highCompletion).toBeGreaterThan(manyPhotos);
  });

  it('ranks Discover by completion → photos → verification tasks', () => {
    const matches = [
      {
        id: 'no-photo',
        name: 'Chetan',
        skipped: false,
        profileCompletionScore: 80,
        photoCount: 0,
        verificationTaskCount: 1,
      },
      {
        id: 'best',
        name: 'Ankita',
        skipped: false,
        profileCompletionScore: 100,
        photoCount: 4,
        verificationTaskCount: 3,
        verified: true,
      },
      {
        id: 'mid',
        name: 'Ravi',
        skipped: false,
        profileCompletionScore: 100,
        photoCount: 3,
        verificationTaskCount: 2,
      },
      {
        id: 'incomplete',
        name: 'Sneha',
        skipped: false,
        profileCompletionScore: 60,
        photoCount: 4,
        verificationTaskCount: 3,
      },
    ];

    const ranked = rankDiscoverFeed('discover', matches, () => null);
    expect(ranked.map((m) => m.id)).toEqual(['best', 'mid', 'no-photo', 'incomplete']);
  });
});
