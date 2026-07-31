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
  { id: 'identity', label: 'Identity + trait pills + match %', reach: 'always', inventorySections: ['identity', 'badges'] },
  { id: 'glance', label: 'Glance: Income / Height / Kundali → Career or Compatibility hub', reach: 'scroll-or-drawer', inventorySections: ['stats', 'compatibility', 'kundaliMilan', 'career'] },
  { id: 'pills', label: 'About · Career · Lifestyle · Family · Compatibility', reach: 'always' },
  { id: 'prompts', label: 'About + Candidate details + Preferences teaser', reach: 'always', inventorySections: ['about', 'preferences'] },
  { id: 'compatibility-hub', label: 'Compatibility hub (Match / Prefs / Milan / Blood)', reach: 'drawer', inventorySections: ['compatibility', 'preferences', 'kundaliMilan', 'health'] },
  { id: 'career', label: 'Career and Education card (inline after About)', reach: 'always', inventorySections: ['career'] },
  { id: 'lifestyle', label: 'Lifestyle (icon habits + favourites)', reach: 'expand-or-jump', inventorySections: ['lifestyle'] },
  { id: 'family', label: 'Family (summary → expand)', reach: 'expand-or-jump', inventorySections: ['family'] },
  { id: 'trust', label: 'Trust seal', reach: 'always', inventorySections: ['badges'] },
  { id: 'share', label: 'Share (on-photo + scrolled sticky)', reach: 'always' },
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
    label: 'Pills + hub: About/Career/Lifestyle/Family/Compatibility; Career + Compatibility sheets; scroll accordions',
  },
  {
    id: 'qa.prompts-not-drop',
    label: 'About + Candidate details still leave full fields reachable',
  },
  {
    id: 'qa.timeline-not-drop',
    label: 'Career sheet reaches all InfoRows / businesses / education',
  },
  {
    id: 'qa.compat-hub',
    label: 'Compatibility hub opens Match / Preferences / Kundali / Blood',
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
    label: '#section-* hash still scrolls and expands / opens hub after refresh',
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
