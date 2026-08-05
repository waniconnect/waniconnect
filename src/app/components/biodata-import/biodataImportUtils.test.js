import {
  getDefaultBiodataSelections,
  groupBiodataProposals,
  hydrateFamilyTitlesFromNames,
  toggleBiodataSelection,
} from './biodataImportUtils';

describe('biodata import review helpers', () => {
  const proposals = [
    { path: 'fatherName', section: 3, selectedByDefault: false },
    { path: 'height', section: 1, selectedByDefault: true },
    { path: 'occupation', section: 2, selectedByDefault: true },
  ];

  test('groups proposals in profile step order', () => {
    expect(groupBiodataProposals(proposals).map(([section]) => section)).toEqual([1, 2, 3]);
  });

  test('selects only family-section provider-approved defaults', () => {
    expect([...getDefaultBiodataSelections(proposals)]).toEqual([]);
    expect([...getDefaultBiodataSelections([
      { path: 'fatherName', section: 3, selectedByDefault: true },
      { path: 'height', section: 1, selectedByDefault: true },
    ])]).toEqual(['fatherName']);
  });

  test('toggles a selection without mutating the prior set', () => {
    const previous = new Set(['occupation']);
    const next = toggleBiodataSelection(previous, 'fatherName');
    expect([...previous]).toEqual(['occupation']);
    expect([...next]).toEqual(['occupation', 'fatherName']);
  });

  test('maps Late./कै. from mother name source into isDeceased', () => {
    const family = [
      {
        path: 'motherName',
        value: 'Ratna Suhas Bhamre',
        sourceText: 'आईचे नांव : कै. रत्ना सुहास भामरे (गृहिणी)',
        selectedByDefault: true,
      },
    ];
    const hydrated = hydrateFamilyTitlesFromNames(
      family,
      Object.fromEntries(family.map((item) => [item.path, item.value])),
      getDefaultBiodataSelections(family),
    );
    expect(hydrated.values.motherIsDeceased).toBe(true);
    expect(hydrated.selected.has('motherName')).toBe(true);
    expect(hydrated.selected.has('motherIsDeceased')).toBe(true);
    expect(hydrated.values.motherTitle).toBeUndefined();
  });
});
