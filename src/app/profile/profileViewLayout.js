/**
 * Phase 3 — Profile View layout contract.
 * Compact scroll: About, Career (Know {name}), Family, Preferences.
 * Sheets: Kundali hub only.
 */

export const PROFILE_SECTION_IDS = Object.freeze([
  'about',
  'career',
  'family',
  'preferences',
]);

/** Opened via bottom sheet — not dossier scroll sections. */
export const PROFILE_SHEET_SECTION_IDS = Object.freeze([
  'compatibility',
  'kundaliMilan',
]);

/** Hash / jump ids that open the Kundali hub. */
export const PROFILE_COMPATIBILITY_HUB_IDS = Object.freeze([
  'compatibility',
  'kundaliMilan',
]);

/** Legacy hash aliases → current section ids. */
export const PROFILE_SECTION_ALIASES = Object.freeze({
  kundali: 'about',
  lifestyle: 'career',
  health: 'compatibility',
});

/** Open on first paint — story-first dossier. */
export const PROFILE_ESSENTIAL_SECTION_IDS = Object.freeze([
  'about',
  'career',
]);

/** Deeper dossier — always present, collapsed until jump / hash. */
export const PROFILE_DETAIL_SECTION_IDS = Object.freeze([
  'family',
  'preferences',
]);

export const PROFILE_SECTION_META = Object.freeze({
  compatibility: { title: 'Kundali', group: 'insights', hint: 'Traditional Ashtakoot Milan' },
  kundaliMilan: { title: 'Kundali Milan', group: 'insights', hint: 'Traditional Ashtakoot score' },
  about: { title: 'About', group: 'essentials', hint: 'Bio, birth & basics' },
  career: { title: 'Career & Education', group: 'essentials', hint: 'Work, income & studies' },
  preferences: { title: 'Preferences', group: 'details', hint: 'Profile Fit & looking for' },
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
 * Map a section / hash id to Kundali hub (legacy helper — hub has no tabs now).
 * @returns {'kundali'}
 */
export function compatibilityHubTabForSection() {
  return 'kundali';
}

export function sectionDomId(sectionId) {
  return `section-${sectionId}`;
}

/** Localized section titles/hints for profile dossier UI. */
export function getProfileSectionMeta(t) {
  const fromKeys = (id) => ({
    title: t(`profileView.sections.${id}.title`),
    hint: t(`profileView.sections.${id}.hint`),
    group: PROFILE_SECTION_META[id]?.group ?? 'details',
  });
  return {
    compatibility: fromKeys('compatibility'),
    kundaliMilan: fromKeys('kundaliMilan'),
    about: fromKeys('about'),
    career: fromKeys('career'),
    preferences: fromKeys('preferences'),
    kundali: fromKeys('kundali'),
    family: fromKeys('family'),
  };
}

export function displayOrPending(value, emptyLabel = 'Not added yet') {
  const clean = value == null ? '' : String(value).trim();
  if (!clean || clean === '--') return emptyLabel;
  return clean;
}

/** Sticky pills — destinations for dossier navigation. */
export const PROFILE_JUMP_LINKS = Object.freeze([
  { id: 'about', label: 'About' },
  { id: 'career', label: 'Career' },
  { id: 'family', label: 'Family' },
  { id: 'preferences', label: 'Prefs' },
  { id: 'compatibility', label: 'Kundali', sheet: true },
]);

/** Sticky tab bar for compact profile view (scroll-to-section / open sheet). */
export const PROFILE_DOSSIER_TABS = PROFILE_JUMP_LINKS;
