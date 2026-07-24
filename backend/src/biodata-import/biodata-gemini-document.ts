import { ExtractedProposal } from './biodata-field-catalog';
import {
  dedupeParentheticalText,
  extractPhonesFromText,
  hardenFamilyPerson,
  isLikelyPersonName,
  isPlausibleCity,
  relationFromKinshipHeading,
  sanitizeCityValue,
} from './biodata-person-cues';

/**
 * Intermediate Gemini document — mirrors how a careful human reads a biodata:
 * Header → Personal → Family → Contact (by meaning, not pixels).
 * Profile field paths are assigned afterward by our mapper + sticky/normalize.
 */
export type GeminiBiodataLine = {
  original: string;
  english: string;
  section?: 'HEADER' | 'PERSONAL' | 'FAMILY' | 'CONTACT' | 'OTHER';
};

export type GeminiFamilyRelation =
  | 'FATHER'
  | 'MOTHER'
  | 'AJOBBA'
  | 'AAJOL'
  | 'KAKA'
  | 'MAMA'
  | 'FUVA'
  | 'MAVSA'
  | 'BROTHER'
  | 'SISTER'
  | 'COUSIN'
  | 'ADDRESS'
  | 'OTHER';

export type GeminiFamilyPerson = {
  original: string;
  title?: string;
  nameEnglish: string;
  cityEnglish?: string;
  mobile?: string;
  occupationEnglish?: string;
  educationEnglish?: string;
  isDeceased?: boolean;
  isMarried?: boolean;
};

export type GeminiFamilyBlock = {
  headingOriginal: string;
  headingEnglish: string;
  relation: GeminiFamilyRelation;
  people: GeminiFamilyPerson[];
};

/** Structured personal facts (candidate), keyed for stable mapping across layouts. */
export type GeminiPersonalFacts = {
  fullNameEnglish?: string;
  title?: string;
  birthDate?: string;
  birthTime?: string;
  birthPlaceEnglish?: string;
  birthNameEnglish?: string;
  gotraEnglish?: string;
  heightEnglish?: string;
  bloodGroup?: string;
  educationEnglish?: string;
  occupationEnglish?: string;
  employerEnglish?: string;
  annualIncomeEnglish?: string;
  otherIncomeEnglish?: string;
  otherInfoEnglish?: string;
  weeklyOffEnglish?: string;
  expectationsEnglish?: string;
};

export type GeminiContactFacts = {
  addressEnglish?: string;
  addressOriginal?: string;
  cityEnglish?: string;
  pincode?: string;
  mobiles?: string[];
};

export type GeminiBiodataDocument = {
  detectedLanguages: string[];
  lines: GeminiBiodataLine[];
  personal: GeminiPersonalFacts;
  family: GeminiFamilyBlock[];
  contact: GeminiContactFacts;
};

function asString(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function asBool(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  const text = asString(value).toLowerCase();
  if (['true', 'yes', 'y', '1', 'deceased', 'late'].includes(text)) return true;
  if (['false', 'no', 'n', '0', 'alive'].includes(text)) return false;
  return undefined;
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => asString(item)).filter(Boolean);
  }
  const text = asString(value);
  if (!text) return [];
  return text.split(/[,;/|]+/).map((item) => item.trim()).filter(Boolean);
}

