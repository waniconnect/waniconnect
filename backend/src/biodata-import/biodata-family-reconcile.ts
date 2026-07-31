import { ExtractedProposal } from './biodata-field-catalog';
import { isEducationCue, isLikelyPersonName, isOccupationCue, isPlausibleCity, sanitizeCityValue } from './biodata-person-cues';
import { transliterateIndicToEnglish } from './biodata-transliterate';
import { buildTranslationLexicon, TranslationLexicon, toEnglishText } from './biodata-translation';

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

type StickyKind =
  | 'FATHER'
  | 'MOTHER'
  | 'AJOBBA'
  | 'AAJOL'
  | 'PALAK_AAJOL'
  | 'KAKA'
  | 'MAMA'
  | 'FUVA'
  | 'MAVSA'
  | 'BROTHER'
  | 'SISTER'
  | 'BROTHER_IN_LAW'
  | 'BHAVACHE_SASARE'
  | 'INVITATION_ADDRESS'
  | 'BUSINESS';

type FamilyPerson = {
  name: string;
  title?: string;
  city?: string;
  mobile?: string;
  occupation?: string;
  education?: string;
  isDeceased?: boolean;
  isMarried?: boolean;
  sourceText: string;
};

type StickySection = {
  kind: StickyKind;
  heading: string;
  people: FamilyPerson[];
  rawLines: string[];
};

const HEADER_RULES: Array<{ kind: StickyKind; pattern: RegExp }> = [
  { kind: 'BHAVACHE_SASARE', pattern: /भावाचे\s*सासरे|brother'?s?\s*father[\s-]?in[\s-]?law/i },
  { kind: 'PALAK_AAJOL', pattern: /पालक\s*आजोळ|palak\s*aajol|guardian\s*aajol/i },
  // Maternal grandfather before generic "grandfather" tokens.
  { kind: 'AAJOL', pattern: /(?:^|\s)आजोळ(?:\s|:|-|$)|(?:^|\s)aajol(?:\s|:|-|$)|आईचे\s*वडील|(?:^|\s)नाना(?:\s|:|-|$)|maternal\s*grand\s*father|mother'?s\s*father/i },
  { kind: 'AJOBBA', pattern: /आजोबा|ajoba|paternal\s*grand\s*father|father'?s\s*father/i },
  { kind: 'KAKA', pattern: /काकांचे\s*नाव|काकाश्री|(?:^|\s)काका(?:\s|:|-|$)|kaka(?:\s*shri)?|paternal\s*uncle|father'?s\s*brother/i },
  { kind: 'MAMA', pattern: /मामांचे\s*नाव|मामाश्री|(?:^|\s)मामा(?:\s|:|-|$)|mama(?:\s*shri)?|maternal\s*uncle|mother'?s\s*brother/i },
  { kind: 'FUVA', pattern: /फुवांचे\s*नाव|फुआंचे\s*नाव|फुवाश्री|फुआश्री|(?:^|\s)(?:फुवा|फुआ)(?:\s|:|-|$)|fua\s*shri|fuashri|phua(?:\s*shri)?|fuva|phuva|phufa|paternal\s*aunt'?s?\s*husband|father'?s\s*sister'?s?\s*husband/i },
  { kind: 'MAVSA', pattern: /मावसांचे\s*नाव|मावसाश्री|(?:^|\s)मावसा(?:\s|:|-|$)|mavsa(?:\s*shri)?|mavasa|mawsa|maternal\s*aunt'?s?\s*husband|mother'?s\s*sister'?s?\s*husband/i },
  { kind: 'FATHER', pattern: /वडिलांचे\s*नां?व|वडीलांचे\s*नां?व|father'?s?\s*name/i },
  { kind: 'MOTHER', pattern: /आईचे\s*नां?व|mother'?s?\s*name/i },
  // Must come before BROTHER — "Brother-in-law" otherwise matches the brother dash pattern.
  { kind: 'BROTHER_IN_LAW', pattern: /brother[\s-]*in[\s-]*law|बहीणीचा\s*(?:नवरा|पती)|जावई/i },
  // Bare "भाऊ" is a real two-column label; bare "बंधु" alone is often OCR noise — require a delimiter.
  { kind: 'BROTHER', pattern: /^(?:भाऊ)\s*(?::|-|:-)?\s*$|^(?:भाऊ|बंधु|बंधू)\s*(?::|-|:-)\s*$|^(?:भाऊ|बंधु|बंधू)\s+(?=(?:श्री|सौ|चि|कै|डॉ|कु)\.?)|(?:^|\s)(?:भाऊ|बंधु|बंधू)\s*(?::|-|:-)\s+|^(?:brother|brothers)\s*(?::|-|:-)?\s*$|(?:^|\s)(?:brother|brothers)\s*(?::|-|:-)\s+/i },
  { kind: 'SISTER', pattern: /^(?:बहिण|बहीण|भगिनी)\s*(?::|-|:-)?\s*$|^(?:बहिण|बहीण|भगिनी)\s+(?=(?:श्री|सौ|चि|कै|डॉ|कु)\.?)|(?:^|\s)(?:बहिण|बहीण|भगिनी)\s*(?::|-|:-)\s+|^(?:sister|sisters)(?![\s-]*in[\s-]*law)\s*(?::|-|:-)?\s*$|(?:^|\s)(?:sister|sisters)(?![\s-]*in[\s-]*law)\s*(?::|-|:-)\s+/i },
  { kind: 'INVITATION_ADDRESS', pattern: /निमंत्रण\s*प(?:त्ता|तं)|आमंत्रण\s*प(?:त्ता|तं)|invitation\s*address|contact\s*address/i },
  // Prefer Marathi व्यवसाय headers; English "business" only when it starts the line.
  { kind: 'BUSINESS', pattern: /^(?:व्यवसाय|वडिलांचा\s*व्यवसाय)\s*(?::|-|:-|$)|^business\s*(?::|-|:-|$)|^(?:occupation)\s*(?::|-|:-|$)/i },
];

/** English/Marathi deceased markers used on biodatas (Lt. = Late). */
const DECEASED_PREFIX = /^(?:कै\.?|Late\.?|Lt\.|L\.t\.|Decd\.?|Dec\.|Expired\.?|Exp\.)(?=\s|$)/i;
const DECEASED_INLINE = /(?:^|[\s:.\-–—])(?:कै\.?|Late\.?|Lt\.|L\.t\.|Decd\.?|Dec\.)(?=\s|$)/i;
const HONORIFIC_TOKEN = /(?:कै\.?|श्री\.?|सौ\.?|चि\.?|कु\.?|डॉ\.|Late\.?|Lt\.|L\.t\.|Shri\.?|Smt\.?|Mr\.?|Mrs\.?|Ms\.?|Sau\.?|Chi\.?|Ku\.?|इंजी\.?|Eng(?:r|ineer)?\.?|Er\.?|Decd\.?|Dr\.)/i;
const TITLE_PREFIX = new RegExp(`^(?:(?:\\d+\\)\\s*)?(?:भाऊ\\s*)?${HONORIFIC_TOKEN.source})\\s*`, 'i');
const MOBILE_LABEL = /(?:मो(?:\.|बाइल)?(?:\s*नं\.?)?|Mob\.?|Mobile|phone)/i;
const PHONE_LINE = new RegExp(
  `(?:${MOBILE_LABEL.source})?\\s*[:.\\-]?\\s*[\\(]?\\s*[०-९0-9][०-९0-9\\s\\-]{7,}[\\)]?`,
  'i',
);
const MARRIED_MARK = /विवाहित|विवाहीत|married/i;
const UNMARRIED_MARK = /अविवाहित|अविवाहीत|unmarried/i;
const YAJMAN_MARK = /यजमान|yajaman|yajman/i;
const SASARE_MARK = /सासरे|sasare|father[\s-]?in[\s-]?law/i;
const OCCUPATION_HINT = /से\.?\s*नि\.?|retd\.?|retired|शिक्षक|teacher|professor|prof\.?|manager|hospital|हॉस्पिटल|pharm|engineer|engg|pathology|practitioner|analyst|procurement|billing|planning|thermax|glenmark|mse[b]|homeo|dmlt|गृहिणी|गृहणी|homemaker|housewife|house\s*wife|निवृत्त|उपप्राचार्य|प्राचार्य|कॉलेज|college|स्टोअर्स|stores|जनरल/i;
const BIODATA_FIELD_LINE = new RegExp([
  'रक्त\\s*गट', 'उंची', 'शिक्षण', 'नोकरी', 'पदनाम', 'वार्षिक\\s*वेतन', 'मोबाईल\\s*नं', 'मो\\.?\\s*नं',
  'जन्म\\s*दिनांक', 'जन्म\\s*तारीख', 'जन्म\\s*नाव', 'जन्मवेळ', 'जन्म\\s*वेळ', 'जन्म\\s*वार', 'जन्म\\s*स्थळ', 'जन्म\\s*रास',
  'गोत्र', 'सुट्टी', 'भावी\\s*वधु', 'अपेक्षा',
  'वैयक्तिक\\s*माहिती', 'कौटुंबिक\\s*माहिती', 'संपर्क\\s*पत्ता', 'संपर्क', 'निवास\\s*पत्ता', '(?:^|\\s)पत्ता(?:\\s|:|-|$)',
  'blood\\s*group', 'height', 'education', 'designation', 'annual\\s*salary',
  'weekly\\s*off', 'expectation', 'symbiosis', 'amcor', 'vikroli', 'i\\.?i\\.?m\\.?\\s*rohatak',
].join('|'), 'i');

function isBiodataFieldLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (TITLE_PREFIX.test(trimmed) || /^(?:\d+\)\s*)?(?:कै|श्री|सौ|चि|कु|डॉ|इंजी)/.test(trimmed)) {
    // Person lines may include degrees (M.E., B.Tech); do not reject them as field labels.
    return false;
  }
  // Family name headings are kinship headers, not personal biodata noise.
  if (/वडिल(?:ांचे|ाचे)|वडील(?:ांचे|ाचे)|आईचे\s*ना|father'?s?\s*name|mother'?s?\s*name/i.test(trimmed)) {
    return false;
  }
  if (BIODATA_FIELD_LINE.test(trimmed)) return true;
  if (/^(?:\d+\s*)?(?:विवाहित|विवाहीत)\s*$/i.test(trimmed)) return true;
  if (/^(?:Retd\.?|Manager|Project|R&D|Ex\.?\s*Prof|Analyst|AMCOR|SCM|B\.?\s*Tech|M\.?\s*Tech|M\.?\s*E\.?|B\.?\s*H\.?\s*M\.?\s*S\.?|Thermax)\b/i.test(trimmed)) {
    return true;
  }
  if (/अनुरूप|अनुरुप|उच्च\s*शिक्षीत/.test(trimmed)) return true;
  if (/^सासरे\s*[:.\-–—]*$/i.test(trimmed)) return true;
  if (/^[\u0900-\u097FA-Za-z .]{2,20}\s*:-\s*\S/.test(trimmed)) {
    if (/नांव|नाव|गट|उंची|शिक्षण|नोकरी|पद|वेतन|मोब|जन्म|गोत्र|सुट्टी|अपेक्षा|पत्ता|संपर्क/.test(trimmed)) {
      return true;
    }
  }
  return false;
}

function isOccupationText(value: string): boolean {
  return isOccupationCue(value) || OCCUPATION_HINT.test(value);
}

function extractOccupation(line: string): string | undefined {
  const paren = line.match(/\(([^)]+)\)/g) || [];
  for (const group of paren) {
    const inner = group.slice(1, -1).trim();
    if (extractPhone(inner) || isEducationText(inner)) continue;
    if (/गृहिणी|गृहणी/i.test(inner)) return 'Homemaker';
    if (/homemaker|housewife|house\s*wife/i.test(inner)) return 'Homemaker';
    if (isOccupationText(inner) && inner.length <= 80) return inner;
  }
  if (/गृहिणी|गृहणी/i.test(line)) return 'Homemaker';
  return undefined;
}

/** Map Marathi/English honorifics (सौ., श्री., Lt., …) to profile Title options. */
export function inferHonorificTitle(text: string): string | undefined {
  const trimmed = String(text || '').trim();
  if (!trimmed) return undefined;
  if (DECEASED_INLINE.test(trimmed) || DECEASED_PREFIX.test(trimmed)) {
    return 'Late.';
  }
  if (/(?:डॉ\.?\s*सौ\.?|Dr\.?\s*(?:Mrs|Smt)\.?)/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])(?:सौ\.?|Smt\.?|Mrs\.?|Sau\.?)\b/i.test(trimmed) || /सौ\./.test(trimmed)) return 'Smt. ';
  if (/(?:^|[\s:.\-–—])(?:कु\.?|Ku\.?|Ms\.?)\b/i.test(trimmed)) return 'Ku.';
  if (/(?:^|[\s:.\-–—])(?:चि\.?|Chi\.?)\b/i.test(trimmed)) return 'Chi.';
  if (/(?:^|[\s:.\-–—])(?:इंजी\.?\s*)?(?:श्री\.?|Shri\.?|Mr\.?)\b/i.test(trimmed) || /श्री\./.test(trimmed)) return 'Shri. ';
  // Require Dr. / Dr<space> / Dr.Name — never match the "Dr" inside "Draeger".
  if (/(?:^|[\s:.\-–—])(?:डॉ\.?)(?=\s|$)/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])Dr\.(?=\s|[A-Z]|$)/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])Dr(?=\s)/i.test(trimmed)) return 'Dr.';
  if (/(?:^|[\s:.\-–—])(?:इंजी\.?|Er\.?|Eng(?:r|ineer)?\.?)\b/i.test(trimmed)) return 'Er.';
  return undefined;
}

