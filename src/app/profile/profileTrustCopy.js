/**
 * Phase 4 — trust / plain-language copy for Profile View.
 * Framing only: every field stays visible.
 */

export const TRUST_INSIGHTS_INTRO =
  'Optional cultural insights. Use them as conversation aids — not as a pass/fail score for marriage.';

export const TRUST_KUNDALI_MILAN_PLAIN =
  'Kundali Milan is a traditional Ashtakoot score from birth details. Families often review it together with a priest or elder. It is cultural guidance, not a medical or legal result.';

export const TRUST_KUNDALI_DETAILS_PLAIN =
  'Birth name, time, place, gotra, rashi, and related fields as shared on the profile. Exact values stay listed below.';

export const TRUST_INCOME_PLAIN =
  'Income figures are self-reported annual amounts as entered on the profile.';

export const TRUST_FAMILY_CONTACT_PLAIN =
  'Family mobiles and addresses are part of this full biodata view. They stay visible here so families can review the complete dossier.';

export const TRUST_PRESENCE_PLAIN =
  'Activity status appears only when this person allows it in Settings. “Active now” means they were recently online — not a video call.';

export function trustInsightsIntro(t) {
  return t ? t('profileView.trust.insightsIntro') : TRUST_INSIGHTS_INTRO;
}

export function trustKundaliMilanPlain(t) {
  return t ? t('profileView.trust.kundaliMilanPlain') : TRUST_KUNDALI_MILAN_PLAIN;
}

export function trustKundaliDetailsPlain(t) {
  return t ? t('profileView.trust.kundaliDetailsPlain') : TRUST_KUNDALI_DETAILS_PLAIN;
}

export function trustIncomePlain(t) {
  return t ? t('profileView.trust.incomePlain') : TRUST_INCOME_PLAIN;
}

export function trustFamilyContactPlain(t) {
  return t ? t('profileView.trust.familyContactPlain') : TRUST_FAMILY_CONTACT_PLAIN;
}

export function trustPresencePlain(t) {
  return t ? t('profileView.trust.presencePlain') : TRUST_PRESENCE_PLAIN;
}

export function formatIncomeTrustLabel(rawFormatted) {
  if (!rawFormatted) return null;
  return rawFormatted;
}

export function incomeRowCaption(t) {
  return t ? t('profileView.trust.incomeCaption') : 'Self-reported annual income';
}
