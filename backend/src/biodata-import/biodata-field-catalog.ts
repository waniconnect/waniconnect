import { BIODATA_OPTION_SETS, BiodataOptionSet } from './biodata-field-options';

export type BiodataValueType = 'string' | 'date' | 'boolean' | 'list' | 'phone';
export type BiodataControlType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'button-group'
  | 'chips'
  | 'multi-select'
  | 'toggle'
  | 'phone'
  | 'location'
  | 'time'
  | 'income';

export type BiodataFieldDescriptor = {
  path: string;
  label: string;
  section: 1 | 2 | 3 | 4;
  group: string;
  type: BiodataValueType;
  control: BiodataControlType;
  optionSet?: BiodataOptionSet;
  options?: readonly string[];
  otherPath?: string;
};

const field = (
  path: string,
  label: string,
  section: BiodataFieldDescriptor['section'],
  group: string,
  type: BiodataValueType = 'string',
  control: BiodataControlType = 'text',
  optionSet?: BiodataOptionSet,
  otherPath?: string,
): BiodataFieldDescriptor => ({
  path,
  label,
  section,
  group,
  type,
  control,
  optionSet,
  options: optionSet ? BIODATA_OPTION_SETS[optionSet] : undefined,
  otherPath,
});

const personFields = (
  prefix: string,
  label: string,
  group: string,
): BiodataFieldDescriptor[] => [
  field(`${prefix}IsDeceased`, `${label} is deceased`, 4, group, 'boolean', 'toggle'),
  field(`${prefix}Title`, `${label} title`, 4, group, 'string', 'select', 'title'),
  field(`${prefix}Name`, `${label} name`, 4, group),
  field(`${prefix}Occupation`, `${label} occupation`, 4, group),
  field(`${prefix}Mobile`, `${label} mobile`, 4, group, 'phone', 'phone'),
  field(`${prefix}City`, `${label} city`, 4, group),
];

const collectionPersonFields = (
  collection: string,
  label: string,
  group: string,
  includeMobile: boolean,
): BiodataFieldDescriptor[] => [
  field(`${collection}[].isDeceased`, `${label} is deceased`, 4, group, 'boolean', 'toggle'),
  field(`${collection}[].title`, `${label} title`, 4, group, 'string', 'select', 'title'),
  field(`${collection}[].name`, `${label} name`, 4, group),
  field(`${collection}[].occupation`, `${label} occupation`, 4, group),
  ...(includeMobile
    ? [field(`${collection}[].mobile`, `${label} mobile`, 4, group, 'phone', 'phone')]
    : []),
  field(`${collection}[].city`, `${label} city`, 4, group),
];

const prefixedCollectionPersonFields = (
  collection: string,
  prefix: string,
  label: string,
  group: string,
  includeMobile: boolean,
): BiodataFieldDescriptor[] => [
  field(`${collection}[].${prefix}IsDeceased`, `${label} is deceased`, 4, group, 'boolean', 'toggle'),
  field(`${collection}[].${prefix}Title`, `${label} title`, 4, group, 'string', 'select', 'title'),
  field(`${collection}[].${prefix}Name`, `${label} name`, 4, group),
  field(`${collection}[].${prefix}Occupation`, `${label} occupation`, 4, group),
  ...(includeMobile
    ? [field(`${collection}[].${prefix}Mobile`, `${label} mobile`, 4, group, 'phone', 'phone')]
    : []),
  field(`${collection}[].${prefix}City`, `${label} city`, 4, group),
];

