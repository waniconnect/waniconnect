import { ExtractedProposal } from '../src/biodata-import/biodata-field-catalog';
import { mergeStickyFamilyProposals } from '../src/biodata-import/biodata-family-reconcile';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';
import { isPlausibleCity } from '../src/biodata-import/biodata-person-cues';
import { transliterateIndicToEnglish } from '../src/biodata-import/biodata-transliterate';
import {
  buildTranslationLexicon,
  toEnglishText,
} from '../src/biodata-import/biodata-translation';

const proposal = (path: string, value: string, sourceText: string): ExtractedProposal => ({
  path,
  value,
  confidence: 0.9,
  sourceText,
  warning: null,
});

describe('Gemini-first translation lexicon', () => {
  it('prefers Gemini spelling over mechanical transliteration', () => {
    const lexicon = buildTranslationLexicon([
      proposal(
        'paternalGrandName',
        'Yashwant Taniram Wani (Samnerkar)',
        'कै. यशवंत तानीराम वाणी (सामनेरकर)',
      ),
    ]);

    expect(transliterateIndicToEnglish('सामनेरकर')).not.toBe('Samnerkar');
    expect(toEnglishText('सामनेरकर', lexicon)).toBe('Samnerkar');
    expect(toEnglishText('यशवंत वाणी', lexicon)).toBe('Yashwant Wani');
  });

  it('reuses a whole Gemini phrase when the line was fully translated', () => {
    const lexicon = buildTranslationLexicon([
      proposal('fatherCity', 'Chhatrapati Sambhajinagar', 'छ. संभाजीनगर'),
    ]);

    expect(toEnglishText('छ. संभाजीनगर', lexicon)).toBe('Chhatrapati Sambhajinagar');
  });

  it('falls back to the transliterator word by word for terms Gemini never translated', () => {
    const lexicon = buildTranslationLexicon([
      proposal('fatherName', 'Dilip Wani', 'कै. दिलीप वाणी'),
    ]);

    expect(toEnglishText('दिलीप जळगाव', lexicon)).toBe(
      `Dilip ${transliterateIndicToEnglish('जळगाव')}`,
    );
    expect(toEnglishText('जळगाव', lexicon)).toBe(transliterateIndicToEnglish('जळगाव'));
  });

  it('leaves already-English values untouched', () => {
    const lexicon = buildTranslationLexicon([]);
    expect(toEnglishText('Sanket Wani', lexicon)).toBe('Sanket Wani');
  });

  it('renders sticky OCR family rows with Gemini wording', () => {
    const gemini = [
      proposal(
        'fatherName',
        'Yashwant Taniram Wani (Samnerkar)',
        'वडिलांचे नाव : कै. यशवंत तानीराम वाणी (सामनेरकर)',
      ),
    ];
    const ocrText = 'वडिलांचे नाव : कै. यशवंत तानीराम वाणी (सामनेरकर)';

    const merged = mergeStickyFamilyProposals(gemini, ocrText);
    const values = merged.map((item) => item.value).join(' | ');

    expect(values).not.toMatch(/Samanerakara/i);
  });
});

describe('place demonyms ending in कर/kar are cities', () => {
  it('accepts Samnerkar / सामनेरकर as a city', () => {
    expect(isPlausibleCity('Samnerkar')).toBe(true);
    expect(isPlausibleCity('सामनेरकर')).toBe(true);
  });

  it('still accepts real place names', () => {
    expect(isPlausibleCity('Jalgaon')).toBe(true);
    expect(isPlausibleCity('Chhatrapati Sambhajinagar')).toBe(true);
  });

  it('peels (Samnerkar) from paternalGrandName into paternalGrandCity during normalize', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr', 'en'],
      proposals: [
        proposal(
          'paternalGrandName',
          'Yashwant Taniram Wani (Samnerkar)',
          'कै. यशवंत तानीराम वाणी (सामनेरकर)',
        ),
        proposal('paternalGrandIsDeceased', 'true', 'कै. यशवंत तानीराम वाणी (सामनेरकर)'),
      ],
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'paternalGrandName', value: 'Yashwant Taniram Wani' }),
      expect.objectContaining({ path: 'paternalGrandCity', value: 'Samnerkar' }),
    ]));
  });
});