function asciiDigits(value: string): string {
  return value.replace(/[०-९]/g, (digit) => DEVANAGARI_DIGITS[digit] || digit);
}

function extractAllPhones(value: string): string[] {
  const ascii = asciiDigits(value);
  const found: string[] = [];
  const push = (ten: string) => {
    if (/^[6-9]\d{9}$/.test(ten) && !found.includes(`+91${ten}`)) found.push(`+91${ten}`);
  };
  for (const match of ascii.matchAll(/(?<!\d)([6-9]\d{9})(?!\d)/g)) push(match[1]);
  // OCR often adds a trailing digit (11-digit runs); prefer the leading 10.
  for (const match of ascii.matchAll(/(?<!\d)([6-9]\d{10})(?!\d)/g)) push(match[1].slice(0, 10));
  return found;
}

function extractPhone(value: string): string | undefined {
  return extractAllPhones(value)[0];
}

const DEGREE_TOKEN = /\b(?:M\.?\s*E\.?|M\.?\s*Tech\.?|B\.?\s*Tech\.?|B\.?\s*E\.?|B\.?\s*H\.?\s*M\.?\s*S\.?|M\.?\s*Pharm\.?|B\.?\s*Pharm\.?|B\.?\s*Sc\.?|M\.?\s*Sc\.?|M\.?\s*D\.?|M\.?\s*B\.?\s*B\.?\s*S\.?|MBA|MCA|Ph\.?\s*D\.?|DMLT)\b/i;
const EDUCATION_HINT = /(?:E\s*&\s*TC|E\s*&\s*C|Electronics|Telecommunication|Civil|Mechanical|Computer|IT|Pharmacy|Homeo|Pathology|Engg|Engineering|त्वचारोग)/i;

function isEducationText(value: string): boolean {
  return isEducationCue(value);
}

function extractEducation(line: string): string | undefined {
  const parts: string[] = [];
  const degreeMatches = line.match(new RegExp(DEGREE_TOKEN.source, 'gi')) || [];
  parts.push(...degreeMatches.map((item) => item.replace(/\s+/g, ' ').trim()));
  const paren = line.match(/\(([^)]+)\)/g) || [];
  for (const group of paren) {
    const inner = group.slice(1, -1).trim();
    if (isEducationText(inner) || EDUCATION_HINT.test(inner)) {
      parts.push(inner);
    }
  }
  const unique = [...new Set(parts.map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean))];
  return unique.length ? unique.join(' ') : undefined;
}

function stripTitle(name: string): { title?: string; name: string; isDeceased: boolean } {
  const trimmed = name.trim().replace(/^\d+\)\s*/, '');
  const isDeceased = DECEASED_PREFIX.test(trimmed);
  let title: string | undefined;
  // Stacked honorifics: "डॉ. श्री. वसंत…" / "Lt. Shri. …" → Title Late./Dr., name without Shri.
  if (isDeceased) title = 'Late.';
  else if (/^डॉ\.(?:\s|$)/i.test(trimmed) || /^डॉ\.?\s+सौ\.?/i.test(trimmed)) title = 'Dr.';
  else if (/^Dr\.(?=\s|[A-Z]|$)/i.test(trimmed) || /^Dr(?=\s)/i.test(trimmed)) title = 'Dr.';
  else if (/^(?:इंजी\.?\s*)?(?:श्री\.?|Shri\.?|Mr\.?)/i.test(trimmed)) title = 'Shri. ';
  else if (/^(?:सौ\.?|Smt\.?|Mrs\.?|Sau\.?)/i.test(trimmed) || /^डॉ\.?\s*सौ\.?/i.test(trimmed)) title = 'Smt. ';
  else if (/^(?:चि\.?|Chi\.?)/i.test(trimmed)) title = 'Chi.';
  else if (/^(?:कु\.?|Ku\.?|Ms\.?)/i.test(trimmed)) title = 'Ku.';
  else if (/^इंजी\.?|^Eng(?:r|ineer)?\.?|^Er\.?/i.test(trimmed)) title = 'Er.';
  const cleaned = trimmed
    .replace(new RegExp(`^(?:(?:भाऊ\\s*)?${HONORIFIC_TOKEN.source}\\s*)+`, 'i'), '')
    // Glue case: Dr.Milind / Mr.Atharva
    .replace(/^(?:Dr|Mr|Mrs|Ms|Lt|Er)\.(?=[A-Z])/i, '')
    .replace(/^(?:इंजी\.?\s*)/i, '')
    .replace(YAJMAN_MARK, ' ')
    .replace(DEGREE_TOKEN, ' ')
    .replace(/\bMob\.?\b/gi, ' ')
    .replace(new RegExp(`\\b${MOBILE_LABEL.source}\\b`, 'gi'), ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.,]+$/g, '')
    .trim();
  return { title, name: cleaned, isDeceased };
}

