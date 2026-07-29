export function getEffectiveCreatorRelation(data = {}) {
  if (data.creatorRelation === 'Other') return String(data.creatorRelationOther || '').trim();
  if (data.creatorRelation) return data.creatorRelation;
  if (data.profileFor === 'Son' || data.profileFor === 'Daughter') {
    if (data.creatorGender === 'Male') return 'Father';
    if (data.creatorGender === 'Female') return 'Mother';
    return 'Guardian';
  }
  if (data.profileFor === 'Brother' || data.profileFor === 'Sister') return 'Guardian';
  // Other (friend/relative): relation was never a dedicated screen — default Friend.
  if (data.profileFor === 'Other') return 'Friend';
  return '';
}

export function getPartnerPreferencesPayload(data = {}) {
  const locations = Array.isArray(data.prefLocations) ? [...data.prefLocations] : [];
  const otherLoc = String(data.prefLocationsOther || '').trim();
  if (otherLoc && !locations.includes(otherLoc)) {
    const withoutOtherToken = locations.filter((v) => v !== 'Other');
    withoutOtherToken.push(otherLoc);
    locations.splice(0, locations.length, ...withoutOtherToken);
  }

  return {
    expectations: Array.isArray(data.expectations) ? data.expectations : [],
    expectationsOther: data.expectationsOther || '',
    prefAgeMin: data.prefAgeMin === '' || data.prefAgeMin == null ? null : Number(data.prefAgeMin),
    prefAgeMax: data.prefAgeMax === '' || data.prefAgeMax == null ? null : Number(data.prefAgeMax),
    prefHeightMin: data.prefHeightMin || null,
    prefHeightMax: data.prefHeightMax || null,
    prefIncomeMinLpa: data.prefIncomeMinLpa === '' || data.prefIncomeMinLpa == null ? null : Number(data.prefIncomeMinLpa),
    prefMaritalStatuses: Array.isArray(data.prefMaritalStatuses) ? data.prefMaritalStatuses : [],
    prefEducationLevels: (Array.isArray(data.prefEducationLevels) ? data.prefEducationLevels : []).slice(0, 2),
    prefLocations: locations.filter((v) => v && v !== 'Other').slice(0, 3),
  };
}
