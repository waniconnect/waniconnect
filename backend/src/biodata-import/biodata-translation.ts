/**
 * Gemini-first English rendering for biodata values.
 *
 * Gemini already returns human-quality English for everything it reads (nameEnglish,
 * cityEnglish, occupationEnglish...). Sticky-OCR proposals are still raw Devanagari, so
 * running them through the mechanical transliterator yields spellings like "Samanerakara"
 * where Gemini said "Samnerkar". We therefore harvest Gemini's own wording into a lexicon
 * and use `transliterateIndicToEnglish` only for words Gemini never produced English for.
 */

import { ExtractedProposal } from './biodata-field-catalog';
import { containsDevanagari, transliterateIndicToEnglish } from './biodata-transliterate';

export type TranslationLexicon = Map<string, string>;

/** Honorifics and field labels carry no translation signal, so they never take part in alignment. */
const IGNORED_TOKEN = /^(?:कै|श्री|सौ|चि|कु|डॉ|इंजी|मो|मोबाईल|मोबाइल|नं|नाव|late|lt|shri|smt|sau|chi|ku|dr|mr|mrs|ms|er|decd|mob|mobile|no|ph)$/i;

const MIN_ALIGNMENT_SCORE = 0.7;

function stripEdgePunctuation(token: string): string {
  return String(token || '')
    .replace(/^[^\p{L}\p{N}]+/u, '')
    .replace(/[^\p{L}\p{N}]+$/u, '');
}

function lexiconKey(value: string): string {
  return String(value || '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function meaningfulTokens(text: string): string[] {
  return String(text || '')
    .split(/\s+/)
    .map(stripEdgePunctuation)
    .filter((token) => token && !IGNORED_TOKEN.test(token));
}

/**
 * Vowel-free spelling skeleton so transliterator output and Gemini spelling of the same
 * word compare equal: "Samanerakara" and "Samnerkar" both reduce to "smnrkr".
 */
function consonantSkeleton(word: string): string {
  return String(word || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '')
    .replace(/w/g, 'v')
    .replace(/ph/g, 'f')
    .replace(/[aeiou]/g, '')
    .replace(/(.)\1+/g, '$1');
}

function tokenSimilarity(indicToken: string, englishToken: string): number {
  const left = consonantSkeleton(transliterateIndicToEnglish(indicToken, { titleCase: false }));
  const right = consonantSkeleton(englishToken);
  if (!left || !right) return left === right ? 1 : 0;
  if (left === right) return 1;
  const shorter = left.length <= right.length ? left : right;
  const longer = left.length <= right.length ? right : left;
  if (shorter.length >= 3 && longer.startsWith(shorter)) return 0.8;
  if (left[0] === right[0] && shorter.length >= 2 && longer.includes(shorter)) return 0.6;
  return left[0] === right[0] ? 0.3 : 0;
}

/**
 * Pairs the Devanagari words of a source line with the English words Gemini returned for it.
 * The English value is usually a slice of the line (a name inside a longer row), so we slide a
 * window of the same length across the Indic tokens and keep the best-scoring placement.
 */
function alignTokens(source: string, value: string): Array<[string, string]> {
  const indicTokens = meaningfulTokens(source).filter(containsDevanagari);
  const englishTokens = meaningfulTokens(value)
    .filter((token) => !containsDevanagari(token) && /[A-Za-z]/.test(token));
  if (!indicTokens.length || !englishTokens.length) return [];
  if (englishTokens.length > indicTokens.length) return [];

  let bestStart = -1;
  let bestScore = 0;
  for (let start = 0; start + englishTokens.length <= indicTokens.length; start += 1) {
    let total = 0;
    for (let index = 0; index < englishTokens.length; index += 1) {
      total += tokenSimilarity(indicTokens[start + index], englishTokens[index]);
    }
    const score = total / englishTokens.length;
    if (score > bestScore) {
      bestScore = score;
      bestStart = start;
    }
  }
  if (bestStart < 0 || bestScore < MIN_ALIGNMENT_SCORE) return [];
  return englishTokens.map((english, index) => [indicTokens[bestStart + index], english]);
}

/** Harvests Devanagari→English pairs from Gemini proposals (value is English, sourceText is the Indic line). */
export function buildTranslationLexicon(proposals: ExtractedProposal[] = []): TranslationLexicon {
  const lexicon: TranslationLexicon = new Map();

  const remember = (indic: string, english: string) => {
    const key = lexiconKey(indic);
    const clean = stripEdgePunctuation(english).replace(/\s+/g, ' ').trim();
    if (!key || !clean || containsDevanagari(clean)) return;
    if (!lexicon.has(key)) lexicon.set(key, clean);
  };

  for (const proposal of proposals) {
    const value = String(proposal?.value || '').trim();
    const source = String(proposal?.sourceText || '').trim();
    if (!value || !source) continue;
    if (containsDevanagari(value) || !containsDevanagari(source)) continue;
    if (/^(?:true|false)$/i.test(value)) continue;

    const sourceTokens = meaningfulTokens(source);
    const valueTokens = meaningfulTokens(value);
    // Only treat the whole line as one phrase when Gemini translated (almost) all of it.
    if (sourceTokens.length <= valueTokens.length + 1) remember(source, value);
    for (const [indic, english] of alignTokens(source, value)) remember(indic, english);
  }

  return lexicon;
}

/**
 * Renders a value in English, preferring Gemini's own spelling per word and falling back to
 * mechanical transliteration only for words the lexicon does not cover.
 */
export function toEnglishText(
  value: string,
  lexicon?: TranslationLexicon,
  options: { titleCase?: boolean } = {},
): string {
  const text = String(value ?? '');
  if (!containsDevanagari(text)) return text;

  if (lexicon?.size) {
    const phrase = lexicon.get(lexiconKey(text));
    if (phrase) return phrase;
  }

  const rendered = text.replace(/\S+/g, (token) => {
    if (!containsDevanagari(token)) return token;
    const core = stripEdgePunctuation(token);
    const english = core ? lexicon?.get(lexiconKey(core)) : undefined;
    if (!english) return token;
    const start = token.indexOf(core);
    const prefix = token.slice(0, start);
    const suffix = token.slice(start + core.length);
    return `${prefix}${english}${suffix}`;
  });

  return transliterateIndicToEnglish(rendered, options);
}
