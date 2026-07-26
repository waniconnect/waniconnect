import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { PhoneCodeSelect } from '../../components/PhoneInput';
import { TitleSelect } from '../../components/TitleSelect';
import { getPhoneCountryCodes, normalizeCountryCodeDigits, normalizePhoneDigits, getWhatsAppFormatHint } from '../../utils/phoneData';
import {
  DobFields, FlowField, FlowOptionCard, OtpBoxes, flowInputCls,
  flowPhoneCodeTriggerCls, flowPhoneCodeWrapperCls,
  getCreatorRelationQuickOptions, getPairedNameLabels,
} from './SignupFlowShell';
import { GENDER_OPTIONS } from '../../../config/constants';

const RESEND_COOLDOWN_SECONDS = 30;

function maxNationalDigits(countryCode) {
  return Math.max(4, 15 - normalizeCountryCodeDigits(countryCode).length);
}

function GenderCards({ value, onChange, suggestedFromTitle }) {
  return (
    <div className="space-y-3">
      {suggestedFromTitle && value === suggestedFromTitle && (
        <p className="inline-flex items-center rounded-lg bg-[#F8ECEF] px-2.5 py-1 text-[12px] font-semibold text-[#6B1428]">
          Suggested from title · editable
        </p>
      )}
      <div
        className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3"
        role="radiogroup"
        aria-label="Gender"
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
    </div>
  );
}

function NameFields({
  title, titleOther, name,
  onTitleChange, onTitleOtherChange, onNameChange,
  label, placeholder,
}) {
  return (
    <>
      <FlowField label={label}>
        <div className="flex items-stretch gap-2.5">
          <TitleSelect
            variant="flow"
            includeOther
            value={title}
            onChange={onTitleChange}
          />
          <div className="relative flex-1 min-w-0">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              type="text"
              value={name}
              onChange={onNameChange}
              placeholder={placeholder}
              autoComplete="name"
              className={`${flowInputCls} pl-11`}
            />
          </div>
        </div>
      </FlowField>

      {title === 'Other' && (
        <FlowField label="Please specify the title">
          <input
            type="text"
            value={titleOther}
            onChange={onTitleOtherChange}
            placeholder="e.g. Adv."
            className={flowInputCls}
          />
        </FlowField>
      )}
    </>
  );
}

function FlowPhoneRow({ countryCode, national, onCountryCodeChange, onNationalChange }) {
  const codes = useMemo(() => getPhoneCountryCodes(), []);
  const normalizedCode = normalizeCountryCodeDigits(countryCode);
  const maxDigits = maxNationalDigits(normalizedCode);

  return (
    <div className="flex items-stretch gap-2.5">
      <PhoneCodeSelect
        value={normalizedCode}
        options={codes}
        onChange={onCountryCodeChange}
        wrapperClassName={flowPhoneCodeWrapperCls}
        triggerClassName={flowPhoneCodeTriggerCls}
      />
      <input
        type="tel"
        inputMode="numeric"
        maxLength={maxDigits}
        value={national || ''}
        onChange={(e) => onNationalChange(normalizePhoneDigits(e.target.value).slice(0, maxDigits))}
        placeholder="WhatsApp number"
        autoComplete="tel-national"
        className={`${flowInputCls} flex-1 min-w-0`}
      />
    </div>
  );
}

