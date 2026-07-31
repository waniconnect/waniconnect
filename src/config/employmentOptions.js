/**
 * Signup employment catalogs: type chips, grouped professions, LPA helpers.
 * Occupation lists match product taxonomy — do not invent extra titles.
 */

import { packageValueToStoredIncome } from './currencyOptions';

export const SIGNUP_EMPLOYMENT_TYPE = {
  PRIVATE: 'Private Sector',
  BUSINESS: 'Business / Self-Employed',
  GOVERNMENT: 'Government / Public Sector',
  STUDENT: 'Student',
  NOT_WORKING: 'Not Working',
};

/** Primary chips (working types first; Student / Not Working sit below a divider in UI). */
export const SIGNUP_EMPLOYMENT_TYPE_OPTIONS = [
  SIGNUP_EMPLOYMENT_TYPE.PRIVATE,
  SIGNUP_EMPLOYMENT_TYPE.BUSINESS,
  SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT,
  SIGNUP_EMPLOYMENT_TYPE.STUDENT,
  SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING,
];

export const SIGNUP_EMPLOYMENT_WORKING_TYPES = [
  SIGNUP_EMPLOYMENT_TYPE.PRIVATE,
  SIGNUP_EMPLOYMENT_TYPE.BUSINESS,
  SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT,
];

export const SIGNUP_EMPLOYMENT_NON_WORKING_TYPES = [
  SIGNUP_EMPLOYMENT_TYPE.STUDENT,
  SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING,
];

export const LPA_SLIDER_MIN = 1;
export const LPA_SLIDER_MAX = 50;
export const LPA_SLIDER_STEP = 0.5;

/**
 * @typedef {{ category: string, options: string[] }} OccupationGroup
 */

