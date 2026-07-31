import {
  BIODATA_FIELD_CATALOG,
  resolveBiodataField,
} from '../src/biodata-import/biodata-field-catalog';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';

describe('biodata field registry and normalization', () => {
  it('excludes identity, candidate contact, photos and computed astrology fields', () => {
    for (const path of [
      'candidateFullName',
      'candidateTitle',
      'candidateDateOfBirth',
      'candidateMobile',
      'email',
      'photos',
      'rashi',
      'nakshatra',
      'manglik',
    ]) {
      expect(resolveBiodataField(path)).toBeUndefined();
    }
  });

  it('contains unique sectioned descriptors and resolves indexed rows', () => {
    expect(new Set(BIODATA_FIELD_CATALOG.map((field) => field.path)).size)
      .toBe(BIODATA_FIELD_CATALOG.length);
    expect(BIODATA_FIELD_CATALOG.every((field) => [1, 2, 3, 4].includes(field.section))).toBe(true);
    expect(resolveBiodataField('educations[2].degreeType')?.group).toBe('Education');
    expect(resolveBiodataField('siblings[1].mobile')?.type).toBe('phone');
  });

  it('maps unsupported select values to Other and preserves the original text', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['en'],
      proposals: [{
        path: 'educations[0].degreeType',
        value: 'Bachelor of Design',
        confidence: 0.94,
        sourceText: 'Education: Bachelor of Design',
      }],
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'educations[0].degreeType', value: 'Other' }),
      expect.objectContaining({ path: 'educations[0].degreeTypeOther', value: 'Bachelor of Design' }),
      expect.objectContaining({ path: 'educations[0].level', value: "Graduate/Bachelor's" }),
    ]));
  });

  it('normalizes an identified relative phone and rejects an unassigned candidate phone', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['en'],
      proposals: [
        {
          path: 'fatherMobile',
          value: '98765 43210',
          confidence: 0.98,
          sourceText: 'Father mobile: 98765 43210',
        },
        {
          path: 'siblings[0].mobile',
          value: '91234 56789',
          confidence: 0.7,
          sourceText: 'Mobile: 91234 56789',
        },
      ],
    });

    expect(normalized.proposals).toEqual([
      expect.objectContaining({ path: 'fatherMobile', value: '+919876543210' }),
    ]);
  });

  it('keeps repeatable row indices separate', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [
        { path: 'educations[0].degreeType', value: 'MBA', confidence: 0.9, sourceText: 'MBA' },
        { path: 'educations[1].degreeType', value: 'B.Com', confidence: 0.9, sourceText: 'B.Com' },
      ],
    });
    expect(normalized.proposals.map((proposal) => proposal.path)).toEqual([
      'educations[0].degreeType',
      'educations[1].degreeType',
      'educations[0].level',
      'educations[1].level',
    ]);
  });

  it('normalizes height and Indian income into DTO-friendly values', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['en'],
      proposals: [
        { path: 'birthTime', value: '7:35 PM', confidence: 0.9, sourceText: 'Birth time 7:35 PM' },
        { path: 'height', value: '175 cm', confidence: 0.9, sourceText: 'Height 175 cm' },
        { path: 'annualIncome', value: '₹ 12 lakh', confidence: 0.9, sourceText: 'Income ₹ 12 lakh' },
      ],
    });
    expect(normalized.proposals.find((p) => p.path === 'birthTime')?.value).toBe('07:35 PM');
    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'height', value: `5'9"` }),
      expect.objectContaining({ path: 'annualIncome', value: '1200000' }),
      expect.objectContaining({ path: 'annualIncomeCurrency', value: 'INR' }),
    ]));
  });

  it('normalizes LPA income phrases into absolute rupees', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['en'],
      proposals: [
        { path: 'annualIncome', value: '14 LPA', confidence: 0.9, sourceText: 'Income 14 LPA' },
      ],
    });
    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'annualIncome', value: '1400000' }),
    ]));
  });

  it('keeps paternalGrandMobile when source is only the name remainder without आजोबा', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [
        {
          path: 'paternalGrandName',
          value: 'Dattatraya Vaman Bhamare',
          confidence: 0.92,
          sourceText: 'श्री. दत्तात्रय वामन भामरे, (९४२१६३९०५३ )',
        },
        {
          path: 'paternalGrandMobile',
          value: '+919421639053',
          confidence: 0.92,
          sourceText: 'श्री. दत्तात्रय वामन भामरे, (९४२१६३९०५३ )',
        },
      ],
    }, {
      ocrText: 'आजोबा\nश्री. दत्तात्रय वामन भामरे, (९४२१६३९०५३ )',
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'paternalGrandMobile', value: '+919421639053' }),
    ]));
  });

  it('keeps motherMobile when source is only the name remainder without आई heading', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [
        {
          path: 'motherName',
          value: 'Ratna Suhas Bhamare',
          confidence: 0.92,
          sourceText: 'सौ. रत्ना सुहास भामरे (गृहिणी) (९१३०३१८६९२ )',
        },
        {
          path: 'motherMobile',
          value: '+919130318692',
          confidence: 0.92,
          sourceText: 'सौ. रत्ना सुहास भामरे (गृहिणी) (९१३०३१८६९२ )',
        },
      ],
    }, {
      ocrText: 'आईचे नांव : सौ. रत्ना सुहास भामरे (गृहिणी) (९१३०३१८६९२ )',
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'motherMobile', value: '+919130318692' }),
    ]));
  });

  it('maps Marathi kinship headings and Devanagari relative phones to exact family categories', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [
        { path: 'fatherName', value: 'Sudhir Bhamre', confidence: 0.9, sourceText: 'वडिलांचे नाव : श्री. सुधीर भामरे' },
        { path: 'fatherMobile', value: '९८७६५४३२१०', confidence: 0.9, sourceText: '(९८७६५४३२१०)' },
        { path: 'motherName', value: 'Lata Bhamre', confidence: 0.9, sourceText: 'आईचे नाव : सौ. लता भामरे' },
        { path: 'motherMobile', value: '९८२३४५६७८९', confidence: 0.9, sourceText: '(९८२३४५६७८९)' },
        { path: 'relatives[0].name', value: 'Sanjay Bhamre', confidence: 0.9, sourceText: 'काकाश्री : श्री. संजय भामरे' },
        { path: 'relatives[0].category', value: 'Paternal Uncle', confidence: 0.9, sourceText: 'काकाश्री' },
        { path: 'relatives[0].mobile', value: '९७६५४३२१०९', confidence: 0.9, sourceText: '(९७६५४३२१०९)' },
        { path: 'relatives[1].name', value: 'Vijay Patil', confidence: 0.9, sourceText: 'मामाश्री : श्री. विजय पाटील' },
        { path: 'relatives[1].mobile', value: '९१२३४५६७८९', confidence: 0.9, sourceText: '(९१२३४५६७८९)' },
        { path: 'relatives[2].name', value: 'Jayprakash Musale', confidence: 0.9, sourceText: 'फुवाश्री : श्री. जयप्रकाश मुसळे' },
        { path: 'relatives[2].mobile', value: '९९८७६५४३२१', confidence: 0.9, sourceText: '(९९८७६५४३२१)' },
        { path: 'relatives[3].name', value: 'Madan Kothawade', confidence: 0.9, sourceText: 'मावसाश्री : श्री. मदन कोठावडे' },
        { path: 'relatives[3].mobile', value: '९४२३४५६७८९', confidence: 0.9, sourceText: '(९४२३४५६७८९)' },
        { path: 'siblings[1].type', value: 'Sister', confidence: 0.7, sourceText: 'मावसाश्री :' },
        { path: 'siblings[1].name', value: 'Madan Kothawade', confidence: 0.7, sourceText: 'श्री. मदन कोठावडे' },
        { path: 'siblings[1].mobile', value: '९४२३४५६७८९', confidence: 0.7, sourceText: '(९४२३४५६७८९)' },
      ],
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'fatherMobile', value: '+919876543210' }),
      expect.objectContaining({ path: 'motherMobile', value: '+919823456789' }),
      expect.objectContaining({ path: 'relatives[0].category', value: 'KAKA' }),
      expect.objectContaining({ path: 'relatives[0].mobile', value: '+919765432109' }),
      expect.objectContaining({ path: 'relatives[1].category', value: 'MAMA' }),
      expect.objectContaining({ path: 'relatives[1].mobile', value: '+919123456789' }),
      expect.objectContaining({ path: 'relatives[2].category', value: 'FUVA' }),
      expect.objectContaining({ path: 'relatives[2].mobile', value: '+919987654321' }),
      expect.objectContaining({ path: 'relatives[3].category', value: 'MAVSA' }),
      expect.objectContaining({ path: 'relatives[3].mobile', value: '+919423456789' }),
    ]));
    expect(normalized.proposals.some((proposal) => proposal.path.startsWith('siblings[1].'))).toBe(false);
  });

  it('gives specific parent-side phrases priority over the generic Kaka honorific', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [
        {
          path: 'relatives[0].name',
          value: 'Rajesh Patil',
          confidence: 0.95,
          sourceText: 'मावशीचे पती (काका) : श्री. राजेश पाटील',
        },
        {
          path: 'relatives[1].name',
          value: 'Suresh Patil',
          confidence: 0.95,
          sourceText: 'आत्याचे पती (काका) : श्री. सुरेश पाटील',
        },
      ],
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'relatives[0].category', value: 'MAVSA' }),
      expect.objectContaining({ path: 'relatives[1].category', value: 'FUVA' }),
    ]));
  });

  it('marks an unresolved relative row for confirmation instead of silently accepting Other', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['en'],
      proposals: [{
        path: 'relatives[0].name',
        value: 'Family Contact',
        confidence: 0.95,
        sourceText: 'Family contact: Family Contact',
      }],
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({
        path: 'relatives[0].category',
        value: 'CUSTOM',
        warning: expect.stringContaining('unresolved'),
      }),
      expect.objectContaining({
        path: 'relatives[0].customRelation',
        value: '',
      }),
      expect.objectContaining({
        path: 'relatives[0].name',
        confidence: 0.55,
        warning: expect.stringContaining('unresolved'),
      }),
    ]));
  });

  it('fills a missing sibling occupation from its continuation-line context', () => {
    const sourceText = [
      'चि. अथर्व संजय वाणी मो. ७६२०२२४३४१',
      'B.E. (AI & DS) Software Engineer',
      'Supply Wisdom, Bengaluru',
    ].join('\n');
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr', 'en'],
      proposals: [
        { path: 'siblings[0].type', value: 'BROTHER', confidence: 0.9, sourceText },
        { path: 'siblings[0].name', value: 'Atharva Sanjay Wani', confidence: 0.9, sourceText },
        { path: 'siblings[0].education', value: 'B.E. (AI & DS)', confidence: 0.9, sourceText },
      ],
    });

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({
        path: 'siblings[0].occupation',
        value: 'Software Engineer Supply Wisdom',
      }),
    ]));
  });
});