function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-wide text-[#15803D] bg-[#DCFCE7] px-2 py-1 rounded-lg">
      <Check className="w-3 h-3" strokeWidth={3} /> Verified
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
    onVerify();
  }, [otp, verified, onVerify]);

  const resend = async () => {
    attemptedRef.current = '';
    onOtpChange('');
    setCooldown(RESEND_COOLDOWN_SECONDS);
    await onSend();
  };

  return (
    <div
      className="rounded-2xl border border-[#E8DDD4] bg-white p-4"
      style={{ colorScheme: 'light' }}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B]">{heading}</p>
          <p className="mt-1 text-[14px] font-medium text-[#1A1A1A] truncate">{destination}</p>
        </div>
        {verified ? <VerifiedBadge /> : (
          !hideEdit && onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="text-[13px] font-semibold underline underline-offset-4 text-[#6B1428] flex-shrink-0"
            >
              Edit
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
          <div className="mt-3">
            <button
              type="button"
              onClick={resend}
              disabled={cooldown > 0}
              className="text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4"
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function RelationQuickPick({ profileFor, value, onSelect }) {
  const options = getCreatorRelationQuickOptions(profileFor);
  if (!options?.length) return null;

  return (
    <FlowField label="You are the">
      <div className="grid grid-cols-3 gap-2.5">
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
                  : 'border-[#E8DDD4] bg-white text-[#1A1A1A] hover:border-[#DACDC1]'
              }`}
            >
              {opt}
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
  f, set,
  handleCreatorTitleChange,
  handleCandidateTitleChange, handleCandidateGenderChange,
  handleCreatorRelationQuickPick,
  passwordRegex,
  showPwd, showCPwd, setShowPwd, setShowCPwd,
  email, phone,
  onEditContact,
  candidateTitleGender,
  whatsappSendError,
  onRetryWhatsApp,
  onChangeWhatsAppNumber,
}) {
  const isSelf = f.profileFor === 'Self';
  const isCreator = !isSelf && phase === 'creator';
  const pairedLabels = getPairedNameLabels(f.profileFor, f.profileForOther, f.creatorRelation);

  if (screen === 'identity') {
    if (isSelf) {
      return (
        <NameFields
          title={f.nameTitle}
          titleOther={f.nameTitleOther}
          name={f.name}
          onTitleChange={handleCandidateTitleChange}
          onTitleOtherChange={(e) => set('nameTitleOther', e.target.value)}
          onNameChange={(e) => set('name', e.target.value)}
          label="Full name"
          placeholder="Your full name"
        />
      );
    }

    // Non-Self: both names on one screen with contextual labels.
    return (
      <>
        <RelationQuickPick
          profileFor={f.profileFor}
          value={f.creatorRelation}
          onSelect={handleCreatorRelationQuickPick}
        />

        <NameFields
          title={f.creatorTitle}
          titleOther={f.creatorTitleOther}
          name={f.creatorName}
          onTitleChange={handleCreatorTitleChange}
          onTitleOtherChange={(e) => set('creatorTitleOther', e.target.value)}
          onNameChange={(e) => set('creatorName', e.target.value)}
          label={pairedLabels.creator}
          placeholder={pairedLabels.creator}
        />

        <div className="h-px bg-[#E8DDD4]" aria-hidden />

        <NameFields
          title={f.nameTitle}
          titleOther={f.nameTitleOther}
          name={f.name}
          onTitleChange={handleCandidateTitleChange}
          onTitleOtherChange={(e) => set('nameTitleOther', e.target.value)}
          onNameChange={(e) => set('name', e.target.value)}
          label={pairedLabels.candidate}
          placeholder={pairedLabels.candidate}
        />
      </>
    );
  }

  if (screen === 'contact') {
    return (
      <>
        <FlowField label={isCreator || isSelf ? 'Email address' : `${pairedLabels.candidate.replace(/ name$/i, '')} email`}>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              type="email"
              value={email.value}
              onChange={(e) => email.onChange(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              className={`${flowInputCls} pl-11`}
            />
          </div>
        </FlowField>

        <FlowField
          label={isCreator || isSelf ? 'WhatsApp number' : `${pairedLabels.candidate.replace(/ name$/i, '')} WhatsApp`}
          hint={`${getWhatsAppFormatHint(phone.countryCode)}. Codes are WhatsApp-only (no SMS).`}
        >
          <FlowPhoneRow
            countryCode={phone.countryCode}
            national={phone.national}
            onCountryCodeChange={phone.onCountryCodeChange}
            onNationalChange={phone.onNationalChange}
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
                  Retry
                </button>
              ) : null}
              {onChangeWhatsAppNumber ? (
                <button
                  type="button"
                  onClick={onChangeWhatsAppNumber}
                  className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B1428]"
                >
                  Try a different number
                </button>
              ) : null}
              <a
                href="mailto:support@waniconnect.com"
                className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B5344] inline-flex items-center"
              >
                Help
              </a>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  if (screen === 'verify') {
    return (
      <div className="space-y-4">
        <OtpBlock
          heading="Email code"
          destination={email.value}
          onEdit={onEditContact}
          otp={email.otp}
          onOtpChange={email.onOtpChange}
          verified={email.verified}
          otpSent={email.otpSent}
          onSend={email.onSend}
          onVerify={email.onVerify}
        />
        <OtpBlock
          heading="WhatsApp code"
          destination={`+${normalizeCountryCodeDigits(phone.countryCode)} ${phone.national}`}
          onEdit={onEditContact}
          otp={phone.otp}
          onOtpChange={phone.onOtpChange}
          verified={phone.verified}
          otpSent={phone.otpSent}
          onSend={phone.onSend}
          onVerify={phone.onVerify}
        />
        {whatsappSendError ? (
          <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 space-y-2">
            <p className="text-[13px] text-[#B91C1C]">{whatsappSendError}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onRetryWhatsApp} className="min-h-9 px-3 rounded-xl text-xs font-semibold bg-[#6B1428] text-white">
                Retry
              </button>
              <button type="button" onClick={onChangeWhatsAppNumber} className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B1428]">
                Try a different number
              </button>
              <a href="mailto:support@waniconnect.com" className="min-h-9 px-3 rounded-xl text-xs font-semibold border border-[#E8DDD4] text-[#6B5344] inline-flex items-center">
                Help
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
        onChange={handleCandidateGenderChange}
        suggestedFromTitle={candidateTitleGender}
      />
    );
  }

  if (screen === 'dob') {
    return (
      <FlowField hint={`Minimum age: ${f.gender === 'Female' ? '18' : '21'} years`}>
        <DobFields value={f.dob} onChange={(iso) => set('dob', iso)} />
      </FlowField>
    );
  }

  if (screen === 'password') {
    const inviteName = f.name || 'the candidate';
    const inviteEmail = f.email || '';
    return (
      <>
        {isCreator && inviteEmail ? (
          <div className="rounded-2xl border border-[#E8DDD4] bg-[#FFF9F5] px-4 py-4 space-y-2">
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B]">Invitation preview</p>
            <p className="text-[15px] text-[#1A1A1A] leading-relaxed">
              After you create this account, you can send an invitation to{' '}
              <span className="font-semibold">{inviteName}</span> at{' '}
              <span className="font-semibold">{inviteEmail}</span> from Home. After they create their login,
              both of you can access and update the same profile. Only {inviteName} can chat with matches.
            </p>
            {onEditContact ? (
              <button
                type="button"
                onClick={onEditContact}
                className="text-[13px] font-semibold text-[#6B1428] underline underline-offset-4"
              >
                Edit creator contact
              </button>
            ) : null}
          </div>
        ) : null}

        <FlowField
          label="Password"
          error={f.password && !passwordRegex.test(f.password) ? 'Password does not meet the requirements yet.' : null}
        >
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              type={showPwd ? 'text' : 'password'}
              value={f.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder="Create a strong password"
              autoComplete="new-password"
              className={`${flowInputCls} pl-11 pr-12`}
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
          label="Confirm password"
          error={f.confirmPassword && f.password !== f.confirmPassword ? 'Passwords do not match.' : null}
        >
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
            <input
              type={showCPwd ? 'text' : 'password'}
              value={f.confirmPassword}
              onChange={(e) => set('confirmPassword', e.target.value)}
              placeholder="Re-enter password"
              autoComplete="new-password"
              className={`${flowInputCls} pl-11 pr-12`}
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
