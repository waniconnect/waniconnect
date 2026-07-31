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
  section: 1 | 2 | 3;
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
  field(`${prefix}IsDeceased`, `${label} is deceased`, 3, group, 'boolean', 'toggle'),
  field(`${prefix}Title`, `${label} title`, 3, group, 'string', 'select', 'title'),
  field(`${prefix}Name`, `${label} name`, 3, group),
  field(`${prefix}Occupation`, `${label} occupation`, 3, group),
  field(`${prefix}Mobile`, `${label} mobile`, 3, group, 'phone', 'phone'),
  field(`${prefix}City`, `${label} city`, 3, group),
];

const collectionPersonFields = (
  collection: string,
  label: string,
  group: string,
  includeMobile: boolean,
): BiodataFieldDescriptor[] => [
  field(`${collection}[].isDeceased`, `${label} is deceased`, 3, group, 'boolean', 'toggle'),
  field(`${collection}[].title`, `${label} title`, 3, group, 'string', 'select', 'title'),
  field(`${collection}[].name`, `${label} name`, 3, group),
  field(`${collection}[].occupation`, `${label} occupation`, 3, group),
  ...(includeMobile
    ? [field(`${collection}[].mobile`, `${label} mobile`, 3, group, 'phone', 'phone')]
    : []),
  field(`${collection}[].city`, `${label} city`, 3, group),
];

const prefixedCollectionPersonFields = (
  collection: string,
  prefix: string,
  label: string,
  group: string,
  includeMobile: boolean,
): BiodataFieldDescriptor[] => [
  field(`${collection}[].${prefix}IsDeceased`, `${label} is deceased`, 3, group, 'boolean', 'toggle'),
  field(`${collection}[].${prefix}Title`, `${label} title`, 3, group, 'string', 'select', 'title'),
  field(`${collection}[].${prefix}Name`, `${label} name`, 3, group),
  field(`${collection}[].${prefix}Occupation`, `${label} occupation`, 3, group),
  ...(includeMobile
    ? [field(`${collection}[].${prefix}Mobile`, `${label} mobile`, 3, group, 'phone', 'phone')]
    : []),
  field(`${collection}[].${prefix}City`, `${label} city`, 3, group),
];

