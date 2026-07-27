/**
 * Phase 7 — PWA QA gate: scroll map + manual checklist.
 * Proves every inventory section is reachable on compact/PWA without dropping fields.
 */

import { PROFILE_SECTION_IDS } from './profileViewLayout';
import {
  PROFILE_VIEW_FIELD_INVENTORY,
  listInventoryBySection,
} from './profileViewFieldInventory';

/**
 * Vertical story order on compact (presentation).
 * `reach` = how the viewer gets the full inventory content for that block.
 */
export const PROFILE_PWA_SCROLL_MAP = Object.freeze([
  { id: 'shell', label: 'Sticky header + FAB chrome', reach: 'always' },
  { id: 'hero', label: 'Photo hero / dating card', reach: 'always' },
  { id: 'bond', label: 'Bond chips (hobby subset)', reach: 'always-when-data' },
  { id: 'glance', label: 'Glance strip (stats)', reach: 'always', inventorySections: ['stats'] },
  { id: 'prompts', label: 'About + Looking-for story prompts', reach: 'always', inventorySections: ['about', 'preferences'] },
  { id: 'timeline', label: 'Employment timeline', reach: 'when-employments', inventorySections: ['career'] },
  { id: 'insights', label: 'Insight cards → full widgets', reach: 'jump-or-expand', inventorySections: ['compatibility', 'kundaliMilan', 'health'] },
  { id: 'trust', label: 'Trust seal', reach: 'always', inventorySections: ['badges'] },
  { id: 'share', label: 'Share (on-photo + scrolled sticky)', reach: 'always' },
  { id: 'identity', label: 'Identity card + badges', reach: 'always', inventorySections: ['identity', 'badges'] },
  { id: 'about', label: 'About (full)', reach: 'expand-or-jump', inventorySections: ['about'] },
  { id: 'career', label: 'Career (full rows)', reach: 'expand-or-jump', inventorySections: ['career'] },
  { id: 'preferences', label: 'Partner preferences (full)', reach: 'expand-or-jump', inventorySections: ['preferences'] },
  { id: 'dossier-intro', label: 'Full biodata intro + jump chips', reach: 'expand-or-jump' },
  { id: 'kundali', label: 'Kundali details', reach: 'expand-or-jump', inventorySections: ['kundali'] },
  { id: 'lifestyle', label: 'Lifestyle', reach: 'expand-or-jump', inventorySections: ['lifestyle'] },
  { id: 'family', label: 'Family background', reach: 'expand-or-jump', inventorySections: ['family'] },
  { id: 'next-match', label: 'Next profile pull-up (end of scroll)', reach: 'when-queue' },
]);

/** Inventory sections that must appear somewhere in the PWA scroll map. */
export const PROFILE_PWA_REQUIRED_INVENTORY_SECTIONS = Object.freeze([
  'identity',
  'stats',
  'badges',
  'compatibility',
  'kundaliMilan',
  'health',
  'about',
  'career',
  'kundali',
  'lifestyle',
  'family',
  'preferences',
]);

export function inventorySectionsCoveredByScrollMap() {
  const covered = new Set();
  for (const block of PROFILE_PWA_SCROLL_MAP) {
    for (const section of block.inventorySections || []) covered.add(section);
  }
  return covered;
}

export function missingInventorySectionsOnScrollMap() {
  const covered = inventorySectionsCoveredByScrollMap();
  return PROFILE_PWA_REQUIRED_INVENTORY_SECTIONS.filter((section) => !covered.has(section));
}

export function dossierSectionsMissingFromLayout() {
  return PROFILE_SECTION_IDS.filter((id) => !PROFILE_PWA_SCROLL_MAP.some(
    (block) => block.id === id || (block.inventorySections || []).includes(id),
  ));
}

/**
 * Manual PWA checklist (sign off in PR / QA). Automated tests lock structure;
 * these rows are the human pass.
 */
export const PROFILE_PWA_QA_CHECKLIST = Object.freeze([
  {
    id: 'qa.inventory-green',
    label: 'profileViewFieldInventory + layout/model/queue tests green',
  },
  {
    id: 'qa.scroll-map',
    label: 'Every required inventory section appears on PROFILE_PWA_SCROLL_MAP',
  },
  {
    id: 'qa.section-expand',
    label: 'Dossier collapsibles + #section-* hash still open About, Career, Family, Lifestyle, Kundali, Preferences, Health, Milan',
  },
  {
    id: 'qa.prompts-not-drop',
    label: 'About + Looking-for prompts still leave full sections reachable',
  },
  {
    id: 'qa.timeline-not-drop',
    label: 'Career timeline “See full career” reaches all InfoRows / businesses / education',
  },
  {
    id: 'qa.insights-expand',
    label: 'Insight cards open full Compatibility / Milan / Rh widgets',
  },
  {
    id: 'qa.share-no-pdf',
    label: 'Header share opens link sheet only (no PDF)',
  },
  {
    id: 'qa.next-match',
    label: 'Next profile pull-up only at end of scroll; single next name',
  },
  {
    id: 'qa.deep-link',
    label: '#section-* hash still scrolls and expands after refresh',
  },
  {
    id: 'qa.no-field-missing',
    label: 'Signed: no field from PROFILE_VIEW_FIELD_INVENTORY missing on PWA',
  },
]);

export function inventorySectionSummary() {
  const bySection = listInventoryBySection();
  return PROFILE_PWA_REQUIRED_INVENTORY_SECTIONS.map((section) => ({
    section,
    count: (bySection[section] || []).length,
  }));
}

export function inventoryFieldTotal() {
  return PROFILE_VIEW_FIELD_INVENTORY.length;
}
