import { parsePhoneNumberFromString } from 'libphonenumber-js';
import {
  BiodataExtractionDraft,
  ExtractedProposal,
  resolveBiodataField,
} from './biodata-field-catalog';
import { inferHonorificTitle, mergeStickyFamilyProposals } from './biodata-family-reconcile';
import {
  dedupeParentheticalText,
  extractOccupationFromPersonText,
  isEducationCue,
  isPlausibleCity,
  peelTrailingCityFromName,
} from './biodata-person-cues';
import { buildTranslationLexicon, TranslationLexicon, toEnglishText } from './biodata-translation';

const key = (value: string) =>
  value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const OPTION_ALIASES: Record<string, string> = {
  bachelor: "Graduate/Bachelor's",
  bachelors: "Graduate/Bachelor's",
  graduate: "Graduate/Bachelor's",
  master: "Post graduate/Master's",
  masters: "Post graduate/Master's",
  postgraduate: "Post graduate/Master's",
  doctorate: 'Doctorate',
  phd: 'Doctorate',
  bpharmacy: 'B.Pharma',
  bpharm: 'B.Pharma',
  ssc: 'Class X or below',
  tenth: 'Class X or below',
  hsc: 'Class XII',
  twelfth: 'Class XII',
  diploma: 'Diploma/Certifications',
  be: 'B.E./B.Tech',
  btech: 'B.E./B.Tech',
  mba: 'MBA/PGDM',
  me: 'M.E./M.Tech',
  mtech: 'M.E./M.Tech',
  bsc: 'B.Sc.',
  msc: 'M.Sc.',
  llb: 'LL.B.',
  llm: 'LL.M.',
  private: 'Private Sector',
  government: 'Government / Public Sector',
  govt: 'Government / Public Sector',
  governmentpsu: 'Government / PSU',
  psu: 'Government / PSU',
  remote: 'Work from Home / Remote',
  wfh: 'Work from Home / Remote',
  agriculturalincome: 'Agricultural Income',
  agriculturalland: 'Agricultural Land',
  investmentdividends: 'Investment / Dividends',
  pensionprovidentfund: 'Pension / Provident Fund',
  familybusinessprofit: 'Family Business Profit',
  familybusiness: 'Family Business',
  nonvegetarian: 'Non-Veg',
  nonveg: 'Non-Veg',
  vegetarian: 'Vegetarian',
  brother: 'BROTHER',
  sister: 'SISTER',
  kaka: 'KAKA',
  mama: 'MAMA',
  fuva: 'FUVA',
  mavsa: 'MAVSA',
  rupees: 'INR',
  rs: 'INR',
};

function splitList(value: string): string[] {
  return value
    .split(/\s*(?:,|;|\||\/|&|\+|\band\b|\bव\b|\bआणि\b)\s*/i)
    .map((item) => item.trim())
    .filter(Boolean);
}

function canonicalOption(value: string, options: readonly string[]) {
  const normalized = key(value);
  return (
    options.find((option) => key(option) === normalized) ||
    options.find((option) => {
      const optionKey = key(option);
      return normalized.length >= 5
        && optionKey.length >= 5
        && (optionKey.includes(normalized) || normalized.includes(optionKey));
    }) ||
    options.find((option) => option === OPTION_ALIASES[normalized])
  );
}

function normalizePhone(value: string): string | null {
  const asciiDigits = value.replace(/[०-९]/g, (digit) => DEVANAGARI_DIGITS[digit]);
  const parsed = parsePhoneNumberFromString(asciiDigits, 'IN');
  return parsed?.isValid() ? parsed.number : null;
}