export const BIODATA_FIELD_CATALOG: BiodataFieldDescriptor[] = [
  // Culture / birth — collected on the post-account biodata gate (or confirm screen).
  field('community', 'Community', 1, 'Culture and residence', 'string', 'select', 'community'),
  field('maritalStatus', 'Marital status', 1, 'Culture and residence', 'string', 'button-group', 'maritalStatus'),
  field('currentCity', 'Current residence', 1, 'Culture and residence', 'string', 'location'),
  field('currentState', 'Current state', 1, 'Culture and residence'),
  field('currentCountry', 'Current country', 1, 'Culture and residence'),
  field('birthName', 'Birth name', 1, 'Birth details'),
  field('birthPlace', 'Birth place', 1, 'Birth details', 'string', 'location'),
  field('birthTime', 'Birth time', 1, 'Birth details', 'string', 'time'),

  field('about', 'About yourself', 1, 'Introduction', 'string', 'textarea'),
  field('complexion', 'Complexion', 1, 'Physical attributes', 'string', 'button-group', 'complexion'),
  field('height', 'Height', 1, 'Physical attributes', 'string', 'select', 'height'),
  field('bloodGroup', 'Blood group', 1, 'Physical attributes', 'string', 'button-group', 'bloodGroup'),
  field('disability', 'Disability / special needs', 1, 'Physical attributes', 'string', 'button-group', 'disability', 'disabilityOther'),
  field('disabilityOther', 'Other disability / special needs', 1, 'Physical attributes'),
  field('diet', 'Diet', 1, 'Lifestyle and habits', 'string', 'button-group', 'diet'),
  field('exercise', 'Exercise / fitness', 1, 'Lifestyle and habits', 'string', 'button-group', 'exercise'),
  field('smoking', 'Smoking', 1, 'Lifestyle and habits', 'string', 'button-group', 'smoking'),
  field('drinking', 'Drinking', 1, 'Lifestyle and habits', 'string', 'button-group', 'drinking'),
  field('hobbies', 'Hobbies', 1, 'Interests', 'list', 'chips'),
  field('favCuisine', 'Favourite cuisine', 1, 'Interests', 'list', 'multi-select', 'favCuisine', 'favCuisineOther'),
  field('favCuisineOther', 'Other favourite cuisine', 1, 'Interests'),
  field('favMusic', 'Favourite music', 1, 'Interests', 'list', 'multi-select', 'favMusic', 'favMusicOther'),
  field('favMusicOther', 'Other favourite music', 1, 'Interests'),
  field('favSports', 'Favourite sports / activity', 1, 'Interests', 'list', 'multi-select', 'favSports', 'favSportsOther'),
  field('favSportsOther', 'Other favourite sports / activity', 1, 'Interests'),
  field('languagesKnown', 'Languages known', 1, 'Interests', 'list', 'multi-select', 'languagesKnown', 'languagesKnownOther'),
  field('languagesKnownOther', 'Other language', 1, 'Interests'),
  field('favMovies', 'Favourite movies / series', 1, 'Interests', 'list', 'multi-select', 'favMovies', 'favMoviesOther'),
  field('favMoviesOther', 'Other favourite movies / series', 1, 'Interests'),
  field('favTravel', 'Favourite travel', 1, 'Interests', 'list', 'multi-select', 'favTravel', 'favTravelOther'),
  field('favTravelOther', 'Other travel preference', 1, 'Interests'),

  field('employmentStatus', 'Employment status', 2, 'Employment', 'string', 'button-group', 'employmentStatus'),
  field('workType', 'Work type', 2, 'Employment', 'string', 'button-group', 'workType'),
  field('leaveDays', 'Weekly off', 2, 'Employment', 'string', 'button-group', 'leaveDays'),
  field('leaveDaysCustom', 'Specific weekly off days', 2, 'Employment', 'list', 'chips', 'weekday'),
  field('occupation', 'Profession', 2, 'Employment'),
  field('annualIncome', 'Annual income', 2, 'Employment', 'string', 'income'),
  field('annualIncomeCurrency', 'Income currency', 2, 'Employment', 'string', 'select', 'currency'),
  field('workCity', 'Work location', 2, 'Employment', 'string', 'location'),
  field('workState', 'Work state', 2, 'Employment'),
  field('workCountry', 'Work country', 2, 'Employment'),
  field('studentCourse', 'Current course / programme', 2, 'Employment'),
  field('expectedYear', 'Expected completion year', 2, 'Employment', 'string', 'select', 'expectedYear'),
  field('notWorkingReason', 'Not working reason', 2, 'Employment', 'string', 'select', 'notWorkingReason'),
  field('educations[].level', 'Qualification level', 2, 'Education', 'string', 'select', 'educationLevel', 'educations[].levelOther'),
  field('educations[].levelOther', 'Other qualification level', 2, 'Education'),
  field('educations[].degreeType', 'Degree name', 2, 'Education', 'string', 'select', 'degreeType', 'educations[].degreeTypeOther'),
  field('educations[].degreeTypeOther', 'Other degree name', 2, 'Education'),
  field('educations[].fieldOfStudy', 'Field / specialisation', 2, 'Education'),
  field('educations[].collegeName', 'College / institute', 2, 'Education'),
  field('educations[].universityName', 'University / board', 2, 'Education'),
  field('educations[].collegeCity', 'College location', 2, 'Education', 'string', 'location'),
  field('educations[].collegeState', 'College state', 2, 'Education'),
  field('educations[].collegeCountry', 'College country', 2, 'Education'),
  field('educations[].cgpa', 'Percentage / CGPA', 2, 'Education'),
  field('educations[].passingYear', 'Passing year', 2, 'Education'),
  field('employments[].designation', 'Job title / designation', 2, 'Employment history'),
  field('employments[].employerType', 'Employer type', 2, 'Employment history', 'string', 'select', 'employerType'),
  field('employments[].companyName', 'Company name', 2, 'Employment history'),
  field('employments[].companyDomain', 'Company domain', 2, 'Employment history'),
  field('employments[].companyLogoUrl', 'Company logo URL', 2, 'Employment history'),
  field('employments[].companyAddress', 'Company address', 2, 'Employment history'),
  field('employments[].annualIncome', 'Annual income', 2, 'Employment history', 'string', 'income'),
  field('employments[].annualIncomeCurrency', 'Income currency', 2, 'Employment history', 'string', 'select', 'currency'),
  field('employments[].workCity', 'Work location', 2, 'Employment history', 'string', 'location'),
  field('employments[].workState', 'Work state', 2, 'Employment history'),
  field('employments[].workCountry', 'Work country', 2, 'Employment history'),
  field('employments[].isCurrent', 'Current employment', 2, 'Employment history', 'boolean', 'toggle'),
  field('businesses[].businessName', 'Business name', 2, 'Business history'),
  field('businesses[].businessAddress', 'Business address', 2, 'Business history'),
  field('businesses[].businessType', 'Business type', 2, 'Business history', 'string', 'select', 'businessType', 'businesses[].businessTypeOther'),
  field('businesses[].businessTypeOther', 'Other business type', 2, 'Business history'),
  field('businesses[].businessNature', 'Nature of business', 2, 'Business history'),
  field('businesses[].annualTurnover', 'Annual turnover', 2, 'Business history', 'string', 'income'),
  field('businesses[].annualTurnoverCurrency', 'Turnover currency', 2, 'Business history', 'string', 'select', 'currency'),
  field('businesses[].employeeCount', 'Team size', 2, 'Business history', 'string', 'select', 'employeeCount'),
  field('businesses[].isCurrent', 'Current business', 2, 'Business history', 'boolean', 'toggle'),
  field('incomeSources[].source', 'Income source', 2, 'Additional income', 'string', 'select', 'incomeSource', 'incomeSources[].sourceOther'),
  field('incomeSources[].sourceOther', 'Other income source', 2, 'Additional income'),
  field('incomeSources[].amount', 'Annual amount', 2, 'Additional income', 'string', 'income'),
  field('incomeSources[].amountCurrency', 'Currency', 2, 'Additional income', 'string', 'select', 'currency'),

  field('familyType', 'Family type', 3, 'Family overview', 'string', 'button-group', 'familyType'),
  ...personFields('father', 'Father', 'Parents'),
  ...personFields('mother', 'Mother', 'Parents'),
  ...personFields('paternalGrand', 'Paternal grandfather', 'Grandfathers'),
  ...personFields('maternalGrand', 'Maternal grandfather', 'Grandfathers'),
  field('siblings[].type', 'Sibling type', 3, 'Siblings', 'string', 'button-group', 'siblingType'),
  ...collectionPersonFields('siblings', 'Sibling', 'Siblings', true),
  field('siblings[].education', 'Sibling education', 3, 'Siblings'),
  field('siblings[].isMarried', 'Sibling is married', 3, 'Siblings', 'boolean', 'toggle'),
  ...prefixedCollectionPersonFields('siblings', 'spouse', 'Spouse', 'Siblings', true),
  field('siblings[].spouseEducation', 'Spouse education', 3, 'Siblings'),
  ...prefixedCollectionPersonFields('siblings', 'fil', 'Father-in-law', 'Siblings', true),
  field('relatives[].category', 'Relationship category', 3, 'Extended family', 'string', 'select', 'relativeCategory'),
  field('relatives[].customRelation', 'Relationship', 3, 'Extended family'),
  ...collectionPersonFields('relatives', 'Relative', 'Extended family', true),
  field('addresses[].label', 'Address label', 3, 'Addresses'),
  field('addresses[].line1', 'Full address', 3, 'Addresses', 'string', 'textarea'),
  field('addresses[].city', 'City / town', 3, 'Addresses'),
  field('addresses[].state', 'District / state', 3, 'Addresses'),
  field('addresses[].pincode', 'PIN code', 3, 'Addresses'),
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