function extractCity(line: string): string | undefined {
  // "Name-Thane Mob. 9221…" or "Name - Pune" → city after dash, before Mob/phone/end.
  const dashCity = line.match(
    /[-–—]\s*([A-Za-z\u0900-\u097F][A-Za-z\u0900-\u097F.' ]{0,28}?)\s*(?=(?:Mob\.?|मो|Mobile|phone|,|\(|[०-९0-9]|$))/i,
  );
  if (dashCity) {
    const city = sanitizeCityValue(dashCity[1].trim().replace(/\s+/g, ' '));
    if (city) return city;
  }

  // Trailing city after mobile: "… Mob. 9421330517 Nashik"
  const afterMobile = line.match(
    new RegExp(
      `(?:${MOBILE_LABEL.source})?\\s*[:.\\-]?\\s*[०-९0-9][०-९0-9\\s\\-]{7,}\\s+([A-Za-z\\u0900-\\u097F][A-Za-z\\u0900-\\u097F.']{1,24})\\s*$`,
      'i',
    ),
  );
  if (afterMobile) {
    const city = sanitizeCityValue(afterMobile[1].trim());
    if (city) return city;
  }

  // Prefer ", Bahal (Rathache)" → Bahal over the parenthetical qualifier.
  const comma = line.match(/,\s*([^,()]+?)\s*(?:\([^)]*\))?\s*$/);
  if (
    comma
    && !PHONE_LINE.test(comma[1])
    && !extractPhone(comma[1])
    && !isOccupationText(comma[1])
    && !isEducationText(comma[1])
    && !isBiodataFieldLine(comma[1])
    && !MOBILE_LABEL.test(comma[1])
  ) {
    const city = sanitizeCityValue(comma[1].trim());
    if (city) return city;
  }

  // "(कोपरगाव, 9421951811)" or "(नाशिक, 9867658081)" → city is text before the comma.
  // Also tolerate OCR missing the closing paren: "(कोपरगाव, 9421951811"
  const cityPhoneParen = line.match(
    /\(\s*([^,()]+?)\s*,\s*(?:मो(?:\.|बाइल)?(?:\s*नं\.?)?|Mob\.?)?\s*[०-९0-9][०-९0-9\s\-]{7,}\s*\)?\s*$/i,
  );
  if (cityPhoneParen) {
    const city = sanitizeCityValue(cityPhoneParen[1].trim());
    if (city) return city;
  }

  const paren = line.match(/\(([^)]+)\)\s*$/);
  if (paren) {
    const inner = paren[1].trim();
    // City-only paren: "(कोपरगाव)"
    if (
      !extractPhone(inner)
      && !/^[०-९0-9\s\-]{8,}$/.test(inner)
      && !isOccupationText(inner)
      && !isEducationText(inner)
      && !/,/.test(inner)
    ) {
      const city = sanitizeCityValue(inner);
      if (city) return city;
    }
    // Fallback: first segment before comma inside paren when a phone follows.
    const beforeComma = inner.split(',')[0]?.trim();
    if (
      beforeComma
      && extractPhone(inner)
      && !extractPhone(beforeComma)
      && !isOccupationText(beforeComma)
      && !isEducationText(beforeComma)
      && !isBiodataFieldLine(beforeComma)
    ) {
      const city = sanitizeCityValue(beforeComma);
      if (city) return city;
    }
  }
  return undefined;
}

/** OCR often joins two Kakas on one line: "...(phone) श्री. next person". */
function explodeMultiPersonLine(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [];
  // Spouse-on-same-line (यजमान श्री. …) must stay one unit for later reconcile.
  if (YAJMAN_MARK.test(trimmed)) return [trimmed];

  const honorificAhead = '(?:कै\\.?|श्री\\.?|सौ\\.?|चि\\.?|कु\\.?|डॉ\\.?|Dr\\.?|Late\\.?|Lt\\.?|Shri\\.?|Smt\\.?|Mr\\.?|Mrs\\.?|Ms\\.?|Sau\\.?|इंजी\\.?)\\s';
  let parts = trimmed.split(new RegExp(`(?<=\\))\\s*(?=${honorificAhead})`));
  if (parts.length === 1) {
    parts = trimmed.split(new RegExp(`(?<=[०-९0-9])\\s+(?=${honorificAhead})`));
  }
  if (parts.length === 1) {
    // "Name, City श्री. Next…" without phones between entries.
    parts = trimmed.split(
      new RegExp(`(?<=,\\s*[\\u0900-\\u097FA-Za-z]{2,}(?:\\s+[\\u0900-\\u097FA-Za-z]{2,}){0,2})\\s+(?=${honorificAhead})`),
    );
  }
  const cleaned = parts.map((part) => part.trim()).filter(Boolean);
  return cleaned.length > 1 ? cleaned : [trimmed];
}

function splitPeople(sectionLines: string[]): FamilyPerson[] {
  const people: FamilyPerson[] = [];
  let buffer: string[] = [];
  const flush = () => {
    const person = parsePersonFromLines(buffer);
    if (person) people.push(person);
    buffer = [];
  };

  const expanded = sectionLines.flatMap((line) => explodeMultiPersonLine(line));

  for (const line of expanded) {
    const trimmed = line.trim();
    if (!trimmed || isBiodataFieldLine(trimmed)) {
      if (buffer.length) flush();
      continue;
    }
    // Job/address lines under a person attach as occupation (not a new relative).
    if (
      !isLikelyPersonLine(trimmed)
      && !extractPhone(trimmed)
      && people.length
      && !buffer.length
      && (isOccupationText(trimmed) || /कॉलेज|college|स्टोअर्स|stores|रस्ता|रोड|road|समोर/i.test(trimmed))
    ) {
      const last = people[people.length - 1];
      if (!last.occupation) last.occupation = trimmed.slice(0, 160);
      continue;
    }
    // New honorific person (even if the same line includes a phone) starts a new buffer.
    if (isLikelyPersonLine(trimmed) && buffer.length) {
      flush();
    }
    if (PHONE_LINE.test(trimmed) && buffer.length && !isLikelyPersonLine(trimmed)) {
      buffer.push(trimmed);
      flush();
      continue;
    }
    if (isLikelyPersonLine(trimmed) || (PHONE_LINE.test(trimmed) && buffer.length)) {
      buffer.push(trimmed);
      // Person line that already includes its phone can close immediately.
      if (isLikelyPersonLine(trimmed) && extractPhone(trimmed)) flush();
    }
  }
  flush();
  return people;
}

function detectHeader(line: string): { kind: StickyKind; heading: string } | null {
  const compact = line.trim();
  if (!compact || isBiodataFieldLine(compact)) return null;
  for (const rule of HEADER_RULES) {
    if (rule.pattern.test(compact)) {
      return { kind: rule.kind, heading: compact.slice(0, 80) };
    }
  }
  return null;
}

