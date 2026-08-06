import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { PhoneCodeSelect } from '../../components/PhoneInput';
import { getPhoneCountryCodes, normalizeCountryCodeDigits, normalizePhoneDigits, getWhatsAppFormatHint } from '../../utils/phoneData';
import {
  DobFields, HeightFields, FlowField, FlowOptionCard, OtpBoxes, PersonSection, flowInputCls, flowInputErrorCls,
  flowPhoneCodeTriggerCls, flowPhoneCodeWrapperCls, flowPhoneCodeErrorCls,
  getCreatorRelationQuickOptions, candidateLabel, capitalise,
} from './SignupFlowShell';
import {
  COMMON_UI,
  RELATION_QUICK,
  childPlain,
  normalizeCreatorSignupLang,
  theirNameLabel,
  yourNameLabel,
} from './signupCreatorI18n';
import { GENDER_OPTIONS, MARITAL_STATUS_OPTIONS } from '../../../config/constants';
import { CityAutocomplete } from '../../components/CityAutocomplete';

const RESEND_COOLDOWN_SECONDS = 30;

function maxNationalDigits(countryCode) {
  return Math.max(4, 15 - normalizeCountryCodeDigits(countryCode).length);
}

function inputClass(hasError, extra = '') {
  return `${flowInputCls} ${hasError ? flowInputErrorCls : ''} ${extra}`.trim();
}

function GenderCards({ value, onChange, error, ariaLabel = 'Gender' }) {
  return (
    <FlowField fieldKey="gender" error={error}>
      <div
        className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3"
        role="radiogroup"
        aria-label={ariaLabel}
        aria-invalid={error ? 'true' : undefined}
      >
        {GENDER_OPTIONS.map((opt) => (
          <FlowOptionCard
            key={opt}
            title={opt}
            selected={value === opt}
            onSelect={() => onChange(opt)}
          />
        ))}
      </div>
    </FlowField>
  );
}

function joinPersonName(firstName = '', lastName = '') {
  return [firstName, lastName].map((part) => String(part || '').trim()).filter(Boolean).join(' ');
}

