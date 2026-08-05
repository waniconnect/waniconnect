/**
 * Structured education catalogs for signup / edit / search / biodata.
 * Degree rows: { value, label } — value stored; label shown in lists.
 */

export const EDUCATION_LEVEL_OPTIONS = [
  'Doctorate',
  "Post graduate/Master's",
  "Graduate/Bachelor's",
  'Diploma/Certifications',
  'Class XII',
  'Class X or below',
];

export const SCHOOL_LEVELS = ['Class XII', 'Class X or below'];

export const SCHOOL_STREAM_OPTIONS = ['Science', 'Commerce', 'Arts', 'Other'];

export const MAX_EDUCATIONS = 3;

/** Legacy labels → new qualification levels (biodata / loose mapping). */
export const LEGACY_EDUCATION_LEVEL_MAP = {
  '10th (SSC)': 'Class X or below',
  '12th (HSC)': 'Class XII',
  Diploma: 'Diploma/Certifications',
  "Bachelor's (Completed)": "Graduate/Bachelor's",
  "Bachelor's (Pursuing)": "Graduate/Bachelor's",
  "Master's (Completed)": "Post graduate/Master's",
  "Master's (Pursuing)": "Post graduate/Master's",
  'PhD (Completed)': 'Doctorate',
  'PhD (Pursuing)': 'Doctorate',
  'Professional (CA / CS / MBBS / LLB / B.Ed)': "Graduate/Bachelor's",
  Other: "Graduate/Bachelor's",
};

import { DEGREE_TITLES } from './degree-titles';

function deg(value: string, title = ''): { value: string; label: string } {
  const full = title || (DEGREE_TITLES as Record<string, string>)[value] || '';
  return { value, label: full ? `${value} - ${full}` : value };
}

