import {
  EDUCATION_SPECIALIZATION_OPTIONS,
  SCHOOL_STREAM_OPTIONS,
  degreesForLevel,
  isSchoolLevel,
} from '../../config/educationOptions';
import { INCOME_SOURCE_OPTIONS, normalizeIncomeSource } from '../../config/constants';

/** Form-row shape. `fieldOfStudyOther` is UI-only (collapsed into fieldOfStudy on save). */
export const EMPTY_EDUCATION = {
  level: '',
  levelOther: '',
  degreeType: '',
  degreeTypeOther: '',
  fieldOfStudy: '',
  fieldOfStudyOther: '',
  collegeName: '',
  universityName: '',
  collegeDomain: '',
  collegeLogoUrl: '',
  collegeCity: '',
  collegeCityOther: '',
  collegeState: '',
  collegeStateOther: '',
  collegeCountry: '',
  collegeCountryOther: '',
  cgpa: '',
  passingYear: '',
};

export const EMPTY_EMPLOYMENT = { designation: '', employerType: '', companyName: '', companyDomain: '', companyLogoUrl: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: true };
export const EMPTY_BUSINESS = { businessName: '', businessAddress: '', businessType: '', businessTypeOther: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', isCurrent: true };
export const EMPTY_INCOME_SOURCE = { source: '', sourceOther: '', amount: '', amountCurrency: 'INR' };
export const EMPTY_SIBLING = { type: 'Brother', name: '', occupation: '', city: '', education: '', mobile: '', isDeceased: false, isMarried: false, spouseName: '', spouseOccupation: '', spouseCity: '', spouseEducation: '', spouseMobile: '', spouseIsDeceased: false, filName: '', filOccupation: '', filCity: '', filMobile: '', filIsDeceased: false };
export const EMPTY_RELATIVE = { name: '', city: '', mobile: '', isDeceased: false };
export const EMPTY_ADDRESS = { label: '', line1: '', city: '', state: '', pincode: '' };

const text = (value) => value || '';

function optionValues(options) {
  return (options || []).map((o) => (typeof o === 'string' ? o : o.value));
}

/**
 * Map a DB education row into Edit form state:
 * - Merge universityName into collegeName when college empty
 * - Map custom degree/field values to Other + *Other text for signup-style pickers
 */
export function hydrateEducationRow(row = {}) {
  const base = {
    ...EMPTY_EDUCATION,
    ...Object.fromEntries(Object.keys(EMPTY_EDUCATION).map((key) => [key, text(row[key])])),
  };

  if (!base.collegeName && base.universityName) {
    base.collegeName = base.universityName;
  }

  const school = isSchoolLevel(base.level);
  const degreeVals = optionValues(degreesForLevel(base.level));
  if (base.degreeType && base.degreeType !== 'Other' && degreeVals.length && !degreeVals.includes(base.degreeType)) {
    base.degreeTypeOther = base.degreeTypeOther || base.degreeType;
    base.degreeType = 'Other';
  }

  const fieldCatalog = school ? SCHOOL_STREAM_OPTIONS : EDUCATION_SPECIALIZATION_OPTIONS;
  const fieldVals = optionValues(fieldCatalog);
  if (base.fieldOfStudy && base.fieldOfStudy !== 'Other' && fieldVals.length && !fieldVals.includes(base.fieldOfStudy)) {
    base.fieldOfStudyOther = base.fieldOfStudyOther || base.fieldOfStudy;
    base.fieldOfStudy = 'Other';
  }

  return base;
}

/**
 * Persist education for step4 — qualification + institution logo.
 * Location / universityName / passingYear / cgpa cleared from this UI path.
 */
export function serializeEducationForSave(edu, sortOrder = 0) {
  const school = isSchoolLevel(edu?.level);
  const field = edu?.fieldOfStudy === 'Other'
    ? (String(edu?.fieldOfStudyOther || '').trim() || 'Other')
    : (edu?.fieldOfStudy || '');

  let degreeType = school ? '' : (edu?.degreeType || '');
  let degreeTypeOther = '';
  if (!school && edu?.degreeType === 'Other') {
    const custom = String(edu?.degreeTypeOther || '').trim() || 'Other';
    degreeType = custom;
    degreeTypeOther = custom === 'Other' ? '' : custom;
  }

  return {
    level: edu?.level || '',
    levelOther: '',
    degreeType,
    degreeTypeOther,
    fieldOfStudy: field,
    collegeName: edu?.collegeName || '',
    universityName: '',
    collegeDomain: edu?.collegeDomain || '',
    collegeLogoUrl: edu?.collegeLogoUrl || '',
    collegeCity: '',
    collegeCityOther: '',
    collegeState: '',
    collegeStateOther: '',
    collegeCountry: '',
    collegeCountryOther: '',
    cgpa: '',
    passingYear: '',
    sortOrder,
  };
}

export function hydrateProfileCollections(profile = {}) {
  const relativeRows = (category) => (profile.relatives || [])
    .filter((row) => row.category === category)
    .map((row) => ({
      ...EMPTY_RELATIVE,
      name: text(row.name),
      city: text(row.city),
      mobile: text(row.mobile),
      isDeceased: Boolean(row.isDeceased),
      ...(category === 'CUSTOM' ? { customRelation: text(row.customRelation) } : {}),
    }));

  return {
    educations: profile.educations?.length
      ? profile.educations.map((row) => hydrateEducationRow(row))
      : [{ ...EMPTY_EDUCATION }],
    employments: profile.employments?.length
      ? profile.employments.map((row) => ({
          ...EMPTY_EMPLOYMENT,
          ...Object.fromEntries(Object.keys(EMPTY_EMPLOYMENT).map((key) => [key, key === 'isCurrent' ? row[key] !== false : text(row[key])])),
        }))
      : [{ ...EMPTY_EMPLOYMENT }],
    businesses: profile.businesses?.length
      ? profile.businesses.map((row) => ({
          ...EMPTY_BUSINESS,
          ...Object.fromEntries(Object.keys(EMPTY_BUSINESS).map((key) => [key, key === 'isCurrent' ? row[key] !== false : text(row[key])])),
        }))
      : [{ ...EMPTY_BUSINESS }],
    incomeSources: (profile.incomeSources || []).map((row) => {
      const rawSource = text(row.source);
      const normalized = normalizeIncomeSource(rawSource);
      if (rawSource && !INCOME_SOURCE_OPTIONS.includes(normalized)) {
        return {
          ...EMPTY_INCOME_SOURCE,
          source: 'Other',
          sourceOther: text(row.sourceOther) || rawSource,
          amount: text(row.amount),
          amountCurrency: row.amountCurrency || 'INR',
        };
      }
      return {
        ...EMPTY_INCOME_SOURCE,
        source: normalized || '',
        sourceOther: text(row.sourceOther),
        amount: text(row.amount),
        amountCurrency: row.amountCurrency || 'INR',
      };
    }),
    siblings: (profile.siblings || []).map((row) => ({
      ...EMPTY_SIBLING,
      ...Object.fromEntries(Object.keys(EMPTY_SIBLING).map((key) => {
        if (['isDeceased', 'isMarried', 'spouseIsDeceased', 'filIsDeceased'].includes(key)) return [key, Boolean(row[key])];
        if (key === 'type') return [key, row.type === 'SISTER' ? 'Sister' : 'Brother'];
        return [key, text(row[key])];
      })),
    })),
    kakas: relativeRows('KAKA'),
    mamas: relativeRows('MAMA'),
    fuvas: relativeRows('FUVA'),
    mavsas: relativeRows('MAVSA'),
    customRelatives: relativeRows('CUSTOM'),
    addresses: (profile.addresses || []).slice(0, 2).map((row) => {
      const line1 = text(row.line1);
      const label = text(row.label);
      const city = text(row.city);
      const state = text(row.state);
      const pincode = text(row.pincode);
      // Prefer free-text line1; fold legacy structured fields into one string for editing.
      const legacyBits = [label, line1, [city, state, pincode].filter(Boolean).join(' ')].filter(Boolean);
      const flattened = line1 && !label && !city && !state && !pincode
        ? line1
        : legacyBits.join(', ');
      return {
        ...EMPTY_ADDRESS,
        line1: flattened,
      };
    }),
  };
}