function isConfidentPersonName(name: string, sourceText = ''): boolean {
  const cleaned = name.replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned.length < 3) return false;
  if (isBiodataFieldLine(cleaned) || isBiodataFieldLine(sourceText)) return false;
  if (/:-/.test(cleaned)) return false;
  if (/^(?:manager|project|retd|analyst|r&d|ex\.?\s*prof|thermax|glenmark)\b/i.test(cleaned)) return false;
  // Achievement / income / shop fragments must never become family names.
  if (/(?:founder|marathon|achievement|success of|global trust|guest speaker|udyog|alumni|उतपन्|उत्पन्न|\blpa\b|draeger|mechanical engineering|compressor|desiccant|vacuum|pracom solutions)/i.test(cleaned)) {
    return false;
  }
  if (/\bMob\.?\b/i.test(cleaned) || /^(?:Mob|Mobile|phone)$/i.test(cleaned)) return false;
  if (/(?:founder|marathon|achievement|success of|"\s*as the)/i.test(sourceText) && !TITLE_PREFIX.test(sourceText)) {
    return false;
  }
  // Company-only lines (no person honorific).
  if (/\benterprises\b/i.test(cleaned) && !/(?:श्री|सौ|चि|कु|कै|डॉ)\./.test(sourceText)) {
    return false;
  }
  if (/^\d{4}/.test(cleaned) || /["']/.test(cleaned)) return false;
  const letters = (cleaned.match(/[A-Za-z\u0900-\u097F]/g) || []).length;
  if (letters < Math.max(3, Math.floor(cleaned.replace(/\s/g, '').length * 0.55))) return false;
  if (/^सासरे\b/i.test(cleaned)) return false;
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const hasTitle = TITLE_PREFIX.test(sourceText) || /(?:कै|श्री|सौ|चि|कु|डॉ|इंजी)\./.test(sourceText);
  if (hasTitle) return /[\u0900-\u097F]{2,}|[A-Za-z]{2,}/.test(cleaned);
  // Untitled names need at least two tokens that look like a person name.
  return tokens.length >= 2 && /[\u0900-\u097F]{2,}|[A-Za-z]{3,}/.test(cleaned);
}

function isLikelyPersonLine(line: string): boolean {
  const trimmed = line.trim().replace(/^[\s:.\-–—]+/, '').trim();
  if (!trimmed || detectHeader(trimmed) || isBiodataFieldLine(trimmed)) return false;
  const hasHonorific = TITLE_PREFIX.test(trimmed)
    || /^(?:\d+\)\s*)?(?:कै|श्री|सौ|चि|कु|डॉ|इंजी|Dr|Shri|Smt|Mr|Mrs|Ms|Lt|Late|Sau|Chi|Ku|Er)\b/i.test(trimmed);
  if (isOccupationText(trimmed) && !hasHonorific) {
    return false;
  }
  if (PHONE_LINE.test(trimmed) && !hasHonorific && trimmed.length < 40) return false;
  if (SASARE_MARK.test(trimmed) && !hasHonorific) {
    return false;
  }
  if (!hasHonorific) {
    // Without an honorific, only accept clear multi-token names (not job/education fragments).
    if (/:/.test(trimmed) || isOccupationText(trimmed) || MOBILE_LABEL.test(trimmed)) return false;
    const tentative = stripTitle(
      trimmed
        .replace(/\([^)]*\)/g, ' ')
        .replace(/[-–—]\s*[A-Za-z\u0900-\u097F].*$/i, ' ')
        .replace(/,\s*[^,]+$/, '')
        .trim(),
    ).name;
    return isConfidentPersonName(tentative, trimmed);
  }
  const withoutTitle = stripTitle(
    trimmed
      .replace(new RegExp(`(?:${MOBILE_LABEL.source})\\s*[:.\\-]?\\s*[०-९0-9][०-९0-9\\s\\-]{7,}`, 'gi'), ' ')
      .replace(PHONE_LINE, '')
      .replace(/[-–—]\s*[A-Za-z\u0900-\u097F][A-Za-z\u0900-\u097F.' ]{0,28}\s*$/i, ' ')
      .replace(/\([^)]*\)\s*$/, '')
      .replace(/,\s*[^,]+$/, '')
      .trim(),
  ).name;
  return isConfidentPersonName(withoutTitle, trimmed);
}

function parsePersonFromLines(lines: string[]): FamilyPerson | null {
  const normalized = lines.map((line) => line.trim().replace(/^[\s:.\-–—]+/, '').trim()).filter(Boolean);
  const joined = normalized.join(' ').trim();
  if (!joined || isBiodataFieldLine(joined)) return null;
  const nameLine = normalized.find((line) => isLikelyPersonLine(line) && !PHONE_LINE.test(line.replace(/[०-९0-9()\s\-]/g, '')))
    || normalized.find((line) => isLikelyPersonLine(line))
    || '';
  if (!nameLine) return null;
  const phoneLine = normalized.find((line) => extractPhone(line));
  const education = extractEducation(nameLine) || extractEducation(joined);
  const occupation = extractOccupation(nameLine) || extractOccupation(joined);
  const forName = nameLine
    // Strip "(city, phone)" before generic phone matching so we don't leave "(city".
    .replace(/\(\s*[^,()]+?\s*,\s*(?:मो(?:\.|बाइल)?(?:\s*नं\.?)?|Mob\.?)?\s*[०-९0-9][०-९0-9\s\-]{7,}\s*\)?/gi, ' ')
    // "Name-Thane Mob. 9221…" → drop dash-city + mobile label/number from the name.
    .replace(/[-–—]\s*[A-Za-z\u0900-\u097F][A-Za-z\u0900-\u097F.' ]{0,28}(?=\s*(?:Mob\.?|मो|Mobile|phone|,|\(|[०-९0-9]|$))/gi, ' ')
    .replace(new RegExp(`(?:${MOBILE_LABEL.source})\\s*[:.\\-]?\\s*[०-९0-9][०-९0-9\\s\\-]{7,}`, 'gi'), ' ')
    .replace(PHONE_LINE, '')
    .replace(/\bMob\.?\b/gi, ' ')
    .replace(/\([^)]*\)/g, (group) => {
      const inner = group.slice(1, -1).trim();
      if (isEducationText(inner) || isOccupationText(inner) || extractPhone(inner) || /^[०-९0-9\s\-]{8,}$/.test(inner)) {
        return ' ';
      }
      // City-only paren should not stay glued onto the person name.
      if (!/,/.test(inner) && !isOccupationText(inner) && inner.length <= 40) {
        return ' ';
      }
      return group;
    })
    // Leftover unclosed city paren after phone was stripped: "Name (कोपरगाव"
    .replace(/\(\s*[^,()]{2,40}\s*$/g, ' ')
    // Latin company / shop suffixes glued by OCR onto the Marathi name.
    .replace(/\b(?:M\.?\s*V\.?\s*)?ENTERPRISES\b.*$/i, ' ')
    .replace(/,\s*[^,]+$/, '')
    .replace(/^\d+\)\s*/, '')
    .trim();
  const { title, name, isDeceased } = stripTitle(forName);
  const cleanedName = name
    .replace(/\bMob\.?\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!isConfidentPersonName(cleanedName, nameLine)) return null;
  const cityRaw = extractCity(nameLine) || extractCity(joined);
  const city = cityRaw && !isEducationText(cityRaw) ? cityRaw : undefined;
  // Drop trailing city token left after "Mob. 9… Nashik"
  let finalName = cleanedName;
  if (city) {
    const cityPattern = new RegExp(`(?:^|[\\s\\-–—])${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i');
    finalName = finalName.replace(cityPattern, ' ').replace(/\s+/g, ' ').trim();
  }
  if (!isConfidentPersonName(finalName, nameLine)) return null;
  const mobile = phoneLine ? extractPhone(phoneLine) : extractPhone(joined);
  const isMarried = MARRIED_MARK.test(joined) ? true : UNMARRIED_MARK.test(joined) ? false : undefined;
  const educationFinal = education || (cityRaw && isEducationText(cityRaw) ? cityRaw : undefined);
  return {
    name: finalName,
    title: title || inferHonorificTitle(nameLine) || inferHonorificTitle(joined),
    city,
    mobile,
    occupation,
    education: educationFinal,
    isDeceased,
    isMarried,
    sourceText: joined.slice(0, 240),
  };
}

/** OCR PDFs often glue kinship headers into one run: आईचे नावभाऊआजोबाकाका… */
function expandGluedKinshipText(text: string): string {
  const markers = [
    'वडिलांचे\\s*नां?व',
    'वडीलांचे\\s*नां?व',
    'वडिलांचा\\s*व्यवसाय',
    'आईचे\\s*नां?व',
    'आजोबा',
    'आजोळ',
    'पालक\\s*आजोळ',
    'काकांचे\\s*नाव',
    'काकाश्री',
    'मामांचे\\s*नाव',
    'मामाश्री',
    'फुवांचे\\s*नाव',
    'फुआंचे\\s*नाव',
    'फुवाश्री',
    'फुआश्री',
    'मावसांचे\\s*नाव',
    'मावसाश्री',
    'maternal\\s*grand\\s*father',
    'paternal\\s*grand\\s*father',
    'paternal\\s*uncle',
    'maternal\\s*uncle',
    'fuashri|fua\\s*shri',
    'mavsa\\s*shri',
    "father'?s?\\s*name",
    "mother'?s?\\s*name",
    'निमंत्रण\\s*प(?:त्ता|तं)',
    'आमंत्रण\\s*प(?:त्ता|तं)',
    'contact\\s*address',
    'वैयक्तिक\\s*माहिती',
    'कौटुंबिक\\s*माहिती',
    'संपर्क\\s*पत्ता',
    '(?:^|[^\\u0900-\\u097FA-Za-z])(?:भाऊ|बंधु|बंधू|बहिण|बहीण|Brother|Sister)(?=\\s*(?::|-|:-)|[\\u0900-\\u097F])',
  ];
  let out = text;
  for (const marker of markers) {
    out = out.replace(new RegExp(`(?<!\\n)(${marker})`, 'gi'), '\n$1');
  }
  // Glued label runs unique to two-column OCR: नावभाऊआजोबाकाकाश्री…
  out = out
    .replace(/नाव\s*(?=भाऊ|बंधु|बंधू|बहिण|बहीण)/g, 'नाव\n')
    .replace(/(भाऊ|बंधु|बंधू)(?=आजोबा|आजोळ|काका|मामा|फुवा|फुआ|मावसा)/g, '$1\n')
    .replace(/(आजोबा|आजोळ)(?=काका|मामा|फुवा|फुआ|मावसा|भाऊ)/g, '$1\n')
    .replace(/(काकाश्री|काका\s*श्री|काका)(?=काकाश्री|काका|आजोळ|मामा|फुवा|फुआ|मावसा)/g, '$1\n')
    .replace(/(मामाश्री|मामा)(?=मामाश्री|मामा|फुवा|फुआ|मावसा|आजोळ)/g, '$1\n')
    .replace(/(फुवाश्री|फुआश्री|फुवा|फुआ)(?=फुवाश्री|फुआश्री|फुवा|फुआ|मावसा|अपेक्षा)/g, '$1\n')
    .replace(/(मावसाश्री|मावसा)(?=मावसाश्री|मावसा|फुवा|अपेक्षा)/g, '$1\n');
  // Split honorific-led people glued after a phone/paren or Latin token: "...5606)श्री. राजेंद्र"
  out = out.replace(
    /(?<=[०-९0-9)A-Za-z\u0900-\u097F])\s*(?=(?:कै\.?|श्री\.?|सौ\.?|चि\.?|कु\.?|डॉ\.?)\s*[\u0900-\u097FA-Za-z])/g,
    '\n',
  );
  return out;
}

/**
 * Two-column OCR often parks all people in one block, then lists empty kinship labels.
 * Redistribute packed honorific people into those empty sections in order.
 */
function redistributePackedFamilyRoster(sections: StickySection[]): StickySection[] {
  // Only two-column dumps (family parked under father/business) need redistribution.
  // Never strip people out of real Kaka/Mama/Brother blocks.
  const packIndex = sections.findIndex((section) => {
    if (!['FATHER', 'BUSINESS', 'MOTHER'].includes(section.kind)) return false;
    const honorificPeople = section.people.filter((person) => Boolean(person.title));
    return honorificPeople.length >= 3;
  });
  if (packIndex < 0) return sections;

  const pack = sections[packIndex];
  let queue = pack.people.filter(
    (person) => Boolean(person.title) && isConfidentPersonName(person.name, person.sourceText),
  );
  if (queue.length < 3) return sections;

  const emptyAfter: number[] = [];
  for (let i = packIndex + 1; i < sections.length; i += 1) {
    const section = sections[i];
    if (section.people.length > 0) break;
    if (['MOTHER', 'BROTHER', 'SISTER', 'AJOBBA', 'AAJOL', 'KAKA', 'MAMA', 'FUVA', 'MAVSA'].includes(section.kind)) {
      emptyAfter.push(i);
    }
  }
  if (!emptyAfter.length) return sections;

  const fatherSection = sections.find((section) => section.kind === 'FATHER');
  if (fatherSection && fatherSection.people.length === 0) {
    fatherSection.people = [queue[0]];
    queue = queue.slice(1);
    pack.people = [];
  } else if (pack.kind === 'FATHER') {
    pack.people = [queue[0]];
    queue = queue.slice(1);
  } else if (pack.kind === 'BUSINESS') {
    pack.people = [];
  } else {
    pack.people = [queue[0]];
    queue = queue.slice(1);
  }

  for (const index of emptyAfter) {
    if (!queue.length) break;
    sections[index].people = [queue[0]];
    queue = queue.slice(1);
  }

  return sections;
}

export function parseStickyFamilySections(ocrText: string): StickySection[] {
  if (!ocrText?.trim()) return [];
  const lines = expandGluedKinshipText(ocrText)
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const sections: StickySection[] = [];
  let current: StickySection | null = null;

  const pushCurrent = () => {
    if (!current) return;
    current.people = splitPeople(current.rawLines);
    sections.push(current);
    current = null;
  };

  for (const line of lines) {
    const header = detectHeader(line);
    if (header) {
      pushCurrent();
      current = {
        kind: header.kind,
        heading: header.heading,
        people: [],
        rawLines: [],
      };
      const rule = HEADER_RULES.find((item) => item.kind === header.kind);
      let remainder = '';
      if (rule) {
        const match = line.match(rule.pattern);
        if (match && match.index != null) {
          // Keep only text after the kinship/address label (not the candidate name before it).
          remainder = line.slice(match.index + match[0].length).replace(/^[\s:.\-–—]+/, '').trim();
        }
      }
      if (!remainder) {
        remainder = line
          .replace(rule?.pattern || /^/, '')
          .replace(/^[\s:.\-–—]+/, '')
          .trim();
      }
      if (header.kind === 'INVITATION_ADDRESS') {
        if (remainder) current.rawLines.push(remainder);
      } else if (remainder && isLikelyPersonLine(remainder)) {
        current.rawLines.push(remainder);
      }
      continue;
    }
    if (!current) continue;
    // Two-column OCR often injects personal biodata lines into a kinship block; skip them.
    if (isBiodataFieldLine(line)) {
      // Personal-info / expectations end the current kinship block so phones don't attach to junk.
      // Note: कौटुंबिक माहिती introduces family content — do not close the block.
      if (/वैयक्तिक\s*माहिती|अपेक्षा|जन्म\s*तारीख|जन्म\s*दिनांक/i.test(line)) {
        pushCurrent();
      }
      continue;
    }
    // Invitation address: stop before personal/sibling content that follows on the next column.
    if (current.kind === 'INVITATION_ADDRESS' && /^(?:चि\.|कु\.|भाऊ|बंधु|जन्म)/i.test(line)) {
      pushCurrent();
      continue;
    }
    current.rawLines.push(line);
  }
  pushCurrent();
  return redistributePackedFamilyRoster(sections);
}

function proposal(path: string, value: string, sourceText: string, confidence = 0.92, warning: string | null = null): ExtractedProposal {
  return {
    path,
    value,
    confidence,
    sourceText: sourceText.slice(0, 500),
    warning,
  };
}

function surnameOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return (parts[parts.length - 1] || '').toLowerCase();
}

function middleNameOf(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return parts.length >= 3 ? parts[1].toLowerCase() : '';
}

function firstNameOf(fullName: string): string {
  return (fullName.trim().split(/\s+/).filter(Boolean)[0] || '').toLowerCase();
}

/** Compare parent identities so sticky cannot attach a Kaka Late flag/city onto Mother. */
function namesLikelySamePerson(left: string, right: string): boolean {
  const normalize = (value: string) => transliterateIndicToEnglish(value)
    .replace(/\b(late|lt|shri|smt|sou|chi|ku|dr|er|prof)\b\.?/gi, ' ')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  const a = normalize(left);
  const b = normalize(right);
  if (!a || !b) return false;
  if (a === b) return true;
  const aFirst = firstNameOf(a);
  const bFirst = firstNameOf(b);
  const aLast = surnameOf(a);
  const bLast = surnameOf(b);
  if (aFirst && bFirst && aFirst === bFirst && aLast && bLast && aLast === bLast) return true;
  // Soft: one contains the other (nickname / missing middle name).
  if (a.length >= 6 && b.length >= 6 && (a.includes(b) || b.includes(a))) return true;
  return false;
}

/**
 * When Gemini already owns a confident parent name, sticky parent attributes
 * (city / deceased / mobile / …) may fill gaps only if sticky names the same person.
 * This stops Late Kaka Dilip from leaking into motherIsDeceased / motherCity.
 */
function stickyMayFillParentField(
  parent: 'father' | 'mother',
  sticky: ExtractedProposal[],
  gemini: ExtractedProposal[],
): boolean {
  const geminiName = gemini.find((item) => item.path === `${parent}Name`);
  if (!geminiName || !isLikelyPersonName(geminiName.value, geminiName.sourceText)) {
    return true;
  }
  const stickyName = sticky.find((item) => item.path === `${parent}Name`);
  if (!stickyName || !isLikelyPersonName(stickyName.value, stickyName.sourceText)) {
    return false;
  }
  return namesLikelySamePerson(geminiName.value, stickyName.value);
}

function isRealBrother(personName: string, fatherName?: string, candidateName?: string): boolean {
  // Under an explicit भाऊ/Brother heading, keep as sibling unless surnames clearly conflict.
  if (!fatherName?.trim()) return true;
  const personSurname = surnameOf(personName);
  const fatherSurname = surnameOf(fatherName);
  const candidateSurname = candidateName ? surnameOf(candidateName) : fatherSurname;
  if (!personSurname || !fatherSurname) return true;
  if (personSurname !== fatherSurname && personSurname !== candidateSurname) return false;
  const fatherFirst = firstNameOf(fatherName || '');
  const personMiddle = middleNameOf(personName);
  if (fatherFirst && personMiddle) return personMiddle === fatherFirst;
  return Boolean(fatherFirst) && personName.toLowerCase().includes(fatherFirst);
}

function addPersonFields(
  rows: ExtractedProposal[],
  prefix: string,
  person: FamilyPerson,
  extras: Record<string, string> = {},
) {
  const field = (name: string) => (prefix.endsWith('.')
    ? `${prefix}${name.charAt(0).toLowerCase()}${name.slice(1)}`
    : `${prefix}${name}`);
  rows.push(proposal(field('Name'), person.name, person.sourceText));
  if (person.occupation) rows.push(proposal(field('Occupation'), person.occupation, person.sourceText));
  if (person.city) rows.push(proposal(field('City'), person.city, person.sourceText));
  if (person.mobile) rows.push(proposal(field('Mobile'), person.mobile, person.sourceText));
  if (person.isDeceased || /^late\.?$/i.test(String(person.title || '').trim())) {
    rows.push(proposal(field('IsDeceased'), 'true', person.sourceText));
  }
  for (const [extraField, value] of Object.entries(extras)) {
    rows.push(proposal(field(extraField), value, person.sourceText));
  }
}

function parseInvitationAddress(text: string): ExtractedProposal[] {
  const clean = text
    .replace(/निमंत्रण\s*प(?:त्ता|तं)|आमंत्रण\s*प(?:त्ता|तं)|invitation\s*address/i, '')
    .replace(/मुलीचे\s*नाव\s*:[^:]*/i, ' ')
    .replace(/^[\s:.\-–—]+/, '')
    .trim();
  if (!clean) return [];
  // Drop shop/business lines that OCR parks under the invitation address.
  const withoutShop = clean
    .replace(/(?::\s*)?[^\n,]*(?:किराणा|स्टोअर्स|stores|kirana)[^\n,]*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const ascii = asciiDigits(withoutShop || clean);
  const pincode = ascii.match(/\b\d{6}\b/)?.[0] || '';
  const withoutPin = asciiDigits(withoutShop || clean)
    .replace(new RegExp(`\\b${pincode || '____'}\\b`), '')
    .replace(/[,\s]+$/, '')
    .trim();
  // Rebuild display text without the PIN while preserving original script for other tokens.
  const displayWithoutPin = (withoutShop || clean)
    .replace(/[०-९0-9]{6}/g, (match) => (asciiDigits(match) === pincode ? '' : match))
    .replace(/[,\s]+$/, '')
    .trim();
  const parts = displayWithoutPin.split(/,\s*/).map((part) => part.trim()).filter(Boolean);
  let state = '';
  let city = '';
  let lineParts = parts;
  if (parts.length >= 3) {
    state = parts[parts.length - 1];
    city = parts[parts.length - 2];
    lineParts = parts.slice(0, -2);
  } else if (parts.length === 2) {
    city = parts[1];
    lineParts = parts.slice(0, 1);
  }
  const line1 = lineParts.join(', ') || withoutPin;
  return [
    proposal('addresses[0].label', 'Invitation Address', text, 0.9),
    proposal('addresses[0].line1', line1, text, 0.9),
    ...(city ? [proposal('addresses[0].city', city, text, 0.85)] : []),
    ...(state ? [proposal('addresses[0].state', state, text, 0.8)] : []),
    ...(pincode ? [proposal('addresses[0].pincode', pincode, text, 0.9)] : []),
  ];
}

/**
 * Builds Family proposals from sticky kinship headings in OCR text.
 * Used to recover multi-person Kaka/Mama/Fuva/Mavsa blocks and Marathi role words.
 */
export function proposalsFromStickyFamilySections(
  ocrText: string,
  context: {
    fatherName?: string;
    motherName?: string;
    candidateName?: string;
    /** Gemini's own Devanagari→English wording; the transliterator only fills its gaps. */
    lexicon?: TranslationLexicon;
  } = {},
): ExtractedProposal[] {
  const sections = parseStickyFamilySections(ocrText);
  if (!sections.length) return [];

  const output: ExtractedProposal[] = [];
  let relativeIndex = 0;
  let siblingIndex = 0;
  let paternalTaken = false;
  let maternalTaken = false;
  const fatherName = context.fatherName
    || sections.find((section) => section.kind === 'FATHER')?.people[0]?.name;

  const pushRelative = (
    category: 'KAKA' | 'MAMA' | 'FUVA' | 'MAVSA' | 'CUSTOM',
    person: FamilyPerson,
    customRelation?: string,
  ) => {
    const prefix = `relatives[${relativeIndex++}].`;
    output.push(proposal(`${prefix}category`, category, person.sourceText));
    if (category === 'CUSTOM' && customRelation) {
      output.push(proposal(`${prefix}customRelation`, customRelation, person.sourceText));
    }
    addPersonFields(output, prefix, person);
  };

  const pushSibling = (person: FamilyPerson, type: 'BROTHER' | 'SISTER') => {
    const prefix = `siblings[${siblingIndex}].`;
    output.push(proposal(`${prefix}type`, type, person.sourceText));
    addPersonFields(output, prefix, person);
    if (person.education) output.push(proposal(`${prefix}education`, person.education, person.sourceText));
    if (person.isMarried === true) output.push(proposal(`${prefix}isMarried`, 'true', person.sourceText));
    if (person.isMarried === false) output.push(proposal(`${prefix}isMarried`, 'false', person.sourceText));
    siblingIndex += 1;
    return siblingIndex - 1;
  };

  for (const section of sections) {
    if (section.kind === 'FATHER' && section.people[0]) {
      addPersonFields(output, 'father', section.people[0]);
    }
    if (section.kind === 'MOTHER' && section.people[0]) {
      addPersonFields(output, 'mother', section.people[0]);
    }
    if (section.kind === 'BUSINESS' && section.rawLines.length) {
      const business = section.rawLines.join(' ').replace(/^[\s:.\-–—]+/, '').trim();
      // Skip achievement/marketing dumps falsely started by "Business Management".
      const looksLikeAchievements = /ACHIEVEMENT|Guest Speaker|Udyog|Marathon|FOUNDER|Alumni of/i.test(business);
      if (business && !looksLikeAchievements && business.length <= 180) {
        // Dedupe accidental double parentheticals from OCR/Gemini merge.
        const occupation = business.replace(/(\([^)]+\))\s*\1+/g, '$1');
        output.push(proposal('fatherOccupation', occupation, section.heading, 0.88));
        const city = sanitizeCityValue(extractCity(business) || '');
        // Only accept real place tokens (e.g. Pune) — never job blurbs as city.
        if (city && isPlausibleCity(city)) {
          output.push(proposal('fatherCity', city, section.heading, 0.8));
        }
      }
    }
    if (section.kind === 'INVITATION_ADDRESS') {
      const addressLines: string[] = [];
      for (const raw of (section.rawLines.length ? section.rawLines : [section.heading])) {
        if (/जन्म\s*(?:तारीख|दिनांक|वार|वेळ|नाव)|^(?:चि\.|कु\.|भाऊ|बंधु)/i.test(raw)) break;
        addressLines.push(raw);
      }
      const addressText = addressLines.join(' ').trim();
      if (addressText) output.push(...parseInvitationAddress(addressText));
    }

    if (section.kind === 'AJOBBA') {
      section.people.forEach((person, index) => {
        if (index === 0 && !paternalTaken) {
          addPersonFields(output, 'paternalGrand', person);
          paternalTaken = true;
        } else {
          pushRelative('CUSTOM', person, 'Paternal grandfather');
        }
      });
    }

    if (section.kind === 'AAJOL') {
      section.people.forEach((person, index) => {
        if (index === 0 && !maternalTaken) {
          addPersonFields(output, 'maternalGrand', person);
          maternalTaken = true;
        } else {
          pushRelative('CUSTOM', person, 'Maternal grandfather');
        }
      });
    }

    if (section.kind === 'PALAK_AAJOL') {
      section.people.forEach((person) => {
        const matchesFather = Boolean(fatherName && surnameOf(person.name) === surnameOf(fatherName));
        if (matchesFather && !paternalTaken) {
          addPersonFields(output, 'paternalGrand', person);
          paternalTaken = true;
        } else if (!maternalTaken) {
          addPersonFields(output, 'maternalGrand', person);
          maternalTaken = true;
        } else {
          pushRelative('CUSTOM', person, 'Guardian (maternal side)');
        }
      });
    }

    if (section.kind === 'KAKA') {
      section.people.forEach((person) => pushRelative('KAKA', person));
    }
    if (section.kind === 'MAMA') {
      section.people.forEach((person) => pushRelative('MAMA', person));
    }
    if (section.kind === 'FUVA') {
      section.people.forEach((person) => pushRelative('FUVA', person));
    }
    if (section.kind === 'MAVSA') {
      section.people.forEach((person) => pushRelative('MAVSA', person));
    }

    if (section.kind === 'BROTHER') {
      section.people.forEach((person) => {
        if (isRealBrother(person.name, fatherName, context.candidateName)) {
          pushSibling(person, 'BROTHER');
        } else {
          pushRelative('CUSTOM', person, 'Cousin');
        }
      });
    }

    if (section.kind === 'SISTER') {
      let currentSibling = -1;
      let spouseAttached = false;
      for (const line of section.rawLines) {
        if (!line || isBiodataFieldLine(line)) continue;

        if (SASARE_MARK.test(line)) {
          const remainder = line.replace(SASARE_MARK, ' ').replace(/^[\s:.\-–—]+/, '').trim();
          if (!remainder || !isLikelyPersonLine(remainder) || currentSibling < 0) continue;
          const person = parsePersonFromLines([remainder]);
          if (!person) continue;
          const prefix = `siblings[${currentSibling}].`;
          output.push(proposal(`${prefix}isMarried`, 'true', person.sourceText, 0.8));
          output.push(proposal(`${prefix}filName`, person.name, person.sourceText));
          if (person.city) output.push(proposal(`${prefix}filCity`, person.city, person.sourceText));
          if (person.mobile) output.push(proposal(`${prefix}filMobile`, person.mobile, person.sourceText));
          if (person.isDeceased || /^late\.?$/i.test(String(person.title || '').trim())) {
            output.push(proposal(`${prefix}filIsDeceased`, 'true', person.sourceText));
          }
          continue;
        }

        if (YAJMAN_MARK.test(line)) {
          const parts = line.split(YAJMAN_MARK);
          const sisterPart = (parts[0] || '').trim();
          const spousePart = (parts.slice(1).join(' ') || '').trim();
          if (sisterPart && isLikelyPersonLine(sisterPart)) {
            const sister = parsePersonFromLines([sisterPart]);
            if (sister) {
              sister.isMarried = true;
              currentSibling = pushSibling(sister, 'SISTER');
              spouseAttached = false;
            }
          }
          if (spousePart && currentSibling >= 0 && isLikelyPersonLine(spousePart)) {
            const spouse = parsePersonFromLines([spousePart]);
            if (spouse) {
              const prefix = `siblings[${currentSibling}].`;
              output.push(proposal(`${prefix}isMarried`, 'true', spouse.sourceText));
              output.push(proposal(`${prefix}spouseName`, spouse.name, spouse.sourceText));
              if (spouse.education) output.push(proposal(`${prefix}spouseEducation`, spouse.education, spouse.sourceText));
              if (spouse.occupation) output.push(proposal(`${prefix}spouseOccupation`, spouse.occupation, spouse.sourceText));
              if (spouse.city) output.push(proposal(`${prefix}spouseCity`, spouse.city, spouse.sourceText));
              if (spouse.mobile) output.push(proposal(`${prefix}spouseMobile`, spouse.mobile, spouse.sourceText));
              if (spouse.isDeceased || /^late\.?$/i.test(String(spouse.title || '').trim())) {
                output.push(proposal(`${prefix}spouseIsDeceased`, 'true', spouse.sourceText));
              }
              spouseAttached = true;
            }
          }
          continue;
        }

        if (/^(?:\d+\)\s*)?(?:सौ\.|चि\.|कु\.|डॉ\.?\s*सौ\.?)/.test(line) || (/^सौ\./.test(line))) {
          const person = parsePersonFromLines([line]);
          if (!person) continue;
          if (MARRIED_MARK.test(section.heading) || MARRIED_MARK.test(line)) person.isMarried = true;
          currentSibling = pushSibling(person, 'SISTER');
          spouseAttached = false;
          continue;
        }

        // Husband line after a sister (no explicit यजमान)
        if (
          currentSibling >= 0
          && !spouseAttached
          && /^(?:इंजी\.?\s*)?(?:श्री\.|डॉ\.)/.test(line)
          && !/^सौ\./.test(line)
          && isLikelyPersonLine(line)
        ) {
          const spouse = parsePersonFromLines([line]);
          if (spouse) {
            const prefix = `siblings[${currentSibling}].`;
            output.push(proposal(`${prefix}isMarried`, 'true', spouse.sourceText));
              output.push(proposal(`${prefix}spouseName`, spouse.name, spouse.sourceText));
              if (spouse.education) output.push(proposal(`${prefix}spouseEducation`, spouse.education, spouse.sourceText));
              if (spouse.occupation) output.push(proposal(`${prefix}spouseOccupation`, spouse.occupation, spouse.sourceText));
              if (spouse.city) output.push(proposal(`${prefix}spouseCity`, spouse.city, spouse.sourceText));
              if (spouse.mobile) output.push(proposal(`${prefix}spouseMobile`, spouse.mobile, spouse.sourceText));
              if (spouse.isDeceased || /^late\.?$/i.test(String(spouse.title || '').trim())) {
                output.push(proposal(`${prefix}spouseIsDeceased`, 'true', spouse.sourceText));
              }
            spouseAttached = true;
            continue;
          }
        }

        if (PHONE_LINE.test(line) && currentSibling >= 0) {
          const phone = extractPhone(line);
          if (phone) {
            output.push(proposal(`siblings[${currentSibling}].mobile`, phone, line));
          }
        }
      }
    }

    if (section.kind === 'BROTHER_IN_LAW' && section.people[0]) {
      let target = -1;
      let marriedTarget = -1;
      for (let index = siblingIndex - 1; index >= 0; index -= 1) {
        const type = output.find((item) => item.path === `siblings[${index}].type`)?.value;
        if (type !== 'SISTER') continue;
        if (target < 0) target = index;
        if (output.find((item) => item.path === `siblings[${index}].isMarried`)?.value === 'true') {
          marriedTarget = index;
          break;
        }
      }
      if (marriedTarget >= 0) target = marriedTarget;
      if (target >= 0) {
        const person = section.people[0];
        const prefix = `siblings[${target}].`;
        output.push(proposal(`${prefix}isMarried`, 'true', person.sourceText));
        output.push(proposal(`${prefix}spouseName`, person.name, person.sourceText));
        if (person.education) output.push(proposal(`${prefix}spouseEducation`, person.education, person.sourceText));
        if (person.occupation) output.push(proposal(`${prefix}spouseOccupation`, person.occupation, person.sourceText));
        if (person.city) output.push(proposal(`${prefix}spouseCity`, person.city, person.sourceText));
        if (person.mobile) output.push(proposal(`${prefix}spouseMobile`, person.mobile, person.sourceText));
        if (person.isDeceased || /^late\.?$/i.test(String(person.title || '').trim())) {
          output.push(proposal(`${prefix}spouseIsDeceased`, 'true', person.sourceText));
        }
      }
    }

    if (section.kind === 'BHAVACHE_SASARE' && section.people[0]) {
      let target = -1;
      for (let index = siblingIndex - 1; index >= 0; index -= 1) {
        const type = output.find((item) => item.path === `siblings[${index}].type`)?.value;
        const married = output.find((item) => item.path === `siblings[${index}].isMarried`)?.value;
        if (type === 'BROTHER') {
          target = index;
          if (married === 'true') break;
        }
      }
      if (target < 0) {
        target = pushSibling({
          name: 'Brother',
          sourceText: section.heading,
          isMarried: true,
        }, 'BROTHER');
        output.push(proposal(`siblings[${target}].isMarried`, 'true', section.heading, 0.55, 'Married brother inferred from भावाचे सासरे; confirm the sibling name'));
      } else {
        output.push(proposal(`siblings[${target}].isMarried`, 'true', section.heading));
      }
      const person = section.people[0];
      const prefix = `siblings[${target}].`;
      output.push(proposal(`${prefix}filName`, person.name, person.sourceText));
      if (person.city) output.push(proposal(`${prefix}filCity`, person.city, person.sourceText));
      if (person.mobile) output.push(proposal(`${prefix}filMobile`, person.mobile, person.sourceText));
      if (person.isDeceased || /^late\.?$/i.test(String(person.title || '').trim())) {
        output.push(proposal(`${prefix}filIsDeceased`, 'true', person.sourceText));
      }
    }
  }

  return output.map((item) => (
    /Mobile$|\.mobile$|\.pincode$/i.test(item.path)
      ? item
      : { ...item, value: toEnglishText(item.value, context.lexicon) }
  ));
}

/**
 * Prefer sticky-OCR family rows for known kinship blocks, while keeping non-family Gemini fields.
 * Never wipe Gemini family collections unless sticky produced confident people for that collection.
 */
export function mergeStickyFamilyProposals(
  geminiProposals: ExtractedProposal[],
  ocrText?: string,
): ExtractedProposal[] {
  if (!ocrText?.trim()) return geminiProposals;
  // Let sticky discover father from OCR itself. Passing Gemini fatherName (often English while
  // sticky people are still Indic, or a company string) makes real brothers look like cousins.
  const sticky = proposalsFromStickyFamilySections(ocrText, {
    lexicon: buildTranslationLexicon(geminiProposals),
  });
  if (!sticky.length) return geminiProposals;

  const stickyNameRows = sticky.filter((item) => /(?:\.name|Name)$/.test(item.path) || /(?:father|mother|paternalGrand|maternalGrand)Name$/.test(item.path));
  const confidentNames = stickyNameRows.filter((item) => isConfidentPersonName(item.value, item.sourceText));
  const confidenceRatio = stickyNameRows.length
    ? confidentNames.length / stickyNameRows.length
    : 0;

  // If sticky OCR is mostly two-column noise, keep Gemini family intact.
  if (stickyNameRows.length >= 4 && confidenceRatio < 0.6) {
    const safeSticky = sticky.filter((item) => {
      if (/^(father|mother)/.test(item.path) && !/Mobile$/.test(item.path)) {
        return confidentNames.some((name) => name.path === item.path || name.path.replace(/Name$/, '') === item.path.replace(/(Title|Occupation|City|Mobile|IsDeceased)$/, ''));
      }
      return /^(addresses|fatherOccupation|fatherCity)/.test(item.path);
    });
    const byPath = new Map<string, ExtractedProposal>();
    for (const item of [...geminiProposals, ...safeSticky]) byPath.set(item.path, item);
    return [...byPath.values()];
  }

  const stickyHasRelatives = sticky.some((item) => item.path.startsWith('relatives['));
  const stickyHasSiblings = sticky.some((item) => item.path.startsWith('siblings['));
  const stickyHasAddresses = sticky.some((item) => item.path.startsWith('addresses['));
  const stickyHasPaternal = sticky.some((item) => item.path.startsWith('paternalGrand'));
  const stickyHasMaternal = sticky.some((item) => item.path.startsWith('maternalGrand'));

  // Drop Gemini person slots that are clearly companies/jobs (e.g. Draeger as father).
  const badGeminiNamePaths = new Set(
    geminiProposals
      .filter((item) => (
        (/(?:Name|\.name)$/.test(item.path) || /^(?:father|mother|paternalGrand|maternalGrand)Name$/.test(item.path))
        && (!isLikelyPersonName(item.value, item.sourceText) || !isConfidentPersonName(item.value, item.sourceText))
      ))
      .map((item) => item.path),
  );
  const namePathFor = (path: string): string | null => {
    if (/^(father|mother|paternalGrand|maternalGrand)Name$/.test(path) || /(?:Name|\.name)$/.test(path)) {
      return path;
    }
    if (/^(father|mother|paternalGrand|maternalGrand)(Title|Occupation|City|Mobile|IsDeceased)$/.test(path)) {
      return path.replace(/(Title|Occupation|City|Mobile|IsDeceased)$/, 'Name');
    }
    if (/^(relatives|siblings)\[\d+]\./.test(path)) {
      return path.replace(/\.(title|occupation|city|mobile|isDeceased|education|type|category|customRelation|isMarried)$/i, '.name');
    }
    return null;
  };
  const geminiProposalsClean = geminiProposals.filter((item) => {
    const namePath = namePathFor(item.path);
    if (namePath && badGeminiNamePaths.has(namePath)) return false;
    if (
      (/(?:Name|\.name)$/.test(item.path) || /Name$/.test(item.path))
      && (!isLikelyPersonName(item.value, item.sourceText) || !isConfidentPersonName(item.value, item.sourceText))
    ) {
      return false;
    }
    return true;
  });
  const geminiFatherName = geminiProposalsClean.find((item) => item.path === 'fatherName');
  const stickyFatherName = sticky.find((item) => item.path === 'fatherName');
  const geminiFamilyLooksBroken = Boolean(
    geminiProposals.some((item) => /(?:Name|\.name)$/.test(item.path) && !isLikelyPersonName(item.value, item.sourceText))
    || (geminiFatherName && stickyFatherName && !isLikelyPersonName(geminiFatherName.value, geminiFatherName.sourceText)),
  );

  // When Gemini scrambled kinship (employer→father etc.), prefer sticky OCR structure.
  if (geminiFamilyLooksBroken || (!geminiFatherName && stickyFatherName && isConfidentPersonName(stickyFatherName.value, stickyFatherName.sourceText))) {
    const geminiNonFamily = geminiProposalsClean.filter((item) => (
      !/^(father|mother|paternalGrand|maternalGrand)/.test(item.path)
      && !item.path.startsWith('relatives[')
      && !item.path.startsWith('siblings[')
    ));
    const byPath = new Map<string, ExtractedProposal>();
    for (const item of [...geminiNonFamily, ...sticky]) byPath.set(item.path, item);
    // Allow Gemini Latin spelling only when sticky already has same path and Gemini name is a person.
    for (const item of geminiProposalsClean) {
      if (!sticky.some((s) => s.path === item.path)) continue;
      if (/(?:Name|\.name)$/.test(item.path) && isLikelyPersonName(item.value, item.sourceText)) {
        byPath.set(item.path, item);
      }
    }
    return [...byPath.values()];
  }

  // When Gemini already returned structured kinship (category + name), trust that
  // for relatives/siblings and only let sticky fill gaps / personal parents / addresses.
  const geminiHasStructuredRelatives = geminiProposalsClean.some(
    (item) => /^relatives\[\d+]\.category$/.test(item.path)
      && /^(KAKA|MAMA|FUVA|MAVSA|CUSTOM)$/.test(String(item.value || '').trim()),
  );
  const geminiHasStructuredSiblings = geminiProposalsClean.some(
    (item) => /^siblings\[\d+]\.(type|name)$/.test(item.path),
  );

  if (geminiHasStructuredRelatives || geminiHasStructuredSiblings) {
    const stickyFill = sticky.filter((item) => {
      if (item.path.startsWith('relatives[')) return false;
      if (item.path.startsWith('siblings[')) return !geminiHasStructuredSiblings;
      if (item.path.startsWith('paternalGrand') && geminiProposalsClean.some((g) => g.path.startsWith('paternalGrand'))) {
        return false;
      }
      if (item.path.startsWith('maternalGrand') && geminiProposalsClean.some((g) => g.path.startsWith('maternalGrand'))) {
        return false;
      }
      if (/^(father|mother)/.test(item.path)) {
        const parent = item.path.startsWith('father') ? 'father' : 'mother';
        // Gemini already named this parent → sticky attrs only if same person.
        if (!stickyMayFillParentField(parent, sticky, geminiProposalsClean)) {
          return false;
        }
        // Sticky parent wins when Gemini parent name is missing/weak.
        if (!geminiProposalsClean.some((g) => g.path === item.path)) return true;
        if (item.path.endsWith('Name') || item.path === 'fatherName' || item.path === 'motherName') {
          const geminiName = geminiProposalsClean.find((g) => g.path === item.path);
          if (geminiName && !isLikelyPersonName(geminiName.value, geminiName.sourceText)) return true;
        }
        return !geminiProposalsClean.some((g) => g.path === item.path);
      }
      return true;
    });
    const byPath = new Map<string, ExtractedProposal>();
    for (const item of [...stickyFill, ...geminiProposalsClean]) {
      byPath.set(item.path, item);
    }
    return [...byPath.values()];
  }

  const filteredGemini = geminiProposalsClean.filter((item) => {
    if (item.path.startsWith('relatives[')) return !stickyHasRelatives;
    if (item.path.startsWith('siblings[')) return !stickyHasSiblings;
    if (item.path.startsWith('addresses[')) return !stickyHasAddresses;
    if (item.path.startsWith('paternalGrand')) return !stickyHasPaternal;
    if (item.path.startsWith('maternalGrand')) return !stickyHasMaternal;
    if (/^(father|mother)/.test(item.path)) {
      const parent = item.path.startsWith('father') ? 'father' : 'mother';
      // Keep Gemini parent fields when sticky is naming a different person.
      if (!stickyMayFillParentField(parent, sticky, geminiProposalsClean)) {
        return true;
      }
      return !sticky.some((stickyItem) => stickyItem.path === item.path);
    }
    return true;
  });

  const stickyForMerge = sticky.filter((item) => {
    if (!/^(father|mother)/.test(item.path)) return true;
    const parent = item.path.startsWith('father') ? 'father' : 'mother';
    return stickyMayFillParentField(parent, sticky, geminiProposalsClean);
  });

  const byPath = new Map<string, ExtractedProposal>();
  for (const item of [...filteredGemini, ...stickyForMerge]) {
    byPath.set(item.path, item);
  }
  return [...byPath.values()];
}
