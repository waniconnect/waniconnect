export const EMPTY_EDUCATION = { level: '', levelOther: '', degreeType: '', degreeTypeOther: '', fieldOfStudy: '', collegeName: '', universityName: '', collegeCity: '', collegeCityOther: '', collegeState: '', collegeStateOther: '', collegeCountry: '', collegeCountryOther: '', cgpa: '', passingYear: '' };
export const EMPTY_EMPLOYMENT = { designation: '', employerType: '', companyName: '', companyDomain: '', companyLogoUrl: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: true };
export const EMPTY_BUSINESS = { businessName: '', businessAddress: '', businessType: '', businessTypeOther: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', isCurrent: true };
export const EMPTY_INCOME_SOURCE = { source: '', sourceOther: '', amount: '', amountCurrency: 'INR' };
export const EMPTY_SIBLING = { type: 'Brother', title: '', name: '', occupation: '', city: '', education: '', mobile: '', isDeceased: false, isMarried: false, spouseTitle: '', spouseName: '', spouseOccupation: '', spouseCity: '', spouseEducation: '', spouseMobile: '', spouseIsDeceased: false, filTitle: '', filName: '', filOccupation: '', filCity: '', filMobile: '', filIsDeceased: false };
export const EMPTY_RELATIVE = { title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false };
export const EMPTY_ADDRESS = { label: '', line1: '', city: '', state: '', pincode: '' };

const text = (value) => value || '';

export function hydrateProfileCollections(profile = {}) {
  const relativeRows = (category) => (profile.relatives || [])
    .filter((row) => row.category === category)
    .map((row) => ({
      ...EMPTY_RELATIVE,
      title: text(row.title),
      name: text(row.name),
      occupation: text(row.occupation),
      city: text(row.city),
      mobile: text(row.mobile),
      isDeceased: Boolean(row.isDeceased),
      ...(category === 'CUSTOM' ? { customRelation: text(row.customRelation) } : {}),
    }));

  return {
    educations: profile.educations?.length
      ? profile.educations.map((row) => ({
          ...EMPTY_EDUCATION,
          ...Object.fromEntries(Object.keys(EMPTY_EDUCATION).map((key) => [key, text(row[key])])),
        }))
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
    incomeSources: (profile.incomeSources || []).map((row) => ({
      ...EMPTY_INCOME_SOURCE,
      source: text(row.source),
      sourceOther: text(row.sourceOther),
      amount: text(row.amount),
      amountCurrency: row.amountCurrency || 'INR',
    })),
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
    addresses: (profile.addresses || []).map((row) => ({
      ...EMPTY_ADDRESS,
      label: text(row.label),
      line1: text(row.line1),
      city: text(row.city),
      state: text(row.state),
      pincode: text(row.pincode),
    })),
  };
}
