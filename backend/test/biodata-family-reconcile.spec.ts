import { readFileSync } from 'fs';
import { join } from 'path';
import {
  inferHonorificTitle,
  mergeStickyFamilyProposals,
  parseStickyFamilySections,
  proposalsFromStickyFamilySections,
} from '../src/biodata-import/biodata-family-reconcile';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';

const fixture = readFileSync(
  join(__dirname, 'fixtures/biodata/sticky-family-marathi.txt'),
  'utf8',
);

describe('sticky Marathi family reconciliation', () => {
  it('maps कै. on आईचे नांव lines to motherIsDeceased (not motherTitle)', () => {
    const proposals = proposalsFromStickyFamilySections(
      'आईचे नांव : कै. रत्ना सुहास भामरे (गृहिणी) (९१३०३१८६९२ )',
    );
    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'motherName', value: expect.stringMatching(/Ratna|रत्ना/i) }),
      expect.objectContaining({ path: 'motherOccupation', value: 'Homemaker' }),
      expect.objectContaining({ path: 'motherMobile', value: '+919130318692' }),
      expect.objectContaining({ path: 'motherIsDeceased', value: 'true' }),
    ]));
    expect(proposals.some((item) => item.path === 'motherTitle')).toBe(false);
    expect(inferHonorificTitle('आईचे नांव : कै. रत्ना सुहास भामरे')).toBe('Late.');
  });

  it('keeps सौ. as name-only (no motherTitle proposal)', () => {
    const proposals = proposalsFromStickyFamilySections(
      'आईचे नांव : सौ. रत्ना सुहास भामरे (गृहिणी) (९१३०३१८६९२ )',
    );
    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'motherName', value: expect.stringMatching(/Ratna|रत्ना/i) }),
    ]));
    expect(proposals.some((item) => item.path === 'motherTitle')).toBe(false);
    expect(inferHonorificTitle('आईचे नांव : सौ. रत्ना सुहास भामरे')).toBe('Smt. ');
  });

  it('maps Brother-in-law as a spouse heading, not a Brother sibling heading', () => {
    const ocr = [
      'Sister (Married)',
      'Dr. Vrushali Badhan Bagad (MBBS, MD Medicine, DNB Medicine)',
      'Brother-in-law',
      'Dr. Aniket Anil Bagad (MBBS, DNB Orthopaedics)',
    ].join('\n');
    const sections = parseStickyFamilySections(ocr);
    expect(sections.some((section) => section.kind === 'BROTHER_IN_LAW')).toBe(true);
    expect(sections.some((section) => section.kind === 'BROTHER')).toBe(false);

    const proposals = proposalsFromStickyFamilySections([
      'बहिण :',
      'सौ. वृषाली बाधान बगाड',
      'Brother-in-law',
      'Dr. Aniket Anil Bagad (MBBS, DNB Orthopaedics)',
    ].join('\n'));
    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'siblings[0].type', value: 'SISTER' }),
      expect.objectContaining({ path: 'siblings[0].isMarried', value: 'true' }),
      expect.objectContaining({ path: 'siblings[0].spouseName', value: expect.stringMatching(/Aniket/i) }),
    ]));
    expect(proposals.some((item) => item.path === 'siblings[1].type' && item.value === 'BROTHER')).toBe(false);
  });

  it('splits two Kakas joined on one OCR line into two people', () => {
    const ocr = [
      'काकाश्री',
      'श्री. संजय दत्तात्रय भामरे, अमळनेर (९४२३९०२९९५) श्री. सुनिल दत्तात्रय भामरे, पुणे (९४२३००९६११)',
    ].join('\n');
    const sections = parseStickyFamilySections(ocr);
    const kaka = sections.find((section) => section.kind === 'KAKA');
    expect(kaka?.people).toHaveLength(2);
    expect(kaka?.people.map((person) => person.name).join(' | ')).toMatch(/Sanjay|संजय/i);
    expect(kaka?.people.map((person) => person.name).join(' | ')).toMatch(/Sunil|सुनिल/i);
    expect(kaka?.people.map((person) => person.city).join(' | ')).toMatch(/Amalner|अमळनेर/i);
    expect(kaka?.people.map((person) => person.city).join(' | ')).toMatch(/Pune|पुणे/i);
    expect(kaka?.people.map((person) => person.mobile)).toEqual(
      expect.arrayContaining(['+919423902995', '+919423009611']),
    );

    const proposals = proposalsFromStickyFamilySections(ocr);
    const kakaNames = proposals
      .filter((item) => item.path.endsWith('.category') && item.value === 'KAKA')
      .map((item) => {
        const index = item.path.match(/relatives\[(\d+)]/)?.[1];
        return proposals.find((row) => row.path === `relatives[${index}].name`)?.value;
      });
    expect(kakaNames).toHaveLength(2);
  });

  it('parses sticky kinship sections with multiple people under one heading', () => {
    const sections = parseStickyFamilySections(fixture);
    const byKind = Object.fromEntries(sections.map((section) => [section.kind, section.people.length]));

    expect(byKind.FATHER).toBe(1);
    expect(byKind.MOTHER).toBe(1);
    expect(byKind.AJOBBA).toBe(2);
    expect(byKind.AAJOL).toBe(1);
    expect(byKind.PALAK_AAJOL).toBe(1);
    expect(byKind.KAKA).toBe(2);
    expect(byKind.FUVA).toBe(2);
    expect(byKind.MAMA).toBe(1);
    expect(byKind.MAVSA).toBe(1);
    expect(byKind.BROTHER).toBeGreaterThanOrEqual(1);
  });

  it('maps Fuva people including भाऊ श्री honorific as FUVA, not brother title', () => {
    const proposals = proposalsFromStickyFamilySections(fixture, {
      fatherName: 'एकनाथ शेंडे',
    });

    const fuvaNames = proposals
      .filter((item) => /^relatives\[\d+]\.category$/.test(item.path) && item.value === 'FUVA')
      .map((item) => {
        const index = item.path.match(/relatives\[(\d+)]/)?.[1];
        return proposals.find((row) => row.path === `relatives[${index}].name`)?.value;
      });

    expect(fuvaNames).toEqual(expect.arrayContaining([
      expect.stringMatching(/राजेंद्र|Rajendra/i),
      expect.stringMatching(/प्रदीप|Pradeep|Pradip/i),
    ]));
    expect(proposals.some((item) => item.path.endsWith('.category') && item.value === 'FUVA')).toBe(true);
    expect(fuvaNames.every((name) => !/^भाऊ/.test(String(name)))).toBe(true);
  });

  it('fills grandparents and sends extras/palak to Other with English labels', () => {
    const proposals = proposalsFromStickyFamilySections(fixture, {
      fatherName: 'एकनाथ शेंडे',
    });

    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'paternalGrandName', value: expect.stringMatching(/Ramara[ow]|Ramarawa|रामराव/i) }),
      expect.objectContaining({ path: 'maternalGrandName', value: expect.stringMatching(/Ganapat|Ganpat|गणपत/i) }),
      expect.objectContaining({
        path: expect.stringMatching(/^relatives\[\d+]\.customRelation$/),
        value: 'Paternal grandfather',
      }),
      expect.objectContaining({
        path: expect.stringMatching(/^relatives\[\d+]\.customRelation$/),
        value: 'Guardian (maternal side)',
      }),
    ]));
  });

  it('treats First+FatherFirst+Surname as brother and others as cousin', () => {
    const proposals = proposalsFromStickyFamilySections(fixture, {
      fatherName: 'एकनाथ शेंडे',
    });

    const brotherNames = proposals
      .filter((item) => /^siblings\[\d+]\.type$/.test(item.path) && item.value === 'BROTHER')
      .map((item) => {
        const index = item.path.match(/siblings\[(\d+)]/)?.[1];
        return proposals.find((row) => row.path === `siblings[${index}].name`)?.value;
      });
    const cousins = proposals.filter((item) => item.value === 'Cousin');

    expect(brotherNames.some((name) => /अमित|Amit/i.test(String(name)))).toBe(true);
    expect(cousins.length).toBeGreaterThanOrEqual(1);
  });

  it('splits यजमान into sister + spouse and attaches सासरे / भावाचे सासरे', () => {
    const proposals = proposalsFromStickyFamilySections(fixture, {
      fatherName: 'एकनाथ शेंडे',
    });

    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({
        path: expect.stringMatching(/^siblings\[\d+]\.name$/),
        value: expect.stringMatching(/उत्कर्षा|Utkarsha/i),
      }),
      expect.objectContaining({
        path: expect.stringMatching(/^siblings\[\d+]\.spouseName$/),
        value: expect.stringMatching(/सुजीत|Sujit/i),
      }),
      expect.objectContaining({
        path: expect.stringMatching(/^siblings\[\d+]\.filName$/),
        value: expect.stringMatching(/रमेश|Ramesh/i),
      }),
      expect.objectContaining({
        path: expect.stringMatching(/^siblings\[\d+]\.filName$/),
        value: expect.stringMatching(/अनिल|Anil/i),
      }),
    ]));
  });

  it('maps निमंत्रण पत्ता to Invitation Address and व्यवसाय to father occupation', () => {
    const proposals = proposalsFromStickyFamilySections(fixture);

    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'addresses[0].label', value: 'Invitation Address' }),
      expect.objectContaining({ path: 'addresses[0].line1', value: expect.stringMatching(/Shiwajinagar|Shivajinagar|Ghar|Home|12/i) }),
      expect.objectContaining({ path: 'addresses[0].pincode', value: '411005' }),
      expect.objectContaining({ path: 'fatherOccupation', value: expect.stringMatching(/Kirana|kirana/i) }),
    ]));
  });

  it('merges sticky OCR over incomplete Gemini relatives during normalize', () => {
    const normalized = normalizeBiodataDraft({
      detectedLanguages: ['mr'],
      proposals: [
        { path: 'height', value: `5'6"`, confidence: 0.9, sourceText: 'Height 5\'6"' },
        {
          path: 'relatives[0].name',
          value: 'Someone',
          confidence: 0.5,
          sourceText: 'unknown',
        },
      ],
    }, { ocrText: fixture });

    const categories = normalized.proposals
      .filter((item) => /^relatives\[\d+]\.category$/.test(item.path))
      .map((item) => item.value);

    expect(normalized.proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'height', value: `5'6"` }),
      expect.objectContaining({ path: 'addresses[0].label', value: 'Invitation Address' }),
      expect.objectContaining({ path: 'addresses[0].city', value: expect.stringMatching(/Pune|Puna/i) }),
      expect.objectContaining({ path: 'addresses[0].state', value: expect.stringMatching(/Maharashtra/i) }),
    ]));
    expect(categories).toEqual(expect.arrayContaining(['KAKA', 'FUVA', 'MAMA', 'MAVSA']));
    expect(normalized.proposals.some((item) => item.path === 'relatives[0].name' && item.value === 'Someone')).toBe(false);
  });

  it('keeps Gemini proposals when OCR has no sticky family headings', () => {
    const merged = mergeStickyFamilyProposals([
      { path: 'fatherName', value: 'Test Father', confidence: 0.9, sourceText: 'Father' },
    ], 'Education MBA\nHeight 5\'8"');

    expect(merged).toEqual([
      expect.objectContaining({ path: 'fatherName', value: 'Test Father' }),
    ]);
  });

  it('ignores two-column personal-detail noise and maps Ashwin-style family correctly', () => {
    const ashwin = readFileSync(
      join(__dirname, 'fixtures/biodata/ashwin-two-column-family.txt'),
      'utf8',
    );
    const proposals = proposalsFromStickyFamilySections(ashwin, {
      fatherName: 'भूषण लक्ष्मण शिरुडे',
    });
    const names = proposals
      .filter((item) => /(?:\.name|Name)$/.test(item.path))
      .map((item) => item.value);

    expect(names).not.toEqual(expect.arrayContaining([
      expect.stringMatching(/रक्त|उंची|शिक्षण|B\.Tech|AMCOR|वेतन|सुट्टी|Analyst|Manager|Glenmark|Thermax|अनुरुप|अपेक्षा/i),
    ]));
    expect(proposals).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'paternalGrandName', value: expect.stringMatching(/Appasaheb|आप्पासाहेब/i) }),
      expect.objectContaining({ path: 'maternalGrandName', value: expect.stringMatching(/Nanasaheb|नानासाहेब/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.category$/), value: 'KAKA' }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.name$/), value: expect.stringMatching(/Prabhakar|प्रभाकर/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.category$/), value: 'FUVA' }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.name$/), value: expect.stringMatching(/Rajendra|राजेंद्र|राजेन्द्र/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.category$/), value: 'MAMA' }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.name$/), value: expect.stringMatching(/Prasad|प्रसाद/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.category$/), value: 'MAVSA' }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.name$/), value: expect.stringMatching(/Gajanan|गजानन/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^relatives\[\d+]\.customRelation$/), value: 'Cousin' }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.name$/), value: expect.stringMatching(/Priyanka|प्रियंका/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.education$/), value: expect.stringMatching(/M\.?\s*E|E\s*&\s*TC/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.spouseName$/), value: expect.stringMatching(/Rahul|राहुल/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.spouseEducation$/), value: expect.stringMatching(/M\.?\s*Tech|Civil/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.filName$/), value: expect.stringMatching(/Chandrakant|चंद्रकांत|चन्द्रकान्त/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.name$/), value: expect.stringMatching(/Nikita|निकिता/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.spouseName$/), value: expect.stringMatching(/Anish|अनिश/i) }),
      expect.objectContaining({ path: expect.stringMatching(/^siblings\[\d+]\.filName$/), value: expect.stringMatching(/Awinash|Avinash|अविनाश/i) }),
    ]));
    expect(proposals.some((item) => /\.city$/i.test(item.path) && /E\s*&\s*TC/i.test(item.value))).toBe(false);
    expect(proposals.find((item) => item.path === 'paternalGrandName')?.value).toBeTruthy();
    expect(proposals.filter((item) => item.path.endsWith('.category') && item.value === 'MAMA')).toHaveLength(1);
    expect(proposals.filter((item) => item.path.endsWith('.category') && item.value === 'MAVSA')).toHaveLength(1);
  });

  it('keeps Gemini family rows when sticky OCR is dominated by noise', () => {
    const noisy = [
      'आजोबा :-',
      'रक्त गट :- B+ ve',
      'उंची :- 5\'6"',
      'शिक्षण :- B.Tech',
      'नोकरी :- AMCOR',
      'काका :-',
      'पदनाम :- Analyst',
      'वार्षिक वेतन :- 26 लाख',
    ].join('\n');
    const merged = mergeStickyFamilyProposals([
      {
        path: 'relatives[0].category',
        value: 'KAKA',
        confidence: 0.9,
        sourceText: 'काका कै. प्रभाकर',
      },
      {
        path: 'relatives[0].name',
        value: 'प्रभाकर लक्ष्मण शिरुडे',
        confidence: 0.9,
        sourceText: 'काका कै. प्रभाकर लक्ष्मण शिरुडे',
      },
    ], noisy);

    expect(merged).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'relatives[0].name', value: 'प्रभाकर लक्ष्मण शिरुडे' }),
    ]));
    expect(merged.some((item) => /रक्त|उंची|B\.Tech|AMCOR|Analyst|वेतन/.test(item.value))).toBe(false);
  });

  it('does not leak Late Kaka Dilip into motherIsDeceased/motherCity when Gemini mother is Shobha', () => {
    // Two-column / OCR order quirk: Dilip lands first under Mother heading.
    const ocrText = [
      'वडिलांचे नांव :',
      'श्री. संजय यशवंत वाणी',
      'आईचे नांव :',
      'कै. दिलीप यशवंत वाणी, छ. संभाजीनगर',
      'सौ. शोभा संजय वाणी, (गृहिणी) मो. : ९०२८५३१७५८',
      'काकाश्री :',
      'श्री. विवेक यशवंत वाणी, छ. संभाजीनगर मो. : ९९२३१७६४६३',
      'भाऊ:',
      'चि. अथर्व संजय वाणी मो. : ७६२०२२४३४१',
    ].join('\n');

    const gemini = [
      { path: 'fatherName', value: 'Sanjay Yashwant Wani', confidence: 0.9, sourceText: 'श्री. संजय यशवंत वाणी' },
      { path: 'motherName', value: 'Shobha Sanjay Wani', confidence: 0.9, sourceText: 'सौ. शोभा संजय वाणी' },
      { path: 'motherOccupation', value: 'Homemaker', confidence: 0.9, sourceText: 'सौ. शोभा संजय वाणी, (गृहिणी)' },
      { path: 'motherMobile', value: '9028531758', confidence: 0.9, sourceText: 'सौ. शोभा संजय वाणी' },
      { path: 'relatives[0].category', value: 'KAKA', confidence: 0.9, sourceText: 'काकाश्री' },
      { path: 'relatives[0].name', value: 'Dilip Yashwant Wani', confidence: 0.9, sourceText: 'कै. दिलीप यशवंत वाणी' },
      { path: 'relatives[0].isDeceased', value: 'true', confidence: 0.9, sourceText: 'कै. दिलीप यशवंत वाणी' },
      { path: 'siblings[0].type', value: 'BROTHER', confidence: 0.9, sourceText: 'भाऊ' },
      { path: 'siblings[0].name', value: 'Atharva Sanjay Wani', confidence: 0.9, sourceText: 'चि. अथर्व संजय वाणी' },
    ];

    // Sticky alone would wrongly treat Dilip as mother (first person under heading).
    const stickyOnly = proposalsFromStickyFamilySections(ocrText);
    expect(stickyOnly.find((item) => item.path === 'motherName')?.value).toMatch(/Dilip|दिलीप/i);
    expect(stickyOnly.some((item) => item.path === 'motherIsDeceased' && item.value === 'true')).toBe(true);

    const normalized = normalizeBiodataDraft(
      { detectedLanguages: ['mr', 'en'], proposals: gemini },
      { ocrText },
    );

    expect(normalized.proposals.find((item) => item.path === 'motherName')?.value).toMatch(/Shobha/i);
    expect(normalized.proposals.some((item) => item.path === 'motherIsDeceased' && item.value === 'true')).toBe(false);
    expect(
      normalized.proposals.some((item) => (
        item.path === 'motherCity'
        && /Dilip|दिलीप|Sanbhajinagara|Sambhajinagar/i.test(`${item.value} ${item.sourceText}`)
      )),
    ).toBe(false);
    expect(normalized.proposals.find((item) => item.path === 'motherMobile')?.value).toMatch(/9028531758/);
  });
});
