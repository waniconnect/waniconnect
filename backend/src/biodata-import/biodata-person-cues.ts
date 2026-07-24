/**
 * Shared semantic cues for biodata person lines.
 * Layout-agnostic: classify parentheticals / fragments as city vs education vs occupation.
 */

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const DEGREE_TOKEN = /\b(?:M\.?\s*E\.?|M\.?\s*Tech\.?|B\.?\s*Tech\.?|B\.?\s*E\.?|B\.?\s*H\.?\s*M\.?\s*S\.?|M\.?\s*Pharm\.?|B\.?\s*Pharm\.?|B\.?\s*Sc\.?|M\.?\s*Sc\.?|M\.?\s*D\.?|M\.?\s*B\.?\s*B\.?\s*S\.?|MBA|MCA|Ph\.?\s*D\.?|DMLT|B\.?\s*Com\.?|M\.?\s*Com\.?|CA|ACCA|D\.?\s*T\.?\s*L\.?)\b/i;

const EDUCATION_HINT = /(?:E\s*&\s*TC|E\s*&\s*C|Electronics|Telecommunication|Civil|Mechanical|Computer|IT|Pharmacy|Homeo|Pathology|Engg|Engineering|त्वचारोग|AI-?ML|Al-?ML|1st\s*Year|2nd\s*Year|3rd\s*Year|final\s*year|B-?Tech|M-?Tech)/i;

const OCCUPATION_HINT = /(?:Engineer|Manager|Service|Provider|Enterprise|Enterprises|Pvt\.?\s*Ltd|Ltd\.?|Business|Compressor|Contractor|Advocate|Doctor|Teacher|Professor|Homemaker|गृहिणी|गृहणी|नौकरी|नोकरी|व्यवसाय|service\s*provider|maintenance|AMC|Plant|Infrastructure)/i;

const JOB_DESCRIPTION_JUNK = /(?:service\s*provider|air\s*compressor|maintenance\s*contract|annual\s*maintenance|desiccant|vacuum\s*pump|refrigerant|work\s*place|MGPS|gas\s*plant|industrial\s*compressor)/i;

export function asciiDigits(value: string): string {
  return String(value || '').replace(/[०-९]/g, (digit) => DEVANAGARI_DIGITS[digit] || digit);
}

export function extractPhonesFromText(value: string): string[] {
  const ascii = asciiDigits(value);
  const found: string[] = [];
  const push = (ten: string) => {
    if (/^[6-9]\d{9}$/.test(ten) && !found.includes(ten)) found.push(ten);
  };
  for (const match of ascii.matchAll(/(?<!\d)([6-9]\d{9})(?!\d)/g)) push(match[1]);
  for (const match of ascii.matchAll(/(?<!\d)([6-9]\d{10})(?!\d)/g)) push(match[1].slice(0, 10));
  return found;
}

export function isEducationCue(value: string): boolean {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  if (DEGREE_TOKEN.test(trimmed)) return true;
  if (EDUCATION_HINT.test(trimmed) && trimmed.length <= 80) return true;
  return false;
}

export function isOccupationCue(value: string): boolean {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  if (isEducationCue(trimmed)) return false;
  if (JOB_DESCRIPTION_JUNK.test(trimmed)) return true;
  if (OCCUPATION_HINT.test(trimmed)) return true;
  return false;
}

