export function groupBiodataProposals(proposals = []) {
  const groups = new Map();
  for (const proposal of proposals) {
    const rows = groups.get(proposal.section) || [];
    rows.push(proposal);
    groups.set(proposal.section, rows);
  }
  return [...groups.entries()].sort(([a], [b]) => a - b);
}

function inferHonorificTitle(text = '') {
  const trimmed = String(text || '').trim();
  if (!trimmed) return undefined;
  if (/(?:^|[\s:.\-–—])(?:कै\.?|Late\.?)\b/i.test(trimmed) || /^कै\.?/.test(trimmed)) return 'Late.';
  if (/(?:डॉ\.?\s*सौ\.?|Dr\.?\s*(?:Mrs|Smt)\.?)/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])(?:सौ\.?|Smt\.?|Mrs\.?)\b/i.test(trimmed) || /सौ\./.test(trimmed)) return 'Smt. ';
  if (/(?:^|[\s:.\-–—])(?:कु\.?|Ku\.?|Ms\.?)\b/i.test(trimmed)) return 'Ku.';
  if (/(?:^|[\s:.\-–—])(?:चि\.?|Chi\.?)\b/i.test(trimmed)) return 'Chi.';
  if (/(?:^|[\s:.\-–—])(?:इंजी\.?\s*)?(?:श्री\.?|Shri\.?|Mr\.?)\b/i.test(trimmed) || /श्री\./.test(trimmed)) return 'Shri. ';
  if (/(?:^|[\s:.\-–—])(?:डॉ\.?|Dr\.?)\b/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])(?:इंजी\.?|Er\.?|Eng(?:r|ineer)?\.?)\b/i.test(trimmed)) return 'Er.';
  return undefined;
}

function titlePathForNamePath(namePath) {
  if (/Name$/.test(namePath)) return namePath.replace(/Name$/, 'Title');
  if (/\.name$/.test(namePath)) return namePath.replace(/\.name$/, '.title');
  return null;
}

/** Ensure सौ./श्री. on a name source fills Title and selects it with the name. */
export function hydrateFamilyTitlesFromNames(proposals = [], values = {}, selected = new Set()) {
  const nextValues = { ...values };
  const nextSelected = new Set(selected);
  const byPath = new Map(proposals.map((proposal) => [proposal.path, proposal]));

  for (const proposal of proposals) {
    if (!/(?:Name|\.name)$/.test(proposal.path)) continue;
    const titlePath = titlePathForNamePath(proposal.path);
    if (!titlePath) continue;
    const inferred = inferHonorificTitle(`${proposal.sourceText || ''} ${proposal.value || ''}`);
    const existing = byPath.get(titlePath);
    const currentTitle = String(nextValues[titlePath] ?? existing?.value ?? '').trim();
    if (!currentTitle && inferred) {
      nextValues[titlePath] = inferred;
    } else if (currentTitle && !nextValues[titlePath]) {
      nextValues[titlePath] = currentTitle;
    }
    const titleValue = String(nextValues[titlePath] || '').trim();
    if (titleValue && (nextSelected.has(proposal.path) || proposal.selectedByDefault)) {
      nextSelected.add(titlePath);
    }
  }

  return { values: nextValues, selected: nextSelected };
}

export function getDefaultBiodataSelections(proposals = []) {
  return new Set(
    proposals
      .filter((proposal) => proposal.selectedByDefault)
      .map((proposal) => proposal.path),
  );
}

export function toggleBiodataSelection(previous, path) {
  const next = new Set(previous);
  if (next.has(path)) next.delete(path);
  else next.add(path);
  return next;
}