export const BIODATA_FIELD_CATALOG: BiodataFieldDescriptor[] = [
  field('community', 'Community', 1, 'Culture and residence', 'string', 'select', 'community'),
  field('maritalStatus', 'Marital status', 1, 'Culture and residence', 'string', 'select', 'maritalStatus'),
  field('gotra', 'Gotra', 1, 'Culture and residence', 'string', 'select', 'gotra', 'gotraOther'),
  field('gotraOther', 'Other gotra', 1, 'Culture and residence'),
  field('kuldevi', 'Kuldevi', 1, 'Culture and residence', 'string', 'select', 'kuldevi'),
  field('motherTongue', 'Mother tongue', 1, 'Culture and residence', 'string', 'select', 'motherTongue', 'motherTongueOther'),
  field('motherTongueOther', 'Other mother tongue', 1, 'Culture and residence'),
  field('religiousPractice', 'Religious practice', 1, 'Culture and residence', 'string', 'select', 'religiousPractice'),
  field('currentCity', 'Current residence', 1, 'Culture and residence', 'string', 'location'),
  field('currentState', 'Current state', 1, 'Culture and residence'),
  field('currentCountry', 'Current country', 1, 'Culture and residence'),
  field('about', 'About yourself', 1, 'Introduction', 'string', 'textarea'),
  field('birthName', 'Birth name', 1, 'Birth details'),
  field('birthPlace', 'Birth place', 1, 'Birth details', 'string', 'location'),
  field('birthTime', 'Birth time', 1, 'Birth details', 'string', 'time'),

  field('complexion', 'Complexion', 2, 'Physical attributes', 'string', 'button-group', 'complexion'),
  field('height', 'Height', 2, 'Physical attributes', 'string', 'select', 'height'),
  field('bloodGroup', 'Blood group', 2, 'Physical attributes', 'string', 'button-group', 'bloodGroup'),
  field('disability', 'Disability / special needs', 2, 'Physical attributes', 'string', 'button-group', 'disability', 'disabilityOther'),
  field('disabilityOther', 'Other disability / special needs', 2, 'Physical attributes'),
  field('diet', 'Diet', 2, 'Lifestyle and habits', 'string', 'button-group', 'diet'),
  field('exercise', 'Exercise / fitness', 2, 'Lifestyle and habits', 'string', 'button-group', 'exercise'),
  field('smoking', 'Smoking', 2, 'Lifestyle and habits', 'string', 'button-group', 'smoking'),
  field('drinking', 'Drinking', 2, 'Lifestyle and habits', 'string', 'button-group', 'drinking'),
  field('hobbies', 'Hobbies', 2, 'Interests', 'list', 'chips'),
  field('favCuisine', 'Favourite cuisine', 2, 'Interests', 'list', 'multi-select', 'favCuisine', 'favCuisineOther'),
  field('favCuisineOther', 'Other favourite cuisine', 2, 'Interests'),
  field('favMusic', 'Favourite music', 2, 'Interests', 'list', 'multi-select', 'favMusic', 'favMusicOther'),
  field('favMusicOther', 'Other favourite music', 2, 'Interests'),
  field('favSports', 'Favourite sports / activity', 2, 'Interests', 'list', 'multi-select', 'favSports', 'favSportsOther'),
  field('favSportsOther', 'Other favourite sports / activity', 2, 'Interests'),
  field('languagesKnown', 'Languages known', 2, 'Interests', 'list', 'multi-select', 'languagesKnown', 'languagesKnownOther'),
  field('languagesKnownOther', 'Other language', 2, 'Interests'),
  field('favMovies', 'Favourite movies / series', 2, 'Interests', 'list', 'multi-select', 'favMovies', 'favMoviesOther'),
  field('favMoviesOther', 'Other favourite movies / series', 2, 'Interests'),
  field('favTravel', 'Favourite travel', 2, 'Interests', 'list', 'multi-select', 'favTravel', 'favTravelOther'),
  field('favTravelOther', 'Other travel preference', 2, 'Interests'),
  field('expectations', 'Partner expectations', 2, 'Partner preferences', 'list', 'multi-select', 'expectations', 'expectationsOther'),
  field('expectationsOther', 'Other partner expectation', 2, 'Partner preferences'),

  field('employmentStatus', 'Employment status', 3, 'Employment', 'string', 'button-group', 'employmentStatus'),
  field('workType', 'Work type', 3, 'Employment', 'string', 'button-group', 'workType'),
  field('leaveDays', 'Weekly off', 3, 'Employment', 'string', 'button-group', 'leaveDays'),
  field('leaveDaysCustom', 'Specific weekly off days', 3, 'Employment', 'list', 'chips', 'weekday'),
  field('occupation', 'Profession', 3, 'Employment'),
  field('annualIncome', 'Annual income', 3, 'Employment', 'string', 'income'),
  field('annualIncomeCurrency', 'Income currency', 3, 'Employment', 'string', 'select', 'currency'),
  field('workCity', 'Work location', 3, 'Employment', 'string', 'location'),
  field('workState', 'Work state', 3, 'Employment'),
  field('workCountry', 'Work country', 3, 'Employment'),
  field('studentCourse', 'Current course / programme', 3, 'Employment'),
  field('expectedYear', 'Expected completion year', 3, 'Employment', 'string', 'select', 'expectedYear'),
  field('notWorkingReason', 'Not working reason', 3, 'Employment', 'string', 'select', 'notWorkingReason'),
  field('educations[].level', 'Qualification level', 3, 'Education', 'string', 'select', 'educationLevel', 'educations[].levelOther'),
  field('educations[].levelOther', 'Other qualification level', 3, 'Education'),
  field('educations[].degreeType', 'Degree name', 3, 'Education', 'string', 'select', 'degreeType', 'educations[].degreeTypeOther'),
  field('educations[].degreeTypeOther', 'Other degree name', 3, 'Education'),
  field('educations[].fieldOfStudy', 'Field / specialisation', 3, 'Education'),
  field('educations[].collegeName', 'College / institute', 3, 'Education'),
  field('educations[].universityName', 'University / board', 3, 'Education'),
  field('educations[].collegeCity', 'College location', 3, 'Education', 'string', 'location'),
  field('educations[].collegeState', 'College state', 3, 'Education'),
  field('educations[].collegeCountry', 'College country', 3, 'Education'),
  field('educations[].cgpa', 'Percentage / CGPA', 3, 'Education'),
  field('employments[].designation', 'Job title / designation', 3, 'Employment history'),
  field('employments[].employerType', 'Employer type', 3, 'Employment history', 'string', 'select', 'employerType'),
  field('employments[].companyName', 'Company name', 3, 'Employment history'),
  field('employments[].companyAddress', 'Company address', 3, 'Employment history'),
  field('employments[].annualIncome', 'Annual income', 3, 'Employment history', 'string', 'income'),
  field('employments[].annualIncomeCurrency', 'Income currency', 3, 'Employment history', 'string', 'select', 'currency'),
  field('employments[].workCity', 'Work location', 3, 'Employment history', 'string', 'location'),
  field('employments[].workState', 'Work state', 3, 'Employment history'),
  field('employments[].workCountry', 'Work country', 3, 'Employment history'),
  field('employments[].isCurrent', 'Current employment', 3, 'Employment history', 'boolean', 'toggle'),
  field('businesses[].businessName', 'Business name', 3, 'Business history'),
  field('businesses[].businessAddress', 'Business address', 3, 'Business history'),
  field('businesses[].businessType', 'Business type', 3, 'Business history', 'string', 'select', 'businessType', 'businesses[].businessTypeOther'),
  field('businesses[].businessTypeOther', 'Other business type', 3, 'Business history'),
  field('businesses[].businessNature', 'Nature of business', 3, 'Business history'),
  field('businesses[].annualTurnover', 'Annual turnover', 3, 'Business history', 'string', 'income'),
  field('businesses[].annualTurnoverCurrency', 'Turnover currency', 3, 'Business history', 'string', 'select', 'currency'),
  field('businesses[].employeeCount', 'Team size', 3, 'Business history', 'string', 'select', 'employeeCount'),
  field('businesses[].isCurrent', 'Current business', 3, 'Business history', 'boolean', 'toggle'),
  field('incomeSources[].source', 'Income source', 3, 'Additional income', 'string', 'select', 'incomeSource', 'incomeSources[].sourceOther'),
  field('incomeSources[].sourceOther', 'Other income source', 3, 'Additional income'),
  field('incomeSources[].amount', 'Annual amount', 3, 'Additional income', 'string', 'income'),
  field('incomeSources[].amountCurrency', 'Currency', 3, 'Additional income', 'string', 'select', 'currency'),

  field('familyType', 'Family type', 4, 'Family overview', 'string', 'button-group', 'familyType'),
  ...personFields('father', 'Father', 'Parents'),
  ...personFields('mother', 'Mother', 'Parents'),
  ...personFields('paternalGrand', 'Paternal grandfather', 'Grandfathers'),
  ...personFields('maternalGrand', 'Maternal grandfather', 'Grandfathers'),
  field('siblings[].type', 'Sibling type', 4, 'Siblings', 'string', 'button-group', 'siblingType'),
  ...collectionPersonFields('siblings', 'Sibling', 'Siblings', true),
  field('siblings[].education', 'Sibling education', 4, 'Siblings'),
  field('siblings[].isMarried', 'Sibling is married', 4, 'Siblings', 'boolean', 'toggle'),
  ...prefixedCollectionPersonFields('siblings', 'spouse', 'Spouse', 'Siblings', true),
  field('siblings[].spouseEducation', 'Spouse education', 4, 'Siblings'),
  ...prefixedCollectionPersonFields('siblings', 'fil', 'Father-in-law', 'Siblings', true),
  field('relatives[].category', 'Relationship category', 4, 'Extended family', 'string', 'select', 'relativeCategory'),
  field('relatives[].customRelation', 'Relationship', 4, 'Extended family'),
  ...collectionPersonFields('relatives', 'Relative', 'Extended family', true),
  field('addresses[].label', 'Address label', 4, 'Addresses'),
  field('addresses[].line1', 'Full address', 4, 'Addresses', 'string', 'textarea'),
  field('addresses[].city', 'City / town', 4, 'Addresses'),
  field('addresses[].state', 'District / state', 4, 'Addresses'),
  field('addresses[].pincode', 'PIN code', 4, 'Addresses'),
];

export type ExtractedProposal = {
  path: string;
  value: string;
  confidence: number;
  sourceText: string;
  warning?: string | null;
};

export type BiodataExtractionDraft = {
  detectedLanguages: string[];
  proposals: ExtractedProposal[];
  /** Stage-1 human OCR JSON from Gemini (lines/personal/family/contact). Mapping is separate. */
  geminiDocument?: unknown;
};

export function resolveBiodataField(path: string): BiodataFieldDescriptor | undefined {
  return BIODATA_FIELD_CATALOG.find((descriptor) => {
    const pattern = `^${descriptor.path
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace('\\[\\]', '\\[\\d+\\]')}$`;
    return new RegExp(pattern).test(path);
  });
}
