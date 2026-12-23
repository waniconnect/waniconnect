import { checklistCounts, groupChecklistItems } from './weddingItems';

describe('wedding checklist grouping', () => {
  const items = [
    { id: '1', sectionEn: 'Puja', sectionMr: 'पूजा', done: true },
    { id: '2', sectionEn: 'Puja', sectionMr: 'पूजा', done: false },
    { id: '3', sectionEn: 'Gifts', sectionMr: 'आहेर', done: false },
  ];

  test('groups items into dedicated sections', () => {
    const groups = groupChecklistItems(items, false);
    expect(groups.map((group) => group.title)).toEqual(['Puja', 'Gifts']);
    expect(groups[0].items).toHaveLength(2);
  });

  test('uses Marathi section names when the app language is Marathi', () => {
    expect(groupChecklistItems(items, true)[0].title).toBe('पूजा');
  });

  test('progress count is shown once from done and total', () => {
    expect(checklistCounts(items)).toEqual({ done: 1, total: 3 });
  });
});