/** Recover a job title + employer from a person's continuation lines. */
export function extractOccupationFromPersonText(value: string): string | undefined {
  const text = String(value || '').replace(/\r/g, '').trim();
  if (!text) return undefined;
  const software = text.match(
    /\b((?:(?:Senior|Lead|Junior)\s+)?Software\s+Engineer)\b(?:\s+(?:at\s+)?([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3}))?(?=\s*(?:,|\n|$))/i,
  );
  if (!software) return undefined;
  return [software[1], software[2]].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/** True when text looks like a place name, not a job/education blob. */
export function isPlausibleCity(value: string): boolean {
  let trimmed = String(value || '').replace(/\s+/g, ' ').trim();
  if (!trimmed) return false;
  // Strip trailing PIN / postal fragments: "Amalner 425401", "अमळनेर ४२५ ४०१"
  trimmed = trimmed
    .replace(/\s*[०-९0-9]{3}\s*[०-९0-9]{3}\s*$/u, '')
    .replace(/\s*[०-९0-9]{5,6}\s*$/u, '')
    .trim();
  if (!trimmed || trimmed.length < 2 || trimmed.length > 40) return false;
  if (extractPhonesFromText(trimmed).length) return false;
  if (isEducationCue(trimmed) || isOccupationCue(trimmed)) return false;
  if (JOB_DESCRIPTION_JUNK.test(trimmed)) return false;
  if (/^(?:Mob|Late|Lt|Shri|Smt|Mr|Mrs|Dr|Chi|Ku|Dec)$/i.test(trimmed)) return false;
  if (/\b(?:provider|engineer|enterprise|contract|maintenance|ltd|pvt)\b/i.test(trimmed)) return false;
  // Must be mostly letters / Devanagari (allow spaces, dots, hyphens).
  if (!/^[\u0900-\u097FA-Za-z][\u0900-\u097FA-Za-z .'()-]{0,38}$/u.test(trimmed)) return false;
  // Reject long English phrases (job blurbs).
  if (/^[A-Za-z]/.test(trimmed) && trimmed.split(/\s+/).length >= 4) return false;
  return true;
}

export function sanitizeCityValue(value: string | undefined | null): string | undefined {
  let trimmed = String(value || '').replace(/\s+/g, ' ').trim();
  if (!trimmed) return undefined;
  trimmed = trimmed
    .replace(/\s*[०-९0-9]{3}\s*[०-९0-9]{3}\s*$/u, '')
    .replace(/\s*[०-९0-9]{5,6}\s*$/u, '')
    .trim();
  return isPlausibleCity(trimmed) ? trimmed : undefined;
}

/** Collapse duplicated parenthetical tails: "Foo (bar) (bar)" → "Foo (bar)". */
export function dedupeParentheticalText(value: string): string {
  let text = String(value || '').replace(/\s+/g, ' ').trim();
  if (!text) return text;
  // Exact duplicate trailing paren groups.
  text = text.replace(/(\([^)]+\))\s*\1+/g, '$1');
  // "Foo (bar) (bar)" already covered; also "Foo bar (bar)" when bar repeats.
  const paren = text.match(/\(([^)]+)\)\s*$/);
  if (paren) {
    const inner = paren[1].trim();
    const before = text.slice(0, paren.index).trim();
    if (before.endsWith(`(${inner})`)) {
      return before;
    }
  }
  return text;
}

export function extractEducationFromText(line: string): string | undefined {
  const parts: string[] = [];
  const degreeMatches = line.match(new RegExp(DEGREE_TOKEN.source, 'gi')) || [];
  parts.push(...degreeMatches.map((item) => item.replace(/\s+/g, ' ').trim()));
  const paren = line.match(/\(([^)]+)\)/g) || [];
  for (const group of paren) {
    const inner = group.slice(1, -1).trim();
    if (isEducationCue(inner)) parts.push(inner);
  }
  const unique = [...new Set(parts.map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean))];
  return unique.length ? unique.join(' ') : undefined;
}

