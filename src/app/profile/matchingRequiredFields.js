/**
 * Matching / kundali fields that signup still needs after biodata (or when
 * biodata import is skipped). Used by the signup gate and Home "finish profile".
 */
export function getMissingSignupConfirmFields(data = {}) {
  const missing = [];
  if (!data.community) missing.push('community');
  if (!data.currentCountry || (data.currentCountry === 'Other' && !String(data.currentCountryOther || '').trim())) {
    missing.push('currentResidence');
  } else if (!data.currentCity || (data.currentCity === 'Other' && !String(data.currentCityOther || '').trim())) {
    missing.push('currentResidence');
  }
  if (!String(data.birthName || '').trim()) missing.push('birthName');
  if (
    !String(data.birthPlace || '').trim()
    || !Number.isFinite(data.birthLatitude)
    || !Number.isFinite(data.birthLongitude)
  ) {
    missing.push('birthPlace');
  }
  if (!/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(data.birthTime || ''))) {
    missing.push('birthTime');
  }
  return missing;
}

export const MATCHING_FIELD_LABELS = {
  community: 'Community',
  currentResidence: 'Current residence',
  birthName: 'Birth name',
  birthPlace: 'Birth place',
  birthTime: 'Birth time',
  photo: 'Profile photo',
};
