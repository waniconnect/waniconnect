import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import { ChevronDown, ChevronUp, Loader2, AlertCircle, User, Users } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { validateReferralSlug, referralSignup } from '../../services/communityService';
import { sendPhoneOtp, verifyPhoneOtp } from '../../services/authService';
import { formatWhatsAppOtpError } from '../utils/whatsappOtpErrors';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectWithOtherInput,
} from '../components/ui/select';
import { PhoneInput, isValidNationalPhone } from '../components/PhoneInput';
import {
  inputCls,
  PROFILE_FOR_OPTIONS,
  CREATOR_RELATION_OPTIONS,
  GENDER_OPTIONS,
  COMMUNITY_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  GOTRA_OPTIONS,
  HEIGHTS,
  EDUCATION_LEVEL_OPTIONS,
  DIET_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  MANGLIK_OPTIONS,
  BLOOD_GROUP_OPTIONS,
} from '../../config/constants';

const INCOME_OPTIONS = ['Below 5L', '5-10L', '10-20L', '20-50L', '50L+'];

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

const GENDER_BY_PROFILE_FOR = {
  Son: 'Male',
  Brother: 'Male',
  Daughter: 'Female',
  Sister: 'Female',
};

function sanitizePhone(value) {
  return (value || '').replace(/\D/g, '').slice(0, 10);
}

function dobMaxForGender(gender) {
  const minAge = gender === 'Female' ? 18 : 21;
  const now = new Date();
  const d = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
  return d.toISOString().split('T')[0];
}

function Label({ children, required }) {
  return (
    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
      {children} {required && <span className="text-[#EF4444]">*</span>}
    </label>
  );
}

