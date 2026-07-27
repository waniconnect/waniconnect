import {
  PROFILE_SECTION_IDS,
  PROFILE_ESSENTIAL_SECTION_IDS,
  PROFILE_DETAIL_SECTION_IDS,
  buildDefaultOpenSections,
  buildCompactPwaOpenSections,
  expandAllSections,
  collapseDetailSections,
  normalizeSectionHash,
  sectionDomId,
  displayOrPending,
} from './profileViewLayout';

describe('profileViewLayout Phase 3', () => {
  it('defaults essentials open and details closed', () => {
    const open = buildDefaultOpenSections();
    for (const id of PROFILE_ESSENTIAL_SECTION_IDS) {
      expect(open[id]).toBe(true);
    }
    for (const id of PROFILE_DETAIL_SECTION_IDS) {
      expect(open[id]).toBe(false);
    }
    expect(Object.keys(open).sort()).toEqual([...PROFILE_SECTION_IDS].sort());
  });

  it('buildCompactPwaOpenSections keeps every dossier block collapsed', () => {
    const open = buildCompactPwaOpenSections();
    expect(PROFILE_SECTION_IDS.every((id) => open[id] === false)).toBe(true);
  });

  it('expandAll opens every section id', () => {
    const open = expandAllSections();
    expect(PROFILE_SECTION_IDS.every((id) => open[id] === true)).toBe(true);
  });

  it('collapseDetailSections keeps essentials open', () => {
    const open = collapseDetailSections(expandAllSections());
    expect(open.about).toBe(true);
    expect(open.career).toBe(true);
    expect(open.preferences).toBe(true);
    expect(open.family).toBe(false);
    expect(open.kundaliMilan).toBe(false);
  });

  it('normalizes hash aliases', () => {
    expect(normalizeSectionHash('#family')).toBe('family');
    expect(normalizeSectionHash('section-kundali')).toBe('kundali');
    expect(normalizeSectionHash('#nope')).toBeNull();
    expect(sectionDomId('about')).toBe('section-about');
  });

  it('displayOrPending keeps values and softens empties', () => {
    expect(displayOrPending('5\'8"')).toBe('5\'8"');
    expect(displayOrPending('--')).toBe('Not added yet');
    expect(displayOrPending('')).toBe('Not added yet');
  });
});