function normalizeRelation(value: unknown): GeminiFamilyRelation {
  const text = asString(value).toUpperCase().replace(/\s+/g, '_');
  const allowed: GeminiFamilyRelation[] = [
    'FATHER', 'MOTHER', 'AJOBBA', 'AAJOL', 'KAKA', 'MAMA', 'FUVA', 'MAVSA',
    'BROTHER', 'SISTER', 'COUSIN', 'ADDRESS', 'OTHER',
  ];
  if (allowed.includes(text as GeminiFamilyRelation)) return text as GeminiFamilyRelation;
  if (/PATERNAL.?GRAND|AJOB/.test(text)) return 'AJOBBA';
  if (/MATERNAL.?GRAND|AAJOL|NANA/.test(text)) return 'AAJOL';
  if (/PATERNAL.?UNCLE|KAKA/.test(text)) return 'KAKA';
  if (/MATERNAL.?UNCLE|MAMA/.test(text)) return 'MAMA';
  if (/FUVA|FUA|PHUA/.test(text)) return 'FUVA';
  if (/MAVSA|MAVASA/.test(text)) return 'MAVSA';
  if (/BROTHER.?IN.?LAW|SISTER.?S?.?HUSBAND/.test(text)) return 'OTHER';
  if (/BROTHER|BHAU/.test(text) && !/IN.?LAW/.test(text)) return 'BROTHER';
  if (/SISTER|BAHIN/.test(text) && !/IN.?LAW/.test(text)) return 'SISTER';
  if (/COUSIN|ATE/.test(text)) return 'COUSIN';
  if (/ADDRESS|CONTACT/.test(text)) return 'ADDRESS';
  if (/FATHER/.test(text)) return 'FATHER';
  if (/MOTHER/.test(text)) return 'MOTHER';
  return 'OTHER';
}

function normalizeSection(value: unknown): GeminiBiodataLine['section'] {
  const text = asString(value).toUpperCase();
  if (text === 'HEADER' || text === 'PERSONAL' || text === 'FAMILY' || text === 'CONTACT' || text === 'OTHER') {
    return text;
  }
  return 'OTHER';
}

function parsePersonal(raw: unknown): GeminiPersonalFacts {
  if (!raw || typeof raw !== 'object') return {};
  const row = raw as Record<string, unknown>;
  return {
    fullNameEnglish: asString(row.fullNameEnglish ?? row.nameEnglish ?? row.name) || undefined,
    title: asString(row.title) || undefined,
    birthDate: asString(row.birthDate ?? row.dateOfBirth ?? row.dob) || undefined,
    birthTime: asString(row.birthTime) || undefined,
    birthPlaceEnglish: asString(row.birthPlaceEnglish ?? row.birthPlace) || undefined,
    birthNameEnglish: asString(row.birthNameEnglish ?? row.birthName) || undefined,
    gotraEnglish: asString(row.gotraEnglish ?? row.gotra) || undefined,
    heightEnglish: asString(row.heightEnglish ?? row.height) || undefined,
    bloodGroup: asString(row.bloodGroup) || undefined,
    educationEnglish: asString(row.educationEnglish ?? row.education) || undefined,
    occupationEnglish: asString(row.occupationEnglish ?? row.occupation) || undefined,
    employerEnglish: asString(row.employerEnglish ?? row.employer) || undefined,
    annualIncomeEnglish: asString(row.annualIncomeEnglish ?? row.annualIncome ?? row.income) || undefined,
    otherIncomeEnglish: asString(row.otherIncomeEnglish ?? row.otherIncome) || undefined,
    otherInfoEnglish: asString(row.otherInfoEnglish ?? row.otherInfo) || undefined,
    weeklyOffEnglish: asString(row.weeklyOffEnglish ?? row.weeklyOff) || undefined,
    expectationsEnglish: asString(row.expectationsEnglish ?? row.expectations) || undefined,
  };
}

function parseContact(raw: unknown): GeminiContactFacts {
  if (!raw || typeof raw !== 'object') return {};
  const row = raw as Record<string, unknown>;
  const mobiles = asStringList(row.mobiles ?? row.mobile ?? row.phones);
  const fromText = extractPhonesFromText(
    `${asString(row.addressOriginal)} ${asString(row.addressEnglish)} ${mobiles.join(' ')}`,
  );
  return {
    addressEnglish: asString(row.addressEnglish ?? row.address) || undefined,
    addressOriginal: asString(row.addressOriginal) || undefined,
    cityEnglish: sanitizeCityValue(asString(row.cityEnglish ?? row.city)) || undefined,
    pincode: asString(row.pincode ?? row.pin).replace(/\D/g, '').slice(0, 6) || undefined,
    mobiles: [...new Set([...mobiles.flatMap((m) => extractPhonesFromText(m)), ...fromText])],
  };
}