export function extractCityFromPersonLine(line: string): string | undefined {
  const text = String(line || '');

  const cityPhoneParen = text.match(
    /\(\s*([^,()]+?)\s*,\s*(?:मो(?:\.|बाइल)?(?:\s*नं\.?)?|Mob\.?)?\s*[०-९0-9][०-९0-9\s\-]{7,}\s*\)?\s*$/i,
  );
  if (cityPhoneParen) {
    const city = sanitizeCityValue(cityPhoneParen[1]);
    if (city) return city;
  }

  const parenOnly = text.match(/\((\s*[^,()]+?)\s*\)\s*$/);
  if (parenOnly) {
    const inner = parenOnly[1].trim();
    if (!extractPhonesFromText(inner).length) {
      const city = sanitizeCityValue(inner);
      if (city) return city;
    }
  }

  const dashCity = text.match(
    /[-–—]\s*([A-Za-z\u0900-\u097F][A-Za-z\u0900-\u097F.' ]{0,28}?)\s*(?=(?:Mob\.?|मो|Mobile|phone|,|\(|[०-९0-9]|$))/i,
  );
  if (dashCity) {
    const city = sanitizeCityValue(dashCity[1]);
    if (city) return city;
  }

  return undefined;
}

/**
 * Keep given-name "श्री" (श्रीकृष्ण) when honorific Shri. was already separated.
 */
export function repairNameEnglish(nameEnglish: string, original: string): string {
  let name = String(nameEnglish || '').replace(/\s+/g, ' ').trim();
  const source = String(original || '');
  if (!name) return name;

  // श्रीकृष्ण / Shrikrishna lost as bare "krishna"
  if (/श्री\s*कृष्ण|श्रीकृष्ण/.test(source) && /^(?:k(?:ri)?shna)\b/i.test(name)) {
    name = name.replace(/^(?:k(?:ri)?shna)/i, 'Shrikrishna');
  }
  // Capitalize first letter if model returned lowercase start.
  if (/^[a-z]/.test(name)) {
    name = name.charAt(0).toUpperCase() + name.slice(1);
  }
  return name;
}

/** Company / job / product lines must never become father/mother/relative names. */
export function isLikelyPersonName(name: string, sourceText = ''): boolean {
  const cleaned = String(name || '').replace(/\s+/g, ' ').trim();
  const source = `${sourceText} ${cleaned}`;
  if (!cleaned || cleaned.length < 3) return false;
  if (/\b(?:pvt\.?\s*ltd|private\s*limited|ltd\.?|llc|inc\.?|gmbh)\b/i.test(source)) return false;
  if (/\b(?:enterprises?|industries|solutions|technologies|hospital|college|school)\b/i.test(cleaned)
    && !/(?:श्री|सौ|चि|कु|कै|डॉ)\./.test(sourceText)) {
    return false;
  }
  if (/(?:draeger|compressor|desiccant|vacuum|mechanical engineering|\blpa\b|service engineer|mgps)/i.test(source)) {
    return false;
  }
  if (/^(?:manager|project|retd|analyst|engineer|provider)\b/i.test(cleaned)) return false;
  // "aeger India…" after Dr. stripped from Draeger
  if (/^[a-z]?aeger\b/i.test(cleaned)) return false;
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length < 2 && !/(?:श्री|सौ|चि|कु|कै|डॉ)\./.test(sourceText)) return false;
  return true;
}

/**
 * Kinship heading text is more reliable than Gemini's relation enum when they disagree.
 * Layout-agnostic: works for Marathi and English biodatas.
 */
export function relationFromKinshipHeading(
  headingOriginal: string,
  headingEnglish: string,
  fallback: string,
): string {
  const heading = `${headingOriginal} ${headingEnglish}`.trim();
  if (!heading) return fallback;
  if (/वडिल|father'?s?\s*name|father\b/i.test(heading) && !/grand|uncle|brother|sister|व्यवसाय|occupation|business/i.test(heading)) {
    return 'FATHER';
  }
  if (/आईचे|mother'?s?\s*name|mother\b/i.test(heading) && !/grand|uncle|tongue/i.test(heading)) {
    return 'MOTHER';
  }
  if (/आजोबा|ajoba|paternal\s*grand/i.test(heading)) return 'AJOBBA';
  if (/आजोळ|aajol|maternal\s*grand|नाना/i.test(heading) && !/पालक/i.test(heading)) return 'AAJOL';
  if (/काका|kaka|paternal\s*uncle/i.test(heading)) return 'KAKA';
  if (/मामा|mama|maternal\s*uncle/i.test(heading)) return 'MAMA';
  if (/फुआ|फुवा|fuva|fuashri|phua|fua\s*shri/i.test(heading)) return 'FUVA';
  if (/मावसा|mavsa|mavasa/i.test(heading)) return 'MAVSA';
  // Brother-in-law is the sister's husband → spouse slot, never a BROTHER sibling.
  if (/brother[\s-]*in[\s-]*law|बहीणीचा\s*(?:नवरा|पती)|जावई/i.test(heading)) {
    return 'OTHER';
  }
  if (
    (/^(?:\s*)(?:भाऊ|बंधु|brother)/i.test(heading) || /(?:^|[\s:])(?:भाऊ|brother)\s*$/i.test(heading))
    && !/in[\s-]*law/i.test(heading)
  ) {
    return 'BROTHER';
  }
  if (/बहिण|बहीण|sister/i.test(heading) && !/in[\s-]*law/i.test(heading)) return 'SISTER';
  if (/पत्ता|address|संपर्क/i.test(heading)) return 'ADDRESS';
  if (/अपेक्षा|expectation/i.test(heading)) return 'OTHER';
  return fallback;
}

export type HardenablePerson = {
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

/**
 * Move a trailing "(City)" off the name into city — e.g.
 * "Yashwant Taniram Wani (Samnerkar)" → name without paren, city "Samnerkar".
 * Place demonyms ending in कर/kar count as cities.
 */
export function peelTrailingCityFromName(
  name: string,
  existingCity?: string,
): { name: string; city?: string } {
  const trimmed = String(name || '').replace(/\s+/g, ' ').trim();
  const match = trimmed.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (!match?.[1]?.trim()) {
    return { name: trimmed, city: sanitizeCityValue(existingCity) };
  }
  const innerCity = sanitizeCityValue(match[2]);
  if (!innerCity) {
    return { name: trimmed, city: sanitizeCityValue(existingCity) };
  }
  return {
    name: match[1].trim(),
    city: sanitizeCityValue(existingCity) || innerCity,
  };
}

/** Fill / correct person fields using original line cues (layout-agnostic). */
export function hardenFamilyPerson(person: HardenablePerson): HardenablePerson {
  const original = person.original || person.nameEnglish;
  const education = person.educationEnglish?.trim()
    || extractEducationFromText(original)
    || undefined;
  let city = sanitizeCityValue(person.cityEnglish);
  if (!city) city = extractCityFromPersonLine(original);
  if (!city) city = extractCityFromPersonLine(person.nameEnglish);

  // If model put education in city, move it.
  if (person.cityEnglish && isEducationCue(person.cityEnglish)) {
    return hardenFamilyPerson({
      ...person,
      cityEnglish: undefined,
      educationEnglish: education || person.cityEnglish,
    });
  }
  // If model put job blurb in city, drop city.
  if (person.cityEnglish && !sanitizeCityValue(person.cityEnglish)) {
    city = extractCityFromPersonLine(original) || extractCityFromPersonLine(person.nameEnglish);
  }

  const occupationFromContext = extractOccupationFromPersonText(original);
  let occupation = occupationFromContext
    || (person.occupationEnglish
    ? dedupeParentheticalText(person.occupationEnglish)
    : undefined);
  if (occupation && isEducationCue(occupation) && !education) {
    return hardenFamilyPerson({
      ...person,
      occupationEnglish: undefined,
      educationEnglish: occupation,
    });
  }

  const phones = extractPhonesFromText(person.mobile || '')
    .concat(extractPhonesFromText(original));
  const mobile = phones[0] || person.mobile;

  // Peel "(Samnerkar)" from the English name first so Latin spelling wins over
  // the Devanagari paren still sitting on the original line.
  const peeled = peelTrailingCityFromName(
    repairNameEnglish(person.nameEnglish, original),
  );
  city = sanitizeCityValue(person.cityEnglish)
    || peeled.city
    || city
    || extractCityFromPersonLine(original)
    || extractCityFromPersonLine(person.nameEnglish);

  return {
    ...person,
    nameEnglish: peeled.name,
    cityEnglish: city,
    mobile: mobile || undefined,
    occupationEnglish: occupation,
    educationEnglish: education,
  };
}
