/**
 * Converts Devanagari (Marathi/Hindi) text to readable English Latin script.
 * Used so biodata import values never persist Marathi script into the profile.
 */

const DEVANAGARI_DIGITS: Record<string, string> = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

const INDEPENDENT_VOWELS: Record<string, string> = {
  अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u',
  ऋ: 'ri', ऌ: 'li', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au',
  // OCR/common matra-as-letter forms in Marathi biodatas (ऍण्ड → and).
  ऍ: 'e', ऑ: 'o', अँ: 'an',
};

/** Devanagari punctuation / marks that must never survive into profile Latin fields. */
const DEVANAGARI_PUNCT = new Set(['।', '॥', '॰', 'ऽ', '़']);

const VOWEL_SIGNS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
  'ृ': 'ri', 'ॄ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
  'ॅ': 'e', 'ॉ': 'o',
};

const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'ng',
  च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'ny',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm',
  य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh',
  ष: 'sh', स: 's', ह: 'h', ळ: 'l', ऱ: 'r', ॹ: 'y',
};

const VIRAMA = '्';
const ANUSVARA = 'ं';
const CANDRABINDU = 'ँ';
const VISARGA = 'ः';
const NUKTA = '़';
/** Marks an inherent vowel 'a' so we can drop only true schwas at word ends. */
const INHERENT_A = '\u0001';

const HAS_DEVANAGARI = /[\u0900-\u097F]/;

function titleCaseWord(word: string): string {
  if (!word) return word;
  if (/^\d+$/.test(word)) return word;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function finalizeLatin(chunk: string): string {
  // Drop word-final inherent schwa on stop consonants (Appasaheba → Appasaheb),
  // but keep it after nasals/sonorants (Ramakrishna, Lakshmana).
  return chunk
    .replace(new RegExp(`((?:[kgcjtdtpb]|kh|gh|ch|chh|jh|th|dh|ph|bh|sh))${INHERENT_A}(?=$|[^a-zA-Z])`, 'gi'), '$1')
    .replace(new RegExp(INHERENT_A, 'g'), 'a')
    // Marathi name endings: रामराव → Ramarao (not Ramarava).
    .replace(/rava(?=$|[^a-z])/gi, 'rao');
}

function transliterateDevanagariChunk(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    if (DEVANAGARI_DIGITS[ch]) {
      out += DEVANAGARI_DIGITS[ch];
      i += 1;
      continue;
    }

    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
      i += 1;
      continue;
    }

    if (CONSONANTS[ch]) {
      const base = CONSONANTS[ch];
      i += 1;
      if (text[i] === NUKTA) i += 1;

      if (text[i] === VIRAMA) {
        i += 1;
        out += base;
        continue;
      }

      if (VOWEL_SIGNS[text[i]]) {
        out += base + VOWEL_SIGNS[text[i]];
        i += 1;
      } else {
        out += `${base}${INHERENT_A}`;
      }

      if (text[i] === ANUSVARA || text[i] === CANDRABINDU) {
        out += 'n';
        i += 1;
      } else if (text[i] === VISARGA) {
        out += 'h';
        i += 1;
      }
      continue;
    }

    if (VOWEL_SIGNS[ch] || ch === VIRAMA || ch === ANUSVARA || ch === CANDRABINDU || ch === VISARGA || ch === NUKTA) {
      i += 1;
      continue;
    }

    if (DEVANAGARI_PUNCT.has(ch)) {
      out += ' ';
      i += 1;
      continue;
    }

    // Unknown Devanagari letter: drop rather than leave script in Latin fields.
    if (ch >= '\u0900' && ch <= '\u097F') {
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return finalizeLatin(out);
}

/**
 * Transliterates any Devanagari runs inside a string to Latin English letters.
 * Already-Latin text is left unchanged. Words are title-cased for name fields.
 */
export function transliterateIndicToEnglish(value: string, options: { titleCase?: boolean } = {}): string {
  if (!value || !HAS_DEVANAGARI.test(value)) return value;

  const converted = value.replace(/[\u0900-\u097F]+/g, (chunk) => transliterateDevanagariChunk(chunk));
  const cleaned = converted
    .replace(/\s+/g, ' ')
    .trim();

  if (options.titleCase === false) return cleaned;
  return cleaned
    .split(/(\s+|[-'/])/)
    .map((part) => (/^\s+$/.test(part) || part === '-' || part === "'" || part === '/' ? part : titleCaseWord(part)))
    .join('');
}

export function containsDevanagari(value: string): boolean {
  return HAS_DEVANAGARI.test(value || '');
}
