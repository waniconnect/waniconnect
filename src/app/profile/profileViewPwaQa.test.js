import {
  PROFILE_PWA_QA_CHECKLIST,
  PROFILE_PWA_SCROLL_MAP,
  dossierSectionsMissingFromLayout,
  inventoryFieldTotal,
  inventorySectionSummary,
  missingInventorySectionsOnScrollMap,
} from './profileViewPwaQa';
import { PROFILE_VIEW_NO_DROP_RULE } from './profileViewFieldInventory';
import { PROFILE_SECTION_IDS } from './profileViewLayout';

describe('Profile View Phase 7 — PWA QA gate', () => {
  it('keeps the no-drop rule and a non-trivial inventory', () => {
    expect(PROFILE_VIEW_NO_DROP_RULE).toMatch(/Do not remove/i);
    expect(inventoryFieldTotal()).toBeGreaterThan(50);
  });

  it('covers every required inventory section in the PWA scroll map', () => {
    expect(missingInventorySectionsOnScrollMap()).toEqual([]);
  });

  it('maps every dossier layout section id into the scroll story', () => {
    expect(dossierSectionsMissingFromLayout()).toEqual([]);
    for (const id of PROFILE_SECTION_IDS) {
      const mapped = PROFILE_PWA_SCROLL_MAP.some(
        (block) => block.id === id || (block.inventorySections || []).includes(id),
      );
      expect(mapped).toBe(true);
    }
  });

  it('exports a complete manual QA checklist', () => {
    expect(PROFILE_PWA_QA_CHECKLIST.length).toBeGreaterThanOrEqual(8);
    const ids = PROFILE_PWA_QA_CHECKLIST.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('qa.no-field-missing');
    expect(ids).toContain('qa.next-match');
  });

  it('summarizes inventory counts per required section', () => {
    const summary = inventorySectionSummary();
    expect(summary.every((row) => row.count > 0)).toBe(true);
  });
});
