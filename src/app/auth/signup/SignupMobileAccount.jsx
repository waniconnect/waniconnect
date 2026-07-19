import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { PhoneInput } from '../../components/PhoneInput';
import { EmailOtpVerifyField, PhoneOtpVerifyField } from '../../components/ContactOtpVerify';
import { MobileFieldLabel, MobileLockedField, mobileInputCls } from './SignupMobile';
import { GENDER_OPTIONS, TITLES } from '../../../config/constants';

function TitleSelect({ value, onChange }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[88px] flex-shrink-0 h-[52px] rounded-xl text-base">
        <SelectValue placeholder="Title" />
      </SelectTrigger>
      <SelectContent>
        {TITLES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function GenderPills({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {GENDER_OPTIONS.map((opt) => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`flex-1 min-w-[100px] py-3 rounded-xl text-sm font-semibold border transition-all ${
            value === opt
              ? 'bg-[#2563EB] border-[#2563EB] text-white'
              : 'bg-white border-[#E5E7EB] text-[#374151]'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function PasswordFields({
  password, confirmPassword, showPwd, showCPwd,
  onPasswordChange, onConfirmChange, togglePwd, toggleCPwd,
  passwordRegex,
}) {
  return (
    <>
      <div>
        <MobileFieldLabel>Login Password</MobileFieldLabel>
        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
          <input
            type={showPwd ? 'text' : 'password'}
            value={password}
            onChange={onPasswordChange}
            placeholder="Create a strong password"
            className={`${mobileInputCls} pl-11 pr-11`}
          />
          <button type="button" onClick={togglePwd} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-[#6B7280]">At least 6 letters, 1 number, and 1 special character.</p>
        {password && !passwordRegex.test(password) && (
          <p className="mt-1 text-xs text-[#EF4444]">Password does not meet requirements.</p>
        )}
      </div>
      <div>
        <MobileFieldLabel>Confirm Password</MobileFieldLabel>
        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
          <input
            type={showCPwd ? 'text' : 'password'}
            value={confirmPassword}
            onChange={onConfirmChange}
            placeholder="Re-enter password"
            className={`${mobileInputCls} pl-11 pr-11`}
          />
          <button type="button" onClick={toggleCPwd} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
            {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {confirmPassword && password !== confirmPassword && (
          <p className="mt-1 text-xs text-[#EF4444]">Passwords do not match.</p>
        )}
      </div>
    </>
  );
}

function relationLabelForProfile(profileFor, profileForOther) {
  if (profileFor === 'Son') return { label: 'Relationship to Son', value: 'Parent or Guardian' };
  if (profileFor === 'Daughter') return { label: 'Relationship to Daughter', value: 'Parent or Guardian' };
  if (profileFor === 'Brother') return { label: 'Relationship to Brother', value: 'Sibling / Guardian' };
  if (profileFor === 'Sister') return { label: 'Relationship to Sister', value: 'Sibling / Guardian' };
  if (profileFor === 'Other') return { label: 'Your Relation', value: profileForOther || 'Well-wisher' };
  return null;
}

function CreatorForm({
  f, set, lockedRelation, filteredCreatorRelationOptions,
  handleCreatorTitleChange, handleCreatorGenderChange,
  isValidEmail, isValidNationalPhone, passwordRegex,
  showPwd, showCPwd, setShowPwd, setShowCPwd,
  creatorEmailOtpSent, creatorEmailOtp, creatorEmailVerified,
  handleCreatorOtpSend, handleCreatorOtpVerify, setCreatorEmailOtp,
  setCreatorEmailVerified, setCreatorEmailOtpSent,
  creatorPhoneOtpSent, creatorPhoneOtp, creatorPhoneVerified,
  handleCreatorPhoneOtpSend, handleCreatorPhoneOtpVerify, setCreatorPhoneOtp,
  setCreatorPhoneVerified, setCreatorPhoneOtpSent,
  profileForLabel, onChangeProfileFor,
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-[#6B7280]">
          Profile for: <span className="font-semibold text-[#1A1A1A]">{profileForLabel}</span>
        </p>
        <button type="button" onClick={onChangeProfileFor} className="text-sm font-semibold text-[#2563EB]">
          Change
        </button>
      </div>

      <p className="text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] rounded-lg px-3 py-2 text-center">
        Step 1 of 2 — Your details (creator)
      </p>

      <div>
        <MobileFieldLabel>Full Name</MobileFieldLabel>
        <div className="flex gap-2">
          <TitleSelect value={f.creatorTitle} onChange={handleCreatorTitleChange} />
          <div className="relative flex-1">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              type="text"
              value={f.creatorName}
              onChange={(e) => set('creatorName', e.target.value)}
              placeholder="Your full name"
              className={`${mobileInputCls} pl-11`}
            />
          </div>
        </div>
      </div>

      <EmailOtpVerifyField
        label="Your Email ID"
        size="mobile"
        inputCls={mobileInputCls}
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
      />

      <PhoneOtpVerifyField
        label="Your Phone Number"
        size="mobile"
        inputCls={mobileInputCls}
        countryCode={f.creatorPhoneCountryCode}
        nationalNumber={f.creatorPhone}
        onCountryCodeChange={(v) => {
          set('creatorPhoneCountryCode', v);
          setCreatorPhoneVerified(false);
          setCreatorPhoneOtp('');
          setCreatorPhoneOtpSent(false);
        }}
        onNationalNumberChange={(v) => {
          set('creatorPhone', v);
          setCreatorPhoneVerified(false);
          setCreatorPhoneOtp('');
          setCreatorPhoneOtpSent(false);
        }}
        isValidNationalPhone={isValidNationalPhone}
        otpSent={creatorPhoneOtpSent}
        otp={creatorPhoneOtp}
        onOtpChange={(e) => setCreatorPhoneOtp(e.target.value.replace(/\D/g, ''))}
        verified={creatorPhoneVerified}
        onSend={handleCreatorPhoneOtpSend}
        onVerify={handleCreatorPhoneOtpVerify}
      />

      {lockedRelation ? (
        <MobileLockedField label={lockedRelation.label} value={lockedRelation.value} />
      ) : (
        <div>
          <MobileFieldLabel>Your Relation to Candidate</MobileFieldLabel>
          <Select value={f.creatorRelation} onValueChange={(v) => set('creatorRelation', v)}>
            <SelectTrigger className={`${mobileInputCls} h-[52px]`}><SelectValue placeholder="Select relation" /></SelectTrigger>
            <SelectContent>
              {filteredCreatorRelationOptions.map((o) => (
                <SelectItem key={o} value={o}>{o}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div>
        <MobileFieldLabel>Gender</MobileFieldLabel>
        <GenderPills value={f.creatorGender} onChange={handleCreatorGenderChange} />
      </div>

      <PasswordFields
        password={f.password}
        confirmPassword={f.confirmPassword}
        showPwd={showPwd}
        showCPwd={showCPwd}
        onPasswordChange={(e) => set('password', e.target.value)}
        onConfirmChange={(e) => set('confirmPassword', e.target.value)}
        togglePwd={() => setShowPwd((p) => !p)}
        toggleCPwd={() => setShowCPwd((p) => !p)}
        passwordRegex={passwordRegex}
      />
    </section>
  );
}

function CandidateForm({
  f, set, isSelf, profileForLabel,
  handleCandidateTitleChange, handleCandidateGenderChange,
  isValidEmail, isValidNationalPhone, passwordRegex, candidateDobMax,
  showPwd, showCPwd, setShowPwd, setShowCPwd,
  candidateEmailOtpSent, candidateEmailOtp, candidateEmailVerified,
  handleCandidateOtpSend, handleCandidateOtpVerify, setCandidateEmailOtp,
  setCandidateEmailVerified, setCandidateEmailOtpSent,
  candidatePhoneOtpSent, candidatePhoneOtp, candidatePhoneVerified,
  handleCandidatePhoneOtpSend, handleCandidatePhoneOtpVerify, setCandidatePhoneOtp,
  setCandidatePhoneVerified, setCandidatePhoneOtpSent,
  creatorName,
}) {
  return (
    <section className="space-y-4">
      {!isSelf && (
        <>
          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-4 py-3">
            <p className="text-sm text-[#15803D] font-medium">
              Creator details saved{creatorName ? ` (${creatorName})` : ''}.
            </p>
            <p className="text-xs text-[#166534] mt-1">Now enter the candidate's information below.</p>
          </div>
          <p className="text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] rounded-lg px-3 py-2 text-center">
            Step 2 of 2 — {profileForLabel}'s details
          </p>
        </>
      )}

      <div>
        <MobileFieldLabel>Full Name</MobileFieldLabel>
        <div className="flex gap-2">
          <TitleSelect value={f.nameTitle} onChange={handleCandidateTitleChange} />
          <div className="relative flex-1">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              type="text"
              value={f.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder={isSelf ? 'Your full name' : "Candidate's full name"}
              className={`${mobileInputCls} pl-11`}
            />
          </div>
        </div>
      </div>

      {isSelf ? (
        <>
          <EmailOtpVerifyField
            size="mobile"
            inputCls={mobileInputCls}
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
          />
          <PhoneOtpVerifyField
            size="mobile"
            inputCls={mobileInputCls}
            countryCode={f.phoneCountryCode}
            nationalNumber={f.phone}
            onCountryCodeChange={(v) => {
              set('phoneCountryCode', v);
              setCandidatePhoneVerified(false);
              setCandidatePhoneOtp('');
              setCandidatePhoneOtpSent(false);
            }}
            onNationalNumberChange={(v) => {
              set('phone', v);
              setCandidatePhoneVerified(false);
              setCandidatePhoneOtp('');
              setCandidatePhoneOtpSent(false);
            }}
            isValidNationalPhone={isValidNationalPhone}
            otpSent={candidatePhoneOtpSent}
            otp={candidatePhoneOtp}
            onOtpChange={(e) => setCandidatePhoneOtp(e.target.value.replace(/\D/g, ''))}
            verified={candidatePhoneVerified}
            onSend={handleCandidatePhoneOtpSend}
            onVerify={handleCandidatePhoneOtpVerify}
          />
        </>
      ) : (
        <>
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 space-y-2">
            <MobileFieldLabel>Email for invite</MobileFieldLabel>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
              <input
                type="email"
                value={f.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="candidate@email.com"
                className={`${mobileInputCls} pl-11`}
              />
            </div>
            {f.email && !isValidEmail(f.email) && (
              <p className="text-xs text-[#EF4444]">Please enter a valid email.</p>
            )}
            <p className="text-xs text-[#6B7280]">Invite will be sent to this email.</p>
          </div>
          <PhoneOtpVerifyField
            size="mobile"
            countryCode={f.phoneCountryCode}
            nationalNumber={f.phone}
            onCountryCodeChange={(v) => set('phoneCountryCode', v)}
            onNationalNumberChange={(v) => set('phone', v)}
            isValidNationalPhone={isValidNationalPhone}
            showOtp={false}
          />
        </>
      )}

      <div>
        <MobileFieldLabel>Gender</MobileFieldLabel>
        <GenderPills value={f.gender} onChange={handleCandidateGenderChange} />
      </div>

      <div>
        <MobileFieldLabel>Date of Birth</MobileFieldLabel>
        <input
          type="date"
          value={f.dob}
          onChange={(e) => set('dob', e.target.value)}
          max={candidateDobMax}
          className={mobileInputCls}
        />
        <p className="mt-1.5 text-xs text-[#6B7280]">
          Minimum age: {f.gender === 'Female' ? '18' : '21'} years
        </p>
      </div>

      {isSelf && (
        <PasswordFields
          password={f.password}
          confirmPassword={f.confirmPassword}
          showPwd={showPwd}
          showCPwd={showCPwd}
          onPasswordChange={(e) => set('password', e.target.value)}
          onConfirmChange={(e) => set('confirmPassword', e.target.value)}
          togglePwd={() => setShowPwd((p) => !p)}
          toggleCPwd={() => setShowCPwd((p) => !p)}
          passwordRegex={passwordRegex}
        />
      )}
    </section>
  );
}

export function MobileAccountStep({
  phase = 'creator',
  f, set,
  profileForLabel,
  filteredCreatorRelationOptions,
  handleCreatorTitleChange, handleCreatorGenderChange,
  handleCandidateTitleChange, handleCandidateGenderChange,
  isValidEmail, isValidNationalPhone, passwordRegex, candidateDobMax,
  showPwd, showCPwd, setShowPwd, setShowCPwd,
  creatorEmailOtpSent, creatorEmailOtp, creatorEmailVerified,
  handleCreatorOtpSend, handleCreatorOtpVerify, setCreatorEmailOtp,
  setCreatorEmailVerified, setCreatorEmailOtpSent,
  candidateEmailOtpSent, candidateEmailOtp, candidateEmailVerified,
  handleCandidateOtpSend, handleCandidateOtpVerify, setCandidateEmailOtp,
  setCandidateEmailVerified, setCandidateEmailOtpSent,
  candidatePhoneOtpSent, candidatePhoneOtp, candidatePhoneVerified,
  handleCandidatePhoneOtpSend, handleCandidatePhoneOtpVerify, setCandidatePhoneOtp,
  setCandidatePhoneVerified, setCandidatePhoneOtpSent,
  creatorPhoneOtpSent, creatorPhoneOtp, creatorPhoneVerified,
  handleCreatorPhoneOtpSend, handleCreatorPhoneOtpVerify, setCreatorPhoneOtp,
  setCreatorPhoneVerified, setCreatorPhoneOtpSent,
  onChangeProfileFor,
}) {
  const isSelf = f.profileFor === 'Self';
  const lockedRelation = !isSelf ? relationLabelForProfile(f.profileFor, f.profileForOther) : null;

  if (isSelf) {
    return (
      <div className="lg:hidden">
        <CandidateForm
          f={f}
          set={set}
          isSelf
          profileForLabel={profileForLabel}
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
        />
      </div>
    );
  }

  return (
    <div className="lg:hidden">
      {phase === 'creator' ? (
        <CreatorForm
          f={f}
          set={set}
          lockedRelation={lockedRelation}
          filteredCreatorRelationOptions={filteredCreatorRelationOptions}
          handleCreatorTitleChange={handleCreatorTitleChange}
          handleCreatorGenderChange={handleCreatorGenderChange}
          isValidEmail={isValidEmail}
          isValidNationalPhone={isValidNationalPhone}
          passwordRegex={passwordRegex}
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
          creatorPhoneOtpSent={creatorPhoneOtpSent}
          creatorPhoneOtp={creatorPhoneOtp}
          creatorPhoneVerified={creatorPhoneVerified}
          handleCreatorPhoneOtpSend={handleCreatorPhoneOtpSend}
          handleCreatorPhoneOtpVerify={handleCreatorPhoneOtpVerify}
          setCreatorPhoneOtp={setCreatorPhoneOtp}
          setCreatorPhoneVerified={setCreatorPhoneVerified}
          setCreatorPhoneOtpSent={setCreatorPhoneOtpSent}
          profileForLabel={profileForLabel}
          onChangeProfileFor={onChangeProfileFor}
        />
      ) : (
        <CandidateForm
          f={f}
          set={set}
          isSelf={false}
          profileForLabel={profileForLabel}
          creatorName={f.creatorName}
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
        />
      )}
    </div>
  );
}