/** @type {Record<string, OccupationGroup[]>} */
export const OCCUPATIONS_BY_EMPLOYMENT_TYPE = {
  [SIGNUP_EMPLOYMENT_TYPE.PRIVATE]: [
    {
      category: 'Technology',
      options: [
        'Software Engineer', 'Software Developer', 'Full Stack Developer', 'Frontend Developer',
        'Backend Developer', 'Mobile App Developer', 'DevOps Engineer', 'Cloud Engineer',
        'Data Engineer', 'Data Analyst', 'Data Scientist', 'AI Engineer',
        'Machine Learning Engineer', 'QA Engineer', 'Cyber Security Engineer', 'UI/UX Designer',
        'Product Designer', 'Web Designer', 'Graphic Designer', 'Animator',
        'IT Support Engineer', 'Network Engineer', 'Database Administrator', 'Project Manager (IT)',
        'Engineering Manager', 'Product Manager', 'Technical Architect',
      ],
    },
    {
      category: 'Engineering',
      options: [
        'Mechanical Engineer', 'Civil Engineer', 'Electrical Engineer', 'Electronics Engineer',
        'Electronics & Telecommunication Engineer', 'Chemical Engineer', 'Production Engineer',
        'Industrial Engineer', 'Automobile Engineer', 'Aerospace Engineer', 'Quality Engineer',
        'Site Engineer',
      ],
    },
    {
      category: 'Management & Corporate',
      options: [
        'HR Professional', 'Recruiter', 'Operations Manager', 'Sales Professional',
        'Marketing Professional', 'Business Analyst', 'Financial Analyst', 'Consultant',
        'Corporate Communications', 'Strategy Professional', 'Subject Matter Expert',
        'Senior Manager', 'Vice President', 'Director', 'CXO',
      ],
    },
    {
      category: 'Finance',
      options: [
        'Chartered Accountant', 'Accountant', 'Auditor', 'Tax Consultant',
        'Banking Professional', 'Investment Professional', 'Insurance Professional',
      ],
    },
    {
      category: 'Healthcare',
      options: [
        'Doctor', 'Dentist', 'Surgeon', 'Nurse', 'Pharmacist', 'Physiotherapist',
        'Psychologist', 'Medical Professional', 'Paramedic', 'Veterinary Doctor',
      ],
    },
    {
      category: 'Education',
      options: [
        'Teacher', 'Professor', 'Lecturer', 'Principal', 'Librarian',
        'Research Assistant', 'Research Scientist',
      ],
    },
    {
      category: 'Legal',
      options: ['Advocate', 'Legal Advisor', 'Company Secretary'],
    },
    {
      category: 'Architecture & Design',
      options: ['Architect', 'Interior Designer', 'Fashion Designer'],
    },
    {
      category: 'Hospitality & Travel',
      options: [
        'Hotel Professional', 'Chef', 'Restaurant Manager', 'Cabin Crew', 'Pilot',
        'Travel Consultant',
      ],
    },
    {
      category: 'Media & Entertainment',
      options: [
        'Journalist', 'Media Professional', 'Advertising Professional', 'PR Professional',
        'Actor', 'Singer', 'Writer', 'Film Professional',
      ],
    },
    {
      category: 'Others',
      options: [
        'Police (Private Security)', 'Fitness Professional', 'Sports Professional',
        'Social Worker', 'Beautician', 'Artist', 'Broker', 'Customer Support Executive',
        'BPO Professional', 'Others',
      ],
    },
  ],

  [SIGNUP_EMPLOYMENT_TYPE.BUSINESS]: [
    {
      category: 'Manufacturing',
      options: [
        'Chemicals', 'Electronics', 'FMCG', 'Machinery', 'Packaging', 'Textile Manufacturing',
        'Steel', 'Furniture', 'Printing', 'Toys',
      ],
    },
    {
      category: 'Trading',
      options: [
        'Wholesale', 'Import / Export', 'Commodity Trading', 'Industrial Goods',
        'Agricultural Trading',
      ],
    },
    {
      category: 'Retail',
      options: [
        'Grocery', 'Fashion Retail', 'Electronics Retail', 'Furniture Retail',
        'Beauty Products', 'Online Store', 'D2C Brand',
      ],
    },
    {
      category: 'Construction',
      options: [
        'Builder', 'Civil Contractor', 'Interior Contractor', 'Real Estate Developer',
        'Property Consultant',
      ],
    },
    {
      category: 'Agriculture',
      options: [
        'Farming', 'Dairy', 'Poultry', 'Food Processing', 'Seeds & Fertilizers', 'Cold Storage',
      ],
    },
    {
      category: 'Hospitality',
      options: ['Hotel', 'Restaurant', 'Cafe', 'Catering', 'Cloud Kitchen'],
    },
    {
      category: 'Education',
      options: ['Coaching Institute', 'School', 'College', 'EdTech', 'Corporate Training'],
    },
    {
      category: 'Finance',
      options: [
        'CA Firm', 'Financial Advisory', 'Wealth Management', 'Loan Consultancy', 'Stock Broking',
      ],
    },
    {
      category: 'IT Business',
      options: [
        'Software Company', 'SaaS', 'Mobile App Development', 'Tech Consultancy',
        'Cyber Security Services',
      ],
    },
    {
      category: 'Professional Services',
      options: ['Business Consultancy', 'Law Firm', 'Compliance Services', 'Audit Firm'],
    },
    {
      category: 'Transport',
      options: ['Logistics', 'Courier', 'Warehouse', 'Fleet Management'],
    },
    {
      category: 'Healthcare',
      options: ['Clinic', 'Hospital', 'Pharmacy', 'Medical Equipment', 'Diagnostics'],
    },
    {
      category: 'Fashion',
      options: ['Boutique', 'Salon', 'Spa', 'Makeup Studio', 'Apparel Brand'],
    },
    {
      category: 'Events',
      options: ['Wedding Planner', 'Photography', 'Event Management'],
    },
    {
      category: 'Automobile',
      options: ['Car Dealer', 'EV Dealer', 'Auto Service Center', 'Spare Parts'],
    },
    {
      category: 'Travel',
      options: ['Travel Agency', 'Tour Operator', 'Visa Consultancy'],
    },
    {
      category: 'Franchise',
      options: ['Restaurant Franchise', 'Gym Franchise', 'Preschool Franchise', 'Retail Franchise'],
    },
    {
      category: 'Sports',
      options: ['Gym', 'Yoga Studio', 'Sports Academy'],
    },
    {
      category: 'Printing',
      options: ['Printing Press', 'Packaging', 'Publishing'],
    },
    {
      category: 'Home Business',
      options: [
        'Home Bakery', 'Pickles & Snacks', 'Handmade Products', 'Tailoring', 'Candle Making',
      ],
    },
    {
      category: 'NGO',
      options: ['NGO', 'Social Enterprise'],
    },
    {
      category: 'Other',
      options: [
        'Freelancer', 'Self Employed Professional', 'Entrepreneur', 'Business Owner', 'Other',
      ],
    },
  ],

  [SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT]: [
    {
      category: 'Administration',
      options: [
        'Administrative Officer', 'Section Officer', 'Clerk', 'Office Superintendent',
      ],
    },
    {
      category: 'Civil Services',
      options: [
        'IAS', 'IPS', 'IFS', 'IRS', 'State Civil Services', 'Other Civil Services',
      ],
    },
    {
      category: 'Police',
      options: [
        'Police Constable', 'Sub Inspector', 'Inspector', 'DSP', 'ACP', 'SP',
      ],
    },
    {
      category: 'Judiciary',
      options: ['Judge', 'Advocate (Government)', 'Public Prosecutor', 'Court Officer'],
    },
    {
      category: 'Defence',
      options: [
        'Indian Army', 'Indian Navy', 'Indian Air Force', 'Coast Guard', 'BSF', 'CRPF',
        'CISF', 'ITBP', 'SSB', 'Assam Rifles',
      ],
    },
    {
      category: 'Healthcare',
      options: [
        'Government Doctor', 'Government Nurse', 'Medical Officer', 'Pharmacist',
      ],
    },
    {
      category: 'Education',
      options: ['Government Teacher', 'Professor', 'Lecturer', 'Principal'],
    },
    {
      category: 'Banking & Finance',
      options: ['RBI', 'SBI', 'Nationalized Bank Officer', 'NABARD'],
    },
    {
      category: 'Public Sector Undertakings (PSUs)',
      options: [
        'ONGC', 'BHEL', 'NTPC', 'GAIL', 'SAIL', 'IOCL', 'HPCL', 'BPCL', 'Coal India',
        'HAL', 'BEL', 'ISRO', 'DRDO', 'NPCIL', 'Railways',
      ],
    },
    {
      category: 'Other Government',
      options: [
        'Postal Department', 'Municipal Corporation', 'State Electricity Board',
        'Water Department', 'Income Tax Department', 'GST Department', 'Election Commission',
        'Public Works Department', 'Forest Department', 'Customs Department',
        'Other Government Employee',
      ],
    },
  ],
};

