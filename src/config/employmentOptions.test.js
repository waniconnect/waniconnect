import {
  SIGNUP_EMPLOYMENT_TYPE,
  SIGNUP_EMPLOYMENT_TYPE_OPTIONS,
  SIGNUP_EMPLOYMENT_NON_WORKING_TYPES,
  isWorkingEmploymentType,
  usesCompanyLogoSearch,
  usesCompanyFreeText,
  asksPackage,
  occupationsForType,
  flatOccupationsForType,
  mapSignupEmploymentToProfile,
  mapProfileToSignupEmploymentType,
  lpaToAnnualIncome,
  annualIncomeToLpa,
  clampLpa,
  formatLpaLabel,
  buildSignupEmploymentStep4Payload,
  LPA_SLIDER_MIN,
  LPA_SLIDER_MAX,
} from './employmentOptions';

describe('employmentOptions', () => {
  test('exposes five signup employment types', () => {
    expect(SIGNUP_EMPLOYMENT_TYPE_OPTIONS).toEqual([
      'Private Sector',
      'Business / Self-Employed',
      'Government / Public Sector',
      'Student',
      'Not Working',
    ]);
  });

  test('working vs non-working gates', () => {
    expect(isWorkingEmploymentType(SIGNUP_EMPLOYMENT_TYPE.PRIVATE)).toBe(true);
    expect(isWorkingEmploymentType(SIGNUP_EMPLOYMENT_TYPE.STUDENT)).toBe(false);
    expect(asksPackage(SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT)).toBe(true);
    expect(asksPackage(SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING)).toBe(false);
    expect(usesCompanyLogoSearch(SIGNUP_EMPLOYMENT_TYPE.PRIVATE)).toBe(true);
    expect(usesCompanyLogoSearch(SIGNUP_EMPLOYMENT_TYPE.BUSINESS)).toBe(false);
    expect(usesCompanyFreeText(SIGNUP_EMPLOYMENT_TYPE.BUSINESS)).toBe(true);
    expect(usesCompanyFreeText(SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT)).toBe(true);
    expect(usesCompanyFreeText(SIGNUP_EMPLOYMENT_TYPE.PRIVATE)).toBe(false);
  });

  test('Student and Not Working have no occupation groups', () => {
    SIGNUP_EMPLOYMENT_NON_WORKING_TYPES.forEach((type) => {
      expect(occupationsForType(type)).toEqual([]);
      expect(flatOccupationsForType(type)).toEqual([]);
    });
  });

  test('Private Sector occupations include Technology and Software Engineer', () => {
    const groups = occupationsForType(SIGNUP_EMPLOYMENT_TYPE.PRIVATE);
    expect(groups.some((g) => g.category === 'Technology')).toBe(true);
    expect(flatOccupationsForType(SIGNUP_EMPLOYMENT_TYPE.PRIVATE)).toContain('Software Engineer');
    expect(flatOccupationsForType(SIGNUP_EMPLOYMENT_TYPE.PRIVATE)).toContain('Others');
  });

  test('Business occupations include Manufacturing and Freelancer', () => {
    const flat = flatOccupationsForType(SIGNUP_EMPLOYMENT_TYPE.BUSINESS);
    expect(flat).toContain('FMCG');
    expect(flat).toContain('Freelancer');
    expect(occupationsForType(SIGNUP_EMPLOYMENT_TYPE.BUSINESS).some((g) => g.category === 'IT Business')).toBe(true);
  });

  test('Government occupations include Civil Services and PSUs', () => {
    const flat = flatOccupationsForType(SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT);
    expect(flat).toContain('IAS');
    expect(flat).toContain('ONGC');
    expect(flat).toContain('Other Government Employee');
  });

  test('mapSignupEmploymentToProfile maps chips to Profile fields', () => {
    expect(mapSignupEmploymentToProfile(SIGNUP_EMPLOYMENT_TYPE.PRIVATE)).toEqual({
      employmentStatus: 'Employed',
      employerType: 'Private Sector',
    });
    expect(mapSignupEmploymentToProfile(SIGNUP_EMPLOYMENT_TYPE.BUSINESS)).toEqual({
      employmentStatus: 'Business Owner',
    });
    expect(mapSignupEmploymentToProfile(SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT)).toEqual({
      employmentStatus: 'Employed',
      employerType: 'Government / Public Sector',
    });
    expect(mapSignupEmploymentToProfile(SIGNUP_EMPLOYMENT_TYPE.STUDENT)).toEqual({
      employmentStatus: 'Student',
    });
    expect(mapSignupEmploymentToProfile(SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING)).toEqual({
      employmentStatus: 'Not Working',
    });
  });

  test('mapProfileToSignupEmploymentType reverses stored Profile status', () => {
    expect(mapProfileToSignupEmploymentType({ employmentStatus: 'Student' }))
      .toBe(SIGNUP_EMPLOYMENT_TYPE.STUDENT);
    expect(mapProfileToSignupEmploymentType({ employmentStatus: 'Not Working' }))
      .toBe(SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING);
    expect(mapProfileToSignupEmploymentType({ employmentStatus: 'Self-Employed' }))
      .toBe(SIGNUP_EMPLOYMENT_TYPE.BUSINESS);
    expect(mapProfileToSignupEmploymentType({
      employmentStatus: 'Employed',
      employments: [{ employerType: 'Government / Public Sector' }],
    })).toBe(SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT);
    expect(mapProfileToSignupEmploymentType({
      employmentStatus: 'Employed',
      employments: [{ employerType: 'MNC' }],
    })).toBe(SIGNUP_EMPLOYMENT_TYPE.PRIVATE);
  });

  test('lpaToAnnualIncome and annualIncomeToLpa round-trip', () => {
    expect(lpaToAnnualIncome(10)).toBe('1000000');
    expect(lpaToAnnualIncome(12.5)).toBe('1250000');
    expect(annualIncomeToLpa('1000000')).toBe(10);
    expect(annualIncomeToLpa('1250000')).toBe(12.5);
    expect(annualIncomeToLpa('')).toBe(LPA_SLIDER_MIN);
  });

  test('clampLpa and formatLpaLabel respect slider bounds', () => {
    expect(clampLpa(0)).toBe(LPA_SLIDER_MIN);
    expect(clampLpa(100)).toBe(LPA_SLIDER_MAX);
    expect(formatLpaLabel(10)).toBe('10 LPA');
    expect(formatLpaLabel(12.5)).toBe('12.5 LPA');
    expect(formatLpaLabel(50)).toBe('50+ LPA');
  });

  test('buildSignupEmploymentStep4Payload maps Private to employments with logo fields', () => {
    const payload = buildSignupEmploymentStep4Payload({
      employmentType: SIGNUP_EMPLOYMENT_TYPE.PRIVATE,
      profession: 'Software Engineer',
      companyName: 'Acme',
      companyDomain: 'acme.com',
      companyLogoUrl: 'https://cdn.example/company-logos/acme.com.webp',
      packageCurrency: 'INR',
      packageValue: '12',
    });
    expect(payload.employmentStatus).toBe('Employed');
    expect(payload.occupation).toBe('Software Engineer');
    expect(payload.annualIncome).toBe('1200000');
    expect(payload.annualIncomeCurrency).toBe('INR');
    expect(payload.employments[0]).toEqual(expect.objectContaining({
      designation: 'Software Engineer',
      employerType: 'Private Sector',
      companyName: 'Acme',
      companyDomain: 'acme.com',
      companyLogoUrl: 'https://cdn.example/company-logos/acme.com.webp',
      annualIncomeCurrency: 'INR',
    }));
  });

  test('buildSignupEmploymentStep4Payload stores USD as absolute dollars', () => {
    const payload = buildSignupEmploymentStep4Payload({
      employmentType: SIGNUP_EMPLOYMENT_TYPE.PRIVATE,
      profession: 'Software Engineer',
      companyName: 'Acme',
      packageCurrency: 'USD',
      packageValue: '120000',
    });
    expect(payload.annualIncome).toBe('120000');
    expect(payload.annualIncomeCurrency).toBe('USD');
  });
});
