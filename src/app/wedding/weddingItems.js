export function groupChecklistItems(items = [], mr = false) {
  const groups = [];
  const index = new Map();
  items.forEach((item) => {
    const title = (mr ? item.sectionMr : item.sectionEn) || '';
    if (!index.has(title)) {
      index.set(title, groups.length);
      groups.push({ key: title || 'items', title, items: [] });
    }
    groups[index.get(title)].items.push(item);
  });
  return groups;
}

export function checklistCounts(items = []) {
  const total = items.length;
  const done = items.filter((item) => item.done).length;
  return { done, total };
}
