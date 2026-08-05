import {
  EDUCATION_LEVEL_OPTIONS,
  SCHOOL_STREAM_OPTIONS,
  degreesForLevel,
  degreeDisplayLabel,
  isSchoolLevel,
  mostSelectedDegreesForLevel,
  normalizeEducationLevel,
  MAX_EDUCATIONS,
} from './educationOptions';

describe('educationOptions', () => {
  test('exposes six qualification levels including school', () => {
    expect(EDUCATION_LEVEL_OPTIONS).toEqual([
      'Doctorate',
      "Post graduate/Master's",
      "Graduate/Bachelor's",
      'Diploma/Certifications',
      'Class XII',
      'Class X or below',
    ]);
    expect(SCHOOL_STREAM_OPTIONS).toEqual(['Science', 'Commerce', 'Arts', 'Other']);
    expect(MAX_EDUCATIONS).toBe(3);
  });

  test('isSchoolLevel gates degree vs stream path', () => {
    expect(isSchoolLevel('Class XII')).toBe(true);
    expect(isSchoolLevel('Class X or below')).toBe(true);
    expect(isSchoolLevel("Graduate/Bachelor's")).toBe(false);
  });

  test('degreesForLevel returns catalog for graduate and empty for school', () => {
    const grads = degreesForLevel("Graduate/Bachelor's");
    expect(grads.some((d) => d.value === 'B.E./B.Tech')).toBe(true);
    const be = grads.find((d) => d.value === 'B.E./B.Tech');
    expect(be?.label).toBe('B.E./B.Tech - Bachelor of Engineering/Bachelor of Technology');
    expect(grads.some((d) => d.value === 'Other')).toBe(true);
    expect(degreesForLevel('Class XII')).toEqual([]);
  });

  test('degreeDisplayLabel resolves stored short values', () => {
    expect(degreeDisplayLabel('B.Com')).toBe('B.Com - Bachelor of Commerce');
    expect(degreeDisplayLabel('Other', 'Custom Degree')).toBe('Custom Degree');
    expect(degreeDisplayLabel('MBA/PGDM')).toContain('Master of Business Administration');
  });

  test('mostSelectedDegreesForLevel returns subset', () => {
    const most = mostSelectedDegreesForLevel("Post graduate/Master's");
    expect(most.length).toBeGreaterThan(0);
    expect(most.some((d) => d.value === 'MBA/PGDM')).toBe(true);
  });

  test('normalizeEducationLevel maps legacy labels', () => {
    expect(normalizeEducationLevel("Bachelor's (Completed)")).toBe("Graduate/Bachelor's");
    expect(normalizeEducationLevel('12th (HSC)')).toBe('Class XII');
    expect(normalizeEducationLevel('Doctorate')).toBe('Doctorate');
  });
});
