const VALID_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

function getRh(group) {
  return group.includes('+') ? 'positive' : 'negative';
}

/**
 * Computes Rh-factor based health compatibility between a male and female.
 * The only clinically relevant concern is: female Rh− paired with male Rh+.
 *
 * @param {string|null} maleGroup   Blood group of the male partner  (e.g. "B+")
 * @param {string|null} femaleGroup Blood group of the female partner (e.g. "O-")
 * @returns {{ level: 'good'|'attention'|'unknown', label: string, description: string|null }}
 */
export function computeBloodCompatibility(maleGroup, femaleGroup) {
  if (
    !maleGroup ||
    !femaleGroup ||
    !VALID_GROUPS.includes(maleGroup) ||
    !VALID_GROUPS.includes(femaleGroup)
  ) {
    return {
      level: 'unknown',
      label: 'Not specified',
      description: null,
    };
  }

  const maleRh = getRh(maleGroup);
  const femaleRh = getRh(femaleGroup);

  if (femaleRh === 'negative' && maleRh === 'positive') {
    return {
      level: 'attention',
      label: 'Rh factor difference',
      description:
        'The bride carries Rh− blood while the groom is Rh+. Medical guidance during pregnancy is recommended. This is completely manageable with standard care.',
    };
  }

  return {
    level: 'good',
    label: 'No Rh concerns',
    description: 'No known Rh incompatibility between these blood groups.',
  };
}
