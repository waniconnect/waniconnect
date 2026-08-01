import {
  PROFILE_SECTION_IDS,
  PROFILE_ESSENTIAL_SECTION_IDS,
  PROFILE_DETAIL_SECTION_IDS,
  PROFILE_JUMP_LINKS,
  buildDefaultOpenSections,
  buildCompactPwaOpenSections,
  expandAllSections,
  collapseDetailSections,
  normalizeSectionHash,
  sectionDomId,
  displayOrPending,
  isCompatibilityHubSection,
  compatibilityHubTabForSection,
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
    expect(open.family).toBe(false);
  });

  it('normalizes hash aliases', () => {
    expect(normalizeSectionHash('#family')).toBe('family');
    expect(normalizeSectionHash('section-kundali')).toBe('about');
    expect(normalizeSectionHash('#kundali')).toBe('about');
    expect(normalizeSectionHash('#lifestyle')).toBe('career');
    expect(normalizeSectionHash('#nope')).toBeNull();
    expect(sectionDomId('about')).toBe('section-about');
  });

  it('displayOrPending keeps values and softens empties', () => {
    expect(displayOrPending('5\'8"')).toBe('5\'8"');
    expect(displayOrPending('--')).toBe('Not added yet');
    expect(displayOrPending('')).toBe('Not added yet');
  });

  it('sticky pills include prefs and kundali', () => {
    expect(PROFILE_JUMP_LINKS.map((t) => t.id)).toEqual([
      'about',
      'career',
      'family',
      'preferences',
      'compatibility',
    ]);
    expect(PROFILE_JUMP_LINKS.map((t) => t.label)).toEqual([
      'About',
      'Career',
      'Family',
      'Prefs',
      'Kundali',
    ]);
  });

  it('maps hub section ids to kundali hub', () => {
    expect(isCompatibilityHubSection('preferences')).toBe(false);
    expect(isCompatibilityHubSection('career')).toBe(false);
    expect(isCompatibilityHubSection('compatibility')).toBe(true);
    expect(isCompatibilityHubSection('kundaliMilan')).toBe(true);
    expect(isCompatibilityHubSection('health')).toBe(false);
    expect(compatibilityHubTabForSection('kundaliMilan')).toBe('kundali');
    expect(compatibilityHubTabForSection('health')).toBe('kundali');
    expect(compatibilityHubTabForSection('preferences')).toBe('kundali');
    expect(compatibilityHubTabForSection('compatibility')).toBe('kundali');
  });
});