function parsePerson(raw: unknown): GeminiFamilyPerson | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  const nameEnglish = asString(p.nameEnglish ?? p.name);
  if (!nameEnglish) return null;
  const hardened = hardenFamilyPerson({
    original: asString(p.original ?? p.sourceText) || nameEnglish,
    title: asString(p.title) || undefined,
    nameEnglish,
    cityEnglish: asString(p.cityEnglish ?? p.city) || undefined,
    mobile: asString(p.mobile ?? p.phone) || undefined,
    occupationEnglish: asString(p.occupationEnglish ?? p.occupation) || undefined,
    educationEnglish: asString(p.educationEnglish ?? p.education) || undefined,
    isDeceased: asBool(p.isDeceased),
    isMarried: asBool(p.isMarried),
  });
  return hardened;
}

export function parseGeminiBiodataDocument(raw: unknown): GeminiBiodataDocument {
  const root = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const linesRaw = Array.isArray(root.lines) ? root.lines : [];
  const familyRaw = Array.isArray(root.family) ? root.family : [];

  const lines: GeminiBiodataLine[] = linesRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const original = asString(row.original ?? row.marathi ?? row.source);
      const english = asString(row.english ?? row.translation ?? row.latin);
      if (!original && !english) return null;
      return {
        original: original || english,
        english: english || original,
        section: normalizeSection(row.section),
      };
    })
    .filter(Boolean) as GeminiBiodataLine[];

  const family: GeminiFamilyBlock[] = familyRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const peopleRaw = Array.isArray(row.people) ? row.people : [];
      const people = peopleRaw.map((person) => parsePerson(person)).filter(Boolean) as GeminiFamilyPerson[];
      // Drop company/job rows Gemini mistakenly put under family.
      const peopleOnly = people.filter((person) => isLikelyPersonName(person.nameEnglish, person.original));
      const headingOriginal = asString(row.headingOriginal ?? row.heading);
      const headingEnglish = asString(row.headingEnglish ?? row.heading);
      const modelRelation = normalizeRelation(row.relation ?? row.kind ?? headingEnglish ?? headingOriginal);
      // Heading vocabulary beats a wrong Gemini relation enum (shifted kinship).
      const relation = normalizeRelation(
        relationFromKinshipHeading(headingOriginal, headingEnglish, modelRelation),
      );
      if (!peopleOnly.length && relation === 'OTHER') return null;
      if (!peopleOnly.length) return null;
      return {
        headingOriginal,
        headingEnglish,
        relation,
        people: peopleOnly,
      } satisfies GeminiFamilyBlock;
    })
    .filter(Boolean) as GeminiFamilyBlock[];

  const languages = Array.isArray(root.detectedLanguages)
    ? root.detectedLanguages.map((item) => asString(item)).filter(Boolean)
    : [];

  return {
    detectedLanguages: languages.slice(0, 5),
    lines,
    personal: parsePersonal(root.personal),
    family,
    contact: parseContact(root.contact),
  };
}

/** Rebuild OCR-like text so sticky kinship headers still work as backup. */
export function documentToOcrText(doc: GeminiBiodataDocument, fallbackOcr = ''): string {
  const chunks: string[] = [];

  for (const block of doc.family) {
    if (block.relation === 'ADDRESS') continue;
    const heading = block.headingOriginal || block.headingEnglish;
    if (heading) chunks.push(heading);
    for (const person of block.people) {
      const bits = [
        person.isDeceased && !/कै\.|Late\.|Lt\./i.test(person.original) ? 'कै.' : '',
        person.title && !person.original.includes(person.title) ? person.title : '',
        person.original || person.nameEnglish,
        person.cityEnglish && isPlausibleCity(person.cityEnglish)
          && !person.original.includes(person.cityEnglish)
          ? `(${person.cityEnglish})`
          : '',
        person.mobile ? `मो. ${person.mobile}` : '',
        person.occupationEnglish ? `(${dedupeParentheticalText(person.occupationEnglish)})` : '',
        person.educationEnglish ? `(${person.educationEnglish})` : '',
      ].filter(Boolean);
      chunks.push(bits.join(' ').replace(/\s+/g, ' ').trim());
    }
  }

  if (doc.personal.fullNameEnglish) {
    chunks.push(`नाव : ${doc.personal.title || ''} ${doc.personal.fullNameEnglish}`.trim());
  }

  for (const line of doc.lines) {
    const hasIndic = /[\u0900-\u097F]/.test(line.original);
    const text = hasIndic || !line.english ? line.original : (line.original || line.english);
    if (!text) continue;
    if (chunks.some((chunk) => chunk.includes(text) || text.includes(chunk))) continue;
    chunks.push(text);
  }

  if (doc.contact.addressOriginal || doc.contact.addressEnglish) {
    chunks.push(`पत्ता : ${doc.contact.addressOriginal || doc.contact.addressEnglish}`);
  }

  if (chunks.length) return chunks.join('\n');
  return fallbackOcr;
}

