import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, useNavigationType } from 'react-router';
import {
  signupSelf,
  signupCreator,
  sendEmailOtp,
  verifyEmailOtp,
  sendPhoneOtp,
  verifyPhoneOtp,
  sendSignupContactOtps,
  checkSignupContactAvailability,
} from '../../../services/authService';
import { updateStep2, updateStep3, updateStep4, updateStep5, presignProfilePhoto } from '../../../services/profileService';
import { useAuthContext } from '../../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  Heart, Check,
  User, Lock, Plus,
  BookOpen, Camera,
} from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectWithOtherInput, MultiSelectWithOtherInput,
} from '../../components/ui/select';
import { SignupStep3 } from './PersonalDetails';
import { SignupStep4 } from './CareerEducation';
import { SignupStep5 } from './FamilyDetails';
import { LocationSelect } from '../../components/LocationSelect';
import { BirthPlaceAutocomplete } from '../../components/BirthPlaceAutocomplete';
import { BirthTimeInput } from '../../components/BirthTimeInput';
import { isValidNationalPhone } from '../../components/PhoneInput';
import { emptyLocationFields } from '../../utils/locationData';
import {
  ProfileForScreen,
  SignupLangScreen,
} from './SignupMobile';
import { AccountScreenFields } from './SignupAccountFields';
import SignupEducationFlow, {
  EDU_STAGE,
  emptyEducationDraft,
  educationEntryFromDraft,
  getEducationStageCopy,
  nextEducationStage,
  prevEducationStage,
  validateEducationStage,
} from './SignupEducationFlow';
import SignupEmploymentFlow, {
  EMP_STAGE,
  emptyEmploymentDraft,
  getEmploymentStageCopy,
  nextEmploymentStage,
  prevEmploymentStage,
  validateEmploymentStage,
} from './SignupEmploymentFlow';
import {
  FlowScreen,
  FlowFormAlert,
  focusFlowField,
  getAccountScreenCopy,
  getAccountScreens,
  getCreatorRelationQuickOptions,
  genderFromProfileFor,
  genderFromCreatorRelation,
  hasSignupOtpProofs,
  candidateLabel,
  possessive,
} from './SignupFlowShell';
import {
  COMMON_UI,
  creatorFieldErrorsMr,
  effectiveCreatorSignupLang,
} from './signupCreatorI18n';
import { SignupBiodataGate } from './SignupBiodataGate';
import { getEffectiveCreatorRelation, getPartnerPreferencesPayload } from './signupFieldUtils';
import { formatWhatsAppOtpError } from '../../utils/whatsappOtpErrors';
import { trackSignupEvent } from '../../../services/signupAnalytics';
import { useTurnstileCaptcha } from '../TurnstileWidget';
import { isAllowedMobileAppDevice } from '../../utils/deviceAccess';
import { MobileAppOnlyScreen } from '../MobileAppOnlyScreen';
import { getSignupStageMeta } from './signupProgress';
import { buildSignupEmploymentStep4Payload } from '../../../config/employmentOptions';
import {
  inputCls,
  KuldeviOptions,
  PROFILE_FOR_OPTIONS,
  GENDER_OPTIONS,
  COMMUNITY_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  GOTRA_OPTIONS,
  PARTNER_PREFERENCE_OPTIONS,
} from '../../../config/constants';

