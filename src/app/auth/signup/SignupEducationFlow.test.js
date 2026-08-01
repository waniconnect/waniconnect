import {
  EDU_STAGE,
  emptyEducationDraft,
  educationEntryFromDraft,
  INSTITUTION_WEBSITE_HINT,
  nextEducationStage,
  prevEducationStage,
  validateEducationStage,
} from './SignupEducationFlow';

describe('SignupEducationFlow helpers', () => {
  test('higher-education path ends after institution (logo.dev page)', () => {
    const draft = { ...emptyEducationDraft(), level: "Graduate/Bachelor's" };
    expect(nextEducationStage(EDU_STAGE.LEVEL, draft)).toBe(EDU_STAGE.DEGREE);
    expect(nextEducationStage(EDU_STAGE.DEGREE, draft)).toBe(EDU_STAGE.SPECIALIZATION);
    expect(nextEducationStage(EDU_STAGE.SPECIALIZATION, draft)).toBe(EDU_STAGE.INSTITUTION);
    expect(nextEducationStage(EDU_STAGE.INSTITUTION, draft)).toBeNull();
    expect(prevEducationStage(EDU_STAGE.INSTITUTION, draft)).toBe(EDU_STAGE.SPECIALIZATION);
    expect(prevEducationStage(EDU_STAGE.SPECIALIZATION, draft)).toBe(EDU_STAGE.DEGREE);
  });

  test('school path goes stream then institution', () => {
    const draft = { ...emptyEducationDraft(), level: 'Class XII' };
    expect(nextEducationStage(EDU_STAGE.LEVEL, draft)).toBe(EDU_STAGE.STREAM);
    expect(nextEducationStage(EDU_STAGE.STREAM, draft)).toBe(EDU_STAGE.INSTITUTION);
    expect(nextEducationStage(EDU_STAGE.INSTITUTION, draft)).toBeNull();
    expect(prevEducationStage(EDU_STAGE.INSTITUTION, draft)).toBe(EDU_STAGE.STREAM);
    expect(prevEducationStage(EDU_STAGE.STREAM, draft)).toBe(EDU_STAGE.LEVEL);
  });

  test('educationEntryFromDraft includes college logo fields', () => {
    const entry = educationEntryFromDraft({
      level: 'Class XII',
      degreeType: '',
      fieldOfStudy: 'Science',
      collegeName: 'Fergusson College',
      collegeDomain: 'fergusson.edu',
      collegeLogoUrl: 'https://cdn.example/fergusson.webp',
    });
    expect(entry).toEqual({
      level: 'Class XII',
      degreeType: '',
      degreeTypeOther: '',
      fieldOfStudy: 'Science',
      collegeName: 'Fergusson College',
      collegeDomain: 'fergusson.edu',
      collegeLogoUrl: 'https://cdn.example/fergusson.webp',
    });
  });

  test('validateEducationStage requires level, degree, specialization, stream, or institution', () => {
    expect(validateEducationStage(EDU_STAGE.LEVEL, emptyEducationDraft())).toEqual({
      level: 'Please select your highest qualification.',
    });
    expect(validateEducationStage(EDU_STAGE.DEGREE, emptyEducationDraft())).toEqual({
      degreeType: 'Please select a degree.',
    });
    expect(validateEducationStage(EDU_STAGE.STREAM, emptyEducationDraft())).toEqual({
      fieldOfStudy: 'Please select a stream.',
    });
    expect(validateEducationStage(EDU_STAGE.INSTITUTION, emptyEducationDraft())).toEqual({
      collegeName: INSTITUTION_WEBSITE_HINT,
    });
  });
});
