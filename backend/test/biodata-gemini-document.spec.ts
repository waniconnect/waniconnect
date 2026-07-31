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
import { GeminiBiodataService } from '../src/biodata-import/gemini-biodata.service';

describe('gemini biodata document mapper', () => {
  test('asks Gemini for audited human-section extraction before mapping', () => {
    const service = new GeminiBiodataService();
    const prompt = (service as unknown as {
      buildDocumentPrompt(input: string): string;
    }).buildDocumentPrompt('OCR');

    expect(prompt).toContain('PASS 1 — TRANSCRIBE');
    expect(prompt).toContain('PASS 2 — OWNERSHIP');
    expect(prompt).toContain('PASS 3 — AUDIT');
    expect(prompt).toContain('chat-style bilingual tree');
    expect(prompt).toContain('आतेभाऊ is a male COUSIN');
    expect(prompt).toContain('मावसा is MAVSA, not mother');
    expect(prompt).toContain('A Late KAKA must never make MOTHER');
    expect(prompt).toContain('Every visible family person and every legible phone must appear exactly once');
    expect(prompt).toContain('dateOfBirth.iso = YYYY-MM-DD');
    expect(prompt).toContain('पुरे→pure (Mahalpure)');
  });

  test('maps Brother-in-law onto the married sister spouse fields, not as a Brother', () => {
    const draft = {
      detectedLanguages: ['en'],
      proposals: proposalsFromGeminiDocument(parseGeminiBiodataDocument({
        detectedLanguages: ['en'],
        personal: {},
        contact: {},
        lines: [],
        family: [
          {
            headingOriginal: 'Sister (Married)',
            headingEnglish: 'Sister (Married)',
            relation: 'SISTER',
            people: [{
              original: 'Dr. Vrushali Badhan Bagad (MBBS, MD Medicine, DNB Medicine)',
              title: 'Dr.',
              nameEnglish: 'Vrushali Badhan Bagad',
              educationEnglish: 'MBBS, MD Medicine, DNB Medicine',
              occupationEnglish: 'Saishree VitaLife Hospital, Pune',
              cityEnglish: 'Pune',
              isMarried: true,
            }],
          },
          {
            headingOriginal: 'Brother-in-law',
            headingEnglish: 'Brother-in-law',
            // Models often mis-label this as BROTHER; heading must win.
            relation: 'BROTHER',
            people: [{
              original: 'Dr. Aniket Anil Bagad (MBBS, DNB Orthopaedics)',
              title: 'Dr.',
              nameEnglish: 'Aniket Anil Bagad',
              educationEnglish: 'MBBS, DNB Orthopaedics',
              occupationEnglish: 'Saishree VitaLife Hospital, Pune',
              cityEnglish: 'Pune',
            }],
          },
        ],
      })),
    };
    const normalized = normalizeBiodataDraft(draft);

    expect(normalized.proposals.filter((p) => p.path === 'siblings[0].type' && p.value === 'SISTER')).toHaveLength(1);
    expect(normalized.proposals.find((p) => p.path === 'siblings[0].name')?.value).toMatch(/Vrushali/i);
    expect(normalized.proposals.find((p) => p.path === 'siblings[0].isMarried')?.value).toBe('true');
    expect(normalized.proposals.find((p) => p.path === 'siblings[0].spouseName')?.value).toMatch(/Aniket/i);
    expect(normalized.proposals.find((p) => p.path === 'siblings[0].spouseTitle')?.value).toMatch(/Dr\.?/i);
    expect(normalized.proposals.find((p) => p.path === 'siblings[0].spouseOccupation')?.value).toMatch(/Saishree/i);
    expect(normalized.proposals.some((p) => p.path === 'siblings[1].type' && p.value === 'BROTHER')).toBe(false);
    expect(normalized.proposals.some((p) => /Aniket/i.test(p.value) && /\.name$/.test(p.path) && !/spouseName$/.test(p.path))).toBe(false);
  });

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
        otherInfoEnglish: 'Own flat in Pune',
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
    expect(draft.proposals.find((p) => p.path === 'gotra')).toBeUndefined();
    expect(draft.proposals.find((p) => p.path === 'addresses[0].line1')?.value).toMatch(/Kamal Paradise/i);
    expect(draft.proposals.find((p) => p.path === 'addresses[0].pincode')?.value).toBe('411046');
    expect(doc.personal.otherInfoEnglish).toBe('Own flat in Pune');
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
          headingOriginal: 'आईचे नाव',
          headingEnglish: "Mother's name",
          relation: 'MOTHER',
          people: [{
            original: 'सौ. मनिषा विजय सोनगिरे (9921024008)',
            title: 'Smt.',
            nameEnglish: 'Manisha Vijay Songire',
            mobile: '9921024008',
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

  test('moves trailing (Samnerkar) from name into city', () => {
    const person = hardenFamilyPerson({
      original: 'कै. यशवंत तानीराम वाणी (सामनेरकर)',
      nameEnglish: 'Yashwant Taniram Wani (Samnerkar)',
      title: 'Late',
      isDeceased: true,
    });
    expect(person.nameEnglish).toBe('Yashwant Taniram Wani');
    expect(person.cityEnglish).toBe('Samnerkar');
  });

  test('keeps sibling education separate and recovers Software Engineer employer as occupation', () => {
    const person = hardenFamilyPerson({
      original: 'चि. अथर्व संजय वाणी मो. ७६२०२२४३४१\nB.E. (AI & DS) Software Engineer\nSupply Wisdom, Bengaluru',
      nameEnglish: 'Atharva Sanjay Wani',
      educationEnglish: 'B.E. (AI & DS)',
      cityEnglish: 'Bengaluru',
      mobile: '7620224341',
    });
    expect(person.educationEnglish).toBe('B.E. (AI & DS)');
    expect(person.occupationEnglish).toBe('Software Engineer Supply Wisdom');
  });

  test('rejects company names as people', () => {
    expect(isLikelyPersonName('Draeger India Pvt Ltd', 'Draeger India Pvt Ltd (Pune)')).toBe(false);
    expect(isLikelyPersonName('aeger India Pvt Ltd', 'Draeger India Pvt Ltd (Pune)')).toBe(false);
    expect(isLikelyPersonName('Vijay Pandurang Songire', 'श्री. विजय पांडुरंग सोनगिरे')).toBe(true);
  });

  test('maps chat-style bilingual vision tree into profile proposals', () => {
    const doc = parseGeminiBiodataDocument({
      documentType: 'परिचय पत्र / biodata',
      language: ['mr', 'en'],
      invocations: ['॥ श्री गणेशाय नमः ॥'],
      career: {
        education: { mr: 'B.Pharmacy (Dhule)', en: 'B.Pharmacy (Dhule)' },
        job: { mr: 'HR, Roverpath', en: 'HR, Roverpath' },
        annualIncome: { mr: '4 LPA', en: '4 LPA', amountLpa: 4 },
      },
      personal: {
        name: {
          mr: 'कु. समिक्षा सचिन शेंडे',
          en: 'Ku. Samiksha Sachin Shende',
          title: 'Ku.',
          fullName: 'Samiksha Sachin Shende',
        },
        dateOfBirth: { mr: 'दि. १३/०९/२०००', en: '13/09/2000', iso: '2000-09-13' },
        timeOfBirth: { mr: 'सायंकाळी ७.४६ मि.', en: '7:46 PM', time24h: '19:46' },
        placeOfBirth: { mr: 'अमळनेर', en: 'Amalner' },
        bloodGroup: { mr: 'एबी पॉझिटिव्ह', en: 'AB Positive', code: 'AB+' },
      },
      family: {
        father: {
          name: { mr: 'श्री. सचिन छगन शेंडे', en: 'Shri Sachin Chhagan Shende', title: 'Shri.', fullName: 'Sachin Chhagan Shende' },
          occupation: { mr: 'श्री गारमेंटस', en: 'Shri Garments' },
          mobile: { mr: '८६६८७४०९०१', en: '8668740901', e164Hint: '+918668740901' },
        },
        mother: {
          name: { mr: 'सौ. रत्ना सचिन शेंडे', en: 'Smt. Ratna Sachin Shende', title: 'Smt.', fullName: 'Ratna Sachin Shende' },
          mobile: { mr: '९०२८३०५८३९', en: '9028305839' },
        },
        residence: { mr: 'चाळीसगांव', en: 'Chalisgaon' },
        brother: [{
          name: { mr: 'चि. जयेश सचिन शेंडे', en: 'Chi. Jayesh Sachin Shende', title: 'Chi.', fullName: 'Jayesh Sachin Shende' },
          note: { mr: 'CA Final', en: 'CA Final' },
        }],
        fuva: [
          { name: { mr: 'श्री. रमेश एकनाथ येवले', en: 'Shri Ramesh Eknath Yewale', fullName: 'Ramesh Eknath Yewale' }, place: { mr: 'चाळीसगांव', en: 'Chalisgaon' } },
          { name: { mr: 'श्री. प्रकाश उमाकांत येवले', en: 'Shri Prakash Umakant Yewale', fullName: 'Prakash Umakant Yewale' }, place: { mr: 'जळगांव', en: 'Jalgaon' } },
        ],
      },
      expectations: { mr: 'पदवीधर', en: 'Graduate' },
    });

    expect(doc.detectedLanguages).toEqual(['mr', 'en']);
    expect(doc.personal.birthDate).toBe('2000-09-13');
    expect(doc.personal.birthTime).toBe('19:46');
    expect(doc.personal.bloodGroup).toBe('AB+');

    const proposals = proposalsFromGeminiDocument(doc);
    expect(proposals.find((p) => p.path === 'fatherName')?.value).toMatch(/Sachin/i);
    expect(proposals.find((p) => p.path === 'motherName')?.value).toMatch(/Ratna/i);
    expect(proposals.find((p) => p.path === 'fatherMobile')?.value).toMatch(/8668740901/);
    expect(proposals.find((p) => p.path === 'siblings[0].type')?.value).toBe('BROTHER');
    expect(proposals.filter((p) => p.path.endsWith('.category') && p.value === 'FUVA')).toHaveLength(2);
    expect(proposals.find((p) => p.path === 'bloodGroup')?.value).toBe('AB+');
    expect(proposals.find((p) => p.path === 'employmentStatus')?.value).toBe('Employed');
    expect(proposals.find((p) => p.path === 'employments[0].designation')?.value).toMatch(/HR/i);
    expect(proposals.find((p) => p.path === 'employments[0].companyName')?.value).toMatch(/Roverpath/i);
    expect(proposals.find((p) => p.path === 'occupation')).toBeUndefined();
    expect(proposals.find((p) => p.path === 'employments[0].annualIncome')?.value).toMatch(/4\s*LPA/i);
    expect(proposals.find((p) => p.path === 'educations[0].degreeType')?.value).toMatch(/B\.?Pharm/i);
    expect(proposals.find((p) => p.path === 'leaveDays')?.value).toBeUndefined();
  });

  test('splits employment blobs and education into Edit Profile shaped fields', () => {
    const doc = parseGeminiBiodataDocument({
      detectedLanguages: ['en'],
      personal: {
        educationEnglish: 'B.E. Mechanical Engineering',
        employerEnglish: 'Draeger India Pvt Ltd',
        occupationEnglish: 'Service Engineer',
        annualIncomeEnglish: '14 LPA',
        weeklyOffEnglish: 'Saturday',
        workCityEnglish: 'Pune',
      },
      contact: {},
      lines: [],
      family: [],
    });
    const draft = normalizeBiodataDraft({
      detectedLanguages: ['en'],
      proposals: proposalsFromGeminiDocument(doc),
    });

    expect(draft.proposals.find((p) => p.path === 'employmentStatus')?.value).toBe('Employed');
    expect(draft.proposals.find((p) => p.path === 'employments[0].designation')?.value).toBe('Service Engineer');
    expect(draft.proposals.find((p) => p.path === 'employments[0].companyName')?.value).toMatch(/Draeger/i);
    expect(draft.proposals.find((p) => p.path === 'occupation')).toBeUndefined();
    expect(draft.proposals.find((p) => p.path === 'employments[0].annualIncome')?.value).toBe('1400000');
    expect(draft.proposals.find((p) => p.path === 'educations[0].degreeType')?.value).toBe('B.E./B.Tech');
    expect(draft.proposals.find((p) => p.path === 'educations[0].fieldOfStudy')?.value).toMatch(/Mechanical/i);
    expect(draft.proposals.find((p) => p.path === 'educations[0].level')?.value).toBe("Graduate/Bachelor's");
    expect(draft.proposals.find((p) => p.path === 'leaveDays')?.value).toBe('Custom');
    expect(draft.proposals.find((p) => p.path === 'leaveDaysCustom')?.value).toMatch(/Saturday/i);
  });

  test('splits multi-degree education latest-first without Pursuing levels', () => {
    const doc = parseGeminiBiodataDocument({
      detectedLanguages: ['mr', 'en'],
      personal: {
        educationEnglish: 'B.COM, D.T.L, MBA, Finance (Mumbai), ACCA Appearing',
        employerEnglish: 'PwC Price Water House Cooper Services LLP',
        occupationEnglish: 'Sr. Internal & Forensic Auditor',
        companyAddressEnglish: 'Dadar (W) Mumbai-400028',
        workCityEnglish: 'Mumbai',
        annualIncomeEnglish: '14.35 LPA',
        weeklyOffEnglish: 'Saturday & Sunday',
      },
      contact: {},
      lines: [],
      family: [],
    });
    const draft = normalizeBiodataDraft({
      detectedLanguages: ['mr', 'en'],
      proposals: proposalsFromGeminiDocument(doc),
    });
    const val = (path: string) => draft.proposals.find((p) => p.path === path)?.value;

    // Latest / highest qualification comes first.
    expect(val('educations[0].degreeType')).toBe('MBA/PGDM');
    expect(val('educations[0].fieldOfStudy')).toMatch(/Finance/i);
    expect(val('educations[0].collegeName')).toMatch(/Mumbai/i);
    expect(val('educations[0].level')).toBe("Post graduate/Master's");

    // ACCA is not a catalog option -> Other (appearing text stripped from token).
    const other = draft.proposals.filter((p) => /educations\[\d+]\.degreeTypeOther$/.test(p.path));
    expect(other.some((p) => /ACCA/i.test(p.value))).toBe(true);
    const accaIdx = other.find((p) => /ACCA/i.test(p.value))!.path.match(/educations\[(\d+)]/)![1];
    expect(val(`educations[${accaIdx}].degreeType`)).toBe('Other');
    // Level stays Completed catalog values — Pursuing is not offered.
    const accaLevel = val(`educations[${accaIdx}].level`);
    if (accaLevel) expect(String(accaLevel)).not.toMatch(/Pursuing/i);

    // B.Com and D.T.L both survive as their own records (not lumped into one Other).
    const degreeTypes = draft.proposals
      .filter((p) => /educations\[\d+]\.degreeType$/.test(p.path))
      .map((p) => p.value);
    expect(degreeTypes).toContain('B.Com');

    // "Saturday & Sunday" -> both days selected.
    const off = val('leaveDaysCustom') || '';
    expect(off).toMatch(/Saturday/i);
    expect(off).toMatch(/Sunday/i);
    expect(val('leaveDays')).toBe('Custom');
  });
});
