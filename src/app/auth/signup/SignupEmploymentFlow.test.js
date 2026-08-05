import {
  EMP_STAGE,
  emptyEmploymentDraft,
  nextEmploymentStage,
  prevEmploymentStage,
  validateEmploymentStage,
} from './SignupEmploymentFlow';
import { SIGNUP_EMPLOYMENT_TYPE } from '../../../config/employmentOptions';

describe('SignupEmploymentFlow helpers', () => {
  test('Student / Not Working end after type (no profession/company/package)', () => {
    for (const type of [SIGNUP_EMPLOYMENT_TYPE.STUDENT, SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING]) {
      const draft = { ...emptyEmploymentDraft(), employmentType: type };
      expect(nextEmploymentStage(EMP_STAGE.TYPE, draft)).toBeNull();
    }
  });

  test('Private path: type → profession → company → package', () => {
    const draft = { ...emptyEmploymentDraft(), employmentType: SIGNUP_EMPLOYMENT_TYPE.PRIVATE };
    expect(nextEmploymentStage(EMP_STAGE.TYPE, draft)).toBe(EMP_STAGE.PROFESSION);
    expect(nextEmploymentStage(EMP_STAGE.PROFESSION, draft)).toBe(EMP_STAGE.COMPANY);
    expect(nextEmploymentStage(EMP_STAGE.COMPANY, draft)).toBe(EMP_STAGE.PACKAGE);
    expect(nextEmploymentStage(EMP_STAGE.PACKAGE, draft)).toBeNull();
    expect(prevEmploymentStage(EMP_STAGE.PACKAGE)).toBe(EMP_STAGE.COMPANY);
    expect(prevEmploymentStage(EMP_STAGE.COMPANY)).toBe(EMP_STAGE.PROFESSION);
    expect(prevEmploymentStage(EMP_STAGE.PROFESSION)).toBe(EMP_STAGE.TYPE);
  });

  test('Business and Government use the same stage chain as Private', () => {
    for (const type of [SIGNUP_EMPLOYMENT_TYPE.BUSINESS, SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT]) {
      const draft = { ...emptyEmploymentDraft(), employmentType: type };
      expect(nextEmploymentStage(EMP_STAGE.TYPE, draft)).toBe(EMP_STAGE.PROFESSION);
    }
  });

  test('validateEmploymentStage requires type, profession, company, package', () => {
    expect(validateEmploymentStage(EMP_STAGE.TYPE, emptyEmploymentDraft())).toEqual({
      employmentType: 'Please select your employment type.',
    });
    expect(validateEmploymentStage(EMP_STAGE.PROFESSION, emptyEmploymentDraft())).toEqual({
      profession: 'Please select a profession / occupation.',
    });
    expect(validateEmploymentStage(EMP_STAGE.COMPANY, emptyEmploymentDraft())).toEqual({
      companyName: 'Please enter a company or organisation name.',
    });
    expect(
      validateEmploymentStage(EMP_STAGE.PACKAGE, { ...emptyEmploymentDraft(), packageValue: '0' }),
    ).toEqual({
      packageValue: 'Please enter your package in LPA.',
    });
    expect(
      validateEmploymentStage(EMP_STAGE.PACKAGE, {
        ...emptyEmploymentDraft(),
        packageCurrency: 'USD',
        packageValue: '',
      }),
    ).toEqual({
      packageValue: 'Please enter your annual package.',
    });
    expect(
      validateEmploymentStage(EMP_STAGE.PACKAGE, { ...emptyEmploymentDraft(), packageValue: '10' }),
    ).toBeNull();
    expect(
      validateEmploymentStage(EMP_STAGE.PACKAGE, {
        ...emptyEmploymentDraft(),
        packageCurrency: 'USD',
        packageValue: '120000',
      }),
    ).toBeNull();
  });

  test('Female may leave package blank; Male may not', () => {
    const emptyPackage = { ...emptyEmploymentDraft(), packageValue: '' };
    expect(validateEmploymentStage(EMP_STAGE.PACKAGE, emptyPackage, { gender: 'Female' })).toBeNull();
    expect(validateEmploymentStage(EMP_STAGE.PACKAGE, emptyPackage, { gender: 'Male' })).toEqual({
      packageValue: 'Please enter your package in LPA.',
    });
    expect(validateEmploymentStage(EMP_STAGE.PACKAGE, emptyPackage)).toEqual({
      packageValue: 'Please enter your package in LPA.',
    });
    // Invalid entered value still fails for females.
    expect(
      validateEmploymentStage(
        EMP_STAGE.PACKAGE,
        { ...emptyEmploymentDraft(), packageValue: '0' },
        { gender: 'Female' },
      ),
    ).toEqual({
      packageValue: 'Please enter your package in LPA.',
    });
  });
});
