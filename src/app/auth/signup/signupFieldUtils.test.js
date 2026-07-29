import {
  getEffectiveCreatorRelation,
  getPartnerPreferencesPayload,
} from './signupFieldUtils';

describe('signup field helpers', () => {
  it('uses the Other relation description as the persisted creator relation', () => {
    expect(getEffectiveCreatorRelation({
      profileFor: 'Other',
      creatorRelation: 'Other',
      creatorRelationOther: 'Family Friend',
    })).toBe('Family Friend');
  });

  it('provides safe inferred relations for mobile locked creator flows', () => {
    expect(getEffectiveCreatorRelation({
      profileFor: 'Daughter',
      creatorGender: 'Female',
    })).toBe('Mother');
    expect(getEffectiveCreatorRelation({ profileFor: 'Brother' })).toBe('Guardian');
    expect(getEffectiveCreatorRelation({ profileFor: 'Other' })).toBe('Friend');
  });

  it('builds the partner-preference patch saved after visual Step 3', () => {
    expect(getPartnerPreferencesPayload({
      expectations: ['Compatible', 'Family-Oriented'],
      expectationsOther: 'Values education',
      prefAgeMin: '24',
      prefAgeMax: '30',
      prefHeightMin: "5'2\"",
      prefHeightMax: "5'10\"",
      prefIncomeMinLpa: '8',
      prefMaritalStatuses: ['Never Married'],
      prefEducationLevels: ["Bachelor's (Completed)"],
      prefLocations: ['Mumbai', 'Other'],
      prefLocationsOther: 'Nashik',
    })).toEqual({
      expectations: ['Compatible', 'Family-Oriented'],
      expectationsOther: 'Values education',
      prefAgeMin: 24,
      prefAgeMax: 30,
      prefHeightMin: "5'2\"",
      prefHeightMax: "5'10\"",
      prefIncomeMinLpa: 8,
      prefMaritalStatuses: ['Never Married'],
      prefEducationLevels: ["Bachelor's (Completed)"],
      prefLocations: ['Mumbai', 'Nashik'],
    });
  });
});
