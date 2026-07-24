export function getEffectiveCreatorRelation(data = {}) {
  if (data.creatorRelation === 'Other') return String(data.creatorRelationOther || '').trim();
  if (data.creatorRelation) return data.creatorRelation;
  if (data.profileFor === 'Son' || data.profileFor === 'Daughter') {
    if (data.creatorGender === 'Male') return 'Father';
    if (data.creatorGender === 'Female') return 'Mother';
    return 'Guardian';
  }
  if (data.profileFor === 'Brother' || data.profileFor === 'Sister') return 'Guardian';
  return '';
}

export function getPartnerPreferencesPayload(data = {}) {
  return {
    expectations: Array.isArray(data.expectations) ? data.expectations : [],
    expectationsOther: data.expectationsOther || '',
  };
}
