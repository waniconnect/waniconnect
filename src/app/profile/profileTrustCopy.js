/**
 * Phase 4 — trust / plain-language copy for Profile View.
 * Framing only: every field stays visible.
 */

export const TRUST_INSIGHTS_INTRO =
  'Optional cultural and health insights. Use them as conversation aids — not as a pass/fail score for marriage.';

export const TRUST_COMPATIBILITY_PLAIN =
  'This percentage compares answers both of you filled in (lifestyle, education, location, and similar). Missing answers are skipped (N/A).';

export const TRUST_KUNDALI_MILAN_PLAIN =
  'Kundali Milan is a traditional Ashtakoot score from birth details. Families often review it together with a priest or elder. It is cultural guidance, not a medical or legal result.';

export const TRUST_KUNDALI_DETAILS_PLAIN =
  'Birth name, time, place, gotra, rashi, and related fields as shared on the profile. Exact values stay listed below.';

export const TRUST_RH_PLAIN =
  'Rh advisory only checks a common pregnancy consideration from blood groups. It is not fertility advice, overall health matching, or a lab report.';

export const TRUST_INCOME_PLAIN =
  'Income figures are shown exactly as entered on the profile. Treat them as approximate self-reported amounts.';

export const TRUST_FAMILY_CONTACT_PLAIN =
  'Family mobiles and addresses are part of this full biodata view. They stay visible here so families can review the complete dossier.';

export const TRUST_PRESENCE_PLAIN =
  'Activity status appears only when this person allows it in Settings. “Active now” means they were recently online — not a video call.';

export function formatIncomeTrustLabel(rawFormatted) {
  if (!rawFormatted) return null;
  return rawFormatted;
}

export function incomeRowCaption() {
  return 'Approx. self-reported · exact amount as entered';
}
