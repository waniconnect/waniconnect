const VALID_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function normalizeBloodGroup(group) {
  return String(group || '').trim().toUpperCase();
}

function normalizeGender(gender) {
  return String(gender || '').trim().toUpperCase();
}

function getRh(group) {
  return group.includes('+') ? 'positive' : 'negative';
}

/**
 * Provides an informational Rh-factor pregnancy advisory for two partners.
 * This is not a marriage, fertility, or overall health compatibility score.
 *
 * A male Rh+ / female Rh− pairing means an Rh+ fetus is possible, not certain.
 * Clinical assessment depends on maternal antibody screening and fetal Rh type.
 *
 * @param {string|null} firstGroup
 * @param {string|null} firstGender
 * @param {string|null} secondGroup
 * @param {string|null} secondGender
 * @returns {{ level: 'good'|'attention'|'unknown', label: string, description: string|null }}
 */
export function computeRhPregnancyAdvisory(
  firstGroup,
  firstGender,
  secondGroup,
  secondGender,
) {
  const groupA = normalizeBloodGroup(firstGroup);
  const groupB = normalizeBloodGroup(secondGroup);

  if (!VALID_GROUPS.includes(groupA) || !VALID_GROUPS.includes(groupB)) {
    return {
      level: 'unknown',
      label: 'Blood group data needed',
      description: 'Both partners need a valid ABO and Rh blood group to show this advisory.',
    };
  }

  const genderA = normalizeGender(firstGender);
  const genderB = normalizeGender(secondGender);
  const isOppositeSexPair =
    (genderA === 'MALE' && genderB === 'FEMALE') ||
    (genderA === 'FEMALE' && genderB === 'MALE');

  if (!isOppositeSexPair) {
    return {
      level: 'unknown',
      label: 'Pregnancy context unavailable',
      description:
        'This Rh advisory requires one male and one female partner because it estimates a potential maternal–fetal Rh consideration.',
    };
  }

  const maleGroup = genderA === 'MALE' ? groupA : groupB;
  const femaleGroup = genderA === 'FEMALE' ? groupA : groupB;
  const maleRh = getRh(maleGroup);
  const femaleRh = getRh(femaleGroup);

  if (femaleRh === 'negative' && maleRh === 'positive') {
    return {
      level: 'attention',
      label: 'Potential Rh pregnancy consideration',
      description:
        'The female partner is Rh− and the male partner is Rh+. An Rh+ fetus is possible, not certain. Early prenatal blood type and antibody screening is recommended; preventive Rh immunoglobulin is standard when clinically indicated.',
    };
  }

  return {
    level: 'good',
    label: 'No Rh pairing flag',
    description:
      'The reported Rh factors do not indicate the common Rh− maternal / Rh+ paternal screening consideration. Routine prenatal blood type and antibody screening still applies.',
  };
}