function proposal(
  path: string,
  value: string,
  sourceText: string,
  confidence = 0.9,
  warning: string | null = null,
): ExtractedProposal {
  return {
    path,
    value,
    confidence,
    sourceText: sourceText.slice(0, 500),
    warning,
  };
}

function addPersonFields(
  output: ExtractedProposal[],
  prefix: string,
  person: GeminiFamilyPerson,
  extras: Record<string, string> = {},
) {
  const field = (name: string) => (prefix.endsWith('.')
    ? `${prefix}${name.charAt(0).toLowerCase()}${name.slice(1)}`
    : `${prefix}${name}`);
  const source = person.original || person.nameEnglish;
  if (person.title) output.push(proposal(field('Title'), person.title, source));
  output.push(proposal(field('Name'), person.nameEnglish, source));
  if (person.occupationEnglish) {
    output.push(proposal(field('Occupation'), dedupeParentheticalText(person.occupationEnglish), source));
  }
  const city = sanitizeCityValue(person.cityEnglish);
  if (city) output.push(proposal(field('City'), city, source));
  if (person.mobile) output.push(proposal(field('Mobile'), person.mobile, source));
  if (person.isDeceased) output.push(proposal(field('IsDeceased'), 'true', source));
  for (const [key, value] of Object.entries(extras)) {
    output.push(proposal(field(key), value, source));
  }
}

function proposalsFromPersonal(personal: GeminiPersonalFacts): ExtractedProposal[] {
  const output: ExtractedProposal[] = [];
  const src = (value: string) => value.slice(0, 500);

  if (personal.birthNameEnglish) {
    output.push(proposal('birthName', personal.birthNameEnglish, src(personal.birthNameEnglish)));
  }
  if (personal.birthPlaceEnglish) {
    output.push(proposal('birthPlace', personal.birthPlaceEnglish, src(personal.birthPlaceEnglish)));
  }
  if (personal.birthTime) {
    output.push(proposal('birthTime', personal.birthTime, src(personal.birthTime)));
  }
  if (personal.gotraEnglish) {
    output.push(proposal('gotra', personal.gotraEnglish, src(personal.gotraEnglish)));
  }
  if (personal.heightEnglish) {
    output.push(proposal('height', personal.heightEnglish, src(personal.heightEnglish)));
  }
  if (personal.bloodGroup) {
    output.push(proposal('bloodGroup', personal.bloodGroup.replace(/\s+/g, ''), src(personal.bloodGroup)));
  }
  if (personal.educationEnglish) {
    output.push(proposal('educations[0].degreeTypeOther', personal.educationEnglish, src(personal.educationEnglish), 0.82, 'Confirm education details'));
    output.push(proposal('educations[0].fieldOfStudy', personal.educationEnglish, src(personal.educationEnglish), 0.75));
  }
  const job = [personal.employerEnglish, personal.occupationEnglish].filter(Boolean).join(' — ');
  if (job) {
    output.push(proposal('occupation', dedupeParentheticalText(job), src(job)));
    if (personal.employerEnglish) {
      output.push(proposal('employments[0].companyName', personal.employerEnglish, src(personal.employerEnglish), 0.85));
    }
    if (personal.occupationEnglish) {
      output.push(proposal('employments[0].designation', personal.occupationEnglish, src(personal.occupationEnglish), 0.85));
    }
    output.push(proposal('employments[0].isCurrent', 'true', src(job), 0.7));
  }
  if (personal.annualIncomeEnglish) {
    output.push(proposal('annualIncome', personal.annualIncomeEnglish, src(personal.annualIncomeEnglish)));
  }
  if (personal.otherIncomeEnglish) {
    output.push(proposal('incomeSources[0].sourceOther', personal.otherIncomeEnglish, src(personal.otherIncomeEnglish), 0.8, 'Mapped as other income; confirm'));
    output.push(proposal('incomeSources[0].source', 'Other', src(personal.otherIncomeEnglish), 0.75));
  }
  if (personal.weeklyOffEnglish) {
    output.push(proposal('leaveDaysCustom', personal.weeklyOffEnglish, src(personal.weeklyOffEnglish), 0.85));
  }
  if (personal.expectationsEnglish) {
    output.push(proposal('expectations', 'Other', src(personal.expectationsEnglish), 0.7));
    output.push(proposal('expectationsOther', personal.expectationsEnglish, src(personal.expectationsEnglish), 0.85, 'Mapped to Other; please confirm'));
  }
  return output;
}

