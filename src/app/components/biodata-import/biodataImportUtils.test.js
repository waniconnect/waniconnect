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

  test('selects only provider-approved defaults', () => {
    expect([...getDefaultBiodataSelections(proposals)]).toEqual([
      'height',
      'occupation',
    ]);
  });

  test('toggles a selection without mutating the prior set', () => {
    const previous = new Set(['occupation']);
    const next = toggleBiodataSelection(previous, 'fatherName');
    expect([...previous]).toEqual(['occupation']);
    expect([...next]).toEqual(['occupation', 'fatherName']);
  });

  test('maps सौ. from mother name source into Title and selects it with the name', () => {
    const family = [
      {
        path: 'motherName',
        value: 'Ratna Suhas Bhamre',
        sourceText: 'आईचे नांव : सौ. रत्ना सुहास भामरे (गृहिणी) (९१३०३१८६९२ )',
        selectedByDefault: true,
      },
      {
        path: 'motherTitle',
        value: 'Mrs.',
        sourceText: '',
        selectedByDefault: false,
        confidence: 0.5,
      },
    ];
    const hydrated = hydrateFamilyTitlesFromNames(
      family,
      Object.fromEntries(family.map((item) => [item.path, item.value])),
      getDefaultBiodataSelections(family),
    );
    expect(hydrated.values.motherTitle).toMatch(/Smt\.|Mrs\./);
    expect(hydrated.selected.has('motherName')).toBe(true);
    expect(hydrated.selected.has('motherTitle')).toBe(true);
  });
});