export function isWorkingEmploymentType(type) {
  return SIGNUP_EMPLOYMENT_WORKING_TYPES.includes(type);
}

export function usesCompanyLogoSearch(type) {
  return type === SIGNUP_EMPLOYMENT_TYPE.PRIVATE;
}

export function usesCompanyFreeText(type) {
  return type === SIGNUP_EMPLOYMENT_TYPE.BUSINESS || type === SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT;
}

export function asksPackage(type) {
  return isWorkingEmploymentType(type);
}

/** @returns {OccupationGroup[]} */
export function occupationsForType(type) {
  return OCCUPATIONS_BY_EMPLOYMENT_TYPE[type] || [];
}

/** Flat list of occupation option strings for a signup employment type. */
export function flatOccupationsForType(type) {
  return occupationsForType(type).flatMap((group) => group.options);
}

/**
 * Map signup employment chip → Profile fields for step4.
 * @returns {{ employmentStatus: string, employerType?: string }}
 */
export function mapSignupEmploymentToProfile(type) {
  switch (type) {
    case SIGNUP_EMPLOYMENT_TYPE.PRIVATE:
      return { employmentStatus: 'Employed', employerType: 'Private Sector' };
    case SIGNUP_EMPLOYMENT_TYPE.BUSINESS:
      return { employmentStatus: 'Business Owner' };
    case SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT:
      return { employmentStatus: 'Employed', employerType: 'Government / Public Sector' };
    case SIGNUP_EMPLOYMENT_TYPE.STUDENT:
      return { employmentStatus: 'Student' };
    case SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING:
      return { employmentStatus: 'Not Working' };
    default:
      return { employmentStatus: '' };
  }
}

/**
 * Map stored Profile employmentStatus (+ first job employerType) → signup Sector chip.
 * Legacy Self-Employed / MNC / Defence / NGO fold into Business or Private catalogs.
 */
