/**
 * Phase 3 — Profile View layout contract.
 * Essentials open by default; Details stay available (never removed).
 */

export const PROFILE_SECTION_IDS = Object.freeze([
  'compatibility',
  'kundaliMilan',
  'health',
  'about',
  'career',
  'preferences',
  'lifestyle',
  'kundali',
  'family',
]);

/** Open on first paint — story-first dossier. */
export const PROFILE_ESSENTIAL_SECTION_IDS = Object.freeze([
  'about',
  'career',
  'preferences',
]);

/** Deeper dossier — always present, collapsed until Expand all / jump / hash. */
export const PROFILE_DETAIL_SECTION_IDS = Object.freeze([
  'compatibility',
  'kundaliMilan',
  'health',
  'lifestyle',
  'kundali',
  'family',
]);

export const PROFILE_SECTION_META = Object.freeze({
  compatibility: { title: 'Match Compatibility', group: 'insights', hint: 'Based on shared answers' },
  kundaliMilan: { title: 'Kundali Milan', group: 'insights', hint: 'Traditional Ashtakoot score' },
  health: { title: 'Rh Blood Group Advisory', group: 'insights', hint: 'Plain-language Rh note' },
  about: { title: 'About', group: 'essentials', hint: 'Bio & basics' },
  career: { title: 'Career and Education', group: 'essentials', hint: 'Work, income & studies' },
  preferences: { title: 'Partner Preferences', group: 'essentials', hint: 'Looking for' },
  lifestyle: { title: 'Lifestyle', group: 'details', hint: 'Habits & favourites' },
  kundali: { title: 'Kundali & Astrology', group: 'details', hint: 'Birth details as entered' },
  family: { title: 'Family Background', group: 'details', hint: 'Parents, relatives & addresses' },
});

export function buildDefaultOpenSections() {
  const open = {};
  for (const id of PROFILE_SECTION_IDS) {
    open[id] = PROFILE_ESSENTIAL_SECTION_IDS.includes(id);
  }
  return open;
}

/** PWA story-first: full dossier present but collapsed until the viewer expands. */
export function buildCompactPwaOpenSections() {
  const open = {};
  for (const id of PROFILE_SECTION_IDS) open[id] = false;
  return open;
}

export function expandAllSections() {
  const open = {};
  for (const id of PROFILE_SECTION_IDS) open[id] = true;
  return open;
}

/** Keeps essentials open; collapses detail/insight sections only. */
export function collapseDetailSections(prev = {}) {
  const next = { ...prev };
  for (const id of PROFILE_ESSENTIAL_SECTION_IDS) next[id] = true;
  for (const id of PROFILE_DETAIL_SECTION_IDS) next[id] = false;
  return next;
}

export function normalizeSectionHash(hash) {
  const raw = String(hash || '').replace(/^#/, '').trim();
  if (!raw) return null;
  const id = raw.startsWith('section-') ? raw.slice('section-'.length) : raw;
  return PROFILE_SECTION_IDS.includes(id) ? id : null;
}

export function sectionDomId(sectionId) {
  return `section-${sectionId}`;
}

export function displayOrPending(value, emptyLabel = 'Not added yet') {
  const clean = value == null ? '' : String(value).trim();
  if (!clean || clean === '--') return emptyLabel;
  return clean;
}

export const PROFILE_JUMP_LINKS = Object.freeze([
  { id: 'about', label: 'About' },
  { id: 'career', label: 'Career' },
  { id: 'family', label: 'Family' },
  { id: 'kundali', label: 'Kundali' },
  { id: 'kundaliMilan', label: 'Milan' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'health', label: 'Health' },
]);