function isBrotherInLawHeading(headingOriginal: string, headingEnglish: string): boolean {
  return /brother[\s-]*in[\s-]*law|बहीणीचा\s*(?:नवरा|पती)|जावई/i.test(
    `${headingOriginal} ${headingEnglish}`,
  );
}

/** Attach brother-in-law onto the latest married sister's spouse* fields. */
function attachBrotherInLawAsSpouse(
  output: ExtractedProposal[],
  person: GeminiFamilyPerson,
): boolean {
  let lastSister = -1;
  let lastMarriedSister = -1;
  for (let index = 0; ; index += 1) {
    const type = output.find((item) => item.path === `siblings[${index}].type`)?.value;
    if (!type) break;
    if (String(type).toUpperCase() !== 'SISTER') continue;
    lastSister = index;
    if (output.find((item) => item.path === `siblings[${index}].isMarried`)?.value === 'true') {
      lastMarriedSister = index;
    }
  }
  const target = lastMarriedSister >= 0 ? lastMarriedSister : lastSister;
  if (target < 0) return false;

  const prefix = `siblings[${target}].`;
  const source = person.original || person.nameEnglish;
  output.push(proposal(`${prefix}isMarried`, 'true', source));
  if (person.title) output.push(proposal(`${prefix}spouseTitle`, person.title, source));
  output.push(proposal(`${prefix}spouseName`, person.nameEnglish, source));
  if (person.occupationEnglish) {
    output.push(proposal(`${prefix}spouseOccupation`, dedupeParentheticalText(person.occupationEnglish), source));
  }
  if (person.educationEnglish) {
    output.push(proposal(`${prefix}spouseEducation`, person.educationEnglish, source));
  }
  const city = sanitizeCityValue(person.cityEnglish);
  if (city) output.push(proposal(`${prefix}spouseCity`, city, source));
  if (person.mobile) output.push(proposal(`${prefix}spouseMobile`, person.mobile, source));
  if (person.isDeceased) output.push(proposal(`${prefix}spouseIsDeceased`, 'true', source));
  return true;
}

function proposalsFromContact(contact: GeminiContactFacts): ExtractedProposal[] {
  const output: ExtractedProposal[] = [];
  const address = contact.addressEnglish || contact.addressOriginal;
  if (!address && !contact.mobiles?.length) return output;
  const source = (contact.addressOriginal || contact.addressEnglish || contact.mobiles?.join(', ') || '').slice(0, 500);
  if (address) {
    output.push(proposal('addresses[0].label', 'Invitation Address', source));
    output.push(proposal('addresses[0].line1', address, source));
  }
  if (contact.cityEnglish) output.push(proposal('addresses[0].city', contact.cityEnglish, source));
  if (contact.pincode) output.push(proposal('addresses[0].pincode', contact.pincode, source));
  return output;
}

/**
 * Map human-structured Gemini document → profile proposals.
 * Sticky OCR merge still runs afterward to fill gaps.
 */
