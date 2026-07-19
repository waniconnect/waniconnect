import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import {
  signupSelf,
  signupCreator,
  sendEmailOtp,
  verifyEmailOtp,
  sendPhoneOtp,
  verifyPhoneOtp,
} from '../../../services/authService';
import { updateStep2, updateStep3, updateStep4, updateStep5, presignProfilePhoto } from '../../../services/profileService';
import { useAuthContext } from '../../../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import {
  Heart, ChevronRight, ChevronLeft, Check,
  Eye, EyeOff, User, Mail, Phone, Lock, Briefcase, Home, Users, Plus,
  AlertTriangle, X, MapPin, BookOpen,
} from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectWithOtherInput,
} from '../../components/ui/select';
import { SignupStep3 } from './PersonalDetails';
import { SignupStep4 } from './CareerEducation';
import { SignupStep5 } from './FamilyDetails';
import { LocationSelect } from '../../components/LocationSelect';
import { BirthPlaceAutocomplete } from '../../components/BirthPlaceAutocomplete';
import { BirthTimeInput } from '../../components/BirthTimeInput';
import { PhoneInput, isValidNationalPhone } from '../../components/PhoneInput';
import { EmailOtpVerifyField, PhoneOtpVerifyField } from '../../components/ContactOtpVerify';
import { assignLocationPayload, emptyLocationFields } from '../../utils/locationData';
import {
  MobileProfileForScreen,
  MobileSignupBrandHeader,
  MobileSignupFooter,
  MobileStepHeading,
  getMobileStepCopy,
  mobileStepFormClass,
  useIsMobileSignup,
} from './SignupMobile';
import { MobileAccountStep } from './SignupMobileAccount';
import {
  TITLES,
  inputCls,
  KuldeviOptions,
  PROFILE_FOR_OPTIONS,
  CREATOR_RELATION_OPTIONS,
  GENDER_OPTIONS,
  COMMUNITY_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  GOTRA_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  RELIGIOUS_PRACTICE_OPTIONS,
} from '../../../config/constants';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandMaroon = '#6B1428';
const brandMaroonDark = '#4A0D1C';
const brandMaroonDeep = '#3D0F1A';
const brandMaroonLight = '#8B2540';
const brandGold = '#C4A052';
const brandGoldLight = '#E8D5A3';
const brandCream = '#FDF8F3';
const brandFont = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const primaryBtnShadow = '0 4px 20px rgba(107,20,40,0.35)';
const panelBgMaroon = `linear-gradient(165deg, ${brandMaroonDeep} 0%, ${brandMaroon} 45%, ${brandMaroonDark} 100%)`;
const progressGradient = `linear-gradient(90deg, ${brandMaroon}, ${brandMaroonLight})`;

const STEPS = [
  { id: 1, label: 'Account', icon: User, desc: 'Basic account info' },
  { id: 2, label: 'About', icon: Heart, desc: 'About yourself' },
  { id: 3, label: 'Personal', icon: Users, desc: 'Personal details' },
  { id: 4, label: 'Career', icon: Briefcase, desc: 'Education & career' },
  { id: 5, label: 'Family', icon: Home, desc: 'Family background' },
];

function Label({ children }) {
  return <label className="block text-xs font-semibold text-[#374151] mb-1.5">{children} <span className="text-[#EF4444]">*</span></label>;
}

function ButtonGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(value === opt ? '' : opt)}
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6C5CE7] border-[#6C5CE7] text-white'
              : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#6C5CE7] hover:text-[#6C5CE7]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function TitleSelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[90px] flex-shrink-0">
        <SelectValue placeholder="Title" />
      </SelectTrigger>
      <SelectContent>
        {TITLES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function SignupScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();
  const isMobile = useIsMobileSignup();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [, setSubmitError] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showCPwd, setShowCPwd] = useState(false);
  const [showProfileForPrompt, setShowProfileForPrompt] = useState(true);
  const [mobileAccountPhase, setMobileAccountPhase] = useState('creator');
  const [showAccessInfo, setShowAccessInfo] = useState(false);
  const [showAccessSummary, setShowAccessSummary] = useState(false);
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState('');

  const [formData, setFormData] = useState({
    nameTitle: '', name: '', email: '', phone: '', phoneCountryCode: '91', gender: '', dob: '',
    password: '', confirmPassword: '',
    profileFor: '', profileForOther: '',
    nameTitleOther: '', creatorTitle: '', creatorTitleOther: '', creatorName: '', creatorRelation: '', creatorPhone: '', creatorPhoneCountryCode: '91', creatorEmail: '', creatorGender: '',
    maritalStatus: '', height: '', community: 'Ladshakhiya Wani', gotra: '', gotraOther: '', kuldevi: '', motherTongue: 'Marathi', motherTongueOther: '',
    complexion: '', bloodGroup: '', disability: '', disabilityOther: '',
    diet: '', exercise: '', smoking: '', drinking: '',
    religiousPractice: '',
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
    fatherTitle: '', fatherName: '', fatherOccupation: '', fatherMobile: '', fatherCity: '',
    motherTitle: '', motherName: '', motherOccupation: '', motherMobile: '', motherCity: '',
    paternalGrandTitle: '', paternalGrandName: '', paternalGrandOccupation: '', paternalGrandMobile: '', paternalGrandCity: '', paternalGrandIsDeceased: false,
    paternalGrandmotherTitle: '', paternalGrandmotherName: '', paternalGrandmotherOccupation: '', paternalGrandmotherMobile: '', paternalGrandmotherCity: '', paternalGrandmotherIsDeceased: false,
    maternalGrandTitle: '', maternalGrandName: '', maternalGrandOccupation: '', maternalGrandMobile: '', maternalGrandCity: '', maternalGrandIsDeceased: false,
    maternalGrandmotherTitle: '', maternalGrandmotherName: '', maternalGrandmotherOccupation: '', maternalGrandmotherMobile: '', maternalGrandmotherCity: '', maternalGrandmotherIsDeceased: false,
  });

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

  const [hobbies, setHobbies] = useState([]);
  const [otherHobbyInput, setOtherHobbyInput] = useState('');
  const [showOtherHobbyInput, setShowOtherHobbyInput] = useState(false);

  const [educations, setEducations] = useState([
    { level: '', levelOther: '', degreeType: '', degreeTypeOther: '', fieldOfStudy: '', collegeName: '', universityName: '', collegeCity: '', collegeCityOther: '', collegeState: '', collegeStateOther: '', collegeCountry: '', collegeCountryOther: '', cgpa: '' },
  ]);
  const [employments, setEmployments] = useState([
    { designation: '', employerType: '', companyName: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: true },
  ]);
  const [businesses, setBusinesses] = useState([
    { businessName: '', businessType: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', businessAddress: '', isCurrent: true },
  ]);
  const [incomeSources, setIncomeSources] = useState([]);
  const [siblings, setSiblings] = useState([]);
  const [kakas, setKakas] = useState([]);
  const [mamas, setMamas] = useState([]);
  const [fuvas, setFuvas] = useState([]);
  const [mavsas, setMavsas] = useState([]);
  const [customRelatives, setCustomRelatives] = useState([]);
  const [addresses, setAddresses] = useState([{ label: '', line1: '', city: '', state: '', pincode: '' }]);

  const set = (field, value) => setFormData((prev) => ({ ...prev, [field]: value }));

  const getGenderFromTitle = (title) => {
    const normalized = String(title || '').trim().toLowerCase().replace(/\.$/, '');
    const maleTitles = new Set(['mr', 'chi', 'shri']);
    const femaleTitles = new Set(['mrs', 'ms', 'ku', 'smt']);

    if (maleTitles.has(normalized)) return 'Male';
    if (femaleTitles.has(normalized)) return 'Female';
    return '';
  };

  const handleCreatorTitleChange = (value) => {
    set('creatorTitle', value);
    const inferredGender = getGenderFromTitle(value);
    if (inferredGender) {
      set('creatorGender', inferredGender);
    }
  };

  const handleCandidateTitleChange = (value) => {
    set('nameTitle', value);
    const inferredGender = getGenderFromTitle(value);
    if (inferredGender) {
      set('gender', inferredGender);
    }
  };

  const creatorRelationOptionsByGender = {
    Male: ['Father', 'Brother', 'Uncle (Kaka)', 'Uncle (Mama)', 'Guardian', 'Friend', 'Other'],
    Female: ['Mother', 'Sister', 'Aunt (Kaki)', 'Aunt (Mami)', 'Guardian', 'Friend', 'Other'],
  };

  const creatorTitleGender = getGenderFromTitle(formData?.creatorTitle);
  const candidateTitleGender = getGenderFromTitle(formData?.nameTitle);
  const filteredCreatorRelationOptions = creatorTitleGender
    ? creatorRelationOptionsByGender[creatorTitleGender]
    : CREATOR_RELATION_OPTIONS;

  const handleCandidateGenderChange = (value) => {
    if (candidateTitleGender && value !== candidateTitleGender) {
      showValidationError(`Gender is locked to ${candidateTitleGender} based on selected title.`);
      return;
    }
    set('gender', value);
  };

  const handleCreatorGenderChange = (value) => {
    if (creatorTitleGender && value !== creatorTitleGender) {
      showValidationError(`Gender is locked to ${creatorTitleGender} based on selected title.`);
      return;
    }
    set('creatorGender', value);
  };

  const handleCandidateOtpSend = async () => {
    if (!isValidEmail(f.email)) return;
    try {
      await sendEmailOtp(f.email);
      setCandidateEmailOtpSent(true);
      setCandidateEmailVerified(false);
      setCandidateEmailOtp('');
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send OTP.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCandidateOtpVerify = async () => {
    if (candidateEmailOtp.length !== 6) return;
    try {
      await verifyEmailOtp(f.email, candidateEmailOtp);
      setCandidateEmailVerified(true);
    } catch (err) {
      const message = err?.response?.data?.message || 'OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorOtpSend = async () => {
    if (!isValidEmail(f.creatorEmail)) return;
    try {
      await sendEmailOtp(f.creatorEmail);
      setCreatorEmailOtpSent(true);
      setCreatorEmailVerified(false);
      setCreatorEmailOtp('');
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send OTP.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorOtpVerify = async () => {
    if (creatorEmailOtp.length !== 6) return;
    try {
      await verifyEmailOtp(f.creatorEmail, creatorEmailOtp);
      setCreatorEmailVerified(true);
    } catch (err) {
      const message = err?.response?.data?.message || 'OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorPhoneOtpSend = async () => {
    if (!isValidNationalPhone(f.creatorPhone, f.creatorPhoneCountryCode)) return;
    try {
      const res = await sendPhoneOtp(f.creatorPhone, f.creatorPhoneCountryCode);
      setCreatorPhoneOtpSent(true);
      setCreatorPhoneVerified(false);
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
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send WhatsApp OTP.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCreatorPhoneOtpVerify = async () => {
    if (creatorPhoneOtp.length !== 6) return;
    try {
      await verifyPhoneOtp(f.creatorPhone, f.creatorPhoneCountryCode, creatorPhoneOtp);
      setCreatorPhoneVerified(true);
      toast.success('WhatsApp number verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'WhatsApp OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCandidatePhoneOtpSend = async () => {
    if (!isValidNationalPhone(f.phone, f.phoneCountryCode)) return;
    try {
      const res = await sendPhoneOtp(f.phone, f.phoneCountryCode);
      setCandidatePhoneOtpSent(true);
      setCandidatePhoneVerified(false);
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
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send WhatsApp OTP.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const handleCandidatePhoneOtpVerify = async () => {
    if (candidatePhoneOtp.length !== 6) return;
    try {
      await verifyPhoneOtp(f.phone, f.phoneCountryCode, candidatePhoneOtp);
      setCandidatePhoneVerified(true);
      toast.success('WhatsApp number verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'WhatsApp OTP verification failed.';
      setSubmitError(message);
      showValidationError(message);
    }
  };

  const resetCreatorPhoneVerification = () => {
    setCreatorPhoneVerified(false);
    setCreatorPhoneOtp('');
    setCreatorPhoneOtpSent(false);
  };

  const resetCandidatePhoneVerification = () => {
    setCandidatePhoneVerified(false);
    setCandidatePhoneOtp('');
    setCandidatePhoneOtpSent(false);
  };

  const showValidationError = (message) => {
    toast.error(message, { position: 'top-center' });
  };

  const getEffectiveCreatorRelation = (data) => {
    if (data.creatorRelation) return data.creatorRelation;
    if (data.profileFor === 'Son' || data.profileFor === 'Daughter') {
      if (data.creatorGender === 'Male') return 'Father';
      if (data.creatorGender === 'Female') return 'Mother';
      return 'Guardian';
    }
    if (data.profileFor === 'Brother' || data.profileFor === 'Sister') return 'Guardian';
    return '';
  };

  const validateCreatorFields = () => {
    const data = formData;

    if (!data.profileFor) return 'Please select who this profile is for.';
    if (data.profileFor === 'Other' && !String(data.profileForOther || '').trim()) return 'Please specify profile relation.';
    if (!data.creatorTitle) return 'Please select creator title.';
    if (data.creatorTitle === 'Other' && !String(data.creatorTitleOther || '').trim()) return 'Please specify creator title.';
    if (!String(data.creatorName || '').trim()) return 'Please enter creator full name.';
    if (data.profileFor === 'Other' && !getEffectiveCreatorRelation(data)) {
      return 'Please select creator relation to candidate.';
    }
    if (!data.creatorGender) return 'Please select creator gender.';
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

    if (!data.nameTitle) return 'Please select candidate title.';
    if (data.nameTitle === 'Other' && !String(data.nameTitleOther || '').trim()) return 'Please specify candidate title.';
    if (!String(data.name || '').trim()) return 'Please enter candidate full name.';
    if (!String(data.email || '').trim()) return 'Please enter candidate email address.';
    if (!isValidEmail(data.email)) return 'Please enter a valid candidate email address.';
    if (!String(data.phone || '').trim()) return 'Please enter candidate phone number.';
    if (!isValidNationalPhone(data.phone, data.phoneCountryCode)) return 'Please enter a valid candidate phone number.';
    if (!data.gender) return 'Please select candidate gender.';
    if (!data.dob) return 'Please select candidate date of birth.';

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

  const validateStepTwoMandatory = () => {
    const data = formData;
    if (!data.community) return 'Please select community.';
    if (!data.motherTongue) return 'Please select mother tongue.';
    if (!data.currentCountry) return 'Please select current country.';
    if (!data.currentCity && !String(data.currentCityOther || '').trim()) {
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

  const handlePrimaryAction = () => {
    if (step < STEPS.length) {
      if (step === 1) {
        if (isMobile && f.profileFor !== 'Self' && mobileAccountPhase === 'creator') {
          const validationError = validateCreatorFields();
          if (validationError) {
            showValidationError(validationError);
            return;
          }
          const effectiveRelation = getEffectiveCreatorRelation(f);
          if (effectiveRelation && !f.creatorRelation) {
            set('creatorRelation', effectiveRelation);
          }
          setMobileAccountPhase('candidate');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        const validationError = validateStepOneMandatory();
        if (validationError) {
          showValidationError(validationError);
          return;
        }
      }
      if (step === 2) {
        const validationError = validateStepTwoMandatory();
        if (validationError) {
          showValidationError(validationError);
          return;
        }
      }
      setStep((prev) => prev + 1);
      return;
    }

    const validationError = validateStepOneMandatory();
    if (validationError) {
      showValidationError(validationError);
      return;
    }

    handleSignup();
  };

  const handleSignup = async () => {
    const validationError = validateStepOneMandatory();
    if (validationError) {
      showValidationError(validationError);
      return;
    }

    setSubmitError('');
    setLoading(true);
    try {
      // ── Step 1: Create the account ──────────────────────────────────────────
      let result;
      if (f.profileFor === 'Self') {
        result = await signupSelf({
          nameTitle: f.nameTitle,
          nameTitleOther: f.nameTitleOther,
          name: f.name,
          email: f.email,
          phone: f.phone,
          phoneCountryCode: f.phoneCountryCode,
          gender: f.gender,
          dob: f.dob,
          password: f.password,
        });
      } else {
        result = await signupCreator({
          creatorTitle: f.creatorTitle,
          creatorTitleOther: f.creatorTitleOther,
          creatorName: f.creatorName,
          creatorPhone: f.creatorPhone,
          creatorPhoneCountryCode: f.creatorPhoneCountryCode,
          creatorEmail: f.creatorEmail,
          creatorGender: f.creatorGender,
          creatorRelation: getEffectiveCreatorRelation(f),
          password: f.password,
          profileFor: f.profileFor,
          profileForOther: f.profileForOther,
          nameTitle: f.nameTitle,
          nameTitleOther: f.nameTitleOther,
          name: f.name,
          phone: f.phone,
          phoneCountryCode: f.phoneCountryCode,
          email: f.email,
          gender: f.gender,
          dob: f.dob,
        });
      }

      // Store credentials early so the subsequent PATCH calls include the Bearer token
      authLogin(result.accessToken, result.user, result.profileId);

      // ── Step 2: Save "About Yourself" data ──────────────────────────────────
      const step2Payload = {};
      if (f.community)          step2Payload.community          = f.community;
      if (f.maritalStatus)      step2Payload.maritalStatus      = f.maritalStatus;
      if (f.gotra)              step2Payload.gotra              = f.gotra;
      if (f.gotraOther)         step2Payload.gotraOther         = f.gotraOther;
      if (f.kuldevi)            step2Payload.kuldevi            = f.kuldevi;
      if (f.motherTongue)       step2Payload.motherTongue       = f.motherTongue;
      if (f.motherTongueOther)  step2Payload.motherTongueOther  = f.motherTongueOther;
      if (f.religiousPractice)  step2Payload.religiousPractice  = f.religiousPractice;
      assignLocationPayload(step2Payload, 'current', f);
      if (f.about)              step2Payload.about              = f.about;
      if (f.expectations?.length > 0) step2Payload.expectations = f.expectations;
      if (f.expectationsOther)  step2Payload.expectationsOther  = f.expectationsOther;
      // Kundali fields
      if (f.birthName)          step2Payload.birthName          = f.birthName;
      if (f.birthPlace)         step2Payload.birthPlace         = f.birthPlace;
      if (Number.isFinite(f.birthLatitude)) step2Payload.birthLatitude = f.birthLatitude;
      if (Number.isFinite(f.birthLongitude)) step2Payload.birthLongitude = f.birthLongitude;
      if (f.birthTime)          step2Payload.birthTime          = f.birthTime;

      if (Object.keys(step2Payload).length > 0) {
        await updateStep2(result.profileId, step2Payload);
      }

      // ── Step 3: Save "Personal Details" ────────────────────────────────────────
      const step3Payload = {};
      if (f.complexion)             step3Payload.complexion            = f.complexion;
      if (f.height)                 step3Payload.height                = f.height;
      if (f.bloodGroup)             step3Payload.bloodGroup            = f.bloodGroup;
      if (f.disability)             step3Payload.disability            = f.disability;
      if (f.disabilityOther)        step3Payload.disabilityOther       = f.disabilityOther;
      if (f.diet)                   step3Payload.diet                  = f.diet;
      if (f.exercise)               step3Payload.exercise              = f.exercise;
      if (f.smoking)                step3Payload.smoking               = f.smoking;
      if (f.drinking)               step3Payload.drinking              = f.drinking;
      if (hobbies.length > 0)       step3Payload.hobbies               = hobbies;
      if (f.favCuisine?.length > 0) step3Payload.favCuisine            = f.favCuisine;
      if (f.favCuisineOther)        step3Payload.favCuisineOther       = f.favCuisineOther;
      if (f.favMusic?.length > 0)   step3Payload.favMusic              = f.favMusic;
      if (f.favMusicOther)          step3Payload.favMusicOther         = f.favMusicOther;
      if (f.favSports?.length > 0)  step3Payload.favSports             = f.favSports;
      if (f.favSportsOther)         step3Payload.favSportsOther        = f.favSportsOther;
      if (f.languagesKnown?.length > 0) step3Payload.languagesKnown    = f.languagesKnown;
      if (f.languagesKnownOther)    step3Payload.languagesKnownOther   = f.languagesKnownOther;
      if (f.favMovies?.length > 0)  step3Payload.favMovies             = f.favMovies;
      if (f.favMoviesOther)         step3Payload.favMoviesOther        = f.favMoviesOther;
      if (f.favTravel?.length > 0)  step3Payload.favTravel             = f.favTravel;
      if (f.favTravelOther)         step3Payload.favTravelOther        = f.favTravelOther;

      // ── Upload photos to S3 and include in step3 payload ─────────────────────
      if (photos.length > 0) {
        const uploadedPhotos = [];
        for (const photo of photos) {
          const { uploadUrl, storageKey, publicUrl } = await presignProfilePhoto(
            photo.file.type,
            photo.file.size,
          );
          const uploadResponse = await fetch(uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': photo.file.type },
            body: photo.file,
          });
          if (!uploadResponse.ok) {
            throw new Error(`Photo upload failed with status ${uploadResponse.status}.`);
          }
          uploadedPhotos.push({ url: publicUrl, storageKey, caption: photo.name });
        }
        step3Payload.photos = uploadedPhotos.map((p, i) => ({
          ...p, sortOrder: i, isPrimary: i === 0,
        }));
      }

      if (Object.keys(step3Payload).length > 0) {
        await updateStep3(result.profileId, step3Payload);
      }

      // ── Step 4: Save "Career & Education" ──────────────────────────────────────
      const step4Payload = {};

      // Scalar employment meta
      if (f.employmentStatus)             step4Payload.employmentStatus   = f.employmentStatus;
      if (f.workType)                     step4Payload.workType           = f.workType;
      if (f.leaveDays)                    step4Payload.leaveDays          = f.leaveDays;
      if (f.leaveDaysCustom?.length > 0)  step4Payload.leaveDaysCustom   = f.leaveDaysCustom;
      if (f.occupation)                   step4Payload.occupation         = f.occupation;
      if (f.annualIncome)                 step4Payload.annualIncome       = f.annualIncome;
      if (f.annualIncomeCurrency)         step4Payload.annualIncomeCurrency = f.annualIncomeCurrency;
      assignLocationPayload(step4Payload, 'work', f);
      if (f.studentCourse)                step4Payload.studentCourse      = f.studentCourse;
      if (f.expectedYear)                 step4Payload.expectedYear       = f.expectedYear;
      if (f.notWorkingReason)             step4Payload.notWorkingReason   = f.notWorkingReason;

      // Educations — filter out blank skeleton rows (no level selected)
      const filledEducations = educations.filter((e) => e.level);
      if (filledEducations.length > 0) {
        step4Payload.educations = filledEducations.map((e, i) => ({ ...e, sortOrder: i }));
      }

      // Employments — only relevant when status is Employed
      if (f.employmentStatus === 'Employed') {
        const filledEmployments = employments.filter((e) => e.designation || e.companyName);
        if (filledEmployments.length > 0) {
          step4Payload.employments = filledEmployments.map((e, i) => ({ ...e, sortOrder: i }));
        }
      }

      // Businesses — only relevant when status is Business Owner
      if (f.employmentStatus === 'Business Owner') {
        const filledBusinesses = businesses.filter((b) => b.businessName);
        if (filledBusinesses.length > 0) {
          step4Payload.businesses = filledBusinesses.map((b, i) => ({ ...b, sortOrder: i }));
        }
      }

      // Income sources — include all that have a source type selected
      const filledIncomeSources = incomeSources.filter((s) => s.source);
      if (filledIncomeSources.length > 0) {
        step4Payload.incomeSources = filledIncomeSources.map((s, i) => ({ ...s, sortOrder: i }));
      }

      if (Object.keys(step4Payload).length > 0) {
        await updateStep4(result.profileId, step4Payload);
      }

      // ── Step 5: Save "Family Background" ────────────────────────────────────────
      const step5Payload = {};

      // Family scalars
      if (f.familyType)                   step5Payload.familyType               = f.familyType;
      if (f.fatherTitle)                  step5Payload.fatherTitle              = f.fatherTitle;
      if (f.fatherName)                   step5Payload.fatherName               = f.fatherName;
      if (f.fatherOccupation)             step5Payload.fatherOccupation         = f.fatherOccupation;
      if (f.fatherMobile)                 step5Payload.fatherMobile             = f.fatherMobile;
      if (f.fatherCity)                   step5Payload.fatherCity               = f.fatherCity;
      if (f.motherTitle)                  step5Payload.motherTitle              = f.motherTitle;
      if (f.motherName)                   step5Payload.motherName               = f.motherName;
      if (f.motherOccupation)             step5Payload.motherOccupation         = f.motherOccupation;
      if (f.motherMobile)                 step5Payload.motherMobile             = f.motherMobile;
      if (f.motherCity)                   step5Payload.motherCity               = f.motherCity;
      if (f.paternalGrandTitle)           step5Payload.paternalGrandTitle       = f.paternalGrandTitle;
      if (f.paternalGrandName)            step5Payload.paternalGrandName        = f.paternalGrandName;
      if (f.paternalGrandOccupation)      step5Payload.paternalGrandOccupation  = f.paternalGrandOccupation;
      if (f.paternalGrandMobile)          step5Payload.paternalGrandMobile      = f.paternalGrandMobile;
      if (f.paternalGrandCity)            step5Payload.paternalGrandCity        = f.paternalGrandCity;
      if (f.paternalGrandIsDeceased)      step5Payload.paternalGrandIsDeceased  = f.paternalGrandIsDeceased;
      if (f.paternalGrandmotherTitle)           step5Payload.paternalGrandmotherTitle       = f.paternalGrandmotherTitle;
      if (f.paternalGrandmotherName)            step5Payload.paternalGrandmotherName        = f.paternalGrandmotherName;
      if (f.paternalGrandmotherOccupation)      step5Payload.paternalGrandmotherOccupation  = f.paternalGrandmotherOccupation;
      if (f.paternalGrandmotherMobile)          step5Payload.paternalGrandmotherMobile      = f.paternalGrandmotherMobile;
      if (f.paternalGrandmotherCity)            step5Payload.paternalGrandmotherCity        = f.paternalGrandmotherCity;
      if (f.paternalGrandmotherIsDeceased)      step5Payload.paternalGrandmotherIsDeceased  = f.paternalGrandmotherIsDeceased;
      if (f.maternalGrandTitle)           step5Payload.maternalGrandTitle       = f.maternalGrandTitle;
      if (f.maternalGrandName)            step5Payload.maternalGrandName        = f.maternalGrandName;
      if (f.maternalGrandOccupation)      step5Payload.maternalGrandOccupation  = f.maternalGrandOccupation;
      if (f.maternalGrandMobile)          step5Payload.maternalGrandMobile      = f.maternalGrandMobile;
      if (f.maternalGrandCity)            step5Payload.maternalGrandCity        = f.maternalGrandCity;
      if (f.maternalGrandIsDeceased)      step5Payload.maternalGrandIsDeceased  = f.maternalGrandIsDeceased;
      if (f.maternalGrandmotherTitle)           step5Payload.maternalGrandmotherTitle       = f.maternalGrandmotherTitle;
      if (f.maternalGrandmotherName)            step5Payload.maternalGrandmotherName        = f.maternalGrandmotherName;
      if (f.maternalGrandmotherOccupation)      step5Payload.maternalGrandmotherOccupation  = f.maternalGrandmotherOccupation;
      if (f.maternalGrandmotherMobile)          step5Payload.maternalGrandmotherMobile      = f.maternalGrandmotherMobile;
      if (f.maternalGrandmotherCity)            step5Payload.maternalGrandmotherCity        = f.maternalGrandmotherCity;
      if (f.maternalGrandmotherIsDeceased)      step5Payload.maternalGrandmotherIsDeceased  = f.maternalGrandmotherIsDeceased;

      // Siblings — filter blanks, convert type to SCREAMING_SNAKE as the DTO expects
      const filledSiblings = siblings
        .filter((s) => s.name)
        .map((s, i) => ({
          ...s,
          type: s.type === 'Brother' ? 'BROTHER' : 'SISTER',
          sortOrder: i,
        }));
      if (filledSiblings.length > 0) step5Payload.siblings = filledSiblings;

      // Relatives — merge the 5 separate UI arrays into one with category tags
      const allRelatives = [
        ...kakas.filter((k) => k.name).map((k, i) => ({ category: 'KAKA', ...k, sortOrder: i })),
        ...mamas.filter((m) => m.name).map((m, i) => ({ category: 'MAMA', ...m, sortOrder: i })),
        ...fuvas.filter((fv) => fv.name).map((fv, i) => ({ category: 'FUVA', ...fv, sortOrder: i })),
        ...mavsas.filter((mv) => mv.name).map((mv, i) => ({ category: 'MAVSA', ...mv, sortOrder: i })),
        ...customRelatives.filter((r) => r.name).map((r, i) => ({
          category: 'CUSTOM',
          customRelation: r.relation,
          title: r.title,
          name: r.name,
          occupation: r.occupation,
          city: r.city,
          mobile: r.mobile,
          sortOrder: i,
        })),
      ];
      if (allRelatives.length > 0) step5Payload.relatives = allRelatives;

      // Addresses — filter out the blank skeleton row
      const filledAddresses = addresses
        .filter((a) => a.label || a.line1 || a.city)
        .map((a, i) => ({ ...a, sortOrder: i }));
      if (filledAddresses.length > 0) step5Payload.addresses = filledAddresses;

      if (Object.keys(step5Payload).length > 0) {
        await updateStep5(result.profileId, step5Payload);
      }

      navigate('/home');
    } catch (err) {
      const message = err?.response?.data?.message || 'Signup failed. Please try again.';
      setSubmitError(message);
      showValidationError(message);
    } finally {
      setLoading(false);
    }
  };
  const f = formData;

  const EDUCATION_LEVEL_ORDER = [
    '10th (SSC)', '12th (HSC)', 'Diploma',
    "Bachelor's (Pursuing)", "Bachelor's (Completed)",
    "Master's (Pursuing)", "Master's (Completed)",
    'PhD (Pursuing)', 'PhD (Completed)',
    'Professional (CA / CS / MBBS / LLB / B.Ed)', 'Other',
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
  const addEducation = () => setEducations((prev) => [...prev, { level: '', levelOther: '', degreeType: '', degreeTypeOther: '', fieldOfStudy: '', collegeName: '', universityName: '', collegeCity: '', collegeCountry: '', cgpa: '' }]);
  const removeEducation = (index) => setEducations((prev) => prev.filter((_, i) => i !== index));

  const setEmp = (index, field, value) => setEmployments((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addEmployment = () => setEmployments((prev) => [...prev, { designation: '', employerType: '', companyName: '', companyAddress: '', annualIncome: '', annualIncomeCurrency: 'INR', workCity: '', workCityOther: '', workState: '', workStateOther: '', workCountry: '', workCountryOther: '', isCurrent: false }]);
  const removeEmployment = (index) => setEmployments((prev) => prev.filter((_, i) => i !== index));

  const setBiz = (index, field, value) => setBusinesses((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addBusiness = () => setBusinesses((prev) => [...prev, { businessName: '', businessType: '', businessNature: '', annualTurnover: '', annualTurnoverCurrency: 'INR', employeeCount: '', businessAddress: '', isCurrent: false }]);
  const removeBusiness = (index) => setBusinesses((prev) => prev.filter((_, i) => i !== index));

  const setIncomeSrc = (index, field, value) => setIncomeSources((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addIncomeSource = () => setIncomeSources((prev) => [...prev, { source: '', amount: '', amountCurrency: 'INR' }]);
  const removeIncomeSource = (index) => setIncomeSources((prev) => prev.filter((_, i) => i !== index));

  const setSib = (index, field, value) => setSiblings((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addSibling = () => setSiblings((prev) => [...prev, { type: 'Brother', title: '', name: '', occupation: '', city: '', education: '', mobile: '', isMarried: false, spouseTitle: '', spouseName: '', spouseOccupation: '', spouseCity: '', spouseEducation: '', spouseMobile: '', filTitle: '', filName: '', filOccupation: '', filCity: '', filMobile: '' }]);
  const removeSibling = (index) => setSiblings((prev) => prev.filter((_, i) => i !== index));

  const setKaka = (index, field, value) => setKakas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addKaka = () => setKakas((prev) => [...prev, { title: '', name: '', occupation: '', city: '', mobile: '' }]);
  const removeKaka = (index) => setKakas((prev) => prev.filter((_, i) => i !== index));

  const setMama = (index, field, value) => setMamas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addMama = () => setMamas((prev) => [...prev, { title: '', name: '', occupation: '', city: '', mobile: '' }]);
  const removeMama = (index) => setMamas((prev) => prev.filter((_, i) => i !== index));

  const setFuva = (index, field, value) => setFuvas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addFuva = () => setFuvas((prev) => [...prev, { title: '', name: '', occupation: '', city: '', mobile: '' }]);
  const removeFuva = (index) => setFuvas((prev) => prev.filter((_, i) => i !== index));

  const setMavsa = (index, field, value) => setMavsas((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addMavsa = () => setMavsas((prev) => [...prev, { title: '', name: '', occupation: '', city: '', mobile: '' }]);
  const removeMavsa = (index) => setMavsas((prev) => prev.filter((_, i) => i !== index));

  const setCustomRel = (index, field, value) => setCustomRelatives((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addCustomRelative = () => setCustomRelatives((prev) => [...prev, { relation: '', title: '', name: '', occupation: '', city: '', mobile: '' }]);
  const removeCustomRelative = (index) => setCustomRelatives((prev) => prev.filter((_, i) => i !== index));

  const setAddr = (index, field, value) => setAddresses((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  const addAddress = () => setAddresses((prev) => [...prev, { label: '', line1: '', city: '', state: '', pincode: '' }]);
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
        setPhotos((prev) => [...prev, { file, url, name: file.name, size: file.size }]);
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
        URL.revokeObjectURL(prev[index].url);
      }
      return prev.filter((_, i) => i !== index);
    });
    setPhotoError('');
  };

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
    if (step !== 1) {
      setShowProfileForPrompt(false);
    }
  }, [step]);

  useEffect(() => {
    if (f.creatorRelation && !filteredCreatorRelationOptions.includes(f.creatorRelation)) {
      set('creatorRelation', '');
    }
  }, [f.creatorRelation, filteredCreatorRelationOptions]);

  const stepTitles = [
    'Set Up Your Account',
    'Tell Us About Yourself',
    'Personal Details',
    'Career & Education',
    'Family Background',
  ];

  const stepDescs = [
    'Create your account',
    'Help matches understand who you are',
    'Share your lifestyle and physical attributes',
    'Share your professional background',
    'Tell us about your family',
  ];

  const totalSteps = STEPS.length;
  const completedSteps = Math.min(Math.max(step, 1), totalSteps);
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

  const selectedCandidateTitleLabel = f.nameTitle === 'Other'
    ? (f.nameTitleOther || 'Other')
    : f.nameTitle;

  const selectedCreatorTitleLabel = f.creatorTitle === 'Other'
    ? (f.creatorTitleOther || 'Other')
    : f.creatorTitle;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = (value) => (value || '').replace(/\D/g, '');
  const isValidPhone = (value) => phoneDigits(value).length === 10;
  const isValidEmail = (value) => emailRegex.test((value || '').trim());
  const passwordRegex = /^(?=(?:.*[A-Za-z]){6,})(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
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
  const mobileStepCopy = getMobileStepCopy(step, f.profileFor, f.profileForOther, mobileAccountPhase);

  const handleMobileBack = () => {
    if (step === 1 && f.profileFor !== 'Self' && mobileAccountPhase === 'candidate') {
      setMobileAccountPhase('creator');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (step > 1) setStep((prev) => prev - 1);
  };

  const handleProfileForSelect = (value) => {
    setMobileAccountPhase('creator');
    set('profileFor', value);
    if (value !== 'Other') {
      set('profileForOther', '');
    }

    const genderByRelation = {
      Son: 'Male',
      Brother: 'Male',
      Daughter: 'Female',
      Sister: 'Female',
    };
    if (genderByRelation[value]) {
      set('gender', genderByRelation[value]);
    }
  };

  const confirmProfileForSelection = () => {
    if (!f.profileFor) return;
    if (f.profileFor === 'Other' && !f.profileForOther.trim()) return;
    setMobileAccountPhase('creator');
    setShowProfileForPrompt(false);
  };

  const renderProfileForPromptModal = () => {
    if (typeof document === 'undefined') return null;

    return createPortal(
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A2E]/45 backdrop-blur-sm px-4"
      >
        <div className="w-full max-w-2xl rounded-[32px] border border-[#DDD6FE] bg-[linear-gradient(145deg,#FFFFFF_0%,#F7F3FF_100%)] p-6 shadow-[0_30px_80px_rgba(45,27,105,0.24)]">
          <div className="flex items-start gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[#6C5CE7] text-white shadow-[0_8px_20px_rgba(108,92,231,0.25)]">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8B5CF6]">Start Here</p>
              <h3 className="text-xl font-bold text-[#1A1A1A] mt-1">Who is this profile being created for?</h3>
              <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                Choose this first so we can personalize the signup flow before showing any account details.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
            {PROFILE_FOR_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleProfileForSelect(opt)}
                className={`rounded-2xl border px-4 py-3 text-left transition-all ${
                  f.profileFor === opt
                    ? 'border-[#6C5CE7] bg-[#6C5CE7] text-white shadow-[0_10px_24px_rgba(108,92,231,0.22)]'
                    : 'border-[#E5E7EB] bg-white text-[#374151] hover:border-[#6C5CE7] hover:bg-[#FAF7FF]'
                }`}
              >
                <span className="block text-sm font-semibold">{opt}</span>
                <span className={`mt-1 block text-[11px] ${f.profileFor === opt ? 'text-white/80' : 'text-[#9CA3AF]'}`}>
                  {opt === 'Self' ? 'This account is for you' : `You are creating it for your ${opt.toLowerCase()}`}
                </span>
              </button>
            ))}
          </div>

          {f.profileFor === 'Other' && (
            <div className="mt-4 rounded-2xl border border-[#E9D5FF] bg-white/90 p-3.5">
              <Label>Please specify your relation to the candidate</Label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                <input
                  type="text"
                  value={f.profileForOther}
                  onChange={(e) => set('profileForOther', e.target.value)}
                  placeholder="e.g. Cousin, Neighbour, Well-wisher"
                  className={`${inputCls} pl-10`}
                />
              </div>
            </div>
          )}

          {f.profileFor && (
            <div className="mt-4 rounded-2xl border border-[#DDD6FE] bg-white/90 px-4 py-3">
              <p className="text-xs font-semibold text-[#5B21B6]">
                Selected flow: <span className="font-bold">{selectedProfileForLabel}</span>
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#6B7280]">
                {f.profileFor === 'Self'
                  ? 'We will show your personal account details next.'
                  : 'We will first collect your creator details, then candidate details separately.'}
              </p>
            </div>
          )}

          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={confirmProfileForSelection}
              disabled={!f.profileFor || (f.profileFor === 'Other' && !f.profileForOther.trim())}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6C5CE7] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(108,92,231,0.24)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>,
      document.body,
    );
  };

  const renderStep = () => {
    if (step === 1) return (
      <>
        {isMobile && !showProfileForPrompt && (
          <MobileAccountStep
            phase={mobileAccountPhase}
            f={f}
            set={set}
            profileForLabel={selectedProfileForLabel}
            filteredCreatorRelationOptions={filteredCreatorRelationOptions}
            handleCreatorTitleChange={handleCreatorTitleChange}
            handleCreatorGenderChange={handleCreatorGenderChange}
            handleCandidateTitleChange={handleCandidateTitleChange}
            handleCandidateGenderChange={handleCandidateGenderChange}
            isValidEmail={isValidEmail}
            isValidNationalPhone={isValidNationalPhone}
            passwordRegex={passwordRegex}
            candidateDobMax={candidateDobMax}
            showPwd={showPwd}
            showCPwd={showCPwd}
            setShowPwd={setShowPwd}
            setShowCPwd={setShowCPwd}
            creatorEmailOtpSent={creatorEmailOtpSent}
            creatorEmailOtp={creatorEmailOtp}
            creatorEmailVerified={creatorEmailVerified}
            handleCreatorOtpSend={handleCreatorOtpSend}
            handleCreatorOtpVerify={handleCreatorOtpVerify}
            setCreatorEmailOtp={setCreatorEmailOtp}
            setCreatorEmailVerified={setCreatorEmailVerified}
            setCreatorEmailOtpSent={setCreatorEmailOtpSent}
            candidateEmailOtpSent={candidateEmailOtpSent}
            candidateEmailOtp={candidateEmailOtp}
            candidateEmailVerified={candidateEmailVerified}
            handleCandidateOtpSend={handleCandidateOtpSend}
            handleCandidateOtpVerify={handleCandidateOtpVerify}
            setCandidateEmailOtp={setCandidateEmailOtp}
            setCandidateEmailVerified={setCandidateEmailVerified}
            setCandidateEmailOtpSent={setCandidateEmailOtpSent}
            candidatePhoneOtpSent={candidatePhoneOtpSent}
            candidatePhoneOtp={candidatePhoneOtp}
            candidatePhoneVerified={candidatePhoneVerified}
            handleCandidatePhoneOtpSend={handleCandidatePhoneOtpSend}
            handleCandidatePhoneOtpVerify={handleCandidatePhoneOtpVerify}
            setCandidatePhoneOtp={setCandidatePhoneOtp}
            setCandidatePhoneVerified={setCandidatePhoneVerified}
            setCandidatePhoneOtpSent={setCandidatePhoneOtpSent}
            creatorPhoneOtpSent={creatorPhoneOtpSent}
            creatorPhoneOtp={creatorPhoneOtp}
            creatorPhoneVerified={creatorPhoneVerified}
            handleCreatorPhoneOtpSend={handleCreatorPhoneOtpSend}
            handleCreatorPhoneOtpVerify={handleCreatorPhoneOtpVerify}
            setCreatorPhoneOtp={setCreatorPhoneOtp}
            setCreatorPhoneVerified={setCreatorPhoneVerified}
            setCreatorPhoneOtpSent={setCreatorPhoneOtpSent}
            onChangeProfileFor={() => {
              setMobileAccountPhase('creator');
              setShowProfileForPrompt(true);
            }}
          />
        )}

        <div className={isMobile ? 'hidden' : 'space-y-4'}>
        {!showProfileForPrompt && (
          <>
            <div className="rounded-[28px] border border-[#DDD6FE] bg-[linear-gradient(135deg,#FCFBFF_0%,#F5F3FF_100%)] p-5 shadow-[0_10px_30px_rgba(108,92,231,0.08)] space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex size-10 items-center justify-center rounded-2xl bg-[#6C5CE7] text-white shadow-[0_8px_20px_rgba(108,92,231,0.25)]">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8B5CF6]">Signup Flow</p>
                  <h3 className="text-lg font-bold text-[#1A1A1A] mt-1">Profile is being created for {selectedProfileForLabel}</h3>
                  <p className="text-sm text-[#6B7280] mt-1 leading-relaxed">
                    This selection shapes the signup path and what details we ask first.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowProfileForPrompt(true)}
                  className="rounded-xl border border-[#D8CCFF] bg-white px-3 py-2 text-xs font-semibold text-[#6C5CE7] transition-colors hover:bg-[#F5F3FF]"
                >
                  Change
                </button>
              </div>

              {f.profileFor === 'Self' ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-3">
                  <span className="text-[#16A34A] text-sm mt-0.5">✓</span>
                  <p className="text-xs text-[#15803D] leading-relaxed">
                    This will continue as a self-signup. Your personal details below will also become your login credentials.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#DDD6FE] bg-white/85 px-4 py-3">
                  <p className="text-xs font-semibold text-[#5B21B6]">
                    Profile selected: <span className="font-bold">{selectedProfileForLabel}</span>
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#6B7280]">
                    We will collect your creator details first, then the candidate details for profile and invite setup.
                  </p>
                </div>
              )}
            </div>

            {f.profileFor !== 'Self' && (
              <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-px bg-[#E5E7EB]" />
                  <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#5B21B6] whitespace-nowrap">Profile Creator's Details</span>
                  <div className="flex-1 h-px bg-[#E5E7EB]" />
                </div>
                <p className="text-[11px] text-[#6B7280]">
                  Since you are creating this profile for your <span className="font-semibold text-[#6C5CE7]">{selectedProfileForLabel}</span>, please provide your own details below.
                </p>
                <p className="text-[11px] font-semibold text-[#7C2D12] bg-[#FFF7ED] border border-[#FED7AA] rounded-lg px-3 py-2">
                  Enter only your own (creator) information in this section. {selectedProfileForLabel ? `${selectedProfileForLabel}'s` : 'The candidate\'s'} details should be filled in the Candidate Details section below.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <Label>Your Full Name</Label>
                    <div className="flex gap-2">
                      <TitleSelect value={f.creatorTitle} onChange={handleCreatorTitleChange} />
                      <div className="relative flex-1">
                        <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                        <input type="text" value={f.creatorName} onChange={(e) => set('creatorName', e.target.value)} placeholder="Enter creator's first name and last name" className={`${inputCls} pl-10`} />
                      </div>
                    </div>
                    {f.creatorTitle === 'Other' && (
                      <div className="mt-2">
                        <input
                          type="text"
                          value={f.creatorTitleOther}
                          onChange={(e) => set('creatorTitleOther', e.target.value)}
                          placeholder="Please specify title"
                          className={inputCls}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <Label>Your Relation to Candidate</Label>
                    <Select value={f.creatorRelation} onValueChange={(v) => set('creatorRelation', v)}>
                      <SelectTrigger><SelectValue placeholder="Select relation of creator with candidate" /></SelectTrigger>
                      <SelectContent>
                        {filteredCreatorRelationOptions.map((o) => (
                          <SelectItem key={o} value={o}>{o}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Gender</Label>
                    <ButtonGroup options={GENDER_OPTIONS} value={f.creatorGender} onChange={handleCreatorGenderChange} />
                  </div>
                  <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <PhoneOtpVerifyField
                      label="Your Phone Number"
                      countryCode={f.creatorPhoneCountryCode}
                      nationalNumber={f.creatorPhone}
                      onCountryCodeChange={(v) => {
                        set('creatorPhoneCountryCode', v);
                        resetCreatorPhoneVerification();
                      }}
                      onNationalNumberChange={(v) => {
                        set('creatorPhone', v);
                        resetCreatorPhoneVerification();
                      }}
                      isValidNationalPhone={isValidNationalPhone}
                      otpSent={creatorPhoneOtpSent}
                      otp={creatorPhoneOtp}
                      onOtpChange={(e) => setCreatorPhoneOtp(e.target.value.replace(/\D/g, ''))}
                      verified={creatorPhoneVerified}
                      onSend={handleCreatorPhoneOtpSend}
                      onVerify={handleCreatorPhoneOtpVerify}
                      inputCls={inputCls}
                    />
                    <EmailOtpVerifyField
                      label="Your Email ID"
                      email={f.creatorEmail}
                      onEmailChange={(e) => {
                        set('creatorEmail', e.target.value);
                        if (creatorEmailVerified) {
                          setCreatorEmailVerified(false);
                          setCreatorEmailOtp('');
                          setCreatorEmailOtpSent(false);
                        }
                      }}
                      isValidEmail={isValidEmail}
                      otpSent={creatorEmailOtpSent}
                      otp={creatorEmailOtp}
                      onOtpChange={(e) => setCreatorEmailOtp(e.target.value.replace(/\D/g, ''))}
                      verified={creatorEmailVerified}
                      onSend={handleCreatorOtpSend}
                      onVerify={handleCreatorOtpVerify}
                      inputCls={inputCls}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Your Login Password <span className="text-[#9CA3AF] font-normal">- your account only</span></Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                      <input
                        type={showPwd ? 'text' : 'password'}
                        value={f.password}
                        onChange={(e) => set('password', e.target.value)}
                        placeholder="Create a strong password"
                        className={`${inputCls} pl-10 pr-10`}
                      />
                      <button type="button" onClick={() => setShowPwd((prev) => !prev)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="mt-1 text-[11px] text-[#6B7280]">Use at least 6 letters, 1 number, and 1 special character.</p>
                    {f.password && !passwordRegex.test(f.password) && (
                      <p className="mt-1 text-xs text-[#EF4444]">Password must include at least 6 letters, 1 number, and 1 special character.</p>
                    )}
                  </div>
                  <div>
                    <Label>Confirm Your Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                      <input
                        type={showCPwd ? 'text' : 'password'}
                        value={f.confirmPassword}
                        onChange={(e) => set('confirmPassword', e.target.value)}
                        placeholder="Re-enter your password"
                        className={`${inputCls} pl-10 pr-10`}
                      />
                      <button type="button" onClick={() => setShowCPwd((prev) => !prev)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                        {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {f.confirmPassword && f.password !== f.confirmPassword && (
                      <p className="mt-1 text-xs text-[#EF4444]">Passwords do not match.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAccessInfo((prev) => !prev)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 text-left"
                  >
                    <p className="text-xs font-bold text-[#1D4ED8]">How access works — two independent identities</p>
                    <span className={`text-[#1D4ED8] text-xs font-semibold transition-transform duration-200 ${showAccessInfo ? 'rotate-180' : ''}`}>▾</span>
                  </button>
                  {showAccessInfo && (
                    <div className="px-3.5 pb-3 space-y-1.5 border-t border-[#BFDBFE]">
                      <p className="text-[11px] text-[#1E40AF] leading-relaxed pt-2.5">
                        You and the candidate are <span className="font-semibold">separate users</span> with completely <span className="font-semibold">independent logins</span>. No credentials are ever shared.
                      </p>
                      <div className="space-y-1.5">
                        <div className="flex items-start gap-2">
                          <span className="text-[#1D4ED8] font-bold text-xs flex-shrink-0 mt-0.5">①</span>
                          <p className="text-[11px] text-[#1E40AF]"><span className="font-semibold">You (creator)</span> register now using your own credentials. The password above is yours alone.</p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-[#1D4ED8] font-bold text-xs flex-shrink-0 mt-0.5">②</span>
                          <p className="text-[11px] text-[#1E40AF]"><span className="font-semibold">The candidate</span> receives an invite on email after you submit. They verify via email OTP and set up their own login independently.</p>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="text-[#1D4ED8] font-bold text-xs flex-shrink-0 mt-0.5">③</span>
                          <p className="text-[11px] text-[#1E40AF]">Chats and private communications belong <span className="font-semibold">only to the candidate</span>. You will not have access to their conversations.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAccessSummary((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-md bg-[#6C5CE7] flex items-center justify-center flex-shrink-0">
                        <Lock className="w-3 h-3 text-white" />
                      </div>
                      <p className="text-xs font-bold text-[#4C1D95]">Security &amp; access summary</p>
                    </div>
                    <span className={`text-[#6C5CE7] text-xs font-semibold transition-transform duration-200 ${showAccessSummary ? 'rotate-180' : ''}`}>▾</span>
                  </button>
                  {showAccessSummary && (
                    <div className="px-4 pb-3.5 space-y-2.5 border-t border-[#DDD6FE]">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3">
                        <div className="bg-white border border-[#DDD6FE] rounded-lg px-3 py-2.5 space-y-1.5">
                          <p className="text-[10px] font-bold text-[#6C5CE7] uppercase tracking-wide mb-0.5">You — Creator (registers now)</p>
                          <p className="text-[11px] text-[#374151]">• Own independent login</p>
                          <p className="text-[11px] text-[#374151]">• Full profile management access</p>
                          <p className="text-[11px] font-medium text-[#DC2626]">✗ No access to candidate's chats</p>
                        </div>
                        <div className="bg-white border border-[#DDD6FE] rounded-lg px-3 py-2.5 space-y-1.5">
                          <p className="text-[10px] font-bold text-[#6C5CE7] uppercase tracking-wide mb-0.5">Candidate — {f.profileFor} (invited after)</p>
                          <p className="text-[11px] text-[#374151]">• Receives invite via email</p>
                          <p className="text-[11px] text-[#374151]">• Sets own login via email OTP verification</p>
                          <p className="text-[11px] text-[#374151]">• Full profile management access</p>
                          <p className="text-[11px] font-medium text-[#16A34A]">✓ Exclusive access to their chats</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-[#7C3AED] font-medium">✓ No shared credentials. Each person authenticates independently. Chats are user-level, not profile-level.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 space-y-4">
              <div>
                <p className="inline-flex rounded-full bg-[#DBEAFE] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#1D4ED8]">{f.profileFor === 'Self' ? 'Your Details' : 'Candidate Details'}</p>
                <p className="text-sm font-semibold text-[#1A1A1A] mt-1">
                  {f.profileFor === 'Self' ? 'Set up your primary account information' : `Enter ${f.profileFor === 'Other' ? 'the candidate' : `your ${f.profileFor.toLowerCase()}`}'s details for profile creation and invite.`}
                </p>
                {f.profileFor !== 'Self' && (
                  <>
                    <p className="mt-1 text-[11px] text-[#6B7280]">Candidate email below is used for invite delivery and OTP verification. Phone is captured for profile/contact details only.</p>
                    <p className="mt-1 text-[11px] font-semibold text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg px-3 py-2">
                      (This is candidate details section. Do not enter profile creator details here.)
                    </p>
                  </>
                )}
              </div>

              <div>
                <Label>Full Name</Label>
                <div className="flex gap-2">
                  <TitleSelect value={f.nameTitle} onChange={handleCandidateTitleChange} />
                  <div className="relative flex-1">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                    <input type="text" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Enter candidate's first name and last name" className={`${inputCls} pl-10`} />
                  </div>
                </div>
                {f.nameTitle === 'Other' && (
                  <div className="mt-2">
                    <input
                      type="text"
                      value={f.nameTitleOther}
                      onChange={(e) => set('nameTitleOther', e.target.value)}
                      placeholder="Please specify title"
                      className={inputCls}
                    />
                  </div>
                )}
              </div>

              {f.profileFor === 'Self' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <EmailOtpVerifyField
                    email={f.email}
                    onEmailChange={(e) => {
                      set('email', e.target.value);
                      if (candidateEmailVerified) {
                        setCandidateEmailVerified(false);
                        setCandidateEmailOtp('');
                        setCandidateEmailOtpSent(false);
                      }
                    }}
                    isValidEmail={isValidEmail}
                    otpSent={candidateEmailOtpSent}
                    otp={candidateEmailOtp}
                    onOtpChange={(e) => setCandidateEmailOtp(e.target.value.replace(/\D/g, ''))}
                    verified={candidateEmailVerified}
                    onSend={handleCandidateOtpSend}
                    onVerify={handleCandidateOtpVerify}
                    inputCls={inputCls}
                  />
                  <PhoneOtpVerifyField
                    countryCode={f.phoneCountryCode}
                    nationalNumber={f.phone}
                    onCountryCodeChange={(v) => {
                      set('phoneCountryCode', v);
                      resetCandidatePhoneVerification();
                    }}
                    onNationalNumberChange={(v) => {
                      set('phone', v);
                      resetCandidatePhoneVerification();
                    }}
                    isValidNationalPhone={isValidNationalPhone}
                    otpSent={candidatePhoneOtpSent}
                    otp={candidatePhoneOtp}
                    onOtpChange={(e) => setCandidatePhoneOtp(e.target.value.replace(/\D/g, ''))}
                    verified={candidatePhoneVerified}
                    onSend={handleCandidatePhoneOtpSend}
                    onVerify={handleCandidatePhoneOtpVerify}
                    inputCls={inputCls}
                  />
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                    <input
                      type="email"
                      value={f.email}
                      onChange={(e) => set('email', e.target.value)}
                      placeholder="you@example.com"
                      className={`${inputCls} pl-10`}
                    />
                  </div>
                  {f.email && !isValidEmail(f.email) && (
                    <p className="mt-1 text-xs text-[#EF4444]">Please enter a valid email address.</p>
                  )}
                  <p className="mt-2 text-[11px] text-[#6B7280]">Invite and OTP verification will be sent here.</p>
                </div>
                <div>
                <PhoneInput
                  label="Phone Number"
                  countryCode={f.phoneCountryCode}
                  nationalNumber={f.phone}
                  onCountryCodeChange={(v) => set('phoneCountryCode', v)}
                  onNationalNumberChange={(v) => set('phone', v)}
                  placeholder="Phone number"
                />
                {f.phone && !isValidNationalPhone(f.phone, f.phoneCountryCode) && (
                  <p className="mt-1 text-xs text-[#EF4444]">Please enter a valid phone number.</p>
                )}
                </div>
              </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-[220px_280px] gap-3 sm:justify-start">
                <div>
                  <Label>Gender</Label>
                      <ButtonGroup options={GENDER_OPTIONS} value={f.gender} onChange={handleCandidateGenderChange} />
                </div>
                <div>
                  <Label>Date of Birth</Label>
                  <input type="date" value={f.dob} onChange={(e) => set('dob', e.target.value)} max={candidateDobMax} className={inputCls} />
                  <p className="mt-1 text-[11px] text-[#6B7280]">Minimum age: {f.gender === 'Female' ? '18' : '21'} years</p>
                </div>
              </div>
            </div>

            {f.profileFor === 'Self' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                    <input
                      type={showPwd ? 'text' : 'password'}
                      value={f.password}
                      onChange={(e) => set('password', e.target.value)}
                      placeholder="Create a strong password"
                      className={`${inputCls} pl-10 pr-10`}
                    />
                    <button type="button" onClick={() => setShowPwd((prev) => !prev)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-[#6B7280]">Use at least 6 letters, 1 number, and 1 special character.</p>
                  {f.password && !passwordRegex.test(f.password) && (
                    <p className="mt-1 text-xs text-[#EF4444]">Password must include at least 6 letters, 1 number, and 1 special character.</p>
                  )}
                </div>
                <div>
                  <Label>Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                    <input
                      type={showCPwd ? 'text' : 'password'}
                      value={f.confirmPassword}
                      onChange={(e) => set('confirmPassword', e.target.value)}
                      placeholder="Re-enter your password"
                      className={`${inputCls} pl-10 pr-10`}
                    />
                    <button type="button" onClick={() => setShowCPwd((prev) => !prev)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                      {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {f.confirmPassword && f.password !== f.confirmPassword && (
                    <p className="mt-1 text-xs text-[#EF4444]">Passwords do not match.</p>
                  )}
                </div>
              </div>
            )}

          </>
        )}
        </div>
      </>
    );

    if (step === 1) return null;

    if (step === 2) return (
      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-2.5 mb-4 max-lg:hidden">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <Heart className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Personal &amp; Cultural Details</span>
          </div>
          <div className="grid grid-cols-2 max-lg:grid-cols-1 gap-4 max-lg:gap-5">
            <div>
              <Label>Community</Label>
              <Select value={f.community} onValueChange={(v) => set('community', v)}>
                <SelectTrigger><SelectValue placeholder="Select community" /></SelectTrigger>
                <SelectContent>
                  {COMMUNITY_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Marital Status</Label>
              <Select value={f.maritalStatus} onValueChange={(v) => set('maritalStatus', v)}>
                <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                <SelectContent>
                  {MARITAL_STATUS_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Gotra</Label>
              <SelectWithOtherInput
                value={f.gotra}
                onValueChange={(v) => set('gotra', v)}
                options={GOTRA_OPTIONS}
                selectPlaceholder="Select Gotra"
                otherValue="Other"
                otherInputValue={f.gotraOther}
                onOtherInputChange={(v) => set('gotraOther', v)}
                otherInputPlaceholder="Enter your gotra"
                clearOtherOnChange
              />
            </div>
            <div>
              <Label>Kuldevi</Label>
              <Select value={f.kuldevi} onValueChange={(v) => set('kuldevi', v)}>
                <SelectTrigger><SelectValue placeholder="Select Kuldevi" /></SelectTrigger>
                <SelectContent>
                  {KuldeviOptions.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Mother Tongue</Label>
              <SelectWithOtherInput
                value={f.motherTongue}
                onValueChange={(v) => set('motherTongue', v)}
                options={MOTHER_TONGUE_OPTIONS}
                selectPlaceholder="Select mother tongue"
                otherValue="Other"
                otherInputValue={f.motherTongueOther || ''}
                onOtherInputChange={(v) => set('motherTongueOther', v)}
                otherInputPlaceholder="Enter your mother tongue"
                clearOtherOnChange
              />
            </div>
            <div>
              <Label>Religious Practice</Label>
              <Select value={f.religiousPractice} onValueChange={(v) => set('religiousPractice', v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {RELIGIOUS_PRACTICE_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 max-lg:col-span-1">
              <Label>Current Residence</Label>
              <LocationSelect
                prefix="current"
                values={f}
                onChange={(field, value) => set(field, value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="mt-6">
            <Label>About Yourself</Label>
            <textarea
              value={f.about}
              onChange={(e) => set('about', e.target.value)}
              rows={4}
              placeholder="Tell potential matches about yourself, your interests and what you are looking for..."
              className={`${inputCls} resize-none`}
            />
          </div>

          <div className="mt-6">
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Your Photos <span className="text-[#9CA3AF] font-normal">(up to 4)</span>
            </label>
            <p className="text-xs text-[#6B7280] mb-3">
              Add clear, recent photos. The first photo will be your profile picture.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((photo, index) => (
                <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-[#6C5CE7] group">
                  <img src={photo.url} alt={`Photo ${index + 1}`} className="w-full h-full object-cover" />
                  {index === 0 && (
                    <span className="absolute top-1.5 left-1.5 bg-[#6C5CE7] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                      Main
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 bg-[#EF4444] text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {photos.length < PHOTO_MAX && (
                <label className="aspect-square rounded-xl border-2 border-dashed border-[#D1D5DB] hover:border-[#6C5CE7] hover:bg-[#F5F3FF] transition-colors cursor-pointer flex flex-col items-center justify-center gap-1.5">
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    multiple
                    className="hidden"
                    onChange={(e) => { handlePhotoAdd(e.target.files); e.target.value = ''; }}
                  />
                  <div className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center">
                    <Plus className="w-4 h-4 text-[#9CA3AF]" />
                  </div>
                  <span className="text-xs text-[#9CA3AF]">Add Photo</span>
                  <span className="text-[10px] text-[#C4C9D4]">{photos.length}/{PHOTO_MAX}</span>
                </label>
              )}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
              <span className="text-[11px] text-[#9CA3AF]">• JPG or PNG only</span>
              <span className="text-[11px] text-[#9CA3AF]">• Max 5MB per photo</span>
              <span className="text-[11px] text-[#9CA3AF]">• Min 200×200px</span>
              <span className="text-[11px] text-[#9CA3AF]">• Up to 4 photos</span>
            </div>
            {photoError && (
              <p className="mt-2 text-xs text-[#EF4444] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> {photoError}
              </p>
            )}
          </div>
        </div>

        <div className="h-px bg-[#F3F4F6]" />

        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-[#F5F3FF] flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-[#6C5CE7]" />
            </div>
            <span className="text-sm font-bold text-[#1A1A1A]">Birth Details for Kundali</span>
          </div>
          <div className="space-y-4">
            <div>
              <Label>Birth Name <span className="text-[#9CA3AF] font-normal">(as per records / kundali)</span></Label>
              <input type="text" value={f.birthName || ''} onChange={(e) => set('birthName', e.target.value)} placeholder="Full birth name or birth name initial" className={inputCls} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Birth Place</Label>
                <BirthPlaceAutocomplete
                  value={f.birthPlace}
                  latitude={f.birthLatitude}
                  longitude={f.birthLongitude}
                  onChange={({ birthPlace, birthLatitude, birthLongitude }) => {
                    setFormData((previous) => ({
                      ...previous,
                      birthPlace,
                      birthLatitude,
                      birthLongitude,
                    }));
                  }}
                />
              </div>
              <div>
                <Label>Birth Time</Label>
                <BirthTimeInput value={f.birthTime} onChange={(value) => set('birthTime', value)} />
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#6B7280]">
              Rashi, Nakshatra and Manglik status will be calculated automatically from the
              candidate&apos;s date, selected birth place and exact birth time.
            </p>
          </div>
        </div>

      </div>
    );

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

  return (
    <div className="h-screen flex overflow-hidden" style={{ colorScheme: 'light' }}>
      {isMobile && step === 1 && showProfileForPrompt && (
        <MobileProfileForScreen
          profileFor={f.profileFor}
          profileForOther={f.profileForOther}
          onSelect={handleProfileForSelect}
          onOtherChange={(v) => set('profileForOther', v)}
          onConfirm={confirmProfileForSelection}
          canConfirm={Boolean(f.profileFor) && (f.profileFor !== 'Other' || Boolean(f.profileForOther.trim()))}
          inputCls={`${inputCls} text-base py-3.5`}
          Label={Label}
        />
      )}

      {!isMobile && step === 1 && showProfileForPrompt && renderProfileForPromptModal()}

      <div
        className="hidden lg:flex lg:w-72 xl:w-80 flex-col justify-between p-10 relative overflow-hidden flex-shrink-0 h-screen sticky top-0"
        style={{ background: panelBgMaroon }}
      >
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(rgba(196,160,82,1) 1px,transparent 1px),linear-gradient(90deg,rgba(196,160,82,1) 1px,transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${brandGold}35 0%, transparent 70%)` }} />
        <div className="flex items-center gap-2.5 sm:gap-3 relative z-10 min-w-0">
          <img
            src={brandLogoMark}
            alt=""
            role="presentation"
            className="h-14 w-14 sm:h-16 sm:w-16 xl:h-[4.5rem] xl:w-[4.5rem] object-contain shrink-0"
            decoding="async"
          />
          <div className="min-w-0">
            <span className="font-bold text-white text-lg xl:text-xl block leading-tight" style={{ fontFamily: brandFont }}>
              <span style={{ fontFamily: "'Noto Serif Devanagari', serif", color: brandGoldLight }}>वाणी</span>{' '}
              Connect
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-white/45">Where traditions meet connections</span>
          </div>
        </div>

        <div className="relative z-10">
          {STEPS.map((stepItem, index) => {
            const done = step > stepItem.id;
            const active = step === stepItem.id;
            const Icon = stepItem.icon;
            return (
              <div key={stepItem.id} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300 ${done ? 'bg-[#22C55E]' : active ? 'bg-[#6B1428]' : 'bg-white/10'}`}>
                    {done ? <Check className="w-5 h-5 text-white" /> : <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-white/35'}`} />}
                  </div>
                  {index < STEPS.length - 1 && <div className={`w-px h-8 my-1.5 transition-colors duration-300 ${done ? 'bg-[#22C55E]/60' : 'bg-white/12'}`} />}
                </div>
                <div className="pb-6">
                  <div className={`text-sm font-semibold transition-colors ${active ? 'text-white' : done ? 'text-white/60' : 'text-white/25'}`}>{stepItem.label}</div>
                  <div className={`text-xs mt-0.5 transition-colors ${active ? 'text-white/55' : 'text-white/18'}`}>{stepItem.desc}</div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-white/25 leading-relaxed relative z-10">
          Your information is encrypted and never shared without your consent.
        </p>
      </div>

      <div
        className={`flex-1 flex flex-col overflow-y-auto max-lg:pb-36 ${isMobile && step === 1 && showProfileForPrompt ? 'max-lg:hidden' : ''}`}
        style={{ backgroundColor: brandCream }}
      >
        <MobileSignupBrandHeader
          step={step}
          profileForPromptOpen={false}
        />

        <div className="flex-1 p-5 sm:p-8 lg:p-10 max-lg:px-4 max-lg:py-5">
          <div className="w-full max-lg:max-w-lg max-lg:mx-auto">
            <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.28 }}>
              <MobileStepHeading copy={mobileStepCopy} />

              <div className="hidden lg:block mb-6">
                <div className="flex items-center justify-between gap-4 mb-0">
                  <h2 className="text-2xl font-bold text-[#1A1A1A]">{stepTitles[step - 1]}</h2>
                  <div className="flex-shrink-0 flex items-center gap-2.5 bg-white border px-3.5 py-2 rounded-2xl shadow-sm" style={{ borderColor: `${brandGold}40` }}>
                    <div className="relative w-10 h-10">
                      <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
                        <circle cx="20" cy="20" r="15" fill="none" stroke="#E8DDD4" strokeWidth="3.5" />
                        <circle
                          cx="20" cy="20" r="15" fill="none" stroke="url(#stepGrad)" strokeWidth="3.5" strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 15}`}
                          strokeDashoffset={`${2 * Math.PI * 15 * (1 - completedPct / 100)}`}
                          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
                        />
                        <defs>
                          <linearGradient id="stepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor={brandMaroon} />
                            <stop offset="100%" stopColor={brandMaroonLight} />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                        <span className="text-[11px] font-black" style={{ color: brandMaroon }}>{remainingSteps}</span>
                        <span className="text-[8px] font-semibold" style={{ color: brandMaroonLight }}>left</span>
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-black leading-tight" style={{ color: brandMaroon }}>{remainingPct}%</span>
                      <span className="text-[10px] font-medium leading-tight" style={{ color: brandMaroonLight }}>left</span>
                    </div>
                  </div>
                </div>
                <p className="text-[#6B7280] text-sm">{stepDescs[step - 1]}</p>
              </div>

              <div className={`bg-white rounded-2xl p-6 sm:p-8 max-lg:p-0 max-lg:bg-transparent max-lg:shadow-none shadow-[0_4px_24px_rgba(0,0,0,0.06)] mb-6 w-full ${mobileStepFormClass}`}>
                {renderStep()}
              </div>

              <div className="flex flex-col gap-3 max-lg:gap-4">
                {step >= 1 && step <= 4 && (
                  <div className="hidden lg:flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3.5 rounded-xl border border-dashed" style={{ borderColor: `${brandGold}55`, backgroundColor: brandCream }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${brandMaroon}12` }}>
                      <Check className="w-4 h-4" style={{ color: brandMaroon }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold" style={{ color: brandMaroon }}>In a hurry? Create your profile now</p>
                      <p className="text-[11px] text-[#6B5344] leading-snug">
                        {f.profileFor === 'Self'
                          ? 'Minimum required: your name, phone, and password. You can fill in the remaining details from your profile page later.'
                          : 'Minimum required: creator name, creator phone, candidate name, and candidate invite email. You can fill in the remaining details later.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSkipModal(true)}
                      className="flex-shrink-0 flex items-center justify-center gap-1.5 text-sm max-lg:text-base font-semibold text-white hover:opacity-90 transition-opacity px-3.5 py-2.5 max-lg:py-3.5 rounded-xl whitespace-nowrap w-full sm:w-auto"
                      style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow }}
                    >
                      Create Profile <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {step === 1 && (
                  <p className="lg:hidden text-center text-sm text-[#6B7280]">
                    Have an account?{' '}
                    <button type="button" onClick={() => navigate('/login')} className="font-semibold" style={{ color: brandMaroon }}>
                      Sign In
                    </button>
                  </p>
                )}

                <div className="hidden lg:flex items-center justify-between">
                  <div>
                    {step > 1 ? (
                      <button onClick={() => setStep((prev) => prev - 1)} className="flex items-center gap-2 text-sm font-medium text-[#6B7280] hover:text-[#1A1A1A] border border-[#E5E7EB] bg-white hover:border-[#D1D5DB] px-4 py-3 rounded-xl transition-colors">
                        <ChevronLeft className="w-4 h-4" /> Back
                      </button>
                    ) : (
                      <button onClick={() => navigate('/login')} className="text-sm text-[#6B7280] hover:text-[#1A1A1A]">
                        Have an account? <span className="font-semibold" style={{ color: brandMaroon }}>Sign In</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={handlePrimaryAction}
                    disabled={loading}
                    className="flex items-center gap-2 text-sm font-semibold text-white px-6 py-3 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-60"
                    style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow, fontFamily: brandFont }}
                  >
                    {step < STEPS.length ? <>Continue <ChevronRight className="w-4 h-4" /></> : loading ? 'Creating…' : <>Create Profile <Check className="w-4 h-4" /></>}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {isMobile && !(step === 1 && showProfileForPrompt) && (
        <MobileSignupFooter
          primaryLabel={step < STEPS.length ? mobileStepCopy.nextLabel : (loading ? 'Creating…' : 'Create Profile')}
          onPrimary={handlePrimaryAction}
          onBack={handleMobileBack}
          showBack={step > 1 || (step === 1 && f.profileFor !== 'Self' && mobileAccountPhase === 'candidate')}
          loading={loading}
        />
      )}

      <AnimatePresence>
        {showSkipModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm px-4 pb-4 sm:pb-0">
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 40, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-2xl shadow-[0px_24px_64px_rgba(0,0,0,0.2)] w-full max-w-md overflow-hidden"
            >
              <div className="relative px-6 pt-6 pb-5 border-b border-[#F3F4F6]">
                <button onClick={() => setShowSkipModal(false)} className="absolute right-4 top-4 text-[#9CA3AF] hover:text-[#1A1A1A] transition-colors">
                  <X className="w-5 h-5" />
                </button>
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#1A1A1A] leading-snug">Create profile with incomplete info?</h3>
                    <p className="text-xs text-[#6B7280] mt-1">You can always fill in the rest from your profile settings later.</p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-5">
                <div className="flex gap-3">
                  <button onClick={() => setShowSkipModal(false)} className="flex-1 py-2.5 border border-[#E5E7EB] rounded-xl text-sm font-medium text-[#6B7280] hover:bg-[#F8F9FB] transition-colors">
                    Keep Filling
                  </button>
                  <button
                    onClick={() => { setShowSkipModal(false); handleSignup(); }}
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-60"
                    style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow, fontFamily: brandFont }}
                  >
                    {loading ? 'Creating…' : 'Yes, Create Profile'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}