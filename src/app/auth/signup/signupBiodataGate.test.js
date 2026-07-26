import { getMissingSignupConfirmFields } from './SignupBiodataGate';

describe('getMissingSignupConfirmFields', () => {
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

  it('returns no missing fields when everything required is present', () => {
    expect(getMissingSignupConfirmFields(complete)).toEqual([]);
  });

  it('flags birth place when coordinates are missing', () => {
    expect(getMissingSignupConfirmFields({
      ...complete,
      birthLatitude: null,
      birthLongitude: null,
    })).toContain('birthPlace');
  });

  it('flags birth time when the AM/PM format is wrong', () => {
    expect(getMissingSignupConfirmFields({
      ...complete,
      birthTime: '09:27',
    })).toContain('birthTime');
  });

  it('flags current residence when city is empty', () => {
    expect(getMissingSignupConfirmFields({
      ...complete,
      currentCity: '',
    })).toContain('currentResidence');
  });
});
