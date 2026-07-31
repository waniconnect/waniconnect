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
  educationDegreeEnglish?: string;
  educationFieldEnglish?: string;
  educationCollegeEnglish?: string;
  occupationEnglish?: string;
  designationEnglish?: string;
  employerEnglish?: string;
  companyAddressEnglish?: string;
  workCityEnglish?: string;
  employmentStatusEnglish?: string;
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

type Bilingual = { mr?: string; en?: string };

function bilingual(value: unknown): Bilingual {
  if (!value || typeof value !== 'object') {
    const text = asString(value);
    return text ? { en: text, mr: text } : {};
  }
  const row = value as Record<string, unknown>;
  return {
    mr: asString(row.mr ?? row.original ?? row.marathi) || undefined,
    en: asString(row.en ?? row.english ?? row.latin) || undefined,
  };
}

function bilingualEn(value: unknown): string {
  const pair = bilingual(value);
  return pair.en || pair.mr || '';
}

function bilingualMr(value: unknown): string {
  const pair = bilingual(value);
  return pair.mr || pair.en || '';
}

function asPersonList(value: unknown): unknown[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

/** Chat-style bilingual tree (stage-1) vs legacy lines/family[] mapper shape. */
export function isBilingualVisionDocument(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const root = raw as Record<string, unknown>;
  if (Array.isArray(root.invocations) || Array.isArray(root.language) || root.documentType) {
    return true;
  }
  const personal = root.personal;
  if (personal && typeof personal === 'object') {
    const name = (personal as Record<string, unknown>).name;
    if (name && typeof name === 'object' && ('mr' in (name as object) || 'en' in (name as object))) {
      return true;
    }
  }
  const family = root.family;
  if (family && typeof family === 'object' && !Array.isArray(family)) {
    return true;
  }
  return false;
}

function visionPersonToFamilyPerson(raw: unknown): GeminiFamilyPerson | null {
  if (!raw || typeof raw !== 'object') return null;
  const row = raw as Record<string, unknown>;
  const name = row.name && typeof row.name === 'object'
    ? row.name as Record<string, unknown>
    : {};
  const namePair = bilingual(row.name);
  const title = asString(name.title ?? row.title) || undefined;
  const fullName = asString(name.fullName) || namePair.en || namePair.mr;
  if (!fullName) return null;

  const mobilePair = bilingual(row.mobile);
  const mobiles = Array.isArray(row.mobiles)
    ? row.mobiles.flatMap((item) => extractPhonesFromText(bilingualEn(item) || bilingualMr(item)))
    : [];
  const mobile = extractPhonesFromText(mobilePair.en || mobilePair.mr || '')[0]
    || mobiles[0]
    || undefined;

  const place = bilingualEn(row.place ?? row.city);
  const occupation = bilingualEn(row.occupation ?? row.role);
  const education = bilingualEn(row.education ?? row.note);
  const originalBits = [
    bilingualMr(row.name) || namePair.en,
    bilingualMr(row.occupation),
    bilingualMr(row.place),
    bilingualMr(row.mobile) || (mobile ? `मो. ${mobile}` : ''),
    bilingualMr(row.note),
    bilingualMr(row.role),
  ].filter(Boolean);

  return hardenFamilyPerson({
    original: originalBits.join(' ').replace(/\s+/g, ' ').trim() || fullName,
    title,
    nameEnglish: fullName.replace(/^(?:Ku\.|Chi\.|Shri\.|Smt\.|Dr\.|Late\.)\s+/i, '').trim() || fullName,
    cityEnglish: place || undefined,
    mobile,
    occupationEnglish: occupation || undefined,
    educationEnglish: education || undefined,
    isDeceased: asBool(row.deceased ?? row.isDeceased),
    isMarried: asBool(row.isMarried ?? row.married),
  });
}

function pushFamilyBlock(
  family: GeminiFamilyBlock[],
  relation: GeminiFamilyRelation,
  headingOriginal: string,
  headingEnglish: string,
  peopleRaw: unknown,
) {
  const people = asPersonList(peopleRaw)
    .map((person) => visionPersonToFamilyPerson(person))
    .filter(Boolean) as GeminiFamilyPerson[];
  const peopleOnly = people.filter((person) => isLikelyPersonName(person.nameEnglish, person.original));
  if (!peopleOnly.length) return;
  family.push({
    headingOriginal,
    headingEnglish,
    relation,
    people: peopleOnly,
  });
}

/** Convert chat-style bilingual Gemini JSON → mapper document (family blocks). */
export function bilingualVisionToMapperDocument(raw: unknown): GeminiBiodataDocument {
  const root = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const personalRaw = root.personal && typeof root.personal === 'object'
    ? root.personal as Record<string, unknown>
    : {};
  const careerRaw = root.career && typeof root.career === 'object'
    ? root.career as Record<string, unknown>
    : {};
  const familyRaw = root.family && typeof root.family === 'object' && !Array.isArray(root.family)
    ? root.family as Record<string, unknown>
    : {};
  const expectations = bilingual(root.expectations);

  const name = personalRaw.name && typeof personalRaw.name === 'object'
    ? personalRaw.name as Record<string, unknown>
    : {};
  const namePair = bilingual(personalRaw.name);
  const dob = personalRaw.dateOfBirth && typeof personalRaw.dateOfBirth === 'object'
    ? personalRaw.dateOfBirth as Record<string, unknown>
    : {};
  const tob = personalRaw.timeOfBirth && typeof personalRaw.timeOfBirth === 'object'
    ? personalRaw.timeOfBirth as Record<string, unknown>
    : {};
  const height = personalRaw.height && typeof personalRaw.height === 'object'
    ? personalRaw.height as Record<string, unknown>
    : {};
  const blood = personalRaw.bloodGroup && typeof personalRaw.bloodGroup === 'object'
    ? personalRaw.bloodGroup as Record<string, unknown>
    : {};
  const income = careerRaw.annualIncome && typeof careerRaw.annualIncome === 'object'
    ? careerRaw.annualIncome as Record<string, unknown>
    : {};
  const educationObj = careerRaw.education && typeof careerRaw.education === 'object'
    ? careerRaw.education as Record<string, unknown>
    : {};
  const jobObj = careerRaw.job && typeof careerRaw.job === 'object'
    ? careerRaw.job as Record<string, unknown>
    : {};

  const heightEnglish = bilingualEn(personalRaw.height)
    || (
      Number.isFinite(Number(height.feet))
        ? `${Number(height.feet)} ft${Number.isFinite(Number(height.inches)) ? ` ${Number(height.inches)} in` : ''}`
        : ''
    );

  const educationEnglish = bilingualEn(careerRaw.education) || undefined;
  const occupationEnglish = bilingualEn(careerRaw.job) || undefined;
  const designationEnglish = asString(jobObj.designation) || undefined;
  const employerEnglish = asString(jobObj.employer) || undefined;

  const personal: GeminiPersonalFacts = {
    fullNameEnglish: asString(name.fullName) || namePair.en || undefined,
    title: asString(name.title) || undefined,
    birthDate: asString(dob.iso)
      || (/^\d{4}-\d{2}-\d{2}$/.test(bilingualEn(personalRaw.dateOfBirth))
        ? bilingualEn(personalRaw.dateOfBirth)
        : undefined)
      || undefined,
    birthTime: asString(tob.time24h) || bilingualEn(personalRaw.timeOfBirth) || undefined,
    birthPlaceEnglish: bilingualEn(personalRaw.placeOfBirth) || undefined,
    birthNameEnglish: bilingualEn(personalRaw.birthName) || undefined,
    gotraEnglish: bilingualEn(personalRaw.gotra) || undefined,
    heightEnglish: heightEnglish || undefined,
    bloodGroup: asString(blood.code) || bilingualEn(personalRaw.bloodGroup) || undefined,
    educationEnglish,
    educationDegreeEnglish: asString(educationObj.degree) || undefined,
    educationFieldEnglish: asString(educationObj.field) || undefined,
    educationCollegeEnglish: asString(educationObj.college) || undefined,
    occupationEnglish,
    designationEnglish,
    employerEnglish,
    companyAddressEnglish: asString(jobObj.companyAddress) || undefined,
    workCityEnglish: sanitizeCityValue(asString(jobObj.workCity)) || undefined,
    employmentStatusEnglish: asString(jobObj.employmentStatus) || undefined,
    annualIncomeEnglish: bilingualEn(careerRaw.annualIncome)
      || (Number.isFinite(Number(income.amountLpa)) ? `${income.amountLpa} LPA` : undefined),
    otherIncomeEnglish: bilingualEn(careerRaw.otherIncome) || undefined,
    otherInfoEnglish: bilingualEn(personalRaw.otherInfo) || undefined,
    weeklyOffEnglish: bilingualEn(careerRaw.weeklyOff) || undefined,
    expectationsEnglish: expectations.en || expectations.mr || undefined,
  };

  // Prefer ISO from dd/mm/yyyy English when iso missing.
  if (!personal.birthDate) {
    const enDob = bilingualEn(personalRaw.dateOfBirth);
    const match = enDob.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
    if (match) {
      personal.birthDate = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
    }
  }
  if (personal.birthTime && !/^\d{2}:\d{2}$/.test(personal.birthTime)) {
    const ampm = personal.birthTime.match(/(\d{1,2})[:.](\d{2})\s*(AM|PM)/i);
    if (ampm) {
      let hour = Number(ampm[1]) % 12;
      if (/pm/i.test(ampm[3])) hour += 12;
      personal.birthTime = `${String(hour).padStart(2, '0')}:${ampm[2]}`;
    }
  }

  const family: GeminiFamilyBlock[] = [];
  pushFamilyBlock(family, 'FATHER', 'वडिलांचे नाव', 'Father', familyRaw.father);
  pushFamilyBlock(family, 'MOTHER', 'आईचे नाव', 'Mother', familyRaw.mother);
  pushFamilyBlock(family, 'BROTHER', 'भाऊ', 'Brother', familyRaw.brother);
  pushFamilyBlock(family, 'SISTER', 'बहिण', 'Sister', familyRaw.sister);
  pushFamilyBlock(family, 'AJOBBA', 'आजोबा', 'Paternal grandfather', familyRaw.paternalGrandfather);
  pushFamilyBlock(family, 'AAJOL', 'आजोळ', 'Maternal side (Aajol)', familyRaw.maternalSideAajol ?? familyRaw.maternalGrandfather);
  pushFamilyBlock(family, 'KAKA', 'काकाश्री', 'Paternal uncle (Kaka)', familyRaw.paternalUncleKaka ?? familyRaw.kaka);
  pushFamilyBlock(family, 'FUVA', 'फुवाश्री', 'Fuva', familyRaw.fuva);
  pushFamilyBlock(family, 'MAMA', 'मामाश्री', 'Mama', familyRaw.mama);
  pushFamilyBlock(family, 'MAVSA', 'मावसा', 'Mavsa', familyRaw.mavsa);
  pushFamilyBlock(family, 'COUSIN', 'चुलत / आते', 'Cousin', familyRaw.cousin);

  const residence = bilingual(familyRaw.residence ?? root.residence);
  const contact: GeminiContactFacts = {
    addressOriginal: residence.mr || undefined,
    addressEnglish: residence.en || residence.mr || undefined,
    cityEnglish: undefined,
    mobiles: [],
  };
  for (const block of family) {
    for (const person of block.people) {
      if (person.mobile) contact.mobiles!.push(person.mobile);
    }
  }
  contact.mobiles = [...new Set(contact.mobiles)];

  const languages = asStringList(root.language ?? root.detectedLanguages);
  const lines: GeminiBiodataLine[] = [];
  const invocations = Array.isArray(root.invocations) ? root.invocations : [];
  for (const item of invocations) {
    const text = asString(item);
    if (text) lines.push({ original: text, english: text, section: 'HEADER' });
  }
  const addLine = (section: GeminiBiodataLine['section'], value: unknown, label = '') => {
    const pair = bilingual(value);
    if (!pair.mr && !pair.en) return;
    lines.push({
      original: [label, pair.mr || pair.en].filter(Boolean).join(' ').trim(),
      english: [label, pair.en || pair.mr].filter(Boolean).join(' ').trim(),
      section,
    });
  };
  addLine('PERSONAL', personalRaw.name);
  addLine('PERSONAL', personalRaw.dateOfBirth);
  addLine('PERSONAL', personalRaw.timeOfBirth);
  addLine('PERSONAL', personalRaw.placeOfBirth);
  addLine('PERSONAL', careerRaw.education);
  addLine('PERSONAL', careerRaw.job);
  addLine('PERSONAL', careerRaw.annualIncome);
  addLine('PERSONAL', root.expectations);
  addLine('CONTACT', familyRaw.residence ?? root.residence);

  return {
    detectedLanguages: (languages.length ? languages : ['mr', 'en']).slice(0, 5),
    lines,
    personal,
    family,
    contact,
  };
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
    educationDegreeEnglish: asString(row.educationDegreeEnglish ?? row.educationDegree) || undefined,
    educationFieldEnglish: asString(row.educationFieldEnglish ?? row.educationField) || undefined,
    educationCollegeEnglish: asString(row.educationCollegeEnglish ?? row.educationCollege) || undefined,
    occupationEnglish: asString(row.occupationEnglish ?? row.occupation) || undefined,
    designationEnglish: asString(row.designationEnglish ?? row.designation) || undefined,
    employerEnglish: asString(row.employerEnglish ?? row.employer) || undefined,
    companyAddressEnglish: asString(row.companyAddressEnglish ?? row.companyAddress) || undefined,
    workCityEnglish: sanitizeCityValue(asString(row.workCityEnglish ?? row.workCity)) || undefined,
    employmentStatusEnglish: asString(row.employmentStatusEnglish ?? row.employmentStatus) || undefined,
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
  if (isBilingualVisionDocument(raw)) {
    return bilingualVisionToMapperDocument(raw);
  }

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

function splitEducationText(raw: string): {
  degree?: string;
  field?: string;
  college?: string;
} {
  const text = dedupeParentheticalText(raw).replace(/\s+/g, ' ').trim();
  if (!text) return {};

  const degreeMatch = text.match(
    /\b(B\.?\s*Pharm(?:acy)?|B\.?\s*E\.?|B\.?\s*Tech\.?|B\.?\s*Sc\.?|B\.?\s*Com\.?|B\.?\s*A\.?|BBA|BCA|M\.?\s*E\.?|M\.?\s*Tech\.?|M\.?\s*Sc\.?|M\.?\s*Com\.?|M\.?\s*A\.?|MBA|MCA|MBBS|BDS|MD|MS|LLB|LLM|CA|CS|CMA|B\.?\s*Ed\.?|M\.?\s*Ed\.?|PhD|Diploma)\b/i,
  );
  let degree = degreeMatch?.[1]?.replace(/\s+/g, '') || undefined;
  if (degree) {
    degree = degree
      .replace(/^b\.?e\.?$/i, 'B.E./B.Tech')
      .replace(/^b\.?tech\.?$/i, 'B.E./B.Tech')
      .replace(/^b\.?sc\.?$/i, 'B.Sc.')
      .replace(/^b\.?com\.?$/i, 'B.Com')
      .replace(/^b\.?a\.?$/i, 'B.A.')
      .replace(/^m\.?e\.?$/i, 'M.E./M.Tech')
      .replace(/^m\.?tech\.?$/i, 'M.E./M.Tech')
      .replace(/^m\.?sc\.?$/i, 'M.Sc.')
      .replace(/^m\.?com\.?$/i, 'M.Com')
      .replace(/^m\.?a\.?$/i, 'M.A.')
      .replace(/^mba$/i, 'MBA/PGDM')
      .replace(/^b\.?pharm(?:acy)?$/i, 'B.Pharma')
      .replace(/^b\.?ed\.?$/i, 'B.Ed')
      .replace(/^m\.?ed\.?$/i, 'M.Ed')
      .replace(/^llb$/i, 'LL.B.')
      .replace(/^llm$/i, 'LL.M.')
      .replace(/^phd$/i, 'PhD')
      .replace(/^md$/i, 'M.D.')
      .replace(/^ms$/i, 'MS');
  }

  let remainder = degreeMatch
    ? `${text.slice(0, degreeMatch.index)} ${text.slice((degreeMatch.index || 0) + degreeMatch[0].length)}`.trim()
    : text;
  remainder = remainder.replace(/^[-–,\/|:]+/, '').replace(/[-–,\/|:]+$/, '').trim();

  const collegeMatch = remainder.match(/\(([^)]+)\)\s*$/);
  let college = collegeMatch?.[1]?.trim();
  if (collegeMatch) {
    remainder = remainder.slice(0, collegeMatch.index).trim();
  }
  const field = remainder
    .replace(/^(?:in|of)\s+/i, '')
    .replace(/\bEngineering\b/i, 'Engineering')
    .trim() || undefined;
  if (college && /engineering|science|commerce|arts|medicine/i.test(college) && !field) {
    return { degree, field: college, college: undefined };
  }
  return { degree, field, college };
}

/**
 * Split a biodata job line into Edit Profile employment fields.
 * Prefer explicit designation/employer when Gemini provided them.
 */
export function splitJobText(raw: string): {
  designation?: string;
  company?: string;
  address?: string;
  city?: string;
} {
  const text = dedupeParentheticalText(raw).replace(/\s+/g, ' ').trim();
  if (!text) return {};

  const atMatch = text.match(/^(.+?)\s+(?:at|@|[-–—])\s+(.+)$/i);
  if (atMatch && atMatch[1].length >= 2 && atMatch[2].length >= 2) {
    return { designation: atMatch[1].trim(), company: atMatch[2].trim() };
  }

  const companyMarker = text.match(
    /^(.+?)\s+((?:[\w.&'’-]+\s+)*(?:Pvt\.?\s*Ltd\.?|Private\s+Limited|Ltd\.?|LLP|Inc\.?|Corp\.?|Corporation|Hospital|Systems|Enterprises|Services(?:\s+LLP)?|University|College|Bank|Group)\b.*)$/i,
  );
  if (companyMarker) {
    const designation = companyMarker[1].trim();
    let companyPart = companyMarker[2].trim();
    const cityMatch = companyPart.match(/,\s*([^,]+?)(?:\s*[-–—]\s*\d{6})?$/);
    let city: string | undefined;
    let address: string | undefined;
    if (cityMatch && isPlausibleCity(cityMatch[1])) {
      city = sanitizeCityValue(cityMatch[1]);
      companyPart = companyPart.slice(0, cityMatch.index).trim();
    }
    const pinMatch = companyPart.match(/\b(\d{6})\b/);
    if (pinMatch) {
      address = companyPart;
      companyPart = companyPart.replace(/,?\s*\d{6}\b.*/, '').trim();
    }
    return {
      designation: designation || undefined,
      company: companyPart || undefined,
      address,
      city,
    };
  }

  const commaParts = text.split(',').map((part) => part.trim()).filter(Boolean);
  if (commaParts.length === 2 && commaParts[0].length <= 40) {
    return { designation: commaParts[0], company: commaParts[1] };
  }
  if (commaParts.length >= 3) {
    return {
      designation: commaParts[0],
      company: commaParts[1],
      address: commaParts.slice(2).join(', '),
      city: sanitizeCityValue(commaParts[commaParts.length - 1]) || undefined,
    };
  }

  return { designation: text };
}

type ParsedEducationEntry = {
  degree?: string;
  degreeOther?: string;
  field?: string;
  college?: string;
  level?: string;
  pursuing: boolean;
  rank: number;
};

/** Maps a degree/qualification token to its Edit Profile level + a seniority rank (higher = later). */
function educationLevelInfo(token: string): { level: string; rank: number } {
  const k = token.replace(/[^a-z0-9]/gi, '').toLowerCase();
  if (k === 'phd' || ['dlitt', 'dsc', 'lld', 'dba', 'edd', 'pharmd', 'fpm'].includes(k)) {
    return { level: 'Doctorate', rank: 6 };
  }
  if (
    k.startsWith('mba')
    || k.startsWith('pgdm')
    || ['mca', 'me', 'mtech', 'memtech', 'msc', 'mcom', 'ma', 'med', 'llm', 'md', 'ms', 'msmedical', 'ca', 'cs', 'cma', 'cfa'].includes(k)
  ) {
    return { level: "Post graduate/Master's", rank: 5 };
  }
  if (
    k.startsWith('be')
    || k.startsWith('btech')
    || ['bebtech', 'bsc', 'bcom', 'ba', 'bba', 'bca', 'bpharmacy', 'bpharm', 'mbbs', 'bds', 'llb', 'bed'].includes(k)
  ) {
    return { level: "Graduate/Bachelor's", rank: 3 };
  }
  if (k.includes('diploma') || /^d[a-z]{1,4}$/.test(k) || k === 'iti') {
    return { level: 'Diploma/Certifications', rank: 2 };
  }
  if (k.includes('12') || k === 'hsc') return { level: 'Class XII', rank: 1 };
  if (k.includes('10') || k === 'ssc') return { level: 'Class X or below', rank: 0 };
  return { level: '', rank: -1 };
}

const KNOWN_DEGREE_OPTIONS = new Set([
  'B.E./B.Tech', 'B.E.', 'B.Tech', 'B.Com', 'B.A.', 'B.Sc.', 'B.Sc', 'BBA', 'BCA', 'B.Ed', 'B.Arch',
  'B.Pharma', 'B.Pharmacy', 'M.E./M.Tech', 'M.E.', 'M.Tech', 'M.Sc.', 'M.Sc', 'M.Com', 'M.A.',
  'MBA/PGDM', 'MBA', 'MCA', 'MBBS', 'BDS', 'M.D.', 'MD', 'MS', 'MS (Medical)',
  'LL.B.', 'LLB', 'LL.M.', 'LLM', 'CA', 'CS', 'CMA', 'PhD', 'Other',
]);

/**
 * Split a full education line into one record per qualification, ordered latest-first.
 * "B.COM, D.T.L, MBA, Finance (Mumbai), ACCA Appearing" =>
 *   MBA (Finance, Mumbai) · ACCA · B.Com · D.T.L
 */
export function splitEducationEntries(raw: string): ParsedEducationEntry[] {
  const text = dedupeParentheticalText(raw).replace(/\s+/g, ' ').trim();
  if (!text) return [];

  const tokens = text.split(/\s*[,;]\s*/).map((t) => t.trim()).filter(Boolean);
  const entries: ParsedEducationEntry[] = [];

  for (const rawToken of tokens) {
    let token = rawToken;
    const pursuing = /\b(appearing|pursuing|ongoing|currently|final\s*year)\b/i.test(token);
    token = token.replace(/\b(appearing|pursuing|ongoing|currently)\b/gi, '').trim();
    token = token.replace(/[-–,\/|:]+$/, '').trim();
    if (!token) continue;

    const parts = splitEducationText(token);
    if (parts.degree) {
      const info = educationLevelInfo(parts.degree);
      entries.push({
        degree: parts.degree,
        field: parts.field,
        college: parts.college,
        level: info.level || undefined,
        pursuing,
        rank: info.rank,
      });
      continue;
    }

    // No catalog degree matched. Decide qualification abbreviation vs specialisation/field.
    const bare = token.replace(/[^A-Za-z0-9]/g, '');
    const looksLikeQualification = /^[A-Z0-9.&\s]{2,10}$/.test(token) && !/[a-z]/.test(token) && bare.length <= 6;
    const info = educationLevelInfo(token);

    if (looksLikeQualification || info.rank >= 0) {
      entries.push({
        degreeOther: token,
        field: parts.field,
        college: parts.college,
        level: info.level || undefined,
        pursuing,
        rank: info.rank,
      });
    } else if (entries.length) {
      const last = entries[entries.length - 1];
      if (!last.field) last.field = token;
      if (parts.college && !last.college) last.college = parts.college;
      if (pursuing) last.pursuing = true;
    } else {
      entries.push({ field: token, college: parts.college, pursuing, rank: -1 });
    }
  }

  // Latest / highest qualification first; keep stable order for equal ranks.
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => (b.entry.rank - a.entry.rank) || (a.index - b.index))
    .map(({ entry }) => entry);
}

function inferEmploymentStatus(text: string): string {
  const lower = text.toLowerCase();
  if (/\bstudent\b|pursuing|studying|1st year|2nd year|final year/.test(lower)) return 'Student';
  if (/\bbusiness\b|proprietor|entrepreneur|व्यवसाय/.test(lower)) return 'Business Owner';
  if (/\bself[-\s]?employed\b|freelancer|consultant\b/.test(lower)) return 'Self-Employed';
  if (/\bnot working\b|homemaker|unemployed/.test(lower)) return 'Not Working';
  return 'Employed';
}

function toAmPmBirthTime(value: string): string {
  const trimmed = String(value || '').trim();
  if (/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/i.test(trimmed)) {
    return trimmed.replace(/\s*(am|pm)$/i, (_, mer) => ` ${mer.toUpperCase()}`);
  }
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match24) return trimmed;
  let hour = Number(match24[1]);
  if (!Number.isFinite(hour) || hour < 0 || hour > 23) return trimmed;
  const minute = match24[2];
  const mer = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${String(hour).padStart(2, '0')}:${minute} ${mer}`;
}

function proposalsFromPersonal(personal: GeminiPersonalFacts): ExtractedProposal[] {
  const output: ExtractedProposal[] = [];
  const src = (value: string) => value.slice(0, 500);

  if (personal.birthNameEnglish) {
    output.push(proposal('birthName', personal.birthNameEnglish, src(personal.birthNameEnglish), 0.9));
  }
  if (personal.birthPlaceEnglish) {
    output.push(proposal(
      'birthPlace',
      personal.birthPlaceEnglish,
      src(personal.birthPlaceEnglish),
      0.82,
      'Confirm birth city from suggestions for kundali coordinates',
    ));
  }
  if (personal.birthTime) {
    const ampm = toAmPmBirthTime(personal.birthTime);
    if (ampm) output.push(proposal('birthTime', ampm, src(personal.birthTime), 0.88));
  }

  if (personal.heightEnglish) {
    output.push(proposal('height', personal.heightEnglish, src(personal.heightEnglish)));
  }
  if (personal.bloodGroup) {
    output.push(proposal('bloodGroup', personal.bloodGroup.replace(/\s+/g, ''), src(personal.bloodGroup)));
  }

  const educationRaw = personal.educationEnglish || '';
  const structuredEducation = [
    personal.educationDegreeEnglish,
    personal.educationFieldEnglish,
    personal.educationCollegeEnglish,
  ]
    .filter(Boolean)
    .join(', ');
  let eduEntries = splitEducationEntries(educationRaw || structuredEducation);

  // Fall back to explicit Gemini fields when no comma-split entry could be built.
  if (!eduEntries.length && (personal.educationDegreeEnglish || personal.educationFieldEnglish || personal.educationCollegeEnglish)) {
    const info = educationLevelInfo(personal.educationDegreeEnglish || '');
    eduEntries = [{
      degree: personal.educationDegreeEnglish,
      field: personal.educationFieldEnglish,
      college: personal.educationCollegeEnglish,
      level: info.level || undefined,
      pursuing: false,
      rank: info.rank,
    }];
  }

  eduEntries.forEach((entry, index) => {
    const prefix = `educations[${index}]`;
    if (entry.degree && KNOWN_DEGREE_OPTIONS.has(entry.degree)) {
      output.push(proposal(`${prefix}.degreeType`, entry.degree, src(entry.degree), 0.9));
    } else if (entry.degree || entry.degreeOther) {
      const label = (entry.degree || entry.degreeOther)!;
      output.push(proposal(`${prefix}.degreeType`, 'Other', src(label), 0.85));
      output.push(proposal(`${prefix}.degreeTypeOther`, label, src(label), 0.85, 'Mapped to Other; please confirm'));
    } else if (index === 0 && educationRaw && !entry.field) {
      output.push(proposal(`${prefix}.degreeType`, educationRaw, src(educationRaw), 0.82, 'Confirm education details'));
    }

    const degreeLabel = String(entry.degree || entry.degreeOther || '').toLowerCase();
    if (entry.field && entry.field.toLowerCase() !== degreeLabel) {
      output.push(proposal(`${prefix}.fieldOfStudy`, entry.field, src(entry.field), 0.88));
    }
    if (entry.college) {
      output.push(proposal(`${prefix}.collegeName`, entry.college, src(entry.college), 0.85));
    }
    if (entry.level) {
      output.push(proposal(`${prefix}.level`, entry.level, src(entry.level), 0.85));
    }
  });

  const split = (!personal.designationEnglish || !personal.employerEnglish)
    ? splitJobText(personal.occupationEnglish || '')
    : {};
  const designation = personal.designationEnglish || split.designation;
  const company = personal.employerEnglish || split.company;
  const companyAddress = personal.companyAddressEnglish || split.address;
  const workCity = personal.workCityEnglish || split.city;
  const jobEvidence = [designation, company, personal.occupationEnglish, personal.employmentStatusEnglish]
    .filter(Boolean)
    .join(' ');

  if (jobEvidence) {
    const status = personal.employmentStatusEnglish
      || inferEmploymentStatus(jobEvidence);
    output.push(proposal('employmentStatus', status, src(jobEvidence), 0.9));

    if (status === 'Employed') {
      if (designation) {
        output.push(proposal(
          'employments[0].designation',
          dedupeParentheticalText(designation),
          src(designation),
          0.9,
        ));
      }
      if (company) {
        output.push(proposal(
          'employments[0].companyName',
          dedupeParentheticalText(company),
          src(company),
          0.9,
        ));
      }
      if (companyAddress) {
        output.push(proposal(
          'employments[0].companyAddress',
          dedupeParentheticalText(companyAddress),
          src(companyAddress),
          0.8,
        ));
      }
      if (workCity) {
        output.push(proposal('employments[0].workCity', workCity, src(workCity), 0.85));
      }
      output.push(proposal('employments[0].isCurrent', 'true', src(jobEvidence), 0.75));
      if (personal.annualIncomeEnglish) {
        output.push(proposal(
          'employments[0].annualIncome',
          personal.annualIncomeEnglish,
          src(personal.annualIncomeEnglish),
          0.9,
        ));
      }
    } else if (status === 'Self-Employed') {
      if (designation || personal.occupationEnglish) {
        output.push(proposal(
          'occupation',
          dedupeParentheticalText(designation || personal.occupationEnglish || ''),
          src(jobEvidence),
          0.9,
        ));
      }
      if (personal.annualIncomeEnglish) {
        output.push(proposal('annualIncome', personal.annualIncomeEnglish, src(personal.annualIncomeEnglish)));
      }
    } else if (status === 'Business Owner') {
      if (company || designation) {
        output.push(proposal(
          'businesses[0].businessName',
          dedupeParentheticalText(company || designation || ''),
          src(jobEvidence),
          0.85,
        ));
      }
      if (companyAddress) {
        output.push(proposal('businesses[0].businessAddress', companyAddress, src(companyAddress), 0.8));
      }
      output.push(proposal('businesses[0].isCurrent', 'true', src(jobEvidence), 0.7));
      if (personal.annualIncomeEnglish) {
        output.push(proposal(
          'businesses[0].annualTurnover',
          personal.annualIncomeEnglish,
          src(personal.annualIncomeEnglish),
          0.8,
        ));
      }
    } else if (personal.annualIncomeEnglish) {
      output.push(proposal('annualIncome', personal.annualIncomeEnglish, src(personal.annualIncomeEnglish)));
    }
  } else if (personal.annualIncomeEnglish) {
    output.push(proposal('annualIncome', personal.annualIncomeEnglish, src(personal.annualIncomeEnglish)));
  }

  if (personal.otherIncomeEnglish) {
    output.push(proposal('incomeSources[0].sourceOther', personal.otherIncomeEnglish, src(personal.otherIncomeEnglish), 0.8, 'Mapped as other income; confirm'));
    output.push(proposal('incomeSources[0].source', 'Other', src(personal.otherIncomeEnglish), 0.75));
  }
  if (personal.weeklyOffEnglish) {
    output.push(proposal('leaveDays', 'Custom', src(personal.weeklyOffEnglish), 0.9));
    output.push(proposal('leaveDaysCustom', personal.weeklyOffEnglish, src(personal.weeklyOffEnglish), 0.9));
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
  if (contact.cityEnglish) {
    output.push(proposal('addresses[0].city', contact.cityEnglish, source));
    output.push(proposal(
      'currentCity',
      contact.cityEnglish,
      source,
      0.8,
      'Confirm current residence from suggestions',
    ));
  }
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