export const EDUCATION_DEGREES_BY_LEVEL: Record<string, { value: string; label: string }[]> = {
  Doctorate: [
    deg('PhD', 'Doctor of Philosophy'),
    deg('D.Litt', 'Doctor of Literature'),
    deg('D.Sc.', 'Doctor of Science'),
    deg('LL.D.', 'Doctor of Laws'),
    deg('DBA', 'Doctor of Business Administration'),
    deg('Ed.D.', 'Doctor of Education'),
    deg('Pharm.D', 'Doctor of Pharmacy'),
    deg('FPM', 'Fellow Programme in Management'),
    deg('Other'),
  ],
  "Post graduate/Master's": [
    deg('MBA/PGDM', 'Master of Business Administration / PG Diploma in Management'),
    deg('M.A.', 'Master of Arts'),
    deg('M.Sc.', 'Master of Science'),
    deg('M.Com', 'Master of Commerce'),
    deg('M.E./M.Tech', 'Master of Engineering / Master of Technology'),
    deg('MCA', 'Master of Computer Applications'),
    deg('M.S. (Engineering)', 'Master of Science in Engineering'),
    deg('Executive MBA/PGDM', 'Executive Master of Business Administration / PGDM'),
    deg('M.D.', 'Doctor of Medicine'),
    deg('DM', 'Doctorate of Medicine'),
    deg('MS', 'Master of Surgery'),
    deg('MDS', 'Master of Dental Surgery'),
    deg('MCh', 'Master of Surgery - Super Speciality'),
    deg('MPH', 'Master of Public Health'),
    deg('MPT', 'Master of Physiotherapy'),
    deg('MOT', 'Master of Occupational Therapy'),
    deg('M.Optom.', 'Master of Optometry'),
    deg('MVSc.', 'Master of Veterinary Science'),
    deg('M.Sc. Nursing', 'Master of Science in Nursing'),
    deg('MIB'),
    deg('MBE'),
    deg('MBF'),
    deg('MFC'),
    deg('MFM'),
    deg('MAM'),
    deg('MBM'),
    deg('MMS'),
    deg('MMM'),
    deg('MHRM'),
    deg('MHA'),
    deg('MHM'),
    deg('PGPM'),
    deg('PGPMX'),
    deg('PGP'),
    deg('M.Arch'),
    deg('M.Des'),
    deg('MID'),
    deg('M.Plan'),
    deg('M.FTech'),
    deg('LL.M.'),
    deg('M.B.L.'),
    deg('M.Ed'),
    deg('M.P.Ed'),
    deg('M.J.'),
    deg('MJMC'),
    deg('M.M.C.'),
    deg('M.Lib.Sc.'),
    deg('M.Lib.I.Sc.'),
    deg('M.F.Sc.'),
    deg('M.H.Sc.'),
    deg('M.Pharma'),
    deg('MCM'),
    deg('PGDCA'),
    deg('MFA'),
    deg('MPA'),
    deg('MVA'),
    deg('MSW'),
    deg('M.Voc'),
    deg('CA'),
    deg('CS'),
    deg('CMA', 'formerly ICWA'),
    deg('CFA'),
    deg('Other'),
  ],
  "Graduate/Bachelor's": [
    deg('B.E./B.Tech'),
    deg('B.Com'),
    deg('B.A.'),
    deg('B.Sc.'),
    deg('BBA'),
    deg('BCA'),
    deg('B.Ed'),
    deg('B.Arch'),
    deg('B.Com (Hons)'),
    deg('B.A. (Hons)'),
    deg('A.M.E.'),
    deg('B.IT'),
    deg('BCT & CA'),
    deg('MBBS'),
    deg('BDS'),
    deg('BAMS'),
    deg('BHMS'),
    deg('BUMS'),
    deg('BNYS'),
    deg('BVSc.'),
    deg('B.Pharma'),
    deg('BMLT'),
    deg('BMRT'),
    deg('BMRIT'),
    deg('BCVT'),
    deg('BPT'),
    deg('BOT'),
    deg('BOPTM / B.Optom.'),
    deg('BPH'),
    deg('BPMT'),
    deg('BPO'),
    deg('B.O.Th.'),
    deg('B.Sc. Nursing'),
    deg('Post Basic B.Sc. Nursing'),
    deg('BASLP'),
    deg('BBM'),
    deg('BBE'),
    deg('BBI'),
    deg('BFM'),
    deg('BFT'),
    deg('BMS'),
    deg('LL.B.'),
    deg('B.A. LL.B.'),
    deg('B.A. LL.B. (Hons)'),
    deg('BBA LL.B.'),
    deg('BBA LL.B. (Hons)'),
    deg('B.Com LL.B.'),
    deg('B.L.S. LL.B.'),
    deg('B.El.Ed'),
    deg('B.P.Ed'),
    deg('B.P.E.S'),
    deg('B.Agri.'),
    deg('B.F.Sc.'),
    deg('B.Des'),
    deg('BFAD'),
    deg('B.FTech'),
    deg('BID'),
    deg('BHM'),
    deg('BHMCT'),
    deg('BHMTT'),
    deg('B.J.'),
    deg('BJMC'),
    deg('B.M.C.'),
    deg('B.M.M.'),
    deg('B.M.M.M.C.'),
    deg('BFA'),
    deg('BPA'),
    deg('BVA'),
    deg('B.Mus.'),
    deg('B.Lib.Sc.'),
    deg('B.Lib.I.Sc.'),
    deg('B.Litt.'),
    deg('BSW'),
    deg('BAM'),
    deg('B.Sc. (Post Basic)'),
    deg('B.Voc'),
    deg('Other'),
  ],
  'Diploma/Certifications': [
    deg('Diploma/Certifications'),
    deg('Polytechnic Diploma'),
    deg('ITI'),
    deg('Trade School'),
    deg('ADCA'),
    deg('DCA'),
    deg('D.Pharm'),
    deg('DMLT'),
    deg('GNM'),
    deg('ANM'),
    deg('D.Ed'),
    deg('D.El.Ed'),
    deg('D.P.Ed'),
    deg('ETT'),
    deg('NTT'),
    deg('TTC'),
    deg('P.P.T.T.C'),
    deg('Diploma in Civil Engineering'),
    deg('Diploma in Mechanical Engineering'),
    deg('Diploma in Electrical Engineering'),
    deg('Diploma in Electronics Engineering'),
    deg('Diploma in Computer Engineering'),
    deg('DNB'),
    deg('DHMS'),
    deg('DGO'),
    deg('DOMS'),
    deg('DCH'),
    deg('DA'),
    deg('CISE'),
    deg('ITIL'),
    deg('CPA'),
    deg('CFP'),
    deg('CIA'),
    deg('CWM'),
    deg('CPT'),
    deg('D.Voc'),
    deg('Other'),
  ],
};

export const EDUCATION_MOST_SELECTED_BY_LEVEL: Record<string, string[]> = {
  Doctorate: ['PhD', 'DBA', 'Ed.D.', 'Other'],
  "Post graduate/Master's": [
    'MBA/PGDM', 'M.A.', 'M.Sc.', 'M.Com', 'M.E./M.Tech', 'MCA',
    'M.S. (Engineering)', 'CA', 'Executive MBA/PGDM',
  ],
  "Graduate/Bachelor's": [
    'B.E./B.Tech', 'B.Com', 'B.A.', 'B.Sc.', 'BBA', 'BCA', 'B.Ed', 'B.Arch',
    'MBBS', 'B.Com (Hons)', 'B.A. (Hons)',
  ],
  'Diploma/Certifications': [
    'Diploma/Certifications', 'Polytechnic Diploma', 'ITI', 'D.Pharm', 'DCA', 'GNM',
  ],
};

