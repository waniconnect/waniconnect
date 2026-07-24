import {
  documentToOcrText,
  parseGeminiBiodataDocument,
  proposalsFromGeminiDocument,
} from '../src/biodata-import/biodata-gemini-document';
import { normalizeBiodataDraft } from '../src/biodata-import/biodata-normalization';
import {
  dedupeParentheticalText,
  hardenFamilyPerson,
  isLikelyPersonName,
  isPlausibleCity,
  repairNameEnglish,
} from '../src/biodata-import/biodata-person-cues';

describe('gemini biodata document mapper', () => {
  test('maps Mama/Fuva/Lt/dash-city style structured people through normalize', () => {
    const doc = parseGeminiBiodataDocument({
      detectedLanguages: ['mr', 'en'],
      personal: {},
      contact: {},
      lines: [
        { original: 'वडिलांचे नांव : श्री. संजय यशवंत वाणी', english: "Father's name : Shri. Sanjay Yashwant Wani", section: 'FAMILY' },
        { original: 'मामा : श्री. विजय शरद बधान, ठाणे (प.) मो. : ९२२१६७०८४८', english: 'Mama : Shri. Vijay Sharad Badhan, Thane (W) Mob. 9221670848', section: 'FAMILY' },
      ],
      family: [
        {
          headingOriginal: 'वडिलांचे नांव',
          headingEnglish: "Father's name",
          relation: 'FATHER',
          people: [{
            original: 'श्री. संजय यशवंत वाणी',
            title: 'Shri. ',
            nameEnglish: 'Sanjay Yashwant Wani',
          }],
        },
        {
          headingOriginal: 'फुआश्री',
          headingEnglish: 'Fuashri',
          relation: 'FUVA',
          people: [{
            original: 'कै. सुभाष विठ्ठल महालपूरे, गोंदेगांव',
            title: 'Late.',
            nameEnglish: 'Subhash Vitthal Mahalpure',
            cityEnglish: 'Gondegaon',
            isDeceased: true,
          }],
        },
        {
          headingOriginal: 'मामा',
          headingEnglish: 'Mama',
          relation: 'MAMA',
          people: [{
            original: 'श्री. विजय शरद बधान, ठाणे (प.) मो. : ९२२१६७०८४८',
            title: 'Shri. ',
            nameEnglish: 'Vijay Sharad Badhan',
            cityEnglish: 'Thane',
            mobile: '9221670848',
          }],
        },
      ],
    });

    const ocrText = documentToOcrText(doc);
    expect(ocrText).toContain('वडिलांचे नांव');
    expect(ocrText).toContain('मामा');

    const draft = normalizeBiodataDraft({
      detectedLanguages: doc.detectedLanguages,
      proposals: proposalsFromGeminiDocument(doc),
    }, { ocrText });

    expect(draft.proposals.find((p) => p.path === 'fatherName')?.value).toMatch(/Sanjay/i);
    expect(draft.proposals.some((p) => p.path.endsWith('.category') && p.value === 'FUVA')).toBe(true);
    expect(draft.proposals.some((p) => p.path.endsWith('.category') && p.value === 'MAMA')).toBe(true);
    expect(draft.proposals.some((p) => p.path.endsWith('.city') && /Thane/i.test(p.value))).toBe(true);
    expect(draft.proposals.some((p) => p.path.endsWith('.mobile') && p.value.includes('9221670848'))).toBe(true);
    expect(draft.proposals.some((p) => p.path.endsWith('.name') && /\bMob\b/i.test(p.value))).toBe(false);
  });

  test('Harshad-style: rejects job-blurb fatherCity, keeps sibling education, repairs Shrikrishna', () => {
    const doc = parseGeminiBiodataDocument({
      detectedLanguages: ['mr', 'en'],
      personal: {
        fullNameEnglish: 'Harshad Vijay Songire',
        title: 'Chi.',
        birthPlaceEnglish: 'Kopargaon',
        heightEnglish: '5 feet 5 inches',
        bloodGroup: 'B +ve',
        educationEnglish: 'B.E. Mechanical Engineering',
        employerEnglish: 'Draeger India Pvt Ltd (Pune)',
        occupationEnglish: 'Service Engineer',
        annualIncomeEnglish: 'Rs. 1143000',
        weeklyOffEnglish: 'Saturday, Sunday',
      },
      contact: {
        addressEnglish: 'S. No. 18, B306, Kamal Paradise, Sukhsagar Nagar, Pune 411046',
        cityEnglish: 'Pune',
        pincode: '411046',
        mobiles: ['9850335606', '8975319972'],
      },
      lines: [],
      family: [
        {
          headingOriginal: 'वडिलांचे नाव',
          headingEnglish: "Father's name",
          relation: 'FATHER',
          people: [{
            original: 'श्री. विजय पांडुरंग सोनगिरे (9850335606)',
            title: 'Shri.',
            nameEnglish: 'Vijay Pandurang Songire',
            mobile: '9850335606',
            occupationEnglish: 'M.V. ENTERPRISES, Pune (Air compressor service provider) (Air compressor service provider)',
            cityEnglish: 'Air compressor service provider',
          }],
        },
        {
          headingOriginal: 'भाऊ',
          headingEnglish: 'Brother',
          relation: 'BROTHER',
          people: [{
            original: 'चि. आदित्य विजय सोनगिरे (1st Year B-Tech AI-ML)',
            title: 'Chi.',
            nameEnglish: 'Aditya Vijay Songire',
          }],
        },
        {
          headingOriginal: 'फुआश्री',
          headingEnglish: 'Fuva',
          relation: 'FUVA',
          people: [{
            original: 'श्री. श्रीकृष्ण दगडू ब्राम्हणकर (पुणे, 9822522385)',
            title: 'Shri.',
            nameEnglish: 'krishna Dagdu Bramhankar',
            cityEnglish: 'Pune',
            mobile: '9822522385',
          }],
        },
      ],
    });

    // Sticky OCR that previously polluted fatherCity from व्यवसाय line.
    const stickyOcr = [
      'वडिलांचे नाव',
      'श्री. विजय पांडुरंग सोनगिरे (9850335606)',
      'वडिलांचा व्यवसाय',
      'M.V. ENTERPRISES, Pune (Air compressor service provider)',
      'भाऊ',
      'चि. आदित्य विजय सोनगिरे (1st Year B-Tech AI-ML)',
      'फुआश्री',
      'श्री. श्रीकृष्ण दगडू ब्राम्हणकर (पुणे, 9822522385)',
    ].join('\n');

    const draft = normalizeBiodataDraft({
      detectedLanguages: doc.detectedLanguages,
      proposals: proposalsFromGeminiDocument(doc),
    }, { ocrText: stickyOcr });

    expect(draft.proposals.find((p) => p.path === 'fatherCity')?.value)
      .not.toMatch(/compressor|provider|service/i);
    // Pune from business line is acceptable; job blurb is not.
    const fatherCity = draft.proposals.find((p) => p.path === 'fatherCity')?.value;
    if (fatherCity) expect(isPlausibleCity(fatherCity)).toBe(true);

    const fatherOcc = draft.proposals.find((p) => p.path === 'fatherOccupation')?.value || '';
    expect(fatherOcc).not.toMatch(/\(Air compressor service provider\)\s*\(Air compressor/);
    expect(dedupeParentheticalText(fatherOcc).match(/Air compressor/g)?.length || 0).toBeLessThanOrEqual(1);

    expect(draft.proposals.find((p) => p.path === 'siblings[0].education')?.value)
      .toMatch(/B-?Tech|AI-?ML/i);

    expect(draft.proposals.find((p) => p.path === 'relatives[0].name')?.value)
      .toMatch(/Shrikrishna/i);

    expect(draft.proposals.find((p) => p.path === 'birthPlace')?.value).toMatch(/Kopargaon/i);
    expect(draft.proposals.find((p) => p.path === 'addresses[0].line1')?.value).toMatch(/Kamal Paradise/i);
    expect(draft.proposals.find((p) => p.path === 'addresses[0].pincode')?.value).toBe('411046');
  });
  test('rejects Draeger-as-father and remaps kinship from headings when Gemini shifts slots', () => {
    const doc = parseGeminiBiodataDocument({
      detectedLanguages: ['mr', 'en'],
      personal: {
        employerEnglish: 'Draeger India Pvt Ltd (Pune)',
        occupationEnglish: 'Service Engineer',
      },
      contact: {},
      lines: [],
      family: [
        {
          // Gemini wrongly put employer under FATHER relation — heading still says father,
          // but person is a company and must be dropped.
          headingOriginal: 'वडिलांचे नाव',
          headingEnglish: "Father's name",
          relation: 'FATHER',
          people: [{
            original: 'Draeger India Pvt Ltd (Pune)',
            nameEnglish: 'Draeger India Pvt Ltd',
            cityEnglish: 'Pune',
          }],
        },
        {
          // Wrong enum MOTHER but heading is father — heading must win after company drop
          // (this person is the real father).
          headingOriginal: 'वडिलांचे नाव',
          headingEnglish: "Father's name",
          relation: 'MOTHER',
          people: [{
            original: 'श्री. विजय पांडुरंग सोनगिरे (9850335606)',
            title: 'Shri.',
            nameEnglish: 'Vijay Pandurang Songire',
            mobile: '9850335606',
          }],
        },
        {
          headingOriginal: 'आजोबा',
          headingEnglish: 'Paternal grandfather',
          relation: 'BROTHER', // wrong enum; heading wins
          people: [{
            original: 'श्री. पांडुरंग काशिनाथ सोनगिरे',
            title: 'Shri.',
            nameEnglish: 'Pandurang Kashinath Songire',
          }],
        },
        {
          headingOriginal: 'भाऊ',
          headingEnglish: 'Brother',
          relation: 'AJOBBA', // wrong enum; heading wins
          people: [{
            original: 'चि. आदित्य विजय सोनगिरे (1st Year B-Tech AI-ML)',
            title: 'Chi.',
            nameEnglish: 'Aditya Vijay Songire',
          }],
        },
      ],
    });

    expect(doc.family.some((b) => b.relation === 'FATHER' && b.people.some((p) => /Vijay/i.test(p.nameEnglish)))).toBe(true);
    expect(doc.family.some((b) => b.people.some((p) => /Draeger/i.test(p.nameEnglish)))).toBe(false);
    expect(doc.family.find((b) => /आजोबा/.test(b.headingOriginal))?.relation).toBe('AJOBBA');
    expect(doc.family.find((b) => /भाऊ/.test(b.headingOriginal))?.relation).toBe('BROTHER');

    const stickyOcr = [
      'वडिलांचे नाव',
      'श्री. विजय पांडुरंग सोनगिरे (9850335606)',
      'वडिलांचा व्यवसाय',
      'M.V. ENTERPRISES, Pune (Air compressor service provider)',
      'आईचे नाव',
      'सौ. मनिषा विजय सोनगिरे (9921024008)',
      'भाऊ',
      'चि. आदित्य विजय सोनगिरे (1st Year B-Tech AI-ML)',
      'आजोबा',
      'श्री. पांडुरंग काशिनाथ सोनगिरे',
    ].join('\n');

    const draft = normalizeBiodataDraft({
      detectedLanguages: doc.detectedLanguages,
      proposals: proposalsFromGeminiDocument(doc),
    }, { ocrText: stickyOcr });

    expect(draft.proposals.find((p) => p.path === 'fatherName')?.value).toMatch(/Vijay/i);
    expect(draft.proposals.find((p) => p.path === 'fatherName')?.value).not.toMatch(/Draeger|aeger|Pvt/i);
    expect(draft.proposals.find((p) => p.path === 'fatherTitle')?.value).not.toBe('Dr.');
    expect(draft.proposals.find((p) => p.path === 'motherName')?.value).toMatch(/Manisha/i);
    expect(draft.proposals.find((p) => p.path === 'paternalGrandName')?.value).toMatch(/Pandurang/i);
    expect(draft.proposals.find((p) => p.path === 'siblings[0].name')?.value).toMatch(/Aditya/i);
    expect(draft.proposals.find((p) => p.path === 'siblings[0].education')?.value).toMatch(/B-Tech/i);
  });
});

describe('biodata person cues', () => {
  test('classifies city vs job vs education', () => {
    expect(isPlausibleCity('Pune')).toBe(true);
    expect(isPlausibleCity('Badlapur')).toBe(true);
    expect(isPlausibleCity('Air compressor service provider')).toBe(false);
    expect(isPlausibleCity('1st Year B-Tech AI-ML')).toBe(false);
  });

  test('repairs Shrikrishna and hardens sibling education from original', () => {
    expect(repairNameEnglish('krishna Dagdu', 'श्री. श्रीकृष्ण दगडू')).toMatch(/Shrikrishna/i);
    const person = hardenFamilyPerson({
      original: 'चि. आदित्य विजय सोनगिरे (1st Year B-Tech AI-ML)',
      nameEnglish: 'Aditya Vijay Songire',
      title: 'Chi.',
    });
    expect(person.educationEnglish).toMatch(/B-Tech/i);
  });

  test('rejects company names as people', () => {
    expect(isLikelyPersonName('Draeger India Pvt Ltd', 'Draeger India Pvt Ltd (Pune)')).toBe(false);
    expect(isLikelyPersonName('aeger India Pvt Ltd', 'Draeger India Pvt Ltd (Pune)')).toBe(false);
    expect(isLikelyPersonName('Vijay Pandurang Songire', 'श्री. विजय पांडुरंग सोनगिरे')).toBe(true);
  });
});
