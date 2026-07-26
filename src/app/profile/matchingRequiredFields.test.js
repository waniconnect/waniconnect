import { getMissingSignupConfirmFields } from './matchingRequiredFields';

// Jest (CRA) — keep in sync with backend MatchingEssentialsGuard rules.

describe('matching essentials (phase 5 regression)', () => {
  const complete = {
    community: 'Ladshakhiya Wani',
    currentCountry: 'India',
    currentCity: 'Pune',
    birthName: 'Varun',
    birthPlace: 'Pune, Maharashtra, India',
    birthLatitude: 18.52,
    birthLongitude: 73.85,
    birthTime: '09:27 AM',
  };

  it('treats a complete profile as ready for matching', () => {
    expect(getMissingSignupConfirmFields(complete)).toEqual([]);
  });

  it('requires community, residence, birth name/place/time', () => {
    expect(getMissingSignupConfirmFields({})).toEqual(
      expect.arrayContaining([
        'community',
        'currentResidence',
        'birthName',
        'birthPlace',
        'birthTime',
      ]),
    );
  });

  it('does not require photo at signup confirm (photo is a matching gate after Home)', () => {
    expect(getMissingSignupConfirmFields(complete)).not.toContain('photo');
  });
});