function NameFields({
  firstName, lastName,
  onFirstNameChange, onLastNameChange,
  onFirstNameBlur, onLastNameBlur,
  firstError, lastError,
  firstFieldKey = 'firstName',
  lastFieldKey = 'lastName',
  label,
  firstPlaceholder = 'First name',
  lastPlaceholder = 'Last name',
}) {
  return (
    <div className="space-y-2">
      {label ? (
        <p className="text-[13px] font-bold uppercase tracking-[0.08em]" style={{ color: '#8C7A6B' }}>
          {label}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2.5">
        <FlowField fieldKey={firstFieldKey} error={firstError}>
          <input
            type="text"
            value={firstName}
            onChange={onFirstNameChange}
            onBlur={onFirstNameBlur}
            placeholder={firstPlaceholder}
            autoComplete="given-name"
            aria-label={label ? `${label} first name` : 'First name'}
            aria-invalid={firstError ? 'true' : undefined}
            className={inputClass(Boolean(firstError))}
          />
        </FlowField>

        <FlowField fieldKey={lastFieldKey} error={lastError}>
          <input
            type="text"
            value={lastName}
            onChange={onLastNameChange}
            onBlur={onLastNameBlur}
            placeholder={lastPlaceholder}
            autoComplete="family-name"
            aria-label={label ? `${label} last name` : 'Last name'}
            aria-invalid={lastError ? 'true' : undefined}
            className={inputClass(Boolean(lastError))}
          />
        </FlowField>
      </div>
    </div>
  );
}

function FlowPhoneRow({ countryCode, national, onCountryCodeChange, onNationalChange, onBlur, invalid, placeholder = 'WhatsApp number' }) {
  const codes = useMemo(() => getPhoneCountryCodes(), []);
  const normalizedCode = normalizeCountryCodeDigits(countryCode);
  const maxDigits = maxNationalDigits(normalizedCode);

  return (
    <div className="flex items-stretch gap-2.5" data-phone-row>
      <PhoneCodeSelect
        value={normalizedCode}
        options={codes}
        onChange={onCountryCodeChange}
        wrapperClassName={flowPhoneCodeWrapperCls}
        triggerClassName={`${flowPhoneCodeTriggerCls} ${invalid ? flowPhoneCodeErrorCls : ''}`.trim()}
      />
      <input
        type="tel"
        inputMode="numeric"
        maxLength={maxDigits}
        value={national || ''}
        onChange={(e) => onNationalChange(normalizePhoneDigits(e.target.value).slice(0, maxDigits))}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete="tel-national"
        aria-invalid={invalid ? 'true' : undefined}
        className={inputClass(Boolean(invalid), 'flex-1 min-w-0')}
      />
    </div>
  );
}

function VerifiedBadge({ label = 'Verified' }) {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-wide text-[#15803D] bg-[#DCFCE7] px-2 py-1 rounded-lg">
      <Check className="w-3 h-3" strokeWidth={3} /> {label}
    </span>
  );
}

/**
 * One verification block: destination line with an edit link, six OTP boxes
 * that submit as soon as the code is complete, and a throttled resend.
 */
export function OtpBlock({
  heading, destination, onEdit,
  otp, onOtpChange, verified, otpSent, onSend, onVerify,
  hideEdit = false,
  error,
  fieldKey,
  editLabel = 'Edit',
  resendLabel = 'Resend code',
  resendWaitLabel = (s) => `Resend code in ${s}s`,
  verifiedLabel = 'Verified',
}) {
  const [cooldown, setCooldown] = useState(otpSent ? RESEND_COOLDOWN_SECONDS : 0);
  const attemptedRef = useRef('');
  const wasSentRef = useRef(otpSent);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // The send fired as the user left the contact screen, so the cooldown starts
  // when it lands rather than when this block mounted.
  useEffect(() => {
    if (otpSent && !wasSentRef.current) setCooldown(RESEND_COOLDOWN_SECONDS);
    wasSentRef.current = otpSent;
  }, [otpSent]);

  useEffect(() => {
    if (verified) return;
    if (otp.length < 6) {
      attemptedRef.current = '';
      return;
    }
    if (attemptedRef.current === otp) return;
    attemptedRef.current = otp;
    // Pass the code explicitly — callers that only read a ref can race child→parent effects.
    Promise.resolve(onVerify(otp)).catch(() => {
      if (attemptedRef.current === otp) attemptedRef.current = '';
    });
  }, [otp, verified, onVerify]);

  const resend = async () => {
    attemptedRef.current = '';
    onOtpChange('');
    setCooldown(RESEND_COOLDOWN_SECONDS);
    await onSend();
  };

  return (
    <div
      className={`rounded-2xl border bg-white p-4 ${error ? 'border-[#FECACA]' : 'border-[#E8DDD4]'}`}
      style={{ colorScheme: 'light' }}
      data-flow-field={fieldKey || undefined}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B]">{heading}</p>
          <p className="mt-1 text-[14px] font-medium text-[#1A1A1A] truncate">{destination}</p>
        </div>
        {verified ? <VerifiedBadge label={verifiedLabel} /> : (
          !hideEdit && onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="text-[13px] font-semibold underline underline-offset-4 text-[#6B1428] flex-shrink-0"
            >
              {editLabel}
            </button>
          ) : null
        )}
      </div>

      {!verified && (
        <>
          <OtpBoxes
            value={otp}
            onChange={onOtpChange}
            label={heading}
            disabled={verified}
          />
          {error ? (
            <p className="mt-2 text-[13px] text-[#DC2626]" role="alert">{error}</p>
          ) : null}
          <div className="mt-3">
            <button
              type="button"
              onClick={resend}
              disabled={cooldown > 0}
              className="text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4"
            >
              {cooldown > 0 ? resendWaitLabel(cooldown) : resendLabel}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function RelationQuickPick({ profileFor, value, onSelect, error, lang = 'en' }) {
  const options = getCreatorRelationQuickOptions(profileFor);
  if (!options?.length) return null;
  const ui = RELATION_QUICK[normalizeCreatorSignupLang(lang)] || RELATION_QUICK.en;

  return (
    <FlowField label={ui.label} fieldKey="creatorRelation" error={error}>
      <div className="grid grid-cols-2 gap-2.5" role="group" aria-invalid={error ? 'true' : undefined}>
        {options.map((opt) => {
          const selected = value === opt;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onSelect(opt)}
              aria-pressed={selected}
              className={`rounded-2xl border px-2 py-3.5 text-[14px] font-semibold transition-all active:scale-[0.98] ${
                selected
                  ? 'border-[#6B1428] bg-[#6B1428] text-white shadow-[0_4px_14px_rgba(107,20,40,0.2)]'
                  : error
                    ? 'border-[#FECACA] bg-white text-[#1A1A1A]'
                    : 'border-[#E8DDD4] bg-white text-[#1A1A1A] hover:border-[#DACDC1]'
              }`}
            >
              {ui[opt] || opt}
            </button>
          );
        })}
      </div>
    </FlowField>
  );
}

/**
 * Renders only the fields belonging to the current Step 1 sub-screen.
 * `email` and `phone` are pre-bound by the caller to either the creator's or
 * the candidate's state, so this component never branches on that itself.
 */
export function AccountScreenFields({
  screen,
  phase = 'creator',
  f, set, patch,
  handleCandidateGenderChange,
  handleCreatorRelationQuickPick,
  passwordRegex,
  showPwd, showCPwd, setShowPwd, setShowCPwd,
  email, phone,
  onEditContact,
  whatsappSendError,
  onRetryWhatsApp,
  onChangeWhatsAppNumber,
  fieldErrors = {},
  onClearFieldError,
  onFieldBlur,
  lang = 'en',
}) {
  const isSelf = f.profileFor === 'Self';
  const isCreator = !isSelf && phase === 'creator';
  const resolvedLang = (!isSelf && lang === 'mr') ? 'mr' : 'en';
  const ui = COMMON_UI[resolvedLang];
  const applyPatch = patch || ((updates) => {
    Object.entries(updates).forEach(([key, value]) => set(key, value));
  });
  const clearError = (key) => onClearFieldError?.(key);
  const blurField = (key) => onFieldBlur?.(key);
  const childWho = childPlain(f.profileFor, f.profileForOther, resolvedLang);
  const childCap = capitalise(candidateLabel(f.profileFor, f.profileForOther));

  if (screen === 'identity') {
    if (isSelf) {
      return (
        <NameFields
          firstName={f.firstName}
          lastName={f.lastName}
          firstError={fieldErrors.firstName}
          lastError={fieldErrors.lastName}
          onFirstNameChange={(e) => {
            const value = e.target.value;
            clearError('firstName');
            applyPatch((prev) => ({
              firstName: value,
              name: joinPersonName(value, prev.lastName),
            }));
          }}
          onLastNameChange={(e) => {
            const value = e.target.value;
            clearError('lastName');
            applyPatch((prev) => ({
              lastName: value,
              name: joinPersonName(prev.firstName, value),
            }));
          }}
          onFirstNameBlur={() => blurField('firstName')}
          onLastNameBlur={() => blurField('lastName')}
          label="Your name"
          firstPlaceholder="First name"
          lastPlaceholder="Last name"
        />
      );
    }

    const creatorTitle = yourNameLabel(f.creatorRelation, resolvedLang);
    const candidateTitle = theirNameLabel(f.profileFor, f.profileForOther, resolvedLang);
    return (
      <>
        <RelationQuickPick
          profileFor={f.profileFor}
          value={f.creatorRelation}
          error={fieldErrors.creatorRelation}
          lang={resolvedLang}
          onSelect={(opt) => {
            clearError('creatorRelation');
            handleCreatorRelationQuickPick(opt);
          }}
        />

        <PersonSection
          who="you"
          title={creatorTitle}
          youLabel={ui.you}
          profileLabel={ui.profile}
        >
          <NameFields
            firstName={f.creatorFirstName}
            lastName={f.creatorLastName}
            firstFieldKey="creatorFirstName"
            lastFieldKey="creatorLastName"
            firstError={fieldErrors.creatorFirstName}
            lastError={fieldErrors.creatorLastName}
            onFirstNameChange={(e) => {
              const value = e.target.value;
              clearError('creatorFirstName');
              applyPatch((prev) => ({
                creatorFirstName: value,
                creatorName: joinPersonName(value, prev.creatorLastName),
              }));
            }}
            onLastNameChange={(e) => {
              const value = e.target.value;
              clearError('creatorLastName');
              applyPatch((prev) => ({
                creatorLastName: value,
                creatorName: joinPersonName(prev.creatorFirstName, value),
              }));
            }}
            onFirstNameBlur={() => blurField('creatorFirstName')}
            onLastNameBlur={() => blurField('creatorLastName')}
            firstPlaceholder={ui.yourFirstName}
            lastPlaceholder={ui.yourLastName}
          />
        </PersonSection>

        <PersonSection
          who="them"
          title={candidateTitle}
          youLabel={ui.you}
          profileLabel={ui.profile}
        >
          <NameFields
            firstName={f.firstName}
            lastName={f.lastName}
            firstError={fieldErrors.firstName}
            lastError={fieldErrors.lastName}
            onFirstNameChange={(e) => {
              const value = e.target.value;
              clearError('firstName');
              applyPatch((prev) => ({
                firstName: value,
                name: joinPersonName(value, prev.lastName),
              }));
            }}
            onLastNameChange={(e) => {
              const value = e.target.value;
              clearError('lastName');
              applyPatch((prev) => ({
                lastName: value,
                name: joinPersonName(prev.firstName, value),
              }));
            }}
            onFirstNameBlur={() => blurField('firstName')}
            onLastNameBlur={() => blurField('lastName')}
            firstPlaceholder={resolvedLang === 'mr' ? `${childWho} — नाव` : `${childCap}'s first name`}
            lastPlaceholder={resolvedLang === 'mr' ? `${childWho} — आडनाव` : `${childCap}'s last name`}
          />
        </PersonSection>
      </>
    );
  }

  if (screen === 'contact') {
    const showEmail = isSelf;
    const emailLabel = ui.yourEmail;
    const phoneLabel = isCreator || isSelf
      ? ui.yourWhatsapp
      : (resolvedLang === 'mr' ? `${childWho} यांचा WhatsApp` : `${childCap}'s WhatsApp`);
    const phoneHint = resolvedLang === 'mr'
      ? `${getWhatsAppFormatHint(phone.countryCode)}. फक्त WhatsApp (SMS नाही).`
      : `${getWhatsAppFormatHint(phone.countryCode)}. Codes are WhatsApp-only (no SMS).`;

    const fields = (
      <>
        {showEmail ? (
          <FlowField
            label={emailLabel}
            fieldKey="email"
            error={fieldErrors.email}
          >
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
              <input
                type="email"
                value={email.value}
                onChange={(e) => {
                  clearError('email');
                  email.onChange(e.target.value);
                }}
                onBlur={() => blurField('email')}
                placeholder="yourname@example.com"
                autoComplete="email"
                aria-invalid={fieldErrors.email ? 'true' : undefined}
                className={inputClass(Boolean(fieldErrors.email), 'pl-11')}
              />
            </div>
          </FlowField>
        ) : null}

        <FlowField
          label={phoneLabel}
          fieldKey="phone"
          error={fieldErrors.phone}
          hint={!fieldErrors.phone ? phoneHint : undefined}
        >
          <FlowPhoneRow
            countryCode={phone.countryCode}
            national={phone.national}
            onCountryCodeChange={(code) => {
              clearError('phone');
              phone.onCountryCodeChange(code);
            }}
            onNationalChange={(value) => {
              clearError('phone');
              phone.onNationalChange(value);
            }}
            onBlur={() => blurField('phone')}
            invalid={Boolean(fieldErrors.phone)}
            placeholder={ui.whatsapp}
          />
        </FlowField>
        {whatsappSendError ? (
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 space-y-2">
            <p className="text-[13px] text-[#B91C1C]">{whatsappSendError}</p>
            <div className="flex flex-wrap gap-2">
              {onRetryWhatsApp ? (
                <button
                  type="button"
                  onClick={onRetryWhatsApp}
                  className="min-h-9 px-3 rounded-xl text-xs font-semibold bg-[#6B1428] text-white"
                >
                  {resolvedLang === 'mr' ? 'पुन्हा प्रयत्न' : 'Retry'}
                </button>
              ) : null}
              {onChangeWhatsAppNumber ? (
                <button
                  type="button"
                  onClick={onChangeWhatsAppNumber}
                  className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B1428]"
                >
                  {resolvedLang === 'mr' ? 'दुसरा क्रमांक वापरा' : 'Try a different number'}
                </button>
              ) : null}
              <a
                href="mailto:support@waniconnect.com"
                className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B5344] inline-flex items-center"
              >
                {resolvedLang === 'mr' ? 'मदत' : 'Help'}
              </a>
            </div>
          </div>
        ) : null}
      </>
    );

    if (isSelf) return fields;

    return (
      <PersonSection
        who={isCreator ? 'you' : 'them'}
        youLabel={ui.you}
        profileLabel={ui.profile}
      >
        {fields}
      </PersonSection>
    );
  }

  if (screen === 'verify') {
    const editLabel = resolvedLang === 'mr' ? 'बदला' : 'Edit';
    const resendLabel = resolvedLang === 'mr' ? 'कोड पुन्हा पाठवा' : 'Resend code';
    const resendWaitLabel = resolvedLang === 'mr'
      ? (s) => `${s} सेकंदांत पुन्हा पाठवा`
      : (s) => `Resend code in ${s}s`;
    const verifiedLabel = resolvedLang === 'mr' ? 'तपासले' : 'Verified';
    return (
      <div className="space-y-4">
        <OtpBlock
          heading={resolvedLang === 'mr' ? 'WhatsApp कोड' : 'WhatsApp code'}
          destination={`+${normalizeCountryCodeDigits(phone.countryCode)} ${phone.national}`}
          onEdit={onEditContact}
          otp={phone.otp}
          onOtpChange={(value) => {
            clearError('phoneOtp');
            phone.onOtpChange(value);
          }}
          verified={phone.verified}
          otpSent={phone.otpSent}
          onSend={phone.onSend}
          onVerify={phone.onVerify}
          error={fieldErrors.phoneOtp}
          fieldKey="phoneOtp"
          editLabel={editLabel}
          resendLabel={resendLabel}
          resendWaitLabel={resendWaitLabel}
          verifiedLabel={verifiedLabel}
        />
        {whatsappSendError ? (
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 space-y-2">
            <p className="text-[13px] text-[#B91C1C]">{whatsappSendError}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onRetryWhatsApp} className="min-h-9 px-3 rounded-xl text-xs font-semibold bg-[#6B1428] text-white">
                {resolvedLang === 'mr' ? 'पुन्हा प्रयत्न' : 'Retry'}
              </button>
              <button type="button" onClick={onChangeWhatsAppNumber} className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B1428]">
                {resolvedLang === 'mr' ? 'दुसरा क्रमांक वापरा' : 'Try a different number'}
              </button>
              <a href="mailto:support@waniconnect.com" className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B5344] inline-flex items-center">
                {resolvedLang === 'mr' ? 'मदत' : 'Help'}
              </a>
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  if (screen === 'gender') {
    return (
      <GenderCards
        value={f.gender}
        error={fieldErrors.gender}
        ariaLabel={resolvedLang === 'mr' ? 'लिंग' : 'Gender'}
        onChange={(opt) => {
          clearError('gender');
          handleCandidateGenderChange(opt);
        }}
      />
    );
  }

  if (screen === 'dob') {
    const minAge = f.gender === 'Female' ? '18' : '21';
    return (
      <FlowField
        fieldKey="dob"
        error={fieldErrors.dob}
        hint={!fieldErrors.dob
          ? (resolvedLang === 'mr' ? `किमान वय: ${minAge} वर्षे` : `Minimum age: ${minAge} years`)
          : undefined}
      >
        <DobFields
          value={f.dob}
          invalid={Boolean(fieldErrors.dob)}
          onChange={(iso) => {
            clearError('dob');
            set('dob', iso);
          }}
          onBlur={() => blurField('dob')}
        />
      </FlowField>
    );
  }

  if (screen === 'height') {
    return (
      <FlowField fieldKey="height" error={fieldErrors.height}>
        <HeightFields
          value={f.height}
          invalid={Boolean(fieldErrors.height)}
          onChange={(height) => {
            clearError('height');
            set('height', height);
          }}
        />
      </FlowField>
    );
  }

  if (screen === 'maritalStatus') {
    return (
      <FlowField fieldKey="maritalStatus" error={fieldErrors.maritalStatus}>
        <div
          className="space-y-3"
          role="radiogroup"
          aria-label="Marital status"
          aria-invalid={fieldErrors.maritalStatus ? 'true' : undefined}
        >
          {MARITAL_STATUS_OPTIONS.map((opt) => (
            <FlowOptionCard
              key={opt}
              title={opt}
              selected={f.maritalStatus === opt}
              onSelect={() => {
                clearError('maritalStatus');
                set('maritalStatus', opt);
              }}
            />
          ))}
        </div>
      </FlowField>
    );
  }

  if (screen === 'location') {
    const locationPlaceholder = resolvedLang === 'mr'
      ? 'शहर शोधा'
      : (isSelf ? 'Type to search your city' : 'Type to search their city');
    const locationAria = resolvedLang === 'mr'
      ? 'सध्याचे शहर'
      : (isSelf ? 'Current city' : 'Their current city');
    return (
      <FlowField fieldKey="currentCity" error={fieldErrors.currentCity}>
        <CityAutocomplete
          value={f.currentCity || ''}
          placeholder={locationPlaceholder}
          ariaLabel={locationAria}
          popularOnly
          minChars={2}
          allowManualOther
          onManualOther={() => {
            clearError('currentCity');
            applyPatch({
              currentCity: 'Other',
              currentCityOther: '',
              currentState: 'Other',
              currentStateOther: '',
              currentCountry: 'Other',
              currentCountryOther: 'India',
              currentLatitude: null,
              currentLongitude: null,
            });
          }}
          onClear={() => {
            clearError('currentCity');
            applyPatch({
              currentCity: '',
              currentCityOther: '',
              currentState: '',
              currentStateOther: '',
              currentCountry: '',
              currentCountryOther: '',
              currentLatitude: null,
              currentLongitude: null,
            });
          }}
          onSelect={(location) => {
            clearError('currentCity');
            applyPatch({
              currentCity: location.city || '',
              currentCityOther: '',
              currentState: location.state || '',
              currentStateOther: '',
              currentCountry: location.country || '',
              currentCountryOther: '',
              currentLatitude: Number.isFinite(location.latitude) ? location.latitude : null,
              currentLongitude: Number.isFinite(location.longitude) ? location.longitude : null,
            });
          }}
        />
        {f.currentCity === 'Other' ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={f.currentCityOther || ''}
              onChange={(e) => {
                clearError('currentCity');
                applyPatch({ currentCityOther: e.target.value });
              }}
              placeholder={resolvedLang === 'mr' ? 'शहर / गाव' : 'City / town'}
              className={flowInputCls}
              aria-label="Other city"
            />
            <input
              type="text"
              value={f.currentStateOther || ''}
              onChange={(e) => applyPatch({ currentStateOther: e.target.value })}
              placeholder={resolvedLang === 'mr' ? 'राज्य' : 'State'}
              className={flowInputCls}
              aria-label="Other state"
            />
            <input
              type="text"
              value={f.currentCountryOther || ''}
              onChange={(e) => applyPatch({ currentCountryOther: e.target.value })}
              placeholder={resolvedLang === 'mr' ? 'देश' : 'Country'}
              className={flowInputCls}
              aria-label="Other country"
            />
          </div>
        ) : null}
      </FlowField>
    );
  }

  if (screen === 'password') {
    const inviteName = f.name || (resolvedLang === 'mr' ? 'उमेदवार' : 'the candidate');
    const invitePhone = f.phone || '';
    const passwordError = fieldErrors.password
      || (f.password && !passwordRegex.test(f.password)
        ? (resolvedLang === 'mr' ? 'पासवर्ड अजून अटी पूर्ण करत नाही.' : 'Password does not meet the requirements yet.')
        : null);
    const confirmError = fieldErrors.confirmPassword
      || (f.confirmPassword && f.password !== f.confirmPassword
        ? (resolvedLang === 'mr' ? 'दोन्ही पासवर्ड जुळत नाहीत.' : 'Passwords do not match.')
        : null);
    return (
      <>
        {isCreator && invitePhone ? (
          <div className="rounded-2xl border border-[#E8D5A3] bg-[#FFFBF5] px-4 py-4 space-y-2">
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#9A8470]">
              {resolvedLang === 'mr' ? 'पुढे काय होते' : 'What happens next'}
            </p>
            <p className="text-[15px] text-[#1A1A1A] leading-relaxed">
              {resolvedLang === 'mr' ? (
                <>
                  पूर्ण झाल्यावर आम्ही{' '}
                  <span className="font-semibold">{inviteName}</span>
                  {' '}यांना WhatsApp वर आमंत्रण पाठवू (
                  <span className="font-semibold">{invitePhone}</span>
                  ). ते स्वतःचे लॉगिन बनवतील. दोघेही प्रोफाइल अपडेट करू शकता — फक्त तेच मॅचशी चॅट करू शकतात.
                </>
              ) : (
                <>
                  After you finish, we&apos;ll WhatsApp an invite to{' '}
                  <span className="font-semibold">{inviteName}</span>
                  {' '}at <span className="font-semibold">{invitePhone}</span>
                  . They create their own login. Both of you can update the shared profile — only they can chat with matches.
                </>
              )}
            </p>
            {onEditContact ? (
              <button
                type="button"
                onClick={onEditContact}
                className="text-[13px] font-semibold text-[#6B1428] underline underline-offset-4"
              >
                {resolvedLang === 'mr' ? 'तुमचा संपर्क बदला' : 'Edit your contact details'}
              </button>
            ) : null}
          </div>
        ) : null}

        <FlowField
          label={ui.password}
          fieldKey="password"
          error={passwordError}
        >
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              type={showPwd ? 'text' : 'password'}
              value={f.password}
              onChange={(e) => {
                clearError('password');
                set('password', e.target.value);
              }}
              onBlur={() => blurField('password')}
              placeholder={ui.passwordPlaceholder}
              autoComplete="new-password"
              aria-invalid={passwordError ? 'true' : undefined}
              className={inputClass(Boolean(passwordError), 'pl-11 pr-12')}
            />
            <button
              type="button"
              onClick={() => setShowPwd((p) => !p)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A69384]"
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </FlowField>

        <FlowField
          label={ui.confirmPassword}
          fieldKey="confirmPassword"
          error={confirmError}
        >
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              type={showCPwd ? 'text' : 'password'}
              value={f.confirmPassword}
              onChange={(e) => {
                clearError('confirmPassword');
                set('confirmPassword', e.target.value);
              }}
              onBlur={() => blurField('confirmPassword')}
              placeholder={ui.confirmPlaceholder}
              autoComplete="new-password"
              aria-invalid={confirmError ? 'true' : undefined}
              className={inputClass(Boolean(confirmError), 'pl-11 pr-12')}
            />
            <button
              type="button"
              onClick={() => setShowCPwd((p) => !p)}
              aria-label={showCPwd ? 'Hide password' : 'Show password'}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A69384]"
            >
              {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </FlowField>
      </>
    );
  }

  return null;
}
