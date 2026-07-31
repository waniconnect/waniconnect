import {
  EDU_STAGE,
  emptyEducationDraft,
  educationEntryFromDraft,
  nextEducationStage,
  prevEducationStage,
  validateEducationStage,
} from './SignupEducationFlow';

describe('SignupEducationFlow helpers', () => {
  test('higher-education path ends after specialization (no college/year on signup)', () => {
    const draft = { ...emptyEducationDraft(), level: "Graduate/Bachelor's" };
    expect(nextEducationStage(EDU_STAGE.LEVEL, draft)).toBe(EDU_STAGE.DEGREE);
    expect(nextEducationStage(EDU_STAGE.DEGREE, draft)).toBe(EDU_STAGE.SPECIALIZATION);
    expect(nextEducationStage(EDU_STAGE.SPECIALIZATION, draft)).toBeNull();
    expect(prevEducationStage(EDU_STAGE.SPECIALIZATION, draft)).toBe(EDU_STAGE.DEGREE);
  });

  test('school path ends after stream (no school/year on signup)', () => {
    const draft = { ...emptyEducationDraft(), level: 'Class XII' };
    expect(nextEducationStage(EDU_STAGE.LEVEL, draft)).toBe(EDU_STAGE.STREAM);
    expect(nextEducationStage(EDU_STAGE.STREAM, draft)).toBeNull();
    expect(prevEducationStage(EDU_STAGE.STREAM, draft)).toBe(EDU_STAGE.LEVEL);
  });

  test('educationEntryFromDraft maps school stream to fieldOfStudy without college/year', () => {
    const entry = educationEntryFromDraft({
      level: 'Class XII',
      degreeType: '',
      fieldOfStudy: 'Science',
    });
    expect(entry).toEqual({
      level: 'Class XII',
      degreeType: '',
      degreeTypeOther: '',
      fieldOfStudy: 'Science',
    });
  });

  test('validateEducationStage requires level, degree, specialization, or stream', () => {
    expect(validateEducationStage(EDU_STAGE.LEVEL, emptyEducationDraft())).toEqual({
      level: 'Please select your highest qualification.',
    });
    expect(validateEducationStage(EDU_STAGE.DEGREE, emptyEducationDraft())).toEqual({
      degreeType: 'Please select a degree.',
    });
    expect(validateEducationStage(EDU_STAGE.STREAM, emptyEducationDraft())).toEqual({
      fieldOfStudy: 'Please select a stream.',
    });
  });
});