function FieldWrapper({ label, required, error, children }) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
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
          className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all border ${
            value === opt
              ? 'bg-[#6B1428] border-[#6B1428] text-white'
              : 'bg-white border-[#E8DFD4] text-[#6B7280] hover:border-[#6B1428] hover:text-[#6B1428]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

export function JoinForm() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();

  const [slugInfo, setSlugInfo] = useState(null);
  const [slugLoading, setSlugLoading] = useState(true);
  const [slugError, setSlugError] = useState(false);

  const [showOptional, setShowOptional] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [profileFor, setProfileFor] = useState('');

  const [creator, setCreator] = useState({
    firstName: '',
    lastName: '',
    name: '',
    phone: '',
    phoneCountryCode: '91',
    email: '',
    gender: '',
    relation: '',
  });

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    name: '',
    gender: '',
    dob: '',
    maritalStatus: '',
    phone: '',
    phoneCountryCode: '91',
    email: '',
    password: '',
    community: '',
    gotra: '',
    gotraOther: '',
    currentCity: '',
    height: '',
    educationLevel: '',
    occupation: '',
    employmentStatus: '',
    diet: '',
    annualIncome: '',
    manglik: '',
    bloodGroup: '',
    about: '',
  });

  const [phoneProof, setPhoneProof] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);

  const isSelf = profileFor === 'Self';
  const isCreatorFlow = profileFor && !isSelf;

  const whatsappPhone = isCreatorFlow
    ? { phone: creator.phone, countryCode: creator.phoneCountryCode }
    : { phone: form.phone, countryCode: form.phoneCountryCode };

  useEffect(() => {
    setPhoneProof('');
    setOtpCode('');
  }, [profileFor, whatsappPhone.phone, whatsappPhone.countryCode]);

  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains('dark');
    html.classList.remove('dark');
    const obs = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    obs.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => { obs.disconnect(); if (hadDark) html.classList.add('dark'); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSlugLoading(true);
    validateReferralSlug(slug)
      .then((data) => { if (!cancelled) setSlugInfo(data); })
      .catch(() => { if (!cancelled) setSlugError(true); })
      .finally(() => { if (!cancelled) setSlugLoading(false); });
    return () => { cancelled = true; };
  }, [slug]);

  const setField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const setCreatorField = (field) => (e) => {
    setCreator((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [`creator_${field}`]: '' }));
  };

  const updateCreatorField = (field, value) => {
    setCreator((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [`creator_${field}`]: '' }));
  };

  const handleProfileForSelect = (value) => {
    setProfileFor(value);
    setErrors({});
    if (GENDER_BY_PROFILE_FOR[value]) {
      setForm((prev) => ({ ...prev, gender: GENDER_BY_PROFILE_FOR[value] }));
    }
  };

  const validate = () => {
    const errs = {};

    if (!form.firstName.trim()) errs.firstName = 'First name is required';
    if (!form.lastName.trim()) errs.lastName = 'Last name is required';
    if (!form.gender) errs.gender = 'Please select a gender';
    if (!form.dob) errs.dob = 'Date of birth is required';
    if (!form.maritalStatus) errs.maritalStatus = 'Marital status is required';
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';

    if (isSelf) {
      if (!form.phone.trim()) errs.phone = 'Phone number is required';
      else if (!isValidNationalPhone(form.phone, form.phoneCountryCode)) errs.phone = 'Enter a valid phone number';
      if (!form.email.trim()) errs.email = 'Email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email';
      if (!phoneProof) errs.phoneProof = 'Verify WhatsApp OTP before creating your account';
    } else {
      if (form.phone && !isValidNationalPhone(form.phone, form.phoneCountryCode)) errs.phone = 'Enter a valid phone number';
      if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email';
    }

    if (isCreatorFlow) {
      if (!creator.firstName.trim()) errs.creator_firstName = 'Creator first name is required';
      if (!creator.lastName.trim()) errs.creator_lastName = 'Creator last name is required';
      if (!creator.phone.trim()) errs.creator_phone = 'Creator phone is required';
      else if (!isValidNationalPhone(creator.phone, creator.phoneCountryCode)) errs.creator_phone = 'Enter a valid phone number';
      if (!creator.email.trim()) errs.creator_email = 'Creator email is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(creator.email.trim())) errs.creator_email = 'Enter a valid email';
      if (!creator.relation) errs.creator_relation = 'Creator relation is required';
      if (!phoneProof) errs.phoneProof = 'Verify creator WhatsApp OTP before creating your account';

      if (
        creator.email.trim().toLowerCase() &&
        form.email.trim().toLowerCase() &&
        creator.email.trim().toLowerCase() === form.email.trim().toLowerCase()
      ) {
        errs.email = 'Candidate and creator email must be different';
      }
      if (
        sanitizePhone(creator.phone) &&
        sanitizePhone(form.phone) &&
        sanitizePhone(creator.phone) === sanitizePhone(form.phone) &&
        String(creator.phoneCountryCode || '91') === String(form.phoneCountryCode || '91')
      ) {
        errs.phone = 'Candidate and creator phone must be different';
      }
    }

    return errs;
  };

  const handleSendWhatsAppOtp = async () => {
    const phone = sanitizePhone(whatsappPhone.phone);
    const phoneCountryCode = whatsappPhone.countryCode || '91';
    if (!isValidNationalPhone(phone, phoneCountryCode)) {
      toast.error('Enter a valid WhatsApp number first');
      return;
    }
    setOtpSending(true);
    try {
      const res = await sendPhoneOtp(phone, phoneCountryCode);
      if (res?.devOtp) {
        toast(`Dev OTP (WhatsApp not enabled): ${res.devOtp}`, { duration: 8000 });
      } else {
        toast.success('WhatsApp OTP sent.');
      }
    } catch (err) {
      toast.error(formatWhatsAppOtpError(err, 'Failed to send WhatsApp OTP.'));
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyWhatsAppOtp = async () => {
    const phone = sanitizePhone(whatsappPhone.phone);
    const phoneCountryCode = whatsappPhone.countryCode || '91';
    if (!otpCode.trim()) {
      toast.error('Enter the OTP from WhatsApp');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await verifyPhoneOtp(phone, phoneCountryCode, otpCode.trim());
      if (!res?.signupProof) {
        throw new Error('Missing signup proof');
      }
      setPhoneProof(res.signupProof);
      toast.success('WhatsApp number verified.');
    } catch (err) {
      const message = err?.response?.data?.message || 'WhatsApp OTP verification failed.';
      toast.error(typeof message === 'string' ? message : 'WhatsApp OTP verification failed.');
    } finally {
      setOtpVerifying(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error('Please fix the highlighted errors');
      return;
    }

    setSubmitting(true);
    try {
      const candidateName = [form.firstName, form.lastName].map((p) => p.trim()).filter(Boolean).join(' ');
      const payload = {
        profileFor,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        name: candidateName,
        gender: form.gender,
        dob: form.dob,
        maritalStatus: form.maritalStatus,
        password: form.password,
        phone: sanitizePhone(form.phone) || undefined,
        phoneCountryCode: form.phone ? form.phoneCountryCode : undefined,
        email: form.email.trim().toLowerCase() || undefined,
      };

      if (isSelf) {
        payload.phoneProof = phoneProof;
      }

      if (isCreatorFlow) {
        const creatorFullName = [creator.firstName, creator.lastName].map((p) => p.trim()).filter(Boolean).join(' ');
        payload.creatorFirstName = creator.firstName.trim();
        payload.creatorLastName = creator.lastName.trim();
        payload.creatorName = creatorFullName;
        payload.creatorPhone = sanitizePhone(creator.phone);
        payload.creatorPhoneCountryCode = creator.phoneCountryCode;
        payload.creatorEmail = creator.email.trim().toLowerCase();
        payload.creatorPhoneProof = phoneProof;
        if (creator.gender) payload.creatorGender = creator.gender;
        payload.creatorRelation = creator.relation;
      }

      if (form.community) payload.community = form.community;
      const gotraValue = form.gotra === 'Other' ? (form.gotraOther.trim() || 'Other') : form.gotra;
      if (gotraValue) payload.gotra = gotraValue;
      if (form.currentCity.trim()) payload.currentCity = form.currentCity.trim();
      if (form.height) payload.height = form.height;
      if (form.educationLevel) payload.educationLevel = form.educationLevel;
      if (form.occupation.trim()) payload.occupation = form.occupation.trim();
      if (form.employmentStatus) payload.employmentStatus = form.employmentStatus;
      if (form.diet) payload.diet = form.diet;
      if (form.annualIncome) payload.annualIncome = form.annualIncome;
      if (form.manglik) payload.manglik = form.manglik;
      if (form.bloodGroup) payload.bloodGroup = form.bloodGroup;
      if (form.about.trim()) payload.about = form.about.trim();

      const result = await referralSignup(slug, payload);
      authLogin(result.accessToken, result.user, result.profileId ?? null);
      toast.success('Account created! You can complete your profile anytime.');
      navigate('/home', { replace: true });
    } catch (err) {
      const message = err?.response?.data?.message || 'Signup failed. Please try again.';
      toast.error(typeof message === 'string' ? message : 'Signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (slugLoading) {
    return (
      <div className="min-h-screen bg-[#FDF8F3] flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[#6B1428] animate-spin" />
      </div>
    );
  }

  if (slugError || !slugInfo) {
    return (
      <div className="min-h-screen bg-[#FDF8F3] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#FCA5A5] shadow-sm p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6 text-red-500" />
          </div>
          <h1 className="text-xl font-bold text-[#1A1A1A]">Invalid Referral Link</h1>
          <p className="text-sm text-[#6B7280] mt-2">
            This referral link is invalid or expired. Please contact your community manager for a new link.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-5 h-10 px-6 rounded-xl border border-[#E5E7EB] text-sm font-medium hover:bg-[#F9FAFB] transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  const errCls = (field) => errors[field] ? '!border-red-300 !ring-red-500/10' : '';
  const creatorErrCls = (field) => errors[`creator_${field}`] ? '!border-red-300 !ring-red-500/10' : '';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FDF8F3] to-[#F9F3EC] py-8 px-4">
      <div className="max-w-xl mx-auto">
        {/* Branding */}
        <div className="text-center mb-6">
          <img src={brandLogoMark} alt="WaniConnect" className="w-16 h-16 mx-auto" />
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#6B1428] uppercase mt-3">
            Community invitation
          </p>
          <h1 className="text-2xl font-bold mt-1 text-[#1A1A1A]">Join WaniConnect</h1>
          {slugInfo.groupName && (
            <p className="text-sm text-[#6B1428] font-medium mt-1">
              Referred by {slugInfo.groupName}
            </p>
          )}
          <p className="text-sm text-[#6B7280] mt-1 max-w-sm mx-auto">
            Create a matrimonial profile. Your community manager and partner communities in their network may view biodata; phone/email stay private unless you allow adopt or an intro.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          {/* Section 1: Profile For */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm p-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B1428]">Step 1</p>
            <h2 className="text-base font-semibold text-[#0F172A] mt-1">Who is this profile for?</h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Select &quot;Self&quot; if you&apos;re creating for yourself, or choose a relation
            </p>
            <div className="mt-3">
              <ButtonGroup
                options={PROFILE_FOR_OPTIONS}
                value={profileFor}
                onChange={handleProfileForSelect}
              />
            </div>
          </div>

          {/* Section 2: Creator Details (non-Self flows) */}
          {isCreatorFlow && (
            <div className="bg-white rounded-2xl border border-[#BFDBFE] shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-8 h-8 rounded-lg bg-[#DBEAFE] flex items-center justify-center">
                  <Users className="w-4 h-4 text-[#2563EB]" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">Creator Details</h2>
                  <p className="text-xs text-[#64748B]">Person creating this profile on behalf of the candidate</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldWrapper label="First Name" required error={errors.creator_firstName}>
                    <input
                      type="text"
                      value={creator.firstName}
                      onChange={setCreatorField('firstName')}
                      placeholder="First name"
                      autoComplete="given-name"
                      className={`${inputCls} ${creatorErrCls('firstName')}`}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Last Name" required error={errors.creator_lastName}>
                    <input
                      type="text"
                      value={creator.lastName}
                      onChange={setCreatorField('lastName')}
                      placeholder="Last name"
                      autoComplete="family-name"
                      className={`${inputCls} ${creatorErrCls('lastName')}`}
                    />
                  </FieldWrapper>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldWrapper label="Phone Number" required error={errors.creator_phone}>
                    <PhoneInput
                      countryCode={creator.phoneCountryCode}
                      nationalNumber={creator.phone}
                      onCountryCodeChange={(v) => updateCreatorField('phoneCountryCode', v)}
                      onNationalNumberChange={(v) => updateCreatorField('phone', v)}
                      placeholder="Phone number"
                    />
                  </FieldWrapper>

                  <FieldWrapper label="Email" required error={errors.creator_email}>
                    <input
                      type="email"
                      value={creator.email}
                      onChange={setCreatorField('email')}
                      placeholder="creator@example.com"
                      className={`${inputCls} ${creatorErrCls('email')}`}
                    />
                  </FieldWrapper>
                </div>

                <div className="rounded-xl border border-[#E8DFD4] bg-[#FDF8F3] p-3 space-y-2">
                  <p className="text-xs font-semibold text-[#6B1428]">
                    Verify creator WhatsApp before signup
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSendWhatsAppOtp}
                      disabled={otpSending || Boolean(phoneProof)}
                      className="h-9 px-3 rounded-xl text-xs font-semibold bg-[#6B1428] text-white disabled:opacity-50"
                    >
                      {otpSending ? 'Sending…' : phoneProof ? 'Verified' : 'Send OTP'}
                    </button>
                    {!phoneProof && (
                      <>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          placeholder="6-digit code"
                          className={`${inputCls} !h-9 max-w-[8rem]`}
                        />
                        <button
                          type="button"
                          onClick={handleVerifyWhatsAppOtp}
                          disabled={otpVerifying}
                          className="h-9 px-3 rounded-xl text-xs font-semibold border border-[#6B1428] text-[#6B1428] disabled:opacity-50"
                        >
                          {otpVerifying ? 'Verifying…' : 'Verify'}
                        </button>
                      </>
                    )}
                  </div>
                  {errors.phoneProof && <p className="text-xs text-red-500">{errors.phoneProof}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldWrapper label="Gender" error={errors.creator_gender}>
                    <Select value={creator.gender} onValueChange={(v) => updateCreatorField('gender', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        {GENDER_OPTIONS.map((g) => (
                          <SelectItem key={g} value={g}>{g}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FieldWrapper>

                  <FieldWrapper label="Relation to Candidate" required error={errors.creator_relation}>
                    <Select value={creator.relation} onValueChange={(v) => updateCreatorField('relation', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select relation" />
                      </SelectTrigger>
                      <SelectContent>
                        {CREATOR_RELATION_OPTIONS.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FieldWrapper>
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Candidate Details */}
          {profileFor && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-8 h-8 rounded-lg bg-[#FDF8F3] flex items-center justify-center">
                  <User className="w-4 h-4 text-[#6B1428]" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    {isSelf ? 'Your Details' : 'Candidate Details'}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {isSelf ? 'Fill in your personal information' : `Details of the ${profileFor.toLowerCase()} you are creating this profile for`}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldWrapper label="First Name" required error={errors.firstName}>
                    <input
                      type="text"
                      value={form.firstName}
                      onChange={setField('firstName')}
                      placeholder="First name"
                      autoComplete="given-name"
                      className={`${inputCls} ${errCls('firstName')}`}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Last Name" required error={errors.lastName}>
                    <input
                      type="text"
                      value={form.lastName}
                      onChange={setField('lastName')}
                      placeholder="Last name"
                      autoComplete="family-name"
                      className={`${inputCls} ${errCls('lastName')}`}
                    />
                  </FieldWrapper>
                </div>

                <FieldWrapper label="Gender" required error={errors.gender}>
                  <div className="flex gap-4 mt-1">
                    {['Male', 'Female'].map((g) => (
                      <label key={g} className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="gender"
                          value={g}
                          checked={form.gender === g}
                          onChange={setField('gender')}
                          className="w-4 h-4 accent-[#6B1428]"
                        />
                        <span className="text-sm">{g}</span>
                      </label>
                    ))}
                  </div>
                </FieldWrapper>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldWrapper label="Date of Birth" required error={errors.dob}>
                    <input
                      type="date"
                      value={form.dob}
                      onChange={setField('dob')}
                      max={dobMaxForGender(form.gender || 'Male')}
                      className={`${inputCls} ${errCls('dob')}`}
                    />
                  </FieldWrapper>

                  <FieldWrapper label="Marital Status" required error={errors.maritalStatus}>
                    <Select value={form.maritalStatus} onValueChange={(v) => updateField('maritalStatus', v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select marital status" />
                      </SelectTrigger>
                      <SelectContent>
                        {MARITAL_STATUS_OPTIONS.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FieldWrapper>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FieldWrapper label="Phone Number" required={isSelf} error={errors.phone}>
                    <PhoneInput
                      countryCode={form.phoneCountryCode}
                      nationalNumber={form.phone}
                      onCountryCodeChange={(v) => updateField('phoneCountryCode', v)}
                      onNationalNumberChange={(v) => updateField('phone', v)}
                      placeholder="Phone number"
                    />
                  </FieldWrapper>

                  <FieldWrapper label="Email" required={isSelf} error={errors.email}>
                    <input
                      type="email"
                      value={form.email}
                      onChange={setField('email')}
                      placeholder={isSelf ? 'you@example.com' : 'candidate@example.com'}
                      className={`${inputCls} ${errCls('email')}`}
                    />
                  </FieldWrapper>
                </div>

                {isSelf && (
                  <div className="rounded-xl border border-[#E8DFD4] bg-[#FDF8F3] p-3 space-y-2">
                    <p className="text-xs font-semibold text-[#6B1428]">
                      Verify WhatsApp before signup
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleSendWhatsAppOtp}
                        disabled={otpSending || Boolean(phoneProof)}
                        className="h-9 px-3 rounded-xl text-xs font-semibold bg-[#6B1428] text-white disabled:opacity-50"
                      >
                        {otpSending ? 'Sending…' : phoneProof ? 'Verified' : 'Send OTP'}
                      </button>
                      {!phoneProof && (
                        <>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="6-digit code"
                            className={`${inputCls} !h-9 max-w-[8rem]`}
                          />
                          <button
                            type="button"
                            onClick={handleVerifyWhatsAppOtp}
                            disabled={otpVerifying}
                            className="h-9 px-3 rounded-xl text-xs font-semibold border border-[#6B1428] text-[#6B1428] disabled:opacity-50"
                          >
                            {otpVerifying ? 'Verifying…' : 'Verify'}
                          </button>
                        </>
                      )}
                    </div>
                    {errors.phoneProof && <p className="text-xs text-red-500">{errors.phoneProof}</p>}
                  </div>
                )}

                <FieldWrapper label="Password" required error={errors.password}>
                  <input
                    type="password"
                    value={form.password}
                    onChange={setField('password')}
                    placeholder="Min 8 characters"
                    className={`${inputCls} ${errCls('password')}`}
                  />
                </FieldWrapper>
              </div>
            </div>
          )}

          {/* Section 4: Optional Profile Details */}
          {profileFor && (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setShowOptional((prev) => !prev)}
                className="w-full flex items-center justify-between p-5 text-left hover:bg-[#FDF8F3] transition-colors"
              >
                <div>
                  <h2 className="text-base font-semibold text-[#0F172A]">Biodata (recommended)</h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">
                    Community, career, and kundali basics — fill now or finish later from your profile
                  </p>
                </div>
                {showOptional ? (
                  <ChevronUp className="w-5 h-5 text-[#94A3B8] shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-[#94A3B8] shrink-0" />
                )}
              </button>

              {showOptional && (
                <div className="px-5 pb-5 border-t border-[#E5E7EB] pt-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FieldWrapper label="Community">
                      <Select value={form.community} onValueChange={(v) => updateField('community', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select community" />
                        </SelectTrigger>
                        <SelectContent>
                          {COMMUNITY_OPTIONS.map((c) => (
                            <SelectItem key={c} value={c}>{c}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Gotra">
                      <SelectWithOtherInput
                        value={form.gotra}
                        onValueChange={(v) => updateField('gotra', v)}
                        options={GOTRA_OPTIONS}
                        selectPlaceholder="Select gotra"
                        otherValue="Other"
                        otherInputValue={form.gotraOther}
                        onOtherInputChange={(v) => updateField('gotraOther', v)}
                        otherInputPlaceholder="Specify gotra"
                      />
                    </FieldWrapper>

                    <FieldWrapper label="Current City">
                      <input
                        type="text"
                        value={form.currentCity}
                        onChange={setField('currentCity')}
                        placeholder="Where you live now"
                        className={inputCls}
                      />
                    </FieldWrapper>

                    <FieldWrapper label="Height">
                      <Select value={form.height} onValueChange={(v) => updateField('height', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select height" />
                        </SelectTrigger>
                        <SelectContent>
                          {HEIGHTS.map((h) => (
                            <SelectItem key={h} value={h}>{h}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Education">
                      <Select value={form.educationLevel} onValueChange={(v) => updateField('educationLevel', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select education level" />
                        </SelectTrigger>
                        <SelectContent>
                          {EDUCATION_LEVEL_OPTIONS.map((el) => (
                            <SelectItem key={el} value={el}>{el}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Occupation">
                      <input
                        type="text"
                        value={form.occupation}
                        onChange={setField('occupation')}
                        placeholder="e.g. Software Engineer"
                        className={inputCls}
                      />
                    </FieldWrapper>

                    <FieldWrapper label="Employment Status">
                      <Select value={form.employmentStatus} onValueChange={(v) => updateField('employmentStatus', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {EMPLOYMENT_STATUS_OPTIONS.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Diet">
                      <Select value={form.diet} onValueChange={(v) => updateField('diet', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select diet" />
                        </SelectTrigger>
                        <SelectContent>
                          {DIET_OPTIONS.map((d) => (
                            <SelectItem key={d} value={d}>{d}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Annual Income">
                      <Select value={form.annualIncome} onValueChange={(v) => updateField('annualIncome', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select range" />
                        </SelectTrigger>
                        <SelectContent>
                          {INCOME_OPTIONS.map((i) => (
                            <SelectItem key={i} value={i}>{i}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Manglik">
                      <Select value={form.manglik} onValueChange={(v) => updateField('manglik', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select manglik status" />
                        </SelectTrigger>
                        <SelectContent>
                          {MANGLIK_OPTIONS.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>

                    <FieldWrapper label="Blood Group">
                      <Select value={form.bloodGroup} onValueChange={(v) => updateField('bloodGroup', v)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                        <SelectContent>
                          {BLOOD_GROUP_OPTIONS.map((b) => (
                            <SelectItem key={b} value={b}>{b}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldWrapper>
                  </div>

                  <div className="mt-3">
                    <FieldWrapper label="About / Introduction">
                      <textarea
                        value={form.about}
                        onChange={setField('about')}
                        rows={3}
                        placeholder="A short introduction helps matchmakers and families understand the candidate better"
                        className={`${inputCls} min-h-[88px] resize-y`}
                        maxLength={500}
                      />
                      <p className="text-[10px] text-[#94A3B8] mt-1 text-right">
                        {(form.about || '').length}/500
                      </p>
                    </FieldWrapper>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Submit */}
          {profileFor && (
            <>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl text-white font-semibold disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, #6B1428, #8B2540)',
                  boxShadow: '0 4px 20px rgba(107,20,40,0.35)',
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creating account...
                  </>
                ) : (
                  'Create Account'
                )}
              </button>

              <p className="text-center text-xs text-[#94A3B8]">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-[#6B1428] font-medium hover:underline"
                >
                  Sign in
                </button>
              </p>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
