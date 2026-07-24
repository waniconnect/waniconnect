import { transliterateIndicToEnglish } from '../src/biodata-import/biodata-transliterate';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';

describe('Devanagari to English transliteration', () => {
  it('transliterates Marathi person names to Latin script', () => {
    expect(transliterateIndicToEnglish('आप्पासाहेब लक्ष्मण रामकृष्ण वाणी')).toMatch(/Appasaheb/i);
    expect(transliterateIndicToEnglish('आप्पासाहेब लक्ष्मण रामकृष्ण वाणी')).toMatch(/Vani/i);
    expect(transliterateIndicToEnglish('आप्पासाहेब लक्ष्मण रामकृष्ण वाणी')).not.toMatch(/[\u0900-\u097F]/);
    // Match common English spelling (Google-style), not "Wasant".
    expect(transliterateIndicToEnglish('वसंत काशिनाथ पाखले')).toBe('Vasant Kashinath Pakhale');
  });

  it('leaves already-English text unchanged', () => {
    expect(transliterateIndicToEnglish('Usha Bhushan Shirude')).toBe('Usha Bhushan Shirude');
  });

  it('normalizes sticky Marathi family names into English for the review modal', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [],
    }, {
      ocrText: [
        'आजोबा :-',
        'कै. आप्पासाहेब लक्ष्मण रामकृष्ण वाणी',
        'आईचे नाव :- सौ. उषा भूषण शिरुडे',
      ].join('\n'),
    });

    const grandName = normalized.proposals.find((item) => item.path === 'paternalGrandName')?.value || '';
    const motherName = normalized.proposals.find((item) => item.path === 'motherName')?.value || '';

    expect(grandName).toMatch(/Appasaheb/i);
    expect(grandName).not.toMatch(/[\u0900-\u097F]/);
    expect(motherName).toMatch(/Usha|usha/i);
    expect(motherName).not.toMatch(/[\u0900-\u097F]/);
  });
});