export function proposalsFromGeminiDocument(doc: GeminiBiodataDocument): ExtractedProposal[] {
  const output: ExtractedProposal[] = [
    ...proposalsFromPersonal(doc.personal),
    ...proposalsFromContact(doc.contact),
  ];
  let relativeIndex = 0;
  let siblingIndex = 0;
  let paternalTaken = false;
  let maternalTaken = false;
  let addressTaken = Boolean(doc.contact.addressEnglish || doc.contact.addressOriginal);

  for (const block of doc.family) {
    if (block.relation === 'ADDRESS' && block.people[0] && !addressTaken) {
      const person = block.people[0];
      const source = `${block.headingOriginal} ${person.original}`.trim();
      output.push(proposal('addresses[0].label', 'Invitation Address', source));
      output.push(proposal('addresses[0].line1', person.nameEnglish || person.original, source));
      const city = sanitizeCityValue(person.cityEnglish);
      if (city) output.push(proposal('addresses[0].city', city, source));
      addressTaken = true;
      continue;
    }
    if (block.relation === 'ADDRESS') continue;
    // Expectations / noise sometimes land as OTHER with no real person name pattern.
    if (block.relation === 'OTHER' && /अपेक्षा|expectation/i.test(`${block.headingOriginal} ${block.headingEnglish}`)) {
      continue;
    }

    for (const [index, person] of block.people.entries()) {
      const hardened = hardenFamilyPerson(person);

      // Brother-in-law = sister's husband → existing spouse* fields, never a Brother sibling.
      if (isBrotherInLawHeading(block.headingOriginal, block.headingEnglish)) {
        attachBrotherInLawAsSpouse(output, hardened);
        continue;
      }

      if (block.relation === 'FATHER' && index === 0) {
        addPersonFields(output, 'father', hardened);
        continue;
      }
      if (block.relation === 'MOTHER' && index === 0) {
        addPersonFields(output, 'mother', hardened);
        continue;
      }
      if (block.relation === 'AJOBBA') {
        if (!paternalTaken) {
          addPersonFields(output, 'paternalGrand', hardened);
          paternalTaken = true;
        } else {
          const prefix = `relatives[${relativeIndex++}].`;
          output.push(proposal(`${prefix}category`, 'CUSTOM', hardened.original));
          output.push(proposal(`${prefix}customRelation`, 'Paternal grandfather', hardened.original));
          addPersonFields(output, prefix, hardened);
        }
        continue;
      }
      if (block.relation === 'AAJOL') {
        if (!maternalTaken) {
          addPersonFields(output, 'maternalGrand', hardened);
          maternalTaken = true;
        } else {
          const prefix = `relatives[${relativeIndex++}].`;
          output.push(proposal(`${prefix}category`, 'CUSTOM', hardened.original));
          output.push(proposal(`${prefix}customRelation`, 'Maternal grandfather', hardened.original));
          addPersonFields(output, prefix, hardened);
        }
        continue;
      }
      if (block.relation === 'KAKA' || block.relation === 'MAMA' || block.relation === 'FUVA' || block.relation === 'MAVSA') {
        const prefix = `relatives[${relativeIndex++}].`;
        output.push(proposal(`${prefix}category`, block.relation, hardened.original));
        addPersonFields(output, prefix, hardened);
        continue;
      }
      if (block.relation === 'COUSIN') {
        const prefix = `relatives[${relativeIndex++}].`;
        output.push(proposal(`${prefix}category`, 'CUSTOM', hardened.original));
        output.push(proposal(`${prefix}customRelation`, 'Cousin', hardened.original));
        addPersonFields(output, prefix, hardened);
        continue;
      }
      if (block.relation === 'BROTHER' || block.relation === 'SISTER') {
        const prefix = `siblings[${siblingIndex++}].`;
        output.push(proposal(`${prefix}type`, block.relation, hardened.original));
        addPersonFields(output, prefix, hardened);
        if (hardened.educationEnglish) {
          output.push(proposal(`${prefix}education`, hardened.educationEnglish, hardened.original));
        }
        if (hardened.isMarried === true) output.push(proposal(`${prefix}isMarried`, 'true', hardened.original));
        if (hardened.isMarried === false) output.push(proposal(`${prefix}isMarried`, 'false', hardened.original));
      }
    }
  }

  return output;
}
