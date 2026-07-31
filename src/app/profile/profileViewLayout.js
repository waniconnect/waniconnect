/**
 * Phase 3 — Profile View layout contract.
 * Compact scroll: About, Career (always-visible card), Lifestyle, Family.
 * Sheets: Compatibility hub (prefs / Milan / Rh / match %).
 */

export const PROFILE_SECTION_IDS = Object.freeze([
  'about',
  'career',
  'lifestyle',
  'family',
]);

/** Opened via bottom sheet — not dossier scroll sections. */
export const PROFILE_SHEET_SECTION_IDS = Object.freeze([
  'compatibility',
  'kundaliMilan',
  'health',
  'preferences',
]);

/** Hash / jump ids that open the Compatibility hub (not Career / Preferences). */
export const PROFILE_COMPATIBILITY_HUB_IDS = Object.freeze([
  'compatibility',
  'kundaliMilan',
  'health',
]);

/** Legacy hash aliases → current section ids. */
export const PROFILE_SECTION_ALIASES = Object.freeze({
  kundali: 'about',
});

/** Open on first paint — story-first dossier. */
export const PROFILE_ESSENTIAL_SECTION_IDS = Object.freeze([
  'about',
  'career',
]);

/** Deeper dossier — always present, collapsed until jump / hash. */
export const PROFILE_DETAIL_SECTION_IDS = Object.freeze([
  'lifestyle',
  'family',
]);

export const PROFILE_SECTION_META = Object.freeze({
  compatibility: { title: 'Compatibility', group: 'insights', hint: 'Match, Milan & blood' },
  kundaliMilan: { title: 'Kundali Milan', group: 'insights', hint: 'Traditional Ashtakoot score' },
  health: { title: 'Rh Blood Group Advisory', group: 'insights', hint: 'Plain-language Rh note' },
  about: { title: 'About', group: 'essentials', hint: 'Bio, birth & basics' },
  career: { title: 'Career and Education', group: 'essentials', hint: 'Work & studies' },
  preferences: { title: 'Preferences', group: 'essentials', hint: 'Profile Fit & looking for' },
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
  let id = raw.startsWith('section-') ? raw.slice('section-'.length) : raw;
  if (PROFILE_SECTION_ALIASES[id]) id = PROFILE_SECTION_ALIASES[id];
  if (PROFILE_SECTION_IDS.includes(id) || PROFILE_SHEET_SECTION_IDS.includes(id)) return id;
  return null;
}

export function isSheetSection(sectionId) {
  return PROFILE_SHEET_SECTION_IDS.includes(sectionId);
}

export function isCompatibilityHubSection(sectionId) {
  return PROFILE_COMPATIBILITY_HUB_IDS.includes(sectionId);
}

/**
 * Map a section / hash id to Compatibility hub tab.
 * @returns {'match'|'kundali'|'health'}
 */
export function compatibilityHubTabForSection(sectionId) {
  if (sectionId === 'kundaliMilan') return 'kundali';
  if (sectionId === 'health') return 'health';
  return 'match';
}

export function sectionDomId(sectionId) {
  return `section-${sectionId}`;
}

export function displayOrPending(value, emptyLabel = 'Not added yet') {
  const clean = value == null ? '' : String(value).trim();
  if (!clean || clean === '--') return emptyLabel;
  return clean;
}

/** Sticky pills — five destinations only. */
export const PROFILE_JUMP_LINKS = Object.freeze([
  { id: 'about', label: 'About' },
  { id: 'career', label: 'Career' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'family', label: 'Family' },
  { id: 'compatibility', label: 'Compatibility', sheet: true },
]);

/** Sticky tab bar for compact profile view (scroll-to-section / open sheet). */
export const PROFILE_DOSSIER_TABS = PROFILE_JUMP_LINKS;