export function mapProfileToSignupEmploymentType(profile = {}) {
  const status = String(profile?.employmentStatus || '').trim();
  if (status === 'Student') return SIGNUP_EMPLOYMENT_TYPE.STUDENT;
  if (status === 'Not Working') return SIGNUP_EMPLOYMENT_TYPE.NOT_WORKING;
  if (status === 'Business Owner' || status === 'Self-Employed') {
    return SIGNUP_EMPLOYMENT_TYPE.BUSINESS;
  }
  if (status === 'Employed') {
    const employerType = String(
      profile?.employments?.[0]?.employerType
      || profile?.employerType
      || '',
    ).trim();
    if (
      employerType === 'Government / Public Sector'
      || employerType === 'Government / PSU'
      || employerType === 'Defence / Paramilitary'
    ) {
      return SIGNUP_EMPLOYMENT_TYPE.GOVERNMENT;
    }
    return SIGNUP_EMPLOYMENT_TYPE.PRIVATE;
  }
  return '';
}

/** LPA → absolute INR string for Profile.annualIncome. */
export function lpaToAnnualIncome(lpa) {
  const n = Number(lpa);
  if (!Number.isFinite(n) || n < 0) return '';
  return String(Math.round(n * 100000));
}

/** Absolute INR (string/number) → LPA number for the slider. */
export function annualIncomeToLpa(annualIncome) {
  const n = Number(String(annualIncome || '').replace(/,/g, ''));
  if (!Number.isFinite(n) || n < 0) return LPA_SLIDER_MIN;
  const lpa = n / 100000;
  const stepped = Math.round(lpa / LPA_SLIDER_STEP) * LPA_SLIDER_STEP;
  return Math.min(LPA_SLIDER_MAX, Math.max(LPA_SLIDER_MIN, stepped));
}

export function clampLpa(lpa) {
  const n = Number(lpa);
  if (!Number.isFinite(n)) return LPA_SLIDER_MIN;
  const stepped = Math.round(n / LPA_SLIDER_STEP) * LPA_SLIDER_STEP;
  return Math.min(LPA_SLIDER_MAX, Math.max(LPA_SLIDER_MIN, stepped));
}

export function formatLpaLabel(lpa) {
  const n = clampLpa(lpa);
  const text = Number.isInteger(n) ? String(n) : n.toFixed(1);
  if (n >= LPA_SLIDER_MAX) return `${text}+ LPA`;
  return `${text} LPA`;
}

/**
 * Build Step4 PATCH body from Self signup employment draft (+ optional educations).
 * @param {object} draft emptyEmploymentDraft-shaped
 * @param {{ educations?: object[] }} [extra]
 */
export function buildSignupEmploymentStep4Payload(draft, extra = {}) {
  const type = draft?.employmentType || '';
  const mapped = mapSignupEmploymentToProfile(type);
  const currency = draft?.packageCurrency || 'INR';
  const packageRaw = draft?.packageValue != null && String(draft.packageValue) !== ''
    ? draft.packageValue
    : draft?.packageLpa;
  const income = asksPackage(type)
    ? packageValueToStoredIncome(packageRaw, currency)
    : '';
  const profession = String(draft?.profession || '').trim();
  const companyName = String(draft?.companyName || '').trim();
  const companyDomain = String(draft?.companyDomain || '').trim();
  const companyLogoUrl = String(draft?.companyLogoUrl || '').trim();

  const payload = {
    employmentStatus: mapped.employmentStatus || '',
    occupation: profession || '',
    annualIncome: income || '',
    annualIncomeCurrency: asksPackage(type) ? currency : 'INR',
  };

  if (Array.isArray(extra.educations) && extra.educations.length > 0) {
    payload.educations = extra.educations;
  }

  if (mapped.employmentStatus === 'Employed') {
    payload.employments = [{
      designation: profession,
      employerType: mapped.employerType || '',
      companyName,
      companyDomain,
      companyLogoUrl,
      annualIncome: income || '',
      annualIncomeCurrency: currency || 'INR',
      isCurrent: true,
      sortOrder: 0,
    }];
    payload.businesses = [];
  } else if (mapped.employmentStatus === 'Business Owner') {
    payload.businesses = [{
      businessName: companyName,
      businessType: 'Other',
      businessTypeOther: profession || 'Business',
      businessNature: profession,
      annualTurnover: income || '',
      annualTurnoverCurrency: currency || 'INR',
      isCurrent: true,
      sortOrder: 0,
    }];
    payload.employments = [];
  } else {
    payload.employments = [];
    payload.businesses = [];
  }

  return payload;
}
