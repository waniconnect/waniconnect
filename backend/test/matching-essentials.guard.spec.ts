import { MatchingEssentialsGuard } from '../src/verification/matching-essentials.guard';

describe('MatchingEssentialsGuard field gaps', () => {
  // Access private helper without spinning up Nest DI.
  const getMissingFields = (profile: Record<string, unknown>) =>
    (Object.create(MatchingEssentialsGuard.prototype) as { getMissingFields: (p: Record<string, unknown>) => string[] })
      .getMissingFields(profile);

  const complete = {
    community: 'Ladshakhiya Wani',
    currentCountry: 'India',
    currentCountryOther: null,
    currentCity: 'Pune',
    currentCityOther: null,
    birthName: 'Varun',
    birthPlace: 'Pune, Maharashtra, India',
    birthLatitude: 18.52,
    birthLongitude: 73.85,
    birthTime: '09:27 AM',
    photos: [{ id: 'p1' }],
  };

  it('requires a photo even when kundali fields are complete', () => {
    expect(getMissingFields({ ...complete, photos: [] })).toEqual(['photo']);
  });

  it('returns no gaps when essentials and a photo exist', () => {
    expect(getMissingFields(complete)).toEqual([]);
  });

  it('still flags kundali essentials when photo is present', () => {
    expect(getMissingFields({
      ...complete,
      community: null,
      birthTime: '9:27',
    })).toEqual(expect.arrayContaining(['community', 'birthTime']));
  });
});