const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const brandCream = '#FDF8F3';
const brandFont = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const primaryBtnShadow = '0 4px 20px rgba(107,20,40,0.35)';
/** Legacy key — cleared on signup mount so old drafts are not restored. */
const SIGNUP_DRAFT_KEY = 'waniconnect.signupDraft';
/** Keep in sync with backend assertPreSignupVerifications window (45 min). */
const OTP_PROOF_WINDOW_MS = 45 * 60 * 1000;
const OTP_PROOF_WARN_MS = 40 * 60 * 1000;
/** Keep in sync with shared/validators PASSWORD_REGEX and signup DTOs. */
const passwordRegex = /^(?=(?:.*[A-Za-z]){6,})(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const createUiKey = () => (
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `row-${Date.now()}-${Math.random().toString(36).slice(2)}`
);

const withUiKeys = (rows = []) => rows.map((row) => ({
  ...row,
  _key: row?._key || createUiKey(),
}));

const withoutUiKey = (row) => Object.fromEntries(
  Object.entries(row).filter(([key]) => key !== '_key'),
);

/**
 * Signup collects account identity in Step 1, then a biodata gate in Step 2
 * (required import with manual escape hatch, optional Aadhaar, short confirm).
 * Personal / career / family forms live in Edit Profile and biodata review.
 * Legacy step 3–5 accordion UI is quarantined (not rendered).
 */
const STEPS = [
  { id: 1, label: 'Account', icon: User, desc: 'Basic account info' },
  { id: 2, label: 'Biodata', icon: Heart, desc: 'Upload biodata & verify' },
];

function Label({ children, required = false }) {
  return (
    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
      {children}
      {required && <span className="text-[#EF4444]"> *</span>}
    </label>
  );
}

function ButtonGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(value === opt ? '' : opt)}
          aria-pressed={value === opt}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6B1428] border-[#6B1428] text-white'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function SignupScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const { login: authLogin } = useAuthContext();
  const captcha = useTurnstileCaptcha();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [showCPwd, setShowCPwd] = useState(false);
  const [showSignupLangPrompt, setShowSignupLangPrompt] = useState(true);
  const [showProfileForPrompt, setShowProfileForPrompt] = useState(true);
  const [profileForRelationOpen, setProfileForRelationOpen] = useState(false);
  const [creatorSignupLang, setCreatorSignupLang] = useState('en');
  const [mobileAccountPhase, setMobileAccountPhase] = useState('creator');
  const [accountScreen, setAccountScreen] = useState(0);
  const [educationStage, setEducationStage] = useState(EDU_STAGE.LEVEL);
  const [educationDraft, setEducationDraft] = useState(() => emptyEducationDraft());
  const [signupEducationEntries, setSignupEducationEntries] = useState([]);
  const [employmentStage, setEmploymentStage] = useState(EMP_STAGE.TYPE);
  const [employmentDraft, setEmploymentDraft] = useState(() => emptyEmploymentDraft());
  const [showAccessInfo, setShowAccessInfo] = useState(false);
  const [showAccessSummary, setShowAccessSummary] = useState(false);
  const [photos, setPhotos] = useState([]);
  const photosRef = useRef(photos);
  const completionRef = useRef(false);
  const [photoError, setPhotoError] = useState('');
  const [accountProfileId, setAccountProfileId] = useState(null);
  const [desktopSignupComplete, setDesktopSignupComplete] = useState(false);

  const [formData, setFormData] = useState(() => ({
    nameTitle: '', firstName: '', lastName: '', name: '', email: '', phone: '', phoneCountryCode: '91', gender: '', dob: '',
    password: '', confirmPassword: '',
    profileFor: '', profileForOther: '',
    nameTitleOther: '', creatorTitle: '', creatorTitleOther: '', creatorFirstName: '', creatorLastName: '', creatorName: '', creatorRelation: '', creatorRelationOther: '', creatorPhone: '', creatorPhoneCountryCode: '91', creatorEmail: '', creatorGender: '',
    maritalStatus: '', height: '', community: 'Ladshakhiya Wani', gotra: '', gotraOther: '', kuldevi: '',
    complexion: '', bloodGroup: '', disability: '', disabilityOther: '',
    diet: '', exercise: '', smoking: '', drinking: '',
    ...emptyLocationFields('current'),
    birthName: '', birthPlace: '', birthLatitude: null, birthLongitude: null, birthTime: '',
    employmentStatus: '', workType: '', occupation: '', annualIncome: '', annualIncomeCurrency: 'INR',
    ...emptyLocationFields('work'),
    studentCourse: '', expectedYear: '', notWorkingReason: '',
    leaveDays: '', leaveDaysCustom: [],
    favCuisine: [], favCuisineOther: '',
    favMusic: [], favMusicOther: '',
    favSports: [], favSportsOther: '',
    languagesKnown: [], languagesKnownOther: '',
    favMovies: [], favMoviesOther: '',
    favTravel: [], favTravelOther: '',
    expectations: [], expectationsOther: '', about: '',
    familyType: '',
    fatherTitle: '', fatherName: '', fatherOccupation: '', fatherMobile: '', fatherCity: '', fatherIsDeceased: false,
    motherTitle: '', motherName: '', motherOccupation: '', motherMobile: '', motherCity: '', motherIsDeceased: false,
    paternalGrandTitle: '', paternalGrandName: '', paternalGrandOccupation: '', paternalGrandMobile: '', paternalGrandCity: '', paternalGrandIsDeceased: false,
    maternalGrandTitle: '', maternalGrandName: '', maternalGrandOccupation: '', maternalGrandMobile: '', maternalGrandCity: '', maternalGrandIsDeceased: false,
  }));

  const [candidateEmailOtpSent, setCandidateEmailOtpSent] = useState(false);
  const [candidateEmailOtp, setCandidateEmailOtp] = useState('');
  const [candidateEmailVerified, setCandidateEmailVerified] = useState(false);
  const [candidatePhoneOtpSent, setCandidatePhoneOtpSent] = useState(false);
  const [candidatePhoneOtp, setCandidatePhoneOtp] = useState('');
  const [candidatePhoneVerified, setCandidatePhoneVerified] = useState(false);
  const [creatorEmailOtpSent, setCreatorEmailOtpSent] = useState(false);
  const [creatorEmailOtp, setCreatorEmailOtp] = useState('');
  const [creatorEmailVerified, setCreatorEmailVerified] = useState(false);
  const [creatorPhoneOtpSent, setCreatorPhoneOtpSent] = useState(false);
  const [creatorPhoneOtp, setCreatorPhoneOtp] = useState('');
  const [creatorPhoneVerified, setCreatorPhoneVerified] = useState(false);
  const [creatorEmailVerifiedAt, setCreatorEmailVerifiedAt] = useState(null);
  const [creatorPhoneVerifiedAt, setCreatorPhoneVerifiedAt] = useState(null);
  const [candidateEmailVerifiedAt, setCandidateEmailVerifiedAt] = useState(null);
  const [candidatePhoneVerifiedAt, setCandidatePhoneVerifiedAt] = useState(null);
  const [creatorEmailProof, setCreatorEmailProof] = useState('');
  const [creatorPhoneProof, setCreatorPhoneProof] = useState('');
  const [candidateEmailProof, setCandidateEmailProof] = useState('');
  const [candidatePhoneProof, setCandidatePhoneProof] = useState('');
  const [whatsappSendError, setWhatsappSendError] = useState('');

  const [hobbies, setHobbies] = useState([]);
  const [otherHobbyInput, setOtherHobbyInput] = useState('');
  const [showOtherHobbyInput, setShowOtherHobbyInput] = useState(false);

  const [educations, setEducations] = useState(() => withUiKeys([
    { level: '', levelOther: '', degreeType: '', degreeTypeOther: '', fieldOfStudy: '', collegeName: '', universityName: '', collegeCity: '', collegeCityOther: '', collegeState: '', collegeStateOther: '', collegeCountry: '', collegeCountryOther: '', cgpa: '', passingYear: '' },
  ]));
  const [employments, setEmployments] = useState(() => withUiKeys([
    { designation: '', employerType: '', companyName: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: true },
  ]));
  const [businesses, setBusinesses] = useState(() => withUiKeys([
    { businessName: '', businessType: '', businessTypeOther: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', businessAddress: '', isCurrent: true },
  ]));
  const [incomeSources, setIncomeSources] = useState([]);
  const [siblings, setSiblings] = useState([]);
  const [kakas, setKakas] = useState([]);
  const [mamas, setMamas] = useState([]);
  const [fuvas, setFuvas] = useState([]);
  const [mavsas, setMavsas] = useState([]);
  const [customRelatives, setCustomRelatives] = useState([]);
  const [addresses, setAddresses] = useState(() => withUiKeys([{ label: '', line1: '', city: '', state: '', pincode: '' }]));

  useEffect(() => {
    try {
      localStorage.removeItem(SIGNUP_DRAFT_KEY);
    } catch {
      // ignore
    }
  }, []);

  const set = (field, value) => setFormData((prev) => ({ ...prev, [field]: value }));
  const patch = (updates) => setFormData((prev) => ({
    ...prev,
    ...(typeof updates === 'function' ? updates(prev) : updates),
  }));

  const handleCandidateGenderChange = (value) => {
    set('gender', value);
  };

  const handleCreatorRelationQuickPick = (relation) => {
    set('creatorRelation', relation);
    set('creatorRelationOther', '');
    const implied = genderFromCreatorRelation(relation);
    if (implied) set('creatorGender', implied);
  };

  const requireCaptchaToken = () => {
    const check = captcha.takeTokenOrError();
    if (!check.ok) {
      setSubmitError(check.message);
      showValidationError(check.message);
      return null;
    }
    return check.token;
  };

  const handleCandidateOtpSend = async () => {
    if (!isValidEmail(f.email)) return;
    const captchaToken = requireCaptchaToken();
    if (captcha.enabled && captchaToken == null) return;
    try {
      await sendEmailOtp(f.email, captchaToken);
      captcha.reset();
      setCandidateEmailOtpSent(true);
      setCandidateEmailVerified(false);
      setCandidateEmailVerifiedAt(null);
      setCandidateEmailOtp('');
      toast.success('Email OTP sent.');
    } catch (err) {
      captcha.reset();
      const message = err?.response?.data?.message || 'Failed to send OTP.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCandidateOtpVerify = async () => {
    if (candidateEmailOtp.length !== 6) return;
    try {
      const result = await verifyEmailOtp(f.email, candidateEmailOtp);
      setCandidateEmailVerified(true);
      setCandidateEmailVerifiedAt(new Date().toISOString());
      setCandidateEmailProof(result?.signupProof || '');
      toast.success('Email verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorOtpSend = async () => {
    if (!isValidEmail(f.creatorEmail)) return;
    const captchaToken = requireCaptchaToken();
    if (captcha.enabled && captchaToken == null) return;
    try {
      await sendEmailOtp(f.creatorEmail, captchaToken);
      captcha.reset();
      setCreatorEmailOtpSent(true);
      setCreatorEmailVerified(false);
      setCreatorEmailVerifiedAt(null);
      setCreatorEmailOtp('');
      toast.success('Email OTP sent.');
    } catch (err) {
      captcha.reset();
      const message = err?.response?.data?.message || 'Failed to send OTP.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorOtpVerify = async () => {
    if (creatorEmailOtp.length !== 6) return;
    try {
      const result = await verifyEmailOtp(f.creatorEmail, creatorEmailOtp);
      setCreatorEmailVerified(true);
      setCreatorEmailVerifiedAt(new Date().toISOString());
      setCreatorEmailProof(result?.signupProof || '');
      toast.success('Email verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorPhoneOtpSend = async () => {
    if (!isValidNationalPhone(f.creatorPhone, f.creatorPhoneCountryCode)) return;
    const captchaToken = requireCaptchaToken();
    if (captcha.enabled && captchaToken == null) return;
    try {
      const res = await sendPhoneOtp(f.creatorPhone, f.creatorPhoneCountryCode, captchaToken);
      captcha.reset();
      setCreatorPhoneOtpSent(true);
      setCreatorPhoneVerified(false);
      setCreatorPhoneVerifiedAt(null);
      setCreatorPhoneOtp('');
      if (res?.devOtp) {
        toast(`Dev OTP (WhatsApp not enabled): ${res.devOtp}`, {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success('WhatsApp OTP sent.');
      }
      setWhatsappSendError('');
    } catch (err) {
      captcha.reset();
      const message = formatWhatsAppOtpError(err, 'Failed to send WhatsApp OTP.');
      setWhatsappSendError(message);
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorPhoneOtpVerify = async () => {
    if (creatorPhoneOtp.length !== 6) return;
    try {
      const result = await verifyPhoneOtp(f.creatorPhone, f.creatorPhoneCountryCode, creatorPhoneOtp);
      setCreatorPhoneVerified(true);
      setCreatorPhoneVerifiedAt(new Date().toISOString());
      setCreatorPhoneProof(result?.signupProof || '');
      toast.success('WhatsApp number verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'WhatsApp OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCandidatePhoneOtpSend = async () => {
    if (!isValidNationalPhone(f.phone, f.phoneCountryCode)) return;
    const captchaToken = requireCaptchaToken();
    if (captcha.enabled && captchaToken == null) return;
    try {
      const res = await sendPhoneOtp(f.phone, f.phoneCountryCode, captchaToken);
      captcha.reset();
      setCandidatePhoneOtpSent(true);
      setCandidatePhoneVerified(false);
      setCandidatePhoneVerifiedAt(null);
      setCandidatePhoneOtp('');
      if (res?.devOtp) {
        toast(`Dev OTP (WhatsApp not enabled): ${res.devOtp}`, {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success('WhatsApp OTP sent.');
      }
      setWhatsappSendError('');
    } catch (err) {
      captcha.reset();
      const message = formatWhatsAppOtpError(err, 'Failed to send WhatsApp OTP.');
      setWhatsappSendError(message);
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCandidatePhoneOtpVerify = async () => {
    if (candidatePhoneOtp.length !== 6) return;
    try {
      const result = await verifyPhoneOtp(f.phone, f.phoneCountryCode, candidatePhoneOtp);
      setCandidatePhoneVerified(true);
      setCandidatePhoneVerifiedAt(new Date().toISOString());
      setCandidatePhoneProof(result?.signupProof || '');
      toast.success('WhatsApp number verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'WhatsApp OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const resetCreatorPhoneVerification = () => {
    setCreatorPhoneVerified(false);
    setCreatorPhoneVerifiedAt(null);
    setCreatorPhoneProof('');
    setCreatorPhoneOtp('');
    setCreatorPhoneOtpSent(false);
  };

  const resetCandidatePhoneVerification = () => {
    setCandidatePhoneVerified(false);
    setCandidatePhoneVerifiedAt(null);
    setCandidatePhoneProof('');
    setCandidatePhoneOtp('');
    setCandidatePhoneOtpSent(false);
  };

  /** Form-level errors (API / captcha). Field validation uses `fieldErrors` instead of toasts. */
  const showValidationError = (message) => {
    setSubmitError(message || '');
  };

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev?.[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const applyFieldErrors = (errors) => {
    setFieldErrors(errors);
    setSubmitError('');
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      requestAnimationFrame(() => focusFlowField(firstKey));
    }
  };

  const validateCreatorFields = () => {
    const data = formData;

    if (!data.profileFor) return 'Please select who this profile is for.';
    if (data.profileFor === 'Other' && !String(data.profileForOther || '').trim()) return 'Please specify profile relation.';
    if (!String(data.creatorFirstName || '').trim()) return 'Please enter creator first name.';
    if (!String(data.creatorLastName || '').trim()) return 'Please enter creator last name.';
    if (data.profileFor === 'Other' && !getEffectiveCreatorRelation(data)) {
      return 'Please select creator relation to candidate.';
    }
    if (data.creatorRelation === 'Other' && !String(data.creatorRelationOther || '').trim()) {
      return 'Please specify your relation to the candidate.';
    }
    const impliedCreatorGender = genderFromCreatorRelation(
      data.creatorRelation || getEffectiveCreatorRelation(data),
    );
    if (!data.creatorGender && !impliedCreatorGender) return 'Please select how you are related to the candidate.';
    if (!String(data.creatorPhone || '').trim()) return 'Please enter creator phone number.';
    if (!isValidNationalPhone(data.creatorPhone, data.creatorPhoneCountryCode)) return 'Please enter a valid creator phone number.';
    if (!String(data.creatorEmail || '').trim()) return 'Please enter creator email address.';
    if (!isValidEmail(data.creatorEmail)) return 'Please enter a valid creator email address.';
    if (!creatorEmailVerified) return 'Please verify creator email OTP before continuing.';
    if (!creatorPhoneVerified) return 'Please verify creator WhatsApp OTP before continuing.';
    if (!String(data.password || '').trim()) return 'Please enter password.';
    if (!passwordRegex.test(data.password)) return 'Password must include at least 6 letters, 1 number, and 1 special character.';
    if (!String(data.confirmPassword || '').trim()) return 'Please confirm password.';
    if (data.password !== data.confirmPassword) return 'Passwords do not match.';

    return '';
  };

  const validateCandidateFields = () => {
    const data = formData;
    const who = candidateLabel(data.profileFor, data.profileForOther);
    const whose = possessive(who);

    if (!String(data.firstName || '').trim()) return `Please enter ${whose} first name.`;
    if (!String(data.lastName || '').trim()) return `Please enter ${whose} last name.`;
    if (!String(data.email || '').trim()) return `Please enter ${whose} email address.`;
    if (!isValidEmail(data.email)) return `Please enter a valid email for ${who}.`;
    if (!String(data.phone || '').trim()) return `Please enter ${whose} phone number.`;
    if (!isValidNationalPhone(data.phone, data.phoneCountryCode)) return `Please enter a valid phone number for ${who}.`;
    if (!data.gender) return `Please select ${whose} gender.`;
    if (!data.dob) return `Please select ${whose} date of birth.`;
    if (data.profileFor === 'Self' && !String(data.height || '').trim()) {
      return 'Please select your height.';
    }
    if (data.profileFor === 'Self' && !String(data.maritalStatus || '').trim()) {
      return 'Please select your marital status.';
    }
    if (data.profileFor === 'Self' && signupEducationEntries.length < 1) {
      return 'Please add at least one education qualification.';
    }
    if (data.profileFor === 'Self' && !String(employmentDraft.employmentType || '').trim()) {
      return 'Please select your employment type.';
    }

    // A Self signup owns these credentials and must verify them now.
    // For creator-owned profiles, the candidate verifies independently through
    // the invite flow and can finish phone verification from Edit Profile.
    if (data.profileFor === 'Self' && !candidateEmailVerified) {
      return 'Please verify your email OTP before continuing.';
    }
    if (data.profileFor === 'Self' && !candidatePhoneVerified) {
      return 'Please verify your WhatsApp OTP before continuing.';
    }

    if (data.profileFor !== 'Self') {
      if (String(data.creatorEmail || '').trim().toLowerCase() === String(data.email || '').trim().toLowerCase()) {
        return 'Creator and candidate email addresses must be different.';
      }
      if (
        phoneDigits(data.creatorPhone) === phoneDigits(data.phone)
        && String(data.creatorPhoneCountryCode || '91') === String(data.phoneCountryCode || '91')
      ) {
        return 'Creator and candidate phone numbers must be different.';
      }
    }

    return '';
  };

  const validateStepOneMandatory = () => {
    if (accountProfileId) return '';
    const data = formData;

    if (!data.profileFor) return 'Please select who this profile is for.';
    if (data.profileFor === 'Other' && !String(data.profileForOther || '').trim()) return 'Please specify profile relation.';

    if (data.profileFor !== 'Self') {
      const creatorError = validateCreatorFields();
      if (creatorError) return creatorError;
      if (!getEffectiveCreatorRelation(data)) {
        return 'Please select creator relation to candidate.';
      }
    }

    const candidateError = validateCandidateFields();
    if (candidateError) return candidateError;

    if (data.profileFor === 'Self') {
      if (!String(data.password || '').trim()) return 'Please enter password.';
      if (!passwordRegex.test(data.password)) return 'Password must include at least 6 letters, 1 number, and 1 special character.';
      if (!String(data.confirmPassword || '').trim()) return 'Please confirm password.';
      if (data.password !== data.confirmPassword) return 'Passwords do not match.';
    }

    return '';
  };

  /**
   * Field-keyed errors for the current Step 1 sub-screen.
   * Collects every invalid field so PWA users see inline messages, not toasts.
   */
  const getAccountScreenFieldErrors = (screen) => {
    const data = formData;
    const isSelf = data.profileFor === 'Self';
    const isCreator = !isSelf && mobileAccountPhase === 'creator';
    const errors = {};
    const lang = effectiveCreatorSignupLang({
      profileFor: data.profileFor,
      lang: creatorSignupLang,
      onProfileForScreen: showProfileForPrompt,
      onLangScreen: showSignupLangPrompt,
    });
    const mr = lang === 'mr' && !isSelf
      ? creatorFieldErrorsMr(data.profileFor, data.profileForOther)
      : null;

    if (screen === 'identity') {
      if (isSelf) {
        if (!String(data.firstName || '').trim()) errors.firstName = 'Please enter your first name.';
        if (!String(data.lastName || '').trim()) errors.lastName = 'Please enter your last name.';
        return errors;
      }

      const who = candidateLabel(data.profileFor, data.profileForOther);
      const whose = possessive(who);
      const quickOptions = getCreatorRelationQuickOptions(data.profileFor);
      if (quickOptions?.length && !data.creatorRelation) {
        errors.creatorRelation = mr ? mr.relation : 'Please select how you are related.';
      }
      if (!String(data.creatorFirstName || '').trim()) {
        errors.creatorFirstName = mr ? mr.yourFirst : 'Please enter your first name.';
      }
      if (!String(data.creatorLastName || '').trim()) {
        errors.creatorLastName = mr ? mr.yourLast : 'Please enter your last name.';
      }
      if (!String(data.firstName || '').trim()) {
        errors.firstName = mr ? mr.theirFirst : `Please enter ${whose} first name.`;
      }
      if (!String(data.lastName || '').trim()) {
        errors.lastName = mr ? mr.theirLast : `Please enter ${whose} last name.`;
      }
      return errors;
    }

    if (screen === 'contact') {
      const who = candidateLabel(data.profileFor, data.profileForOther);
      const whose = possessive(who);
      if (isCreator) {
        if (!String(data.creatorEmail || '').trim()) {
          errors.email = mr ? mr.yourEmail : 'Please enter your email address.';
        } else if (!isValidEmail(data.creatorEmail)) {
          errors.email = mr ? mr.yourEmailInvalid : 'Please enter a valid email address.';
        }
        if (!String(data.creatorPhone || '').trim()) {
          errors.phone = mr ? mr.yourWhatsapp : 'Please enter your WhatsApp number.';
        } else if (!isValidNationalPhone(data.creatorPhone, data.creatorPhoneCountryCode)) {
          errors.phone = mr ? mr.yourWhatsappInvalid : 'Please enter a valid WhatsApp number.';
        }
        return errors;
      }
      if (!String(data.email || '').trim()) {
        errors.email = isSelf
          ? 'Please enter your email address.'
          : (mr ? mr.theirEmail : `Please enter ${whose} email address.`);
      } else if (!isValidEmail(data.email)) {
        errors.email = isSelf
          ? 'Please enter a valid email address.'
          : (mr ? mr.theirEmailInvalid : `Please enter a valid email for ${who}.`);
      }
      if (!String(data.phone || '').trim()) {
        errors.phone = isSelf
          ? 'Please enter your WhatsApp number.'
          : (mr ? mr.theirWhatsapp : `Please enter ${whose} WhatsApp number.`);
      } else if (!isValidNationalPhone(data.phone, data.phoneCountryCode)) {
        errors.phone = isSelf
          ? 'Please enter a valid WhatsApp number.'
          : (mr ? mr.theirWhatsappInvalid : `Please enter a valid WhatsApp number for ${who}.`);
      }
      if (!isSelf && !errors.email) {
        if (String(data.creatorEmail || '').trim().toLowerCase() === String(data.email || '').trim().toLowerCase()) {
          errors.email = mr ? mr.emailSame : `Your email and ${whose} email must be different.`;
        }
      }
      if (!isSelf && !errors.phone) {
        if (
          phoneDigits(data.creatorPhone) === phoneDigits(data.phone)
          && String(data.creatorPhoneCountryCode || '91') === String(data.phoneCountryCode || '91')
        ) {
          errors.phone = mr ? mr.whatsappSame : `Your WhatsApp and ${whose} WhatsApp must be different.`;
        }
      }
      return errors;
    }

    if (screen === 'verify') {
      if (isCreator) {
        if (!creatorEmailVerified || !creatorEmailProof) {
          errors.emailOtp = mr ? mr.emailOtp : 'Please enter the code sent to your email address.';
        }
        if (!creatorPhoneVerified || !creatorPhoneProof) {
          errors.phoneOtp = mr ? mr.whatsappOtp : 'Please enter the code sent to your WhatsApp number.';
        }
        return errors;
      }
      if (!candidateEmailVerified || !candidateEmailProof) {
        errors.emailOtp = isSelf
          ? 'Please enter the code sent to your email address.'
          : (mr ? mr.theirEmailOtp : 'Please enter the code sent to the candidate email address.');
      }
      if (!candidatePhoneVerified || !candidatePhoneProof) {
        errors.phoneOtp = isSelf
          ? 'Please enter the code sent to your WhatsApp number.'
          : (mr ? mr.theirWhatsappOtp : 'Please enter the code sent to the candidate WhatsApp number.');
      }
      return errors;
    }

    if (screen === 'password') {
      if (isCreator) {
        if (!creatorEmailVerified || !creatorEmailProof || !creatorPhoneVerified || !creatorPhoneProof) {
          errors.password = mr
            ? mr.verifyBeforePassword
            : 'Please verify your email and WhatsApp codes before setting a password.';
          return errors;
        }
      } else if (!candidateEmailVerified || !candidateEmailProof || !candidatePhoneVerified || !candidatePhoneProof) {
        errors.password = mr
          ? mr.verifyBeforePassword
          : 'Please verify your email and WhatsApp codes before setting a password.';
        return errors;
      }
      if (!String(data.password || '').trim()) {
        errors.password = mr ? mr.password : 'Please enter a password.';
      } else if (!passwordRegex.test(data.password)) {
        errors.password = mr
          ? mr.passwordWeak
          : 'Password must include at least 6 letters, 1 number, and 1 special character.';
      }
      if (!String(data.confirmPassword || '').trim()) {
        errors.confirmPassword = mr ? mr.confirmPassword : 'Please confirm your password.';
      } else if (data.password !== data.confirmPassword) {
        errors.confirmPassword = mr ? mr.passwordMismatch : 'Passwords do not match.';
      }
      return errors;
    }

    if (screen === 'gender') {
      if (!data.gender) {
        const who = candidateLabel(data.profileFor, data.profileForOther);
        const whose = possessive(who);
        errors.gender = isSelf
          ? 'Please select your gender.'
          : (mr ? mr.gender : `Please select ${whose} gender.`);
      }
      return errors;
    }

    if (screen === 'dob') {
      const who = candidateLabel(data.profileFor, data.profileForOther);
      const whose = possessive(who);
      if (!data.dob) {
        errors.dob = isSelf
          ? 'Please enter your date of birth.'
          : (mr ? mr.dob : `Please enter ${whose} date of birth.`);
      } else if (data.dob > dobMaxForGender(data.gender || 'Male')) {
        const minAge = (data.gender || 'Male') === 'Female' ? 18 : 21;
        errors.dob = mr ? mr.dobMin(minAge) : `Minimum age is ${minAge} years.`;
      }
      return errors;
    }

    if (screen === 'height') {
      if (!String(data.height || '').trim()) {
        errors.height = 'Please select your height.';
      }
      return errors;
    }

    if (screen === 'maritalStatus') {
      if (!String(data.maritalStatus || '').trim()) {
        errors.maritalStatus = 'Please select your marital status.';
      }
      return errors;
    }

    if (screen === 'education') {
      // Stage-level validation runs in handleAccountNext via validateEducationStage.
      return errors;
    }

    if (screen === 'employment') {
      return errors;
    }

    return errors;
  };

  const handleAccountFieldBlur = (fieldKey) => {
    const screens = getAccountScreens(formData.profileFor, mobileAccountPhase);
    const screen = screens[Math.min(accountScreen, Math.max(screens.length - 1, 0))];
    const errors = getAccountScreenFieldErrors(screen);
    if (errors[fieldKey]) {
      setFieldErrors((prev) => ({ ...prev, [fieldKey]: errors[fieldKey] }));
    }
  };

  const validateStepTwoMandatory = () => {
    const data = formData;
    if (!data.community) return 'Please select community.';
    if (!data.currentCountry || (data.currentCountry === 'Other' && !String(data.currentCountryOther || '').trim())) {
      return 'Please select or enter current country.';
    }
    if (
      !data.currentCity
      || (data.currentCity === 'Other' && !String(data.currentCityOther || '').trim())
    ) {
      return 'Please select current city.';
    }
    if (!String(data.birthName || '').trim()) return 'Please enter the candidate birth name.';
    if (
      !String(data.birthPlace || '').trim()
      || !Number.isFinite(data.birthLatitude)
      || !Number.isFinite(data.birthLongitude)
    ) {
      return 'Please select a birth city from the suggestions.';
    }
    if (!/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(data.birthTime || ''))) {
      return 'Please select the exact birth time with AM or PM.';
    }
    return '';
  };

  const createStep2Payload = () => {
      const step2Payload = {
        community: f.community || '',
        maritalStatus: f.maritalStatus || '',
        gotra: f.gotra || '',
        gotraOther: f.gotraOther || '',
        kuldevi: f.kuldevi || '',
        currentCountry: f.currentCountry || '',
        currentCountryOther: f.currentCountryOther || '',
        currentState: f.currentState || '',
        currentStateOther: f.currentStateOther || '',
        currentCity: f.currentCity || '',
        currentCityOther: f.currentCityOther || '',
        about: f.about || '',
        expectations: Array.isArray(f.expectations) ? f.expectations : [],
        expectationsOther: f.expectationsOther || '',
        birthName: f.birthName || '',
        birthPlace: f.birthPlace || '',
        birthTime: f.birthTime || '',
      };
      if (Number.isFinite(f.birthLatitude) && Number.isFinite(f.birthLongitude)) {
        step2Payload.birthLatitude = f.birthLatitude;
        step2Payload.birthLongitude = f.birthLongitude;
      }
      return step2Payload;
  };

  const uploadPendingPhotos = async () => {
    const currentPhotos = photosRef.current;
    if (!currentPhotos.length) return [];
    const uploaded = await Promise.all(currentPhotos.map(async (photo) => {
      if (photo.storageKey && photo.url) return photo;
      if (!photo.file) throw new Error(`Please reselect ${photo.name || 'the photo'} before continuing.`);
      const { uploadUrl, storageKey, publicUrl } = await presignProfilePhoto(photo.file.type, photo.file.size);
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': photo.file.type },
        body: photo.file,
      });
      if (!uploadResponse.ok) throw new Error(`Photo upload failed with status ${uploadResponse.status}.`);
      return {
        ...photo,
        url: publicUrl,
        storageKey,
        caption: photo.name,
        contentType: photo.file.type,
      };
    }));
    photosRef.current = uploaded;
    setPhotos(uploaded);
    return uploaded;
  };

  const createStep3Payload = (savedPhotos = photos) => {
      const step3Payload = {
        complexion: f.complexion || '',
        height: f.height || '',
        bloodGroup: f.bloodGroup || '',
        disability: f.disability || '',
        disabilityOther: f.disabilityOther || '',
        diet: f.diet || '',
        exercise: f.exercise || '',
        smoking: f.smoking || '',
        drinking: f.drinking || '',
        hobbies: Array.isArray(hobbies) ? hobbies : [],
        favCuisine: Array.isArray(f.favCuisine) ? f.favCuisine : [],
        favCuisineOther: f.favCuisineOther || '',
        favMusic: Array.isArray(f.favMusic) ? f.favMusic : [],
        favMusicOther: f.favMusicOther || '',
        favSports: Array.isArray(f.favSports) ? f.favSports : [],
        favSportsOther: f.favSportsOther || '',
        favMovies: Array.isArray(f.favMovies) ? f.favMovies : [],
        favMoviesOther: f.favMoviesOther || '',
        favTravel: Array.isArray(f.favTravel) ? f.favTravel : [],
        favTravelOther: f.favTravelOther || '',
        photos: savedPhotos.map((photo, i) => ({
          url: photo.url,
          storageKey: photo.storageKey,
          caption: photo.caption || photo.name,
          sortOrder: i,
          isPrimary: i === 0,
        })),
      };
      return step3Payload;
  };

  const createStep4Payload = () => {
      const filledEducations = educations.filter((e) => e.level);
      const filledEmployments = f.employmentStatus === 'Employed'
        ? employments.filter((e) => e.designation || e.companyName)
        : [];
      const filledBusinesses = f.employmentStatus === 'Business Owner'
        ? businesses.filter((b) => b.businessName)
        : [];
      const filledIncomeSources = incomeSources.filter((s) => s.source);
      return {
        employmentStatus: f.employmentStatus || '',
        workType: f.workType || '',
        leaveDays: f.leaveDays || '',
        leaveDaysCustom: Array.isArray(f.leaveDaysCustom) ? f.leaveDaysCustom : [],
        occupation: f.occupation || '',
        annualIncome: f.annualIncome || '',
        annualIncomeCurrency: f.annualIncomeCurrency || 'INR',
        workCountry: f.workCountry || '',
        workCountryOther: f.workCountryOther || '',
        workState: f.workState || '',
        workStateOther: f.workStateOther || '',
        workCity: f.workCity || '',
        workCityOther: f.workCityOther || '',
        currentCountry: f.currentCountry || '',
        currentCountryOther: f.currentCountryOther || '',
        currentState: f.currentState || '',
        currentStateOther: f.currentStateOther || '',
        currentCity: f.currentCity || '',
        currentCityOther: f.currentCityOther || '',
        studentCourse: f.studentCourse || '',
        expectedYear: f.expectedYear || '',
        notWorkingReason: f.notWorkingReason || '',
        educations: filledEducations.map((e, i) => ({ ...withoutUiKey(e), sortOrder: i })),
        employments: filledEmployments.map((e, i) => ({ ...withoutUiKey(e), sortOrder: i })),
        businesses: filledBusinesses.map((e, i) => ({ ...withoutUiKey(e), sortOrder: i })),
        incomeSources: filledIncomeSources.map((e, i) => ({ ...withoutUiKey(e), sortOrder: i })),
      };
      if (f.employmentStatus === 'Employed' && filledEmployments.length > 0) {
        const currentEmp = filledEmployments.find((e) => e.isCurrent) || filledEmployments[0];
        if (currentEmp?.workCity || currentEmp?.workCityOther) {
          payload.workCountry = currentEmp.workCountry || '';
          payload.workCountryOther = currentEmp.workCountryOther || '';
          payload.workState = currentEmp.workState || '';
          payload.workStateOther = currentEmp.workStateOther || '';
          payload.workCity = currentEmp.workCity || '';
          payload.workCityOther = currentEmp.workCityOther || '';
        }
      }
      return payload;
  };

  const createStep5Payload = () => {
      const step5Payload = {
        familyType: f.familyType || '',
        fatherTitle: f.fatherTitle || '',
        fatherName: f.fatherName || '',
        fatherOccupation: f.fatherOccupation || '',
        fatherMobile: f.fatherMobile || '',
        fatherCity: f.fatherCity || '',
        fatherIsDeceased: Boolean(f.fatherIsDeceased),
        motherTitle: f.motherTitle || '',
        motherName: f.motherName || '',
        motherOccupation: f.motherOccupation || '',
        motherMobile: f.motherMobile || '',
        motherCity: f.motherCity || '',
        motherIsDeceased: Boolean(f.motherIsDeceased),
        paternalGrandTitle: f.paternalGrandTitle || '',
        paternalGrandName: f.paternalGrandName || '',
        paternalGrandOccupation: f.paternalGrandOccupation || '',
        paternalGrandMobile: f.paternalGrandMobile || '',
        paternalGrandCity: f.paternalGrandCity || '',
        paternalGrandIsDeceased: Boolean(f.paternalGrandIsDeceased),
        maternalGrandTitle: f.maternalGrandTitle || '',
        maternalGrandName: f.maternalGrandName || '',
        maternalGrandOccupation: f.maternalGrandOccupation || '',
        maternalGrandMobile: f.maternalGrandMobile || '',
        maternalGrandCity: f.maternalGrandCity || '',
        maternalGrandIsDeceased: Boolean(f.maternalGrandIsDeceased),
      };

      // Siblings — filter blanks, convert type to SCREAMING_SNAKE as the DTO expects
      const filledSiblings = siblings
        .filter((s) => s.name)
        .map((s, i) => ({
          ...withoutUiKey(s),
          type: s.type === 'Brother' ? 'BROTHER' : 'SISTER',
          sortOrder: i,
        }));
      step5Payload.siblings = filledSiblings;

      // Relatives — merge the 5 separate UI arrays into one with category tags
      const allRelatives = [
        ...kakas.filter((k) => k.name).map((k, i) => ({ category: 'KAKA', ...withoutUiKey(k), sortOrder: i })),
        ...mamas.filter((m) => m.name).map((m, i) => ({ category: 'MAMA', ...withoutUiKey(m), sortOrder: i })),
        ...fuvas.filter((fv) => fv.name).map((fv, i) => ({ category: 'FUVA', ...withoutUiKey(fv), sortOrder: i })),
        ...mavsas.filter((mv) => mv.name).map((mv, i) => ({ category: 'MAVSA', ...withoutUiKey(mv), sortOrder: i })),
        ...customRelatives.filter((r) => r.name).map((r, i) => ({
          category: 'CUSTOM',
          customRelation: r.relation,
          title: r.title,
          name: r.name,
          occupation: r.occupation,
          city: r.city,
          mobile: r.mobile,
          isDeceased: Boolean(r.isDeceased),
          sortOrder: i,
        })),
      ];
      step5Payload.relatives = allRelatives;

      // Addresses — filter out the blank skeleton row
      const filledAddresses = addresses
        .filter((a) => a.label || a.line1 || a.city)
        .map((a, i) => ({ ...withoutUiKey(a), sortOrder: i }));
      step5Payload.addresses = filledAddresses;
      return step5Payload;
  };

  const ensureAccount = async () => {
    if (accountProfileId) return accountProfileId;

    const proofTimestamps = f.profileFor === 'Self'
      ? [candidateEmailVerifiedAt, candidatePhoneVerifiedAt]
      : [creatorEmailVerifiedAt, creatorPhoneVerifiedAt];
    const proofAges = proofTimestamps
      .map((value) => (value ? Date.now() - new Date(value).getTime() : Number.POSITIVE_INFINITY));
    const oldestProofAge = Math.max(...proofAges);
    if (!Number.isFinite(oldestProofAge) || oldestProofAge > OTP_PROOF_WINDOW_MS) {
      showValidationError('Your email/WhatsApp verification expired. Please verify again before creating the account.');
      if (f.profileFor === 'Self') {
        setCandidateEmailVerified(false);
        setCandidatePhoneVerified(false);
        setCandidateEmailVerifiedAt(null);
        setCandidatePhoneVerifiedAt(null);
        setCandidateEmailProof('');
        setCandidatePhoneProof('');
      } else {
        setCreatorEmailVerified(false);
        setCreatorPhoneVerified(false);
        setCreatorEmailVerifiedAt(null);
        setCreatorPhoneVerifiedAt(null);
        setCreatorEmailProof('');
        setCreatorPhoneProof('');
      }
      const screens = getAccountScreens(f.profileFor, f.profileFor === 'Self' ? 'creator' : 'creator');
      const verifyIndex = screens.indexOf('verify');
      if (verifyIndex >= 0) {
        setMobileAccountPhase('creator');
        setAccountScreen(verifyIndex);
      }
      throw new Error('OTP verification expired');
    }
    if (oldestProofAge > OTP_PROOF_WARN_MS) {
      toast('Verification is almost expired — finish creating the account now.', {
        position: 'top-center',
        icon: '⏱️',
      });
    }

    let result;
    if (f.profileFor === 'Self') {
      if (!candidateEmailProof || !candidatePhoneProof) {
        showValidationError('Please verify your email and WhatsApp codes before creating the account.');
        throw new Error('Missing signup proofs');
      }
      result = await signupSelf({
        firstName: f.firstName, lastName: f.lastName,
        name: [f.firstName, f.lastName].map((p) => String(p || '').trim()).filter(Boolean).join(' '),
        email: f.email, phone: f.phone, phoneCountryCode: f.phoneCountryCode,
        gender: f.gender, dob: f.dob, password: f.password,
        emailProof: candidateEmailProof,
        phoneProof: candidatePhoneProof,
      });
    } else {
      if (!creatorEmailProof || !creatorPhoneProof) {
        showValidationError('Please verify your email and WhatsApp codes before creating the account.');
        throw new Error('Missing signup proofs');
      }
      result = await signupCreator({
        creatorFirstName: f.creatorFirstName, creatorLastName: f.creatorLastName,
        creatorName: [f.creatorFirstName, f.creatorLastName].map((p) => String(p || '').trim()).filter(Boolean).join(' '),
        creatorPhone: f.creatorPhone,
        creatorPhoneCountryCode: f.creatorPhoneCountryCode, creatorEmail: f.creatorEmail,
        creatorGender: f.creatorGender
          || genderFromCreatorRelation(getEffectiveCreatorRelation(f)),
        creatorRelation: getEffectiveCreatorRelation(f),
        password: f.password, profileFor: f.profileFor, profileForOther: f.profileForOther,
        firstName: f.firstName, lastName: f.lastName,
        name: [f.firstName, f.lastName].map((p) => String(p || '').trim()).filter(Boolean).join(' '),
        phone: f.phone, phoneCountryCode: f.phoneCountryCode, email: f.email,
        gender: f.gender, dob: f.dob,
        emailProof: creatorEmailProof,
        phoneProof: creatorPhoneProof,
      });
    }
    authLogin(result.accessToken, result.user, result.profileId);
    setAccountProfileId(result.profileId);
    trackSignupEvent('signup_account_created', {
      signupType: f.profileFor === 'Self' ? 'self' : 'creator',
      profileFor: f.profileFor || undefined,
    });
    setFormData((previous) => ({ ...previous, password: '', confirmPassword: '' }));
    return result.profileId;
  };

  const saveProfileStep = async (stepNumber, profileId) => {
    if (stepNumber === 2) {
      const payload = createStep2Payload();
      if (Object.keys(payload).length) await updateStep2(profileId, payload);
      const uploaded = await uploadPendingPhotos();
      await updateStep3(profileId, { photos: createStep3Payload(uploaded).photos });
    } else if (stepNumber === 3) {
      const uploaded = await uploadPendingPhotos();
      const payload = createStep3Payload(uploaded);
      if (Object.keys(payload).length) await updateStep3(profileId, payload);
      await updateStep2(profileId, getPartnerPreferencesPayload(f));
    } else if (stepNumber === 4) {
      const payload = createStep4Payload();
      if (Object.keys(payload).length) await updateStep4(profileId, payload);
    } else if (stepNumber === 5) {
      const payload = createStep5Payload();
      if (Object.keys(payload).length) await updateStep5(profileId, payload);
    }
  };

  const completeSignup = () => {
    completionRef.current = true;
    trackSignupEvent('signup_completed', {
      signupType: f.profileFor === 'Self' ? 'self' : 'creator',
      profileFor: f.profileFor || undefined,
    });
    if (f.profileFor && f.profileFor !== 'Self') {
      trackSignupEvent('invite_sent', {
        signupType: 'creator',
        profileFor: f.profileFor || undefined,
      });
    }
    // One-time Home toast for creators who just sent a candidate invite.
    if (f.profileFor && f.profileFor !== 'Self' && f.email) {
      try {
        sessionStorage.setItem('waniconnect.postSignupInviteToast', JSON.stringify({
          email: String(f.email).trim().toLowerCase(),
          name: f.name || 'the candidate',
        }));
      } catch {
        // ignore storage failures
      }
    }
    navigate('/home', { replace: true });
  };

  const handlePrimaryAction = async () => {
    if (step === 1 && f.profileFor !== 'Self' && mobileAccountPhase === 'creator' && !accountProfileId) {
      const validationError = validateCreatorFields();
      if (validationError) {
        showValidationError(validationError);
        return;
      }
      const effectiveRelation = getEffectiveCreatorRelation(f);
      if (effectiveRelation && !f.creatorRelation) set('creatorRelation', effectiveRelation);
      const impliedGender = genderFromProfileFor(f.profileFor);
      if (impliedGender) set('gender', impliedGender);
      setMobileAccountPhase('candidate');
      setAccountScreen(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Step 2 is owned by SignupBiodataGate — Continue there finishes signup.
    if (step === 2) return;

    const validationError = !accountProfileId ? validateStepOneMandatory() : '';
    if (validationError) {
      showValidationError(validationError);
      return;
    }

    setSubmitError('');
    setLoading(true);
    setSaveStatus('Creating your account…');
    try {
      // Both Self and Creator need a profileId before the biodata gate can upload.
      const profileId = await ensureAccount();
      // Self collects height + marital + education + employment early — persist before biodata.
      if (f.profileFor === 'Self' && profileId) {
        const marital = String(f.maritalStatus || '').trim();
        const height = String(f.height || '').trim();
        if (marital) await updateStep2(profileId, { maritalStatus: marital });
        if (height) await updateStep3(profileId, { height });
        const hasEducation = signupEducationEntries.length > 0;
        const hasEmployment = Boolean(String(employmentDraft.employmentType || '').trim());
        if (hasEducation || hasEmployment) {
          const step4 = buildSignupEmploymentStep4Payload(
            hasEmployment ? employmentDraft : { employmentType: '' },
            hasEducation
              ? {
                educations: signupEducationEntries.slice(0, 1).map((e, i) => ({
                  ...e,
                  sortOrder: i,
                })),
              }
              : {},
          );
          if (!hasEmployment) {
            delete step4.employmentStatus;
            delete step4.occupation;
            delete step4.annualIncome;
            delete step4.annualIncomeCurrency;
            delete step4.employments;
            delete step4.businesses;
          }
          await updateStep4(profileId, step4);
        }
      }
      // Desktop: account creation only — skip biodata OCR / Aadhaar and guide to phone install.
      if (!isAllowedMobileAppDevice()) {
        completionRef.current = true;
        trackSignupEvent('signup_completed', {
          signupType: f.profileFor === 'Self' ? 'self' : 'creator',
          profileFor: f.profileFor || undefined,
          desktopLimited: true,
        });
        setDesktopSignupComplete(true);
        toast.success('Account created. Continue on your phone for the best experience.');
        return;
      }
      setStep(2);
      toast.success('Account created. Upload your biodata next.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'Could not create your account. Please try again.';
      setSubmitError(message);
      showValidationError(message);
    } finally {
      setLoading(false);
      setSaveStatus('');
    }
  };

  const finishBiodataGate = async (override = {}, options = {}) => {
    const { deferHome = false, alreadySaved = false } = options;
    if (alreadySaved && !deferHome) {
      completeSignup();
      return;
    }

    const profileId = accountProfileId || await ensureAccount();
    const data = { ...formData, ...override };
    const validationError = (() => {
      if (!data.community) return 'Please select community.';
      if (!data.currentCountry || (data.currentCountry === 'Other' && !String(data.currentCountryOther || '').trim())) {
        return 'Please select or enter current country.';
      }
      if (!data.currentCity || (data.currentCity === 'Other' && !String(data.currentCityOther || '').trim())) {
        return 'Please select current city.';
      }
      if (!String(data.birthName || '').trim()) return 'Please enter the candidate birth name.';
      if (
        !String(data.birthPlace || '').trim()
        || !Number.isFinite(data.birthLatitude)
        || !Number.isFinite(data.birthLongitude)
      ) {
        return 'Please select a birth city from the suggestions.';
      }
      if (!/^(0[1-9]|1[0-2]):[0-5]\d (AM|PM)$/.test(String(data.birthTime || ''))) {
        return 'Please select the exact birth time with AM or PM.';
      }
      return '';
    })();
    if (validationError) {
      showValidationError(validationError);
      throw new Error(validationError);
    }

    Object.entries(override).forEach(([key, value]) => {
      if (value != null && value !== '') set(key, value);
    });

    setLoading(true);
    setSaveStatus('Saving your profile…');
    try {
      const step2Payload = {
        community: data.community || '',
        maritalStatus: data.maritalStatus || '',
        gotra: data.gotra || '',
        gotraOther: data.gotraOther || '',
        kuldevi: data.kuldevi || '',
        currentCountry: data.currentCountry || '',
        currentCountryOther: data.currentCountryOther || '',
        currentState: data.currentState || '',
        currentStateOther: data.currentStateOther || '',
        currentCity: data.currentCity || '',
        currentCityOther: data.currentCityOther || '',
        about: data.about || '',
        expectations: Array.isArray(data.expectations) ? data.expectations : [],
        expectationsOther: data.expectationsOther || '',
        birthName: data.birthName || '',
        birthPlace: data.birthPlace || '',
        birthTime: data.birthTime || '',
      };
      if (Number.isFinite(data.birthLatitude) && Number.isFinite(data.birthLongitude)) {
        step2Payload.birthLatitude = data.birthLatitude;
        step2Payload.birthLongitude = data.birthLongitude;
      }
      await updateStep2(profileId, step2Payload);
      if (!deferHome) completeSignup();
    } finally {
      setLoading(false);
      setSaveStatus('');
    }
  };

  const handleSignup = async () => {
    const validationError = accountProfileId ? '' : validateStepOneMandatory();
    if (validationError) {
      showValidationError(validationError);
      return;
    }
    setSubmitError('');
    setLoading(true);
    setSaveStatus(accountProfileId ? 'Saving profile…' : 'Creating your account…');
    try {
      const profileId = await ensureAccount();
      for (let stepNumber = 2; stepNumber <= STEPS.length; stepNumber += 1) {
        await saveProfileStep(stepNumber, profileId);
      }
      completeSignup();
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'Could not create the profile. Please try again.';
      setSubmitError(message);
      showValidationError(message);
    } finally {
      setLoading(false);
      setSaveStatus('');
    }
  };
  const f = formData;

  const EDUCATION_LEVEL_ORDER = [
    'Class X or below', 'Class XII', 'Diploma/Certifications',
    "Graduate/Bachelor's",
    "Post graduate/Master's",
    'Doctorate',
  ];
  const setEdu = (index, field, value) => setEducations((prev) => {
    const updated = prev.map((item, i) => (i === index ? { ...item, [field]: value } : item));
    if (field === 'level') {
      return [...updated].sort((a, b) => {
        const ai = EDUCATION_LEVEL_ORDER.indexOf(a.level);
        const bi = EDUCATION_LEVEL_ORDER.indexOf(b.level);
        return (ai === -1 ? EDUCATION_LEVEL_ORDER.length : ai) - (bi === -1 ? EDUCATION_LEVEL_ORDER.length : bi);
      });
    }
    return updated;
  });
  const addEducation = () => setEducations((prev) => (prev.length >= 3 ? prev : [...prev, { _key: createUiKey(), level: '', levelOther: '', degreeType: '', degreeTypeOther: '', fieldOfStudy: '', collegeName: '', universityName: '', collegeCity: '', collegeCountry: '', cgpa: '', passingYear: '' }]));
  const removeEducation = (index) => setEducations((prev) => prev.filter((_, i) => i !== index));

  const setEmp = (index, field, value) => setEmployments((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addEmployment = () => setEmployments((prev) => [...prev, { _key: createUiKey(), designation: '', employerType: '', companyName: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: false }]);
  const removeEmployment = (index) => setEmployments((prev) => prev.filter((_, i) => i !== index));

  const setBiz = (index, field, value) => setBusinesses((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addBusiness = () => setBusinesses((prev) => [...prev, { _key: createUiKey(), businessName: '', businessType: '', businessTypeOther: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', businessAddress: '', isCurrent: false }]);
  const removeBusiness = (index) => setBusinesses((prev) => prev.filter((_, i) => i !== index));

  const setIncomeSrc = (index, field, value) => setIncomeSources((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addIncomeSource = () => setIncomeSources((prev) => [...prev, { _key: createUiKey(), source: '', amount: '', amountCurrency: 'INR' }]);
  const removeIncomeSource = (index) => setIncomeSources((prev) => prev.filter((_, i) => i !== index));

  const setSib = (index, field, value) => setSiblings((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addSibling = () => setSiblings((prev) => [...prev, { _key: createUiKey(), type: 'Brother', title: '', name: '', occupation: '', city: '', education: '', mobile: '', isDeceased: false, isMarried: false, spouseTitle: '', spouseName: '', spouseOccupation: '', spouseCity: '', spouseEducation: '', spouseMobile: '', spouseIsDeceased: false, filTitle: '', filName: '', filOccupation: '', filCity: '', filMobile: '', filIsDeceased: false }]);
  const removeSibling = (index) => setSiblings((prev) => prev.filter((_, i) => i !== index));

  const setKaka = (index, field, value) => setKakas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addKaka = () => setKakas((prev) => [...prev, { _key: createUiKey(), title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false }]);
  const removeKaka = (index) => setKakas((prev) => prev.filter((_, i) => i !== index));

  const setMama = (index, field, value) => setMamas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addMama = () => setMamas((prev) => [...prev, { _key: createUiKey(), title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false }]);
  const removeMama = (index) => setMamas((prev) => prev.filter((_, i) => i !== index));

  const setFuva = (index, field, value) => setFuvas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addFuva = () => setFuvas((prev) => [...prev, { _key: createUiKey(), title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false }]);
  const removeFuva = (index) => setFuvas((prev) => prev.filter((_, i) => i !== index));

  const setMavsa = (index, field, value) => setMavsas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addMavsa = () => setMavsas((prev) => [...prev, { _key: createUiKey(), title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false }]);
  const removeMavsa = (index) => setMavsas((prev) => prev.filter((_, i) => i !== index));

  const setCustomRel = (index, field, value) => setCustomRelatives((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addCustomRelative = () => setCustomRelatives((prev) => [...prev, { _key: createUiKey(), relation: '', title: '', name: '', occupation: '', city: '', mobile: '', isDeceased: false }]);
  const removeCustomRelative = (index) => setCustomRelatives((prev) => prev.filter((_, i) => i !== index));

  const setAddr = (index, fieldOrPatch, value) => setAddresses((prev) => prev.map((item, i) => {
    if (i !== index) return item;
    if (fieldOrPatch && typeof fieldOrPatch === 'object' && value === undefined) {
      return { ...item, ...fieldOrPatch };
    }
    return { ...item, [fieldOrPatch]: value };
  }));
  const addAddress = () => setAddresses((prev) => [...prev, { _key: createUiKey(), label: '', line1: '', city: '', state: '', pincode: '' }]);
  const removeAddress = (index) => setAddresses((prev) => prev.filter((_, i) => i !== index));
  const toggleHobby = (hobby) => setHobbies((prev) => prev.includes(hobby) ? prev.filter((item) => item !== hobby) : [...prev, hobby]);

  const PHOTO_MAX = 4;
  const PHOTO_MAX_MB = 5;
  const PHOTO_MIN_DIM = 200;
  const PHOTO_ACCEPTED = ['image/jpeg', 'image/jpg', 'image/png'];

  const handlePhotoAdd = (files) => {
    setPhotoError('');
    const incoming = Array.from(files || []);
    if (photos.length >= PHOTO_MAX) {
      setPhotoError(`You can upload a maximum of ${PHOTO_MAX} photos.`);
      return;
    }
    const slots = PHOTO_MAX - photos.length;
    if (incoming.length > slots) {
      setPhotoError(`Only ${slots} more photo(s) can be added. Extra files were ignored.`);
    }
    incoming.slice(0, slots).forEach((file) => {
      if (!PHOTO_ACCEPTED.includes(file.type)) {
        setPhotoError('Only JPG and PNG images are allowed.');
        return;
      }
      if (file.size > PHOTO_MAX_MB * 1024 * 1024) {
        setPhotoError(`Each photo must be under ${PHOTO_MAX_MB}MB.`);
        return;
      }
      if (photos.some((photo) => photo.name === file.name && photo.size === file.size)) {
        setPhotoError('This photo has already been added.');
        return;
      }

      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (img.width < PHOTO_MIN_DIM || img.height < PHOTO_MIN_DIM) {
          setPhotoError(`Photos must be at least ${PHOTO_MIN_DIM}×${PHOTO_MIN_DIM}px.`);
          URL.revokeObjectURL(url);
          return;
        }
        setPhotos((prev) => [...prev, { _key: createUiKey(), file, url, name: file.name, size: file.size, contentType: file.type }]);
      };
      img.onerror = () => {
        setPhotoError('Could not read the image. Please try a different file.');
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
  };

  const removePhoto = (index) => {
    setPhotos((prev) => {
      if (prev[index]) {
        if (prev[index].file) URL.revokeObjectURL(prev[index].url);
      }
      return prev.filter((_, i) => i !== index);
    });
    setPhotoError('');
  };

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains('dark');
    html.classList.remove('dark');
    const obs = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    obs.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => {
      obs.disconnect();
      if (hadDark) html.classList.add('dark');
    };
  }, []);

  useEffect(() => {
    trackSignupEvent('signup_started');
  }, []);

  useEffect(() => {
    if (step !== 1) {
      setShowSignupLangPrompt(false);
      setShowProfileForPrompt(false);
    }
  }, [step]);

  useEffect(() => {
    if (showSignupLangPrompt) {
      trackSignupEvent('signup_screen_viewed', { screen: 'signupLang', phase: 'start' });
      return;
    }
    if (showProfileForPrompt) {
      trackSignupEvent('signup_screen_viewed', { screen: 'profileFor', phase: 'start' });
      return;
    }
    if (step === 1 && f.profileFor) {
      const screens = getAccountScreens(f.profileFor, mobileAccountPhase);
      const screen = screens[Math.min(accountScreen, Math.max(screens.length - 1, 0))];
      if (screen) {
        trackSignupEvent('signup_screen_viewed', {
          screen,
          phase: mobileAccountPhase,
          signupType: f.profileFor === 'Self' ? 'self' : 'creator',
          profileFor: f.profileFor,
        });
      }
    }
    if (step === 2) {
      trackSignupEvent('signup_screen_viewed', {
        screen: 'biodata_gate',
        phase: 'essentials',
        signupType: f.profileFor === 'Self' ? 'self' : 'creator',
        profileFor: f.profileFor || undefined,
      });
    }
  }, [showSignupLangPrompt, showProfileForPrompt, step, accountScreen, mobileAccountPhase, f.profileFor]);

  const stepTitles = [
    'Set Up Your Account',
    'Tell Us About Yourself',
  ];

  const stepDescs = [
    'Create your account',
    'Community, birth details and photos — the rest comes from your biodata',
  ];

  const totalSteps = STEPS.length;
  const completedSteps = Math.min(Math.max(step - 1, 0), totalSteps);
  const completedPct = Math.round((completedSteps / totalSteps) * 100);
  const remainingSteps = totalSteps - completedSteps;
  const remainingPct = 100 - completedPct;
  const progressHeadline = remainingSteps === 0
    ? 'Final step complete'
    : `${remainingSteps} step${remainingSteps === 1 ? '' : 's'} left`;
  const progressSubline = remainingSteps === 0
    ? 'Profile is ready to submit'
    : `Only ${remainingPct}% profile left`;

  const selectedProfileForLabel = f.profileFor === 'Other'
    ? (f.profileForOther || 'Other relation')
    : f.profileFor;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = (value) => (value || '').replace(/\D/g, '');
  const isValidPhone = (value) => phoneDigits(value).length === 10;
  const isValidEmail = (value) => emailRegex.test((value || '').trim());
  const dobMaxForGender = (gender) => {
    const minAge = gender === 'Female' ? 18 : 21;
    const now = new Date();
    const d = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const candidateDobMax = dobMaxForGender(f.gender || 'Male');

  const accountScreens = getAccountScreens(f.profileFor, mobileAccountPhase);
  const currentAccountScreen = accountScreens[Math.min(accountScreen, accountScreens.length - 1)];
  const signupLang = effectiveCreatorSignupLang({
    profileFor: f.profileFor,
    lang: creatorSignupLang,
    onProfileForScreen: showProfileForPrompt,
    onLangScreen: showSignupLangPrompt,
  });

  const accountScreenCopy = getAccountScreenCopy(currentAccountScreen, {
    profileFor: f.profileFor,
    profileForOther: f.profileForOther,
    phase: mobileAccountPhase,
    creatorFirstName: f.creatorFirstName,
    creatorLastName: f.creatorLastName,
    candidateFirstName: f.firstName,
    candidateLastName: f.lastName,
    lang: signupLang,
  });

  useEffect(() => {
    setFieldErrors({});
    setSubmitError('');
  }, [accountScreen, mobileAccountPhase]);

  // Step 1 owns the first half of the rail; each sub-screen advances it evenly.
  const accountFlowTotal = f.profileFor === 'Self'
    ? 1 + getAccountScreens('Self', 'creator').length
    : 1 + getAccountScreens(f.profileFor, 'creator').length + getAccountScreens(f.profileFor, 'candidate').length;
  const accountFlowPosition = f.profileFor !== 'Self' && mobileAccountPhase === 'candidate'
    ? 1 + getAccountScreens(f.profileFor, 'creator').length + accountScreen
    : 1 + accountScreen;
  const stepShare = 100 / STEPS.length;
  const accountFlowProgress = ((accountFlowPosition + 2) / (accountFlowTotal + 2)) * stepShare;
  const profileForProgress = (2 / (accountFlowTotal + 2)) * stepShare;
  const signupLangProgress = (1 / (accountFlowTotal + 2)) * stepShare;

  const isCreatorPhase = f.profileFor !== 'Self' && mobileAccountPhase === 'creator';

  /**
   * Contact and verification are separate screens, so the codes go out the
   * moment the user leaves the contact screen — they arrive while the next
   * screen is still rendering. Already-verified channels are left alone.
   * Email + phone share one captcha token (single Turnstile response).
   */
  const sendPendingOtps = async () => {
    const needEmail = isCreatorPhase
      ? !creatorEmailVerified
      : (f.profileFor === 'Self' && !candidateEmailVerified);
    const needPhone = isCreatorPhase
      ? !creatorPhoneVerified
      : (f.profileFor === 'Self' && !candidatePhoneVerified);
    if (!needEmail && !needPhone) return true;

    const captchaToken = requireCaptchaToken();
    if (captcha.enabled && captchaToken == null) return false;

    const email = isCreatorPhase ? f.creatorEmail : f.email;
    const phone = isCreatorPhase ? f.creatorPhone : f.phone;
    const phoneCountryCode = isCreatorPhase ? f.creatorPhoneCountryCode : f.phoneCountryCode;

    try {
      if (needEmail && needPhone) {
        const res = await sendSignupContactOtps({
          email,
          phone,
          phoneCountryCode,
          captchaToken,
        });
        captcha.reset();
        if (isCreatorPhase) {
          setCreatorEmailOtpSent(true);
          setCreatorEmailVerified(false);
          setCreatorEmailVerifiedAt(null);
          setCreatorEmailOtp('');
          setCreatorPhoneOtpSent(true);
          setCreatorPhoneVerified(false);
          setCreatorPhoneVerifiedAt(null);
          setCreatorPhoneOtp('');
        } else {
          setCandidateEmailOtpSent(true);
          setCandidateEmailVerified(false);
          setCandidateEmailVerifiedAt(null);
          setCandidateEmailOtp('');
          setCandidatePhoneOtpSent(true);
          setCandidatePhoneVerified(false);
          setCandidatePhoneVerifiedAt(null);
          setCandidatePhoneOtp('');
        }
        if (res?.devOtp || res?.phoneDevOtp) {
          toast(`Dev OTP (WhatsApp): ${res.devOtp || res.phoneDevOtp}`, {
            position: 'top-center',
            icon: '📱',
            duration: 12000,
          });
        } else {
          toast.success('Verification codes sent.');
        }
        setWhatsappSendError('');
        return true;
      }

      if (needEmail) {
        await sendEmailOtp(email, captchaToken);
        captcha.reset();
        if (isCreatorPhase) {
          setCreatorEmailOtpSent(true);
          setCreatorEmailVerified(false);
          setCreatorEmailVerifiedAt(null);
          setCreatorEmailOtp('');
        } else {
          setCandidateEmailOtpSent(true);
          setCandidateEmailVerified(false);
          setCandidateEmailVerifiedAt(null);
          setCandidateEmailOtp('');
        }
        toast.success('Email OTP sent.');
        return true;
      }

      const res = await sendPhoneOtp(phone, phoneCountryCode, captchaToken);
      captcha.reset();
      if (isCreatorPhase) {
        setCreatorPhoneOtpSent(true);
        setCreatorPhoneVerified(false);
        setCreatorPhoneVerifiedAt(null);
        setCreatorPhoneOtp('');
      } else {
        setCandidatePhoneOtpSent(true);
        setCandidatePhoneVerified(false);
        setCandidatePhoneVerifiedAt(null);
        setCandidatePhoneOtp('');
      }
      if (res?.devOtp) {
        toast(`Dev OTP (WhatsApp not enabled): ${res.devOtp}`, {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success('WhatsApp OTP sent.');
      }
      setWhatsappSendError('');
      return true;
    } catch (err) {
      captcha.reset();
      const message = needPhone && !needEmail
        ? formatWhatsAppOtpError(err, 'Failed to send WhatsApp OTP.')
        : (err?.response?.data?.message || 'Failed to send verification codes.');
      if (needPhone) setWhatsappSendError(message);
      setSubmitError(message);
      showValidationError(message);
      return false;
    }
  };

  const accountOtpsVerified = isCreatorPhase
    ? Boolean(
      creatorEmailVerified
      && creatorPhoneVerified
      && creatorEmailProof
      && creatorPhoneProof,
    )
    : Boolean(
      candidateEmailVerified
      && candidatePhoneVerified
      && candidateEmailProof
      && candidatePhoneProof,
    );

  useEffect(() => {
    if (step !== 1 || showSignupLangPrompt || showProfileForPrompt) return;
    const screens = getAccountScreens(f.profileFor, mobileAccountPhase);
    const passwordIdx = screens.indexOf('password');
    const verifyIdx = screens.indexOf('verify');
    if (passwordIdx < 0 || verifyIdx < 0) return;
    const verification = {
      creatorEmailVerified,
      creatorPhoneVerified,
      creatorEmailProof,
      creatorPhoneProof,
      candidateEmailVerified,
      candidatePhoneVerified,
      candidateEmailProof,
      candidatePhoneProof,
    };
    if (accountScreen >= passwordIdx && !hasSignupOtpProofs(verification, f.profileFor, mobileAccountPhase)) {
      setAccountScreen(verifyIdx);
    }
  }, [
    step,
    showSignupLangPrompt,
    showProfileForPrompt,
    accountScreen,
    f.profileFor,
    mobileAccountPhase,
    creatorEmailVerified,
    creatorPhoneVerified,
    creatorEmailProof,
    creatorPhoneProof,
    candidateEmailVerified,
    candidatePhoneVerified,
    candidateEmailProof,
    candidatePhoneProof,
  ]);

  const handleAccountNext = async () => {
    if (currentAccountScreen === 'education') {
      const stageErrors = validateEducationStage(educationStage, educationDraft);
      if (stageErrors) {
        applyFieldErrors(stageErrors);
        return;
      }
      setFieldErrors({});
      setSubmitError('');

      const nextStage = nextEducationStage(educationStage, educationDraft);
      if (!nextStage) {
        const entry = educationEntryFromDraft(educationDraft);
        setSignupEducationEntries([entry]);
        trackSignupEvent('signup_screen_completed', {
          screen: 'education',
          phase: mobileAccountPhase,
          signupType: 'self',
        });
        setAccountScreen((index) => index + 1);
        return;
      }

      setEducationStage(nextStage);
      return;
    }

    if (currentAccountScreen === 'employment') {
      const stageErrors = validateEmploymentStage(employmentStage, employmentDraft);
      if (stageErrors) {
        applyFieldErrors(stageErrors);
        return;
      }
      setFieldErrors({});
      setSubmitError('');

      const nextStage = nextEmploymentStage(employmentStage, employmentDraft);
      if (!nextStage) {
        trackSignupEvent('signup_screen_completed', {
          screen: 'employment',
          phase: mobileAccountPhase,
          signupType: 'self',
        });
        setAccountScreen((index) => index + 1);
        return;
      }

      setEmploymentStage(nextStage);
      return;
    }

    const errors = getAccountScreenFieldErrors(currentAccountScreen);
    if (Object.keys(errors).length > 0) {
      applyFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitError('');

    // Early duplicate-contact check when leaving the contact screen.
    if (currentAccountScreen === 'contact') {
      const email = isCreatorPhase ? f.creatorEmail : f.email;
      const phone = isCreatorPhase ? f.creatorPhone : f.phone;
      const phoneCountryCode = isCreatorPhase ? f.creatorPhoneCountryCode : f.phoneCountryCode;
      try {
        const result = await checkSignupContactAvailability({
          email,
          phone,
          phoneCountryCode,
        });
        if (result && result.available === false) {
          const message = result.message
            || 'This email or WhatsApp number already belongs to an account. Ask them to sign in, or use different contact details.';
          trackSignupEvent('signup_duplicate_contact_blocked', {
            signupType: f.profileFor === 'Self' ? 'self' : 'creator',
            phase: mobileAccountPhase,
            screen: 'contact',
          });
          applyFieldErrors({ email: message, phone: message });
          return;
        }
      } catch (err) {
        // Non-blocking if the check endpoint fails — final signup still enforces uniqueness.
        const message = err?.response?.data?.message;
        if (typeof message === 'string' && message.toLowerCase().includes('already')) {
          applyFieldErrors({ email: message, phone: message });
          return;
        }
      }
    }

    if (accountScreen < accountScreens.length - 1) {
      if (currentAccountScreen === 'contact') {
        const sent = await sendPendingOtps();
        if (!sent) return;
      }
      // After OTPs are already verified, skip re-showing contact/verify when
      // the user only went back to fix name / gender / DOB.
      if (
        accountOtpsVerified
        && (currentAccountScreen === 'identity'
          || currentAccountScreen === 'gender'
          || currentAccountScreen === 'dob'
          || currentAccountScreen === 'height'
          || currentAccountScreen === 'maritalStatus'
          || currentAccountScreen === 'education'
          || currentAccountScreen === 'employment')
      ) {
        const passwordIdx = accountScreens.indexOf('password');
        const verifyIdx = accountScreens.indexOf('verify');
        const target = passwordIdx >= 0 ? passwordIdx : verifyIdx;
        if (target > accountScreen) {
          trackSignupEvent('signup_screen_completed', {
            screen: currentAccountScreen,
            phase: mobileAccountPhase,
            signupType: f.profileFor === 'Self' ? 'self' : 'creator',
          });
          setAccountScreen(target);
          return;
        }
      }
      if (currentAccountScreen === 'identity' && f.profileFor !== 'Self') {
        const implied = genderFromCreatorRelation(f.creatorRelation || getEffectiveCreatorRelation(f));
        if (implied && f.creatorGender !== implied) set('creatorGender', implied);
      }
      trackSignupEvent('signup_screen_completed', {
        screen: currentAccountScreen,
        phase: mobileAccountPhase,
        signupType: f.profileFor === 'Self' ? 'self' : 'creator',
      });
      setAccountScreen((index) => index + 1);
      return;
    }
    handlePrimaryAction();
  };

  const handleAccountBack = () => {
    if (currentAccountScreen === 'education') {
      if (educationStage === EDU_STAGE.LEVEL) {
        if (accountScreen > 0) {
          setAccountScreen((index) => index - 1);
          return;
        }
        setShowProfileForPrompt(true);
        return;
      }
      const prev = prevEducationStage(educationStage, educationDraft);
      if (prev) {
        setEducationStage(prev);
        return;
      }
    }

    if (currentAccountScreen === 'employment') {
      if (employmentStage === EMP_STAGE.TYPE) {
        if (accountScreen > 0) {
          setAccountScreen((index) => index - 1);
          return;
        }
        setShowProfileForPrompt(true);
        return;
      }
      const prev = prevEmploymentStage(employmentStage);
      if (prev) {
        setEmploymentStage(prev);
        return;
      }
    }

    // After both codes are verified, skip the contact screen on the way back so
    // name / gender / DOB can still be fixed without invalidating OTPs.
    // Contact changes go through "Edit" on the verify screen (re-verify required).
    if (accountOtpsVerified && currentAccountScreen === 'verify') {
      const contactIdx = accountScreens.indexOf('contact');
      if (contactIdx > 0) {
        setAccountScreen(contactIdx - 1);
        return;
      }
      return;
    }
    if (accountOtpsVerified && currentAccountScreen === 'contact') {
      // Should be rare; treat like verify — jump to the screen before contact.
      const contactIdx = accountScreens.indexOf('contact');
      if (contactIdx > 0) {
        setAccountScreen(contactIdx - 1);
        return;
      }
    }
    if (accountScreen > 0) {
      setAccountScreen((index) => index - 1);
      return;
    }
    if (f.profileFor !== 'Self' && mobileAccountPhase === 'candidate') {
      setMobileAccountPhase('creator');
      setAccountScreen(getAccountScreens(f.profileFor, 'creator').length - 1);
      return;
    }
    setShowProfileForPrompt(true);
  };

  const signupHistoryKeyRef = useRef(null);
  const applyingSignupHistoryPopRef = useRef(false);

  const buildSignupHistorySnapshot = () => ({
    showSignupLangPrompt,
    showProfileForPrompt,
    profileForRelationOpen,
    step,
    mobileAccountPhase,
    accountScreen,
    educationStage,
    employmentStage,
  });

  const signupHistoryKey = showSignupLangPrompt
    ? 'lang'
    : showProfileForPrompt
      ? (profileForRelationOpen ? 'profileFor:relation' : 'profileFor:intent')
      : (step === 2
        ? 'biodata'
        : currentAccountScreen === 'education'
          ? `account:${mobileAccountPhase}:${accountScreen}:${educationStage}`
          : currentAccountScreen === 'employment'
            ? `account:${mobileAccountPhase}:${accountScreen}:emp:${employmentStage}`
            : `account:${mobileAccountPhase}:${accountScreen}`);

  const applySignupHistorySnapshot = (snap) => {
    if (!snap || typeof snap !== 'object') return;
    setShowSignupLangPrompt(Boolean(snap.showSignupLangPrompt));
    setShowProfileForPrompt(Boolean(snap.showProfileForPrompt));
    setProfileForRelationOpen(Boolean(snap.profileForRelationOpen));
    if (typeof snap.step === 'number') setStep(snap.step);
    if (snap.mobileAccountPhase === 'creator' || snap.mobileAccountPhase === 'candidate') {
      setMobileAccountPhase(snap.mobileAccountPhase);
    }
    if (typeof snap.accountScreen === 'number') {
      setAccountScreen(Math.max(0, snap.accountScreen));
    }
    if (typeof snap.educationStage === 'string' && snap.educationStage) {
      setEducationStage(snap.educationStage);
    }
    if (typeof snap.employmentStage === 'string' && snap.employmentStage) {
      setEmploymentStage(snap.employmentStage);
    }
  };

  /**
   * Keep one browser-history entry per signup sub-screen so Android gesture back
   * and the system back key both step through the flow (not leave after one swipe).
   */
  useEffect(() => {
    if (applyingSignupHistoryPopRef.current) {
      applyingSignupHistoryPopRef.current = false;
      signupHistoryKeyRef.current = signupHistoryKey;
      return;
    }

    const snap = buildSignupHistorySnapshot();
    const prevKey = signupHistoryKeyRef.current;

    if (prevKey == null) {
      signupHistoryKeyRef.current = signupHistoryKey;
      navigate('.', { replace: true, state: { wcSignup: snap } });
      return;
    }

    if (prevKey === signupHistoryKey) return;

    signupHistoryKeyRef.current = signupHistoryKey;
    navigate('.', { state: { wcSignup: snap } });
  }, [
    signupHistoryKey,
    showSignupLangPrompt,
    showProfileForPrompt,
    profileForRelationOpen,
    step,
    mobileAccountPhase,
    accountScreen,
    educationStage,
    employmentStage,
    navigate,
  ]);

  // Gesture / system back pops a history entry — restore that screen's snapshot.
  useEffect(() => {
    if (navigationType !== 'POP') return;
    const snap = location.state?.wcSignup;
    if (!snap) return;
    applyingSignupHistoryPopRef.current = true;
    const nextKey = snap.showSignupLangPrompt
      ? 'lang'
      : snap.showProfileForPrompt
        ? (snap.profileForRelationOpen ? 'profileFor:relation' : 'profileFor:intent')
        : (snap.step === 2
          ? 'biodata'
          : snap.employmentStage
            ? `account:${snap.mobileAccountPhase}:${snap.accountScreen}:emp:${snap.employmentStage}`
            : snap.educationStage
              ? `account:${snap.mobileAccountPhase}:${snap.accountScreen}:${snap.educationStage}`
              : `account:${snap.mobileAccountPhase}:${snap.accountScreen}`);
    signupHistoryKeyRef.current = nextKey;
    applySignupHistorySnapshot(snap);
  }, [location.key, navigationType]);

  /**
   * Header back: pop browser history so gesture stack stays aligned.
   * At the first language screen, leave signup.
   */
  const handleFlowBack = () => {
    if (showSignupLangPrompt && step === 1) {
      navigate('/login');
      return;
    }
    navigate(-1);
  };

  const handleProfileForSelect = (value) => {
    setMobileAccountPhase('creator');
    setAccountScreen(0);
    set('profileFor', value || '');
    set('creatorRelation', '');
    set('creatorRelationOther', '');
    if (value === 'Self') {
      setCreatorSignupLang('en');
      setProfileForRelationOpen(false);
    }
    if (value !== 'Other') {
      set('profileForOther', '');
    }

    const impliedGender = genderFromProfileFor(value);
    if (impliedGender) {
      set('gender', impliedGender);
    } else if (value === 'Other') {
      // Friend / relative — gender is chosen on the dedicated candidate screen.
      set('gender', '');
    }
  };

  const confirmProfileForSelection = () => {
    if (!f.profileFor) return;
    if (f.profileFor === 'Other' && !f.profileForOther.trim()) return;
    if (f.profileFor === 'Self') {
      setCreatorSignupLang('en');
    }
    const impliedGender = genderFromProfileFor(f.profileFor);
    if (impliedGender && f.gender !== impliedGender) {
      set('gender', impliedGender);
    }
    setMobileAccountPhase('creator');
    setAccountScreen(0);
    setProfileForRelationOpen(false);
    trackSignupEvent('signup_profile_type_selected', {
      signupType: f.profileFor === 'Self' ? 'self' : 'creator',
      profileFor: f.profileFor,
    });
    setShowProfileForPrompt(false);
  };

  const renderStep = () => {
    // Step 1 and Step 2 use full-bleed FlowScreen gates; legacy accordion UI is unused.
    if (step === 1 || step === 2) return null;

    if (step === 3) {
      return (
        <SignupStep3
          f={f}
          set={set}
          hobbies={hobbies}
          toggleHobby={toggleHobby}
          otherHobbyInput={otherHobbyInput}
          setOtherHobbyInput={setOtherHobbyInput}
          showOtherHobbyInput={showOtherHobbyInput}
          setShowOtherHobbyInput={setShowOtherHobbyInput}
          setHobbies={setHobbies}
        />
      );
    }

    if (step === 4) {
      return (
        <SignupStep4
          f={f}
          set={set}
          educations={educations}
          setEdu={setEdu}
          addEducation={addEducation}
          removeEducation={removeEducation}
          employments={employments}
          setEmp={setEmp}
          addEmployment={addEmployment}
          removeEmployment={removeEmployment}
          businesses={businesses}
          setBiz={setBiz}
          addBusiness={addBusiness}
          removeBusiness={removeBusiness}
          incomeSources={incomeSources}
          setIncomeSrc={setIncomeSrc}
          addIncomeSource={addIncomeSource}
          removeIncomeSource={removeIncomeSource}
        />
      );
    }

    if (step === 5) {
      return (
        <SignupStep5
          f={f}
          set={set}
          siblings={siblings}
          setSib={setSib}
          addSibling={addSibling}
          removeSibling={removeSibling}
          kakas={kakas}
          setKaka={setKaka}
          addKaka={addKaka}
          removeKaka={removeKaka}
          mamas={mamas}
          setMama={setMama}
          addMama={addMama}
          removeMama={removeMama}
          fuvas={fuvas}
          setFuva={setFuva}
          addFuva={addFuva}
          removeFuva={removeFuva}
          mavsas={mavsas}
          setMavsa={setMavsa}
          addMavsa={addMavsa}
          removeMavsa={removeMavsa}
          customRelatives={customRelatives}
          setCustomRel={setCustomRel}
          addCustomRelative={addCustomRelative}
          removeCustomRelative={removeCustomRelative}
          addresses={addresses}
          setAddr={setAddr}
          addAddress={addAddress}
          removeAddress={removeAddress}
        />
      );
    }

    return null;
  };

  // Editing a contact value invalidates the code that was already sent to it.
  const emailBinding = isCreatorPhase
    ? {
      value: f.creatorEmail,
      onChange: (value) => {
        set('creatorEmail', value);
        setCreatorEmailVerified(false);
        setCreatorEmailVerifiedAt(null);
        setCreatorEmailProof('');
        setCreatorEmailOtp('');
        setCreatorEmailOtpSent(false);
      },
      otp: creatorEmailOtp,
      onOtpChange: setCreatorEmailOtp,
      otpSent: creatorEmailOtpSent,
      verified: creatorEmailVerified,
      onSend: handleCreatorOtpSend,
      onVerify: handleCreatorOtpVerify,
    }
    : {
      value: f.email,
      onChange: (value) => {
        set('email', value);
        setCandidateEmailVerified(false);
        setCandidateEmailVerifiedAt(null);
        setCandidateEmailProof('');
        setCandidateEmailOtp('');
        setCandidateEmailOtpSent(false);
      },
      otp: candidateEmailOtp,
      onOtpChange: setCandidateEmailOtp,
      otpSent: candidateEmailOtpSent,
      verified: candidateEmailVerified,
      onSend: handleCandidateOtpSend,
      onVerify: handleCandidateOtpVerify,
    };

  const phoneBinding = isCreatorPhase
    ? {
      countryCode: f.creatorPhoneCountryCode,
      national: f.creatorPhone,
      onCountryCodeChange: (value) => { set('creatorPhoneCountryCode', value); resetCreatorPhoneVerification(); },
      onNationalChange: (value) => { set('creatorPhone', value); resetCreatorPhoneVerification(); },
      otp: creatorPhoneOtp,
      onOtpChange: setCreatorPhoneOtp,
      otpSent: creatorPhoneOtpSent,
      verified: creatorPhoneVerified,
      onSend: handleCreatorPhoneOtpSend,
      onVerify: handleCreatorPhoneOtpVerify,
    }
    : {
      countryCode: f.phoneCountryCode,
      national: f.phone,
      onCountryCodeChange: (value) => { set('phoneCountryCode', value); resetCandidatePhoneVerification(); },
      onNationalChange: (value) => { set('phone', value); resetCandidatePhoneVerification(); },
      otp: candidatePhoneOtp,
      onOtpChange: setCandidatePhoneOtp,
      otpSent: candidatePhoneOtpSent,
      verified: candidatePhoneVerified,
      onSend: handleCandidatePhoneOtpSend,
      onVerify: handleCandidatePhoneOtpVerify,
    };

  const accountStageMeta = getSignupStageMeta({
    showProfileForPrompt: false,
    step: 1,
    profileFor: f.profileFor,
    mobileAccountPhase,
    accountScreenIndex: accountScreen,
    accountScreenCount: accountScreens.length,
  });
  const accountStepLabel = signupLang === 'mr'
    ? accountStageMeta.stepLabel
      .replace(/^Account · /, 'खाते · ')
      .replace(/^Candidate details · /, 'उमेदवाराची माहिती · ')
      .replace(/ of /, ' पैकी ')
    : accountStageMeta.stepLabel;
  const accountEyebrow = signupLang === 'mr'
    ? (accountStageMeta.eyebrow === 'Candidate details' ? 'उमेदवाराची माहिती' : 'खाते')
    : accountStageMeta.eyebrow;

  const educationCopy = currentAccountScreen === 'education'
    ? getEducationStageCopy(educationStage)
    : null;
  const employmentCopy = currentAccountScreen === 'employment'
    ? getEmploymentStageCopy(employmentStage, employmentDraft)
    : null;
  const stageCopy = educationCopy || employmentCopy;

  /** Step 1 on both PWA and desktop: one focused question per screen. */
  const renderAccountFlow = () => (
    <FlowScreen
      progress={accountFlowProgress}
      stepLabel={accountStepLabel}
      titleEyebrow={accountEyebrow}
      title={stageCopy?.title || accountScreenCopy.title}
      subtitle={stageCopy?.subtitle ?? accountScreenCopy.subtitle}
      guide={stageCopy ? null : accountScreenCopy.guide}
      englishInputNote={
        f.profileFor && f.profileFor !== 'Self'
          ? (COMMON_UI[signupLang]?.englishInputNote || COMMON_UI.en.englishInputNote)
          : null
      }
      nextLabel={COMMON_UI[signupLang]?.continue || 'Continue'}
      bodyKey={`${mobileAccountPhase}-${currentAccountScreen}-${educationStage}-${employmentStage}-${signupLang}`}
      onNext={handleAccountNext}
      nextLoading={loading}
      onBack={handleFlowBack}
    >
      {submitError ? <FlowFormAlert message={submitError} /> : null}
      {currentAccountScreen === 'education' ? (
        <SignupEducationFlow
          stage={educationStage}
          draft={educationDraft}
          fieldErrors={fieldErrors}
          onDraftChange={(next) => {
            setEducationDraft(next);
            setFieldErrors({});
          }}
        />
      ) : currentAccountScreen === 'employment' ? (
        <SignupEmploymentFlow
          stage={employmentStage}
          draft={employmentDraft}
          fieldErrors={fieldErrors}
          onDraftChange={(next) => {
            setEmploymentDraft(next);
            setFieldErrors({});
          }}
        />
      ) : (
        <AccountScreenFields
          screen={currentAccountScreen}
          phase={mobileAccountPhase}
          f={f}
          set={set}
          patch={patch}
          handleCandidateGenderChange={handleCandidateGenderChange}
          handleCreatorRelationQuickPick={handleCreatorRelationQuickPick}
          passwordRegex={passwordRegex}
          showPwd={showPwd}
          showCPwd={showCPwd}
          setShowPwd={setShowPwd}
          setShowCPwd={setShowCPwd}
          email={emailBinding}
          phone={phoneBinding}
          fieldErrors={fieldErrors}
          onClearFieldError={clearFieldError}
          onFieldBlur={handleAccountFieldBlur}
          lang={signupLang}
          onEditContact={() => {
            // Changing contact after OTP must re-verify — clear proofs when they leave to edit.
            if (isCreatorPhase) {
              setCreatorEmailVerified(false);
              setCreatorEmailVerifiedAt(null);
              setCreatorEmailProof('');
              setCreatorEmailOtp('');
              setCreatorEmailOtpSent(false);
              resetCreatorPhoneVerification();
            } else {
              setCandidateEmailVerified(false);
              setCandidateEmailVerifiedAt(null);
              setCandidateEmailProof('');
              setCandidateEmailOtp('');
              setCandidateEmailOtpSent(false);
              resetCandidatePhoneVerification();
            }
            setAccountScreen(accountScreens.indexOf('contact'));
          }}
          whatsappSendError={whatsappSendError}
          onRetryWhatsApp={() => {
            setWhatsappSendError('');
            if (isCreatorPhase) handleCreatorPhoneOtpSend();
            else handleCandidatePhoneOtpSend();
          }}
          onChangeWhatsAppNumber={() => {
            setWhatsappSendError('');
            setAccountScreen(accountScreens.indexOf('contact'));
          }}
        />
      )}
      {captcha.enabled
        && (currentAccountScreen === 'contact' || currentAccountScreen === 'verify')
        && captcha.widget}
    </FlowScreen>
  );

  if (desktopSignupComplete) {
    return <MobileAppOnlyScreen variant="post-signup" />;
  }

  return (
    <div className="h-screen flex overflow-hidden" style={{ colorScheme: 'light' }}>
      {step === 1 && (showSignupLangPrompt ? (
        <SignupLangScreen
          lang={creatorSignupLang}
          onLangChange={setCreatorSignupLang}
          onConfirm={() => setShowSignupLangPrompt(false)}
          onSignIn={() => navigate('/login')}
          progress={signupLangProgress}
        />
      ) : showProfileForPrompt ? (
        <ProfileForScreen
          profileFor={f.profileFor}
          profileForOther={f.profileForOther}
          onSelect={handleProfileForSelect}
          onOtherChange={(v) => set('profileForOther', v)}
          onConfirm={confirmProfileForSelection}
          canConfirm={Boolean(f.profileFor) && (f.profileFor !== 'Other' || Boolean(f.profileForOther.trim()))}
          onSignIn={() => navigate('/login')}
          onBackToLang={handleFlowBack}
          relationOpen={profileForRelationOpen}
          onRelationOpenChange={setProfileForRelationOpen}
          progress={profileForProgress}
          lang={creatorSignupLang}
        />
      ) : renderAccountFlow())}

      {step === 2 && accountProfileId && (
        <SignupBiodataGate
          profileId={accountProfileId}
          formData={f}
          setFormField={set}
          progressBase={55}
          onBack={handleFlowBack}
          onComplete={finishBiodataGate}
          onContinueLater={() => {
            toast.success('Your account is ready. Continue your profile anytime from Home.');
            completeSignup();
          }}
        />
      )}

      {step === 2 && !accountProfileId && (
        <FlowScreen
          progress={55}
          stepLabel="Step 2 of 2"
          title="Finish creating your account"
          subtitle="Your account was not created yet. Go back to complete Step 1, then continue with biodata."
          onNext={() => setStep(1)}
          nextLabel="Back to account"
          showBack={false}
          bodyKey="gate-missing-profile"
        >
          <div className="rounded-2xl border border-[#F5D0C8] bg-[#FFF7F5] px-4 py-5 text-[14px] text-[#9A3412]">
            We could not find a profile for this signup session. Return to account details and create the account again.
          </div>
        </FlowScreen>
      )}
    </div>
  );
}