function normalizeTime(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  const meridiemIn = match[3]?.toUpperCase();
  if (meridiemIn) {
    if (hours < 1 || hours > 12) return null;
    // Keep AM/PM shape expected by Profile birthTime.
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${meridiemIn}`;
  }
  const mer = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${mer}`;
}

function normalizeIncome(value: string): string | null {
  const lower = value.toLowerCase().replace(/,/g, '');
  const number = Number(lower.match(/\d+(?:\.\d+)?/)?.[0]);
  if (!Number.isFinite(number)) return null;
  const multiplier = /\bcrore|cr\b/.test(lower)
    ? 10_000_000
    : /\blakh|lac|lacs|lakhs|lpa\b/.test(lower)
      ? 100_000
      : 1;
  return String(Math.round(number * multiplier));
}

function incomeCurrency(value: string): string | null {
  if (/₹|\binr\b|\brs\.?\b|\brupees?\b/i.test(value)) return 'INR';
  if (/\$|\busd\b/i.test(value)) return 'USD';
  if (/£|\bgbp\b/i.test(value)) return 'GBP';
  if (/€|\beur\b/i.test(value)) return 'EUR';
  if (/\baed\b/i.test(value)) return 'AED';
  return null;
}

function incomeCurrencyPath(path: string): string | null {
  if (path.endsWith('annualIncome')) return path.replace(/annualIncome$/, 'annualIncomeCurrency');
  if (path.endsWith('annualTurnover')) return path.replace(/annualTurnover$/, 'annualTurnoverCurrency');
  if (path.endsWith('.amount')) return path.replace(/\.amount$/, '.amountCurrency');
  return null;
}

function normalizeHeight(value: string, options: readonly string[]): string | null {
  const cm = value.match(/(\d{3}(?:\.\d+)?)\s*cm/i);
  if (!cm) return canonicalOption(value, options) || null;
  const totalInches = Math.round(Number(cm[1]) / 2.54);
  const formatted = `${Math.floor(totalInches / 12)}'${totalInches % 12}"`;
  return canonicalOption(formatted, options) || null;
}

function inferEducationLevel(degree: string): string | null {
  const normalized = key(degree);
  if (['phd', 'dlitt', 'dsc', 'lld', 'dba', 'edd', 'pharmd', 'fpm'].includes(normalized)) {
    return 'Doctorate';
  }
  if (normalized.startsWith('m') || ['mba', 'mca', 'ca', 'cs', 'cma', 'cfa', 'llm'].includes(normalized)) {
    return "Post graduate/Master's";
  }
  if (
    normalized.startsWith('b')
    || ['be', 'btech', 'bpharmacy', 'bpharm', 'mbbs', 'bds', 'llb', 'bed'].includes(normalized)
  ) {
    return "Graduate/Bachelor's";
  }
  if (normalized.includes('diploma') || normalized.includes('iti')) {
    return 'Diploma/Certifications';
  }
  return null;
}

function proposalContextKey(path: string): string | null {
  const repeated = path.match(/^(siblings|relatives)\[(\d+)]\./);
  if (repeated) return `${repeated[1]}[${repeated[2]}]`;
  for (const prefix of ['father', 'mother', 'paternalGrand', 'maternalGrand']) {
    if (path.startsWith(prefix)) return prefix;
  }
  return null;
}

function inferRelativeCategory(text: string): 'KAKA' | 'MAMA' | 'FUVA' | 'MAVSA' | null {
  const lower = text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
  const latin = key(lower);
  if (
    /फुवांचे\s*नाव|फुआंचे\s*नाव|फुवा|फुआ|फुफा|फुपा|फूफा|आतोबा|आत्य(?:ाचा|ाचे|ाच्या)\s*(?:पती|नवरा)/.test(lower)
    || /fuva|phuva|phufa|fufa|atoba|paternal aunt'?s husband|father'?s sister'?s husband/.test(lower)
    || latin.includes('fatherssistershusband')
    || latin.includes('atyachepati')
  ) return 'FUVA';
  if (
    /मावसांचे\s*नाव|मावसा|मावसाश्री|मावशी(?:चा|चे|च्या)\s*(?:पती|नवरा)/.test(lower)
    || /mavsa|mavasa|mawsa|maternal aunt'?s husband|mother'?s sister'?s husband/.test(lower)
    || latin.includes('motherssistershusband')
    || latin.includes('mavshichepati')
  ) return 'MAVSA';
  if (
    /मामांचे\s*नाव|मामा|मामाश्री|मातुल|आईचे\s*(?:भाऊ|बंधू)/.test(lower)
    || /mama|maternal uncle|mother'?s brother/.test(lower)
    || latin.includes('mothersbrother')
  ) return 'MAMA';
  if (
    /काकांचे\s*नाव|काका|काकाश्री|चुलता|चुलते|पितृव्य|वडिलांचे\s*(?:भाऊ|बंधू)/.test(lower)
    || /kaka|paternal uncle|father'?s brother/.test(lower)
    || latin.includes('fathersbrother')
  ) return 'KAKA';
  return null;
}

function inferSiblingType(text: string): 'BROTHER' | 'SISTER' | null {
  const normalized = text.normalize('NFKC').toLowerCase();
  if (/बहिण|बहीण|भगिनी|sister/.test(normalized)) return 'SISTER';
  if (/भाऊ|बंधू|brother/.test(normalized)) return 'BROTHER';
  return null;
}

function hasRelativePhoneEvidence(path: string, sourceText: string, contextText = ''): boolean {
  // Sticky OCR strips kinship headers ("आजोबा", "आईचे नांव") from person sourceText.
  // Scalar paths already encode the relationship — always keep those mobiles.
  if (/^(father|mother|paternalGrand|maternalGrand)Mobile$/.test(path)) return true;

  const evidence = `${sourceText} ${contextText}`.toLowerCase();
  const common = [
    'father', 'mother', 'grandfather', 'brother', 'sister', 'sibling', 'spouse',
    'husband', 'wife', 'father-in-law', 'relative', 'kaka', 'mama', 'fuva',
    'phuva', 'phufa', 'mavsa', 'mavasa', 'वडील', 'वडिल', 'बाबा', 'पिता',
    'आई', 'माता', 'भाऊ', 'बंधू', 'बहीण', 'बहिण', 'भगिनी', 'आजोबा', 'नाना',
    'मामा', 'काका', 'फुवा', 'फुआ', 'फुफा', 'फुपा', 'मावसा', 'मावसाश्री', 'सासरे',
  ];
  if (!common.some((token) => evidence.includes(token))) return false;
  if (path.startsWith('father')) return /father|वडील|वडिल|बाबा|पिता/.test(evidence);
  if (path.startsWith('mother')) return /mother|आई|माता/.test(evidence);
  if (path.startsWith('paternalGrand')) {
    return /grandfather|paternal|आजोबा|ajoba/.test(evidence);
  }
  if (path.startsWith('maternalGrand')) {
    return /grandfather|maternal|आजोळ|aajol|नाना|पालक\s*आजोळ/.test(evidence);
  }
  return true;
}

function remapMisclassifiedRelativeRows(proposals: ExtractedProposal[]): ExtractedProposal[] {
  const rowContext = new Map<string, ExtractedProposal[]>();
  for (const proposal of proposals) {
    const key = proposalContextKey(proposal.path);
    if (!key || (!key.startsWith('siblings[') && !key.startsWith('relatives['))) continue;
    const rows = rowContext.get(key) || [];
    rows.push(proposal);
    rowContext.set(key, rows);
  }

  const existingRelativeNames = new Set(
    [...rowContext.entries()]
      .filter(([row]) => row.startsWith('relatives['))
      .map(([, rows]) => rows.find((proposal) => proposal.path.endsWith('.name'))?.value)
      .filter(Boolean)
      .map((name) => key(String(name))),
  );
  let nextRelativeIndex = Math.max(
    -1,
    ...[...rowContext.keys()]
      .filter((row) => row.startsWith('relatives['))
      .map((row) => Number(row.match(/\[(\d+)]/)?.[1] || -1)),
  ) + 1;
  const rowRemaps = new Map<string, { target: string | null; category: string }>();

  for (const [row, rows] of rowContext) {
    if (!row.startsWith('siblings[')) continue;
    const context = rows.map((proposal) => `${proposal.sourceText} ${proposal.value}`).join(' ');
    const category = inferRelativeCategory(context);
    if (!category) continue;
    const name = rows.find((proposal) => proposal.path.endsWith('.name'))?.value;
    const duplicate = name && existingRelativeNames.has(key(name));
    rowRemaps.set(row, {
      target: duplicate ? null : `relatives[${nextRelativeIndex++}]`,
      category,
    });
  }

  const compatibleFields = new Set(['name', 'occupation', 'mobile', 'city', 'isDeceased']);
  const remapped: ExtractedProposal[] = [];
  for (const proposal of proposals) {
    const row = proposalContextKey(proposal.path);
    const mapping = row ? rowRemaps.get(row) : undefined;
    if (!mapping) {
      remapped.push(proposal);
      continue;
    }
    if (!mapping.target) continue;
    const field = proposal.path.split('.').pop() || '';
    if (!compatibleFields.has(field)) continue;
    remapped.push({ ...proposal, path: `${mapping.target}.${field}` });
  }
  for (const mapping of rowRemaps.values()) {
    if (!mapping.target) continue;
    const evidence = proposals.find((proposal) => proposalContextKey(proposal.path)
      && rowRemaps.get(proposalContextKey(proposal.path)!) === mapping);
    if (evidence) remapped.push({
      ...evidence,
      path: `${mapping.target}.category`,
      value: mapping.category,
    });
  }
  return remapped;
}

function cityPathForName(namePath: string): string | null {
  if (/^(father|mother|paternalGrand|maternalGrand)Name$/.test(namePath)) {
    return namePath.replace(/Name$/, 'City');
  }
  if (/\.spouseName$/i.test(namePath)) return namePath.replace(/\.spouseName$/i, '.spouseCity');
  if (/\.name$/i.test(namePath)) return namePath.replace(/\.name$/i, '.city');
  return null;
}

function peelCitiesStuckInNames(proposals: ExtractedProposal[]): ExtractedProposal[] {
  const output: ExtractedProposal[] = [];
  const existingPaths = new Set(proposals.map((item) => item.path));

  for (const proposal of proposals) {
    if (!/(?:Name|\.name)$/i.test(proposal.path) && !/\.spouseName$/i.test(proposal.path)) {
      output.push(proposal);
      continue;
    }
    const peeled = peelTrailingCityFromName(proposal.value);
    if (!peeled.city || peeled.name === proposal.value) {
      output.push(proposal);
      continue;
    }
    output.push({ ...proposal, value: peeled.name });
    const cityPath = cityPathForName(proposal.path);
    if (cityPath && !existingPaths.has(cityPath)) {
      existingPaths.add(cityPath);
      output.push({
        ...proposal,
        path: cityPath,
        value: peeled.city,
        warning: proposal.warning || 'Moved from name parenthetical — confirm city',
      });
    }
  }
  return output;
}

/** Also repairs already-created review drafts where sibling occupation was omitted. */
export function fillMissingSiblingOccupations(
  proposals: ExtractedProposal[],
): ExtractedProposal[] {
  const output = [...proposals];
  const siblingIndexes = new Set(
    proposals.flatMap((item) => {
      const match = item.path.match(/^siblings\[(\d+)]\./);
      return match ? [match[1]] : [];
    }),
  );

  for (const index of siblingIndexes) {
    const prefix = `siblings[${index}].`;
    if (proposals.some((item) => item.path === `${prefix}occupation` && item.value.trim())) continue;
    const evidence = proposals.filter((item) => item.path.startsWith(prefix));
    const sourceText = [...new Set(evidence.map((item) => item.sourceText).filter(Boolean))].join('\n');
    const occupation = extractOccupationFromPersonText(sourceText);
    if (!occupation) continue;
    const source = evidence.find((item) => item.sourceText)?.sourceText;
    const template = evidence.find((item) => item.path === `${prefix}education`)
      || evidence.find((item) => item.path === `${prefix}name`);
    if (!template || !source) continue;
    output.push({
      ...template,
      path: `${prefix}occupation`,
      value: occupation,
      sourceText: source,
      warning: null,
    });
  }
  return output;
}

function withValue(proposal: ExtractedProposal, value: string): ExtractedProposal {
  return { ...proposal, value };
}

function toEnglishValue(path: string, value: string, lexicon?: TranslationLexicon): string {
  // Keep option enums / booleans / phones untouched; translate descriptive text and names.
  if (/Mobile$|\.mobile$/i.test(path)) return value;
  return toEnglishText(value, lexicon, { titleCase: true });
}

/**
 * Converts model output into values accepted by the normal profile controls.
 * Unsupported values are omitted instead of being persisted as arbitrary select text.
 */
export function normalizeBiodataDraft(
  draft: BiodataExtractionDraft,
  options: { ocrText?: string } = {},
): BiodataExtractionDraft {
  const output: ExtractedProposal[] = [];
  const seen = new Set<string>();
  const contextByPerson = new Map<string, string>();
  const lexicon = buildTranslationLexicon(draft.proposals);
  const sourceProposals = fillMissingSiblingOccupations(peelCitiesStuckInNames(
    remapMisclassifiedRelativeRows(
      mergeStickyFamilyProposals(draft.proposals, options.ocrText),
    ),
  )).map((proposal) => ({
    ...proposal,
    value: toEnglishValue(proposal.path, proposal.value, lexicon),
  }));

  for (const proposal of sourceProposals) {
    const contextKey = proposalContextKey(proposal.path);
    if (!contextKey) continue;
    const current = contextByPerson.get(contextKey) || '';
    contextByPerson.set(contextKey, `${current} ${proposal.sourceText} ${proposal.value}`.trim());
  }

  const add = (proposal: ExtractedProposal) => {
    if (!seen.has(proposal.path)) {
      seen.add(proposal.path);
      output.push(proposal);
    }
  };

  for (const proposal of sourceProposals) {
    let working = proposal;

    // Drop junk cities (job blurbs). Move education-looking sibling cities to education.
    if (/(?:City|\.city)$/i.test(working.path) && !isPlausibleCity(working.value)) {
      if (isEducationCue(working.value) && /^siblings\[\d+]\.(?:spouse)?city$/i.test(working.path)) {
        const educationPath = working.path.includes('spouseCity')
          ? working.path.replace(/spouseCity$/, 'spouseEducation')
          : working.path.replace(/\.city$/, '.education');
        working = {
          ...working,
          path: educationPath,
          warning: working.warning || 'Moved from city — confirm this is education',
        };
      } else {
        continue;
      }
    }

    if (/(?:Occupation|\.occupation)$/i.test(working.path)) {
      working = { ...working, value: dedupeParentheticalText(working.value) };
    }

    const descriptor = resolveBiodataField(working.path);
    if (!descriptor || !working.value.trim()) continue;

    if (descriptor.type === 'phone') {
      const contextKey = proposalContextKey(working.path);
      const context = contextKey ? contextByPerson.get(contextKey) || '' : '';
      if (!hasRelativePhoneEvidence(working.path, working.sourceText, context)) continue;
      const phone = normalizePhone(working.value);
      if (phone) add(withValue(working, phone));
      continue;
    }

    if (descriptor.type === 'boolean') {
      const normalized = key(working.value);
      if (['true', 'yes', 'y', '1', 'married', 'deceased', 'late'].includes(normalized)) {
        add(withValue(working, 'true'));
      } else if (['false', 'no', 'n', '0', 'unmarried', 'alive'].includes(normalized)) {
        add(withValue(working, 'false'));
      }
      continue;
    }

    if (descriptor.control === 'time') {
      const time = normalizeTime(working.value);
      if (time) add(withValue(working, time));
      continue;
    }

    if (descriptor.control === 'income') {
      const income = normalizeIncome(working.value);
      if (income) {
        add(withValue(working, income));
        const currency = incomeCurrency(working.value);
        const currencyPath = incomeCurrencyPath(working.path);
        if (currency && currencyPath && resolveBiodataField(currencyPath)) {
          add({ ...working, path: currencyPath, value: currency });
        }
      }
      continue;
    }

    if (descriptor.options?.length) {
      if (descriptor.optionSet === 'relativeCategory') {
        const contextKey = proposalContextKey(working.path);
        const category = inferRelativeCategory(
          `${working.value} ${working.sourceText} ${contextKey ? contextByPerson.get(contextKey) || '' : ''}`,
        );
        if (category) {
          add(withValue(working, category));
        } else if (key(working.value) === 'custom') {
          add({
            ...withValue(working, 'CUSTOM'),
            confidence: Math.min(working.confidence, 0.55),
            warning: working.warning || 'Relationship category unresolved; choose the correct relationship before importing this person',
          });
        }
        continue;
      }
      if (descriptor.optionSet === 'height') {
        const height = normalizeHeight(working.value, descriptor.options);
        if (height) add(withValue(working, height));
        continue;
      }
      const rawValues = descriptor.type === 'list' ? splitList(working.value) : [working.value];
      const matched: string[] = [];
      const unmatched: string[] = [];
      for (const raw of rawValues) {
        const option = canonicalOption(raw, descriptor.options);
        if (option) matched.push(option);
        else unmatched.push(raw);
      }

      if (unmatched.length && descriptor.otherPath && descriptor.options.includes('Other')) {
        matched.push('Other');
        const indexedOtherPath = descriptor.otherPath.replace(
          '[]',
          working.path.match(/\[\d+\]/)?.[0] || '[]',
        );
        add(withValue(working, [...new Set(matched)].join(', ')));
        add({
          ...working,
          path: indexedOtherPath,
          value: unmatched.join(', '),
          warning: working.warning || 'Mapped to Other; please confirm',
        });
      } else if (matched.length) {
        add(withValue(working, [...new Set(matched)].join(', ')));
      }
      continue;
    }

    add(withValue(working, working.value.trim()));
  }

  for (const [contextKey, context] of contextByPerson) {
    if (!contextKey.startsWith('relatives[')) continue;
    const category = inferRelativeCategory(context);
    const categoryPath = `${contextKey}.category`;
    const existing = output.find((proposal) => proposal.path === categoryPath);
    if (category && existing) {
      existing.value = category;
      existing.warning = null;
      continue;
    }
    const rowProposal = output.find((proposal) => proposal.path.startsWith(`${contextKey}.`));
    if (category && rowProposal) {
      add({ ...rowProposal, path: categoryPath, value: category, warning: null });
      continue;
    }
    if (!category && rowProposal) {
      const existingCustomRelation = output.find((proposal) => proposal.path === `${contextKey}.customRelation`)?.value?.trim();
      if (existing?.value === 'CUSTOM' && existingCustomRelation) {
        existing.warning = null;
        existing.confidence = Math.max(existing.confidence, 0.85);
        continue;
      }
      const warning = 'Relationship category unresolved; choose Kaka, Mama, Fuva, Mavsa, or Other before importing this person';
      if (!existing) {
        add({
          ...rowProposal,
          path: categoryPath,
          value: 'CUSTOM',
          confidence: Math.min(rowProposal.confidence, 0.55),
          warning,
        });
      }
      const customRelationPath = `${contextKey}.customRelation`;
      if (!output.some((proposal) => proposal.path === customRelationPath)) {
        add({
          ...rowProposal,
          path: customRelationPath,
          value: '',
          confidence: 0,
          warning: 'Describe the relationship only when you choose Other',
        });
      }
      for (const proposal of output) {
        if (proposal.path.startsWith(`${contextKey}.`)) {
          proposal.confidence = Math.min(proposal.confidence, 0.55);
          proposal.warning = proposal.warning || warning;
        }
      }
    }
  }

  for (const [contextKey, context] of contextByPerson) {
    if (!contextKey.startsWith('siblings[')) continue;
    const typePath = `${contextKey}.type`;
    const existing = output.find((proposal) => proposal.path === typePath);
    const type = inferSiblingType(context);
    if (existing && type) {
      existing.value = type;
      existing.warning = null;
      continue;
    }
    const rowProposal = output.find((proposal) => proposal.path.startsWith(`${contextKey}.`));
    if (type && rowProposal) {
      add({ ...rowProposal, path: typePath, value: type, warning: null });
      continue;
    }
    if (!existing && rowProposal) {
      const warning = 'Sibling type unresolved; choose Brother or Sister before importing this person';
      add({
        ...rowProposal,
        path: typePath,
        value: 'BROTHER',
        confidence: Math.min(rowProposal.confidence, 0.55),
        warning,
      });
      for (const proposal of output) {
        if (proposal.path.startsWith(`${contextKey}.`)) {
          proposal.confidence = Math.min(proposal.confidence, 0.55);
          proposal.warning = proposal.warning || warning;
        }
      }
    }
  }

  for (const contextKey of contextByPerson.keys()) {
    if (!contextKey.startsWith('siblings[') && !contextKey.startsWith('relatives[')) continue;
    const rowProposals = output.filter((proposal) => proposal.path.startsWith(`${contextKey}.`));
    if (rowProposals.length === 0 || rowProposals.some((proposal) => proposal.path.endsWith('.name'))) continue;
    const warning = 'Person name is required before importing this family row';
    add({
      ...rowProposals[0],
      path: `${contextKey}.name`,
      value: '',
      confidence: 0,
      warning,
    });
    for (const proposal of output) {
      if (proposal.path.startsWith(`${contextKey}.`)) {
        proposal.confidence = Math.min(proposal.confidence, 0.55);
        proposal.warning = proposal.warning || warning;
      }
    }
  }

  const educationDegreePaths = output.filter((proposal) => /educations\[\d+]\.degreeType$/.test(proposal.path));
  for (const degreeProposal of educationDegreePaths) {
    const levelPath = degreeProposal.path.replace(/degreeType$/, 'level');
    if (output.some((proposal) => proposal.path === levelPath)) continue;
    const otherDegree = output.find((proposal) => proposal.path === degreeProposal.path.replace(/degreeType$/, 'degreeTypeOther'));
    const level = inferEducationLevel(otherDegree?.value || degreeProposal.value);
    if (level) {
      add({
        ...degreeProposal,
        path: levelPath,
        value: level,
        warning: degreeProposal.warning || 'Qualification level inferred from the degree; please confirm',
      });
    }
  }

  // Also infer level when only degreeTypeOther was proposed (legacy / free-text path).
  for (const otherProposal of output.filter((proposal) => /educations\[\d+]\.degreeTypeOther$/.test(proposal.path))) {
    const levelPath = otherProposal.path.replace(/degreeTypeOther$/, 'level');
    const degreePath = otherProposal.path.replace(/degreeTypeOther$/, 'degreeType');
    if (output.some((proposal) => proposal.path === levelPath)) continue;
    if (output.some((proposal) => proposal.path === degreePath)) continue;
    const level = inferEducationLevel(otherProposal.value);
    if (level) {
      add({
        ...otherProposal,
        path: levelPath,
        value: level,
        warning: otherProposal.warning || 'Qualification level inferred from the degree; please confirm',
      });
    }
  }

  // Employed rows should always carry employmentStatus so Edit Profile / Profile View match.
  if (
    output.some((proposal) => /^employments\[\d+]\./.test(proposal.path))
    && !output.some((proposal) => proposal.path === 'employmentStatus')
  ) {
    const seed = output.find((proposal) => /^employments\[\d+]\./.test(proposal.path))!;
    add({
      ...seed,
      path: 'employmentStatus',
      value: 'Employed',
      confidence: Math.max(seed.confidence, 0.85),
      warning: null,
    });
  }

  // Specific weekly-off days imply Custom in Edit Profile.
  if (
    output.some((proposal) => proposal.path === 'leaveDaysCustom')
    && !output.some((proposal) => proposal.path === 'leaveDays')
  ) {
    const seed = output.find((proposal) => proposal.path === 'leaveDaysCustom')!;
    add({
      ...seed,
      path: 'leaveDays',
      value: 'Custom',
      confidence: Math.max(seed.confidence, 0.9),
      warning: null,
    });
  }

  // Degrees/branches like "E & TC" must never stay in city — move them to education.
  const educationCityPattern = /\b(?:M\.?\s*E\.?|M\.?\s*Tech\.?|B\.?\s*Tech\.?|B\.?\s*E\.?|B\.?\s*H\.?\s*M\.?\s*S\.?|B\.?\s*Sc\.?|M\.?\s*Sc\.?|M\.?\s*D\.?|MBA|DMLT|E\s*&\s*TC|E\s*&\s*C|Civil\s*Engg|Electronics|Telecommunication)\b/i;
  for (let index = output.length - 1; index >= 0; index -= 1) {
    const proposal = output[index];
    let educationPath: string | null = null;
    if (/^siblings\[\d+]\.city$/.test(proposal.path) && educationCityPattern.test(proposal.value)) {
      educationPath = proposal.path.replace(/\.city$/, '.education');
    } else if (/^siblings\[\d+]\.spouseCity$/.test(proposal.path) && educationCityPattern.test(proposal.value)) {
      educationPath = proposal.path.replace(/spouseCity$/, 'spouseEducation');
    }
    if (!educationPath) continue;
    const existingEducation = output.find((item) => item.path === educationPath);
    if (!existingEducation?.value?.trim()) {
      add({
        ...proposal,
        path: educationPath,
        warning: proposal.warning || 'Moved from city — confirm this is education',
      });
    }
    output.splice(index, 1);
    seen.delete(proposal.path);
  }

  // Honorific titles removed: Late. → isDeceased; ignore other titles; strip prefixes from names.
  const titlePathToDeceased = (path: string): string | null => {
    if (/spouseTitle$/.test(path)) return path.replace(/spouseTitle$/, 'spouseIsDeceased');
    if (/filTitle$/.test(path)) return path.replace(/filTitle$/, 'filIsDeceased');
    if (/Title$/.test(path)) return path.replace(/Title$/, 'IsDeceased');
    if (/\.title$/.test(path)) return path.replace(/\.title$/, '.isDeceased');
    return null;
  };
  const namePathToDeceased = (path: string): string | null => {
    if (/spouseName$/.test(path)) return path.replace(/spouseName$/, 'spouseIsDeceased');
    if (/filName$/.test(path)) return path.replace(/filName$/, 'filIsDeceased');
    if (/Name$/.test(path)) return path.replace(/Name$/, 'IsDeceased');
    if (/\.name$/.test(path)) return path.replace(/\.name$/, '.isDeceased');
    return null;
  };

  for (let index = output.length - 1; index >= 0; index -= 1) {
    const item = output[index];
    const deceasedPath = titlePathToDeceased(item.path);
    if (!deceasedPath) continue;
    const isLate = /^late\.?$/i.test(String(item.value || '').trim());
    output.splice(index, 1);
    seen.delete(item.path);
    if (!isLate || !resolveBiodataField(deceasedPath)) continue;
    const existing = output.find((row) => row.path === deceasedPath);
    if (existing) {
      existing.value = 'true';
      existing.confidence = Math.max(existing.confidence, item.confidence, 0.9);
      existing.sourceText = existing.sourceText || item.sourceText;
      existing.warning = null;
    } else {
      add({
        ...item,
        path: deceasedPath,
        value: 'true',
        confidence: Math.max(item.confidence, 0.9),
        warning: null,
      });
    }
  }

  for (const nameProposal of [...output]) {
    if (!/(?:Name|\.name)$/.test(nameProposal.path)) continue;
    const inferred = inferHonorificTitle(`${nameProposal.sourceText || ''} ${nameProposal.value || ''}`);
    if (inferred !== 'Late.') continue;
    const deceasedPath = namePathToDeceased(nameProposal.path);
    if (!deceasedPath || !resolveBiodataField(deceasedPath)) continue;
    const existing = output.find((row) => row.path === deceasedPath);
    if (existing?.value === 'true') continue;
    if (existing) {
      existing.value = 'true';
      existing.confidence = Math.max(existing.confidence, nameProposal.confidence, 0.9);
      existing.sourceText = existing.sourceText || nameProposal.sourceText;
      existing.warning = null;
    } else {
      add({
        ...nameProposal,
        path: deceasedPath,
        value: 'true',
        confidence: Math.max(nameProposal.confidence, 0.9),
        warning: null,
      });
    }
  }

  // Strip title / Mob leftovers from name.
  // Require honorific to end at a boundary so "Shrikrishna" is not stripped to "krishna".
  for (const nameProposal of output) {
    if (!/(?:Name|\.name)$/.test(nameProposal.path)) continue;
    const cleaned = nameProposal.value
      .replace(/^(?:(?:Lt\.?|Late\.?|L\.?\s*t\.?|Decd?\.?|Shri\.|Smt\.|Mr\.|Mrs\.|Ms\.|Dr\.|Sau\.|Chi\.|Ku\.|Er\.|Shri|Smt|Mr|Mrs|Ms|Chi|Ku|Er|कै\.?|श्री\.|सौ\.?|चि\.?|कु\.?|डॉ\.?)(?=\s|$)\s*)+/i, '')
      .replace(/\bMob\.?\b/gi, ' ')
      .replace(/\bMobile\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[.,\-–—]+$/g, '')
      .trim();
    if (cleaned && cleaned !== nameProposal.value) {
      nameProposal.value = cleaned;
    }
  }

  return {
    ...draft,
    proposals: output.filter((proposal) => Boolean(resolveBiodataField(proposal.path))),
  };
}