/** Specialization / branch options (shared; filtered by search in UI). */
export const EDUCATION_SPECIALIZATION_OPTIONS = [
  // Engineering
  'Computer Engineering',
  'Computer Science Engineering',
  'Information Technology',
  'Artificial Intelligence',
  'Artificial Intelligence & Data Science',
  'Artificial Intelligence & Machine Learning',
  'Data Science',
  'Mechanical Engineering',
  'Civil Engineering',
  'Electrical Engineering',
  'Electronics Engineering',
  'Electronics & Telecommunication',
  'Electronics & Communication',
  'Chemical Engineering',
  'Production Engineering',
  'Automobile Engineering',
  'Industrial Engineering',
  'Instrumentation Engineering',
  'Aerospace Engineering',
  'Aeronautical Engineering',
  'Robotics Engineering',
  'Mechatronics Engineering',
  'Petroleum Engineering',
  'Mining Engineering',
  'Marine Engineering',
  'Textile Engineering',
  'Food Technology',
  'Biotechnology',
  'Environmental Engineering',
  // MBA / Management
  'Finance',
  'Marketing',
  'Human Resources',
  'Operations',
  'Business Analytics',
  'Supply Chain',
  'International Business',
  'Healthcare Management',
  'Retail Management',
  'Information Systems',
  'Entrepreneurship',
  // Commerce
  'Accounting',
  'Taxation',
  'Banking',
  'Insurance',
  'Economics',
  // Arts
  'English',
  'Marathi',
  'Hindi',
  'Sanskrit',
  'History',
  'Geography',
  'Political Science',
  'Sociology',
  'Psychology',
  'Philosophy',
  // Science
  'Physics',
  'Chemistry',
  'Mathematics',
  'Statistics',
  'Microbiology',
  'Zoology',
  'Botany',
  'Environmental Science',
  // Medical
  'General Medicine',
  'Surgery',
  'Pediatrics',
  'Orthopaedics',
  'Dermatology',
  'Radiology',
  'Psychiatry',
  'Anaesthesia',
  'Pathology',
  'Ophthalmology',
  'ENT',
  'Cardiology',
  'Neurology',
  'Oncology',
  'Obstetrics & Gynaecology',
  // Law
  'Corporate Law',
  'Criminal Law',
  'Constitutional Law',
  'Intellectual Property Law',
  'Tax Law',
  'Labour Law',
  // Education
  'Science',
  'Commerce',
  'Other',
];

export const EDUCATION_SPECIALIZATION_MOST_SELECTED = [
  'Computer Science Engineering',
  'Information Technology',
  'Mechanical Engineering',
  'Civil Engineering',
  'Finance',
  'Marketing',
  'Human Resources',
  'Data Science',
  'Electronics & Telecommunication',
  'Other',
];

/** Flat union of degree values for selects / search / biodata. */
export function getAllDegreeValues(): string[] {
  const set = new Set<string>();
  Object.values(EDUCATION_DEGREES_BY_LEVEL).forEach((list) => {
    list.forEach((d) => set.add(d.value));
  });
  return Array.from(set);
}

let degreeLabelMap: Map<string, string> | null = null;

function getDegreeLabelMap(): Map<string, string> {
  if (!degreeLabelMap) {
    degreeLabelMap = new Map();
    Object.values(EDUCATION_DEGREES_BY_LEVEL).forEach((list) => {
      list.forEach((d) => degreeLabelMap!.set(d.value, d.label));
    });
  }
  return degreeLabelMap;
}

/** Display label for a stored degree value (short form → "B.E./B.Tech - Bachelor of …"). */
export function degreeDisplayLabel(value: string, otherValue = ''): string {
  const v = String(value || '').trim();
  if (!v) return '';
  if (v === 'Other') return String(otherValue || '').trim() || v;
  return getDegreeLabelMap().get(v) || v;
}

export const DEGREE_TYPE_OPTIONS = getAllDegreeValues();

export function isSchoolLevel(level: string): boolean {
  return SCHOOL_LEVELS.includes(level);
}

export function degreesForLevel(level: string): { value: string; label: string }[] {
  return EDUCATION_DEGREES_BY_LEVEL[level] || [];
}

export function mostSelectedDegreesForLevel(level: string): { value: string; label: string }[] {
  const values = EDUCATION_MOST_SELECTED_BY_LEVEL[level] || [];
  const all = degreesForLevel(level);
  return values
    .map((v: string) => all.find((d) => d.value === v) || deg(v))
    .filter(Boolean);
}

export function normalizeEducationLevel(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if ((EDUCATION_LEVEL_OPTIONS as readonly string[]).includes(s)) return s;
  return (LEGACY_EDUCATION_LEVEL_MAP as Record<string, string>)[s] || s;
}

export function passingYearOptions(span = 60): string[] {
  const y = new Date().getFullYear() + 6;
  const out: string[] = [];
  for (let i = 0; i < span; i += 1) out.push(String(y - i));
  return out;
}

/** Basic school-style levels (no degree picker) — used by Edit Profile gates. */
export const BASIC_EDUCATION_LEVEL_OPTIONS = ['Class XII', 'Class X or below'];
