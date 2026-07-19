import { Mail } from 'lucide-react';
import { PhoneInput } from './PhoneInput';

const verifyBtnCls = 'rounded-lg bg-[#6C5CE7] px-3 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity';
const verifiedCls = 'text-xs font-semibold text-[#16A34A]';

const sendBtnByAccent = {
  email: 'rounded-lg border border-[#6C5CE7] bg-[#6C5CE7] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity',
  emailMobile: 'rounded-lg border border-[#2563EB] bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity',
  whatsapp: 'rounded-lg border border-[#25D366] bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#128C7E] hover:border-[#128C7E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors',
};

function FieldLabel({ children, verified, verifiedText = 'Verified' }) {
  return (
    <label className="block text-xs font-semibold text-[#374151] mb-1.5">
      {children}
      {' '}
      <span className="text-[#EF4444]">*</span>
      {verified && <span className={`ml-2 ${verifiedCls}`}>✓ {verifiedText}</span>}
    </label>
  );
}

/** Single row below the contact input: Send, or Resend + OTP + Verify together. */
function OtpActionRow({
  otpSent,
  otp,
  onOtpChange,
  onSend,
  onVerify,
  disabled,
  sendLabel = 'Send OTP',
  resendLabel = 'Resend OTP',
  compact = false,
  accent = 'email',
}) {
  const sendBtnCls = accent === 'whatsapp'
    ? sendBtnByAccent.whatsapp
    : (compact ? sendBtnByAccent.emailMobile : sendBtnByAccent.email);
  const otpCls = compact
    ? 'flex-1 min-w-0 py-3.5 px-4 rounded-xl border border-[#E5E7EB] text-base bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10'
    : 'h-10 flex-1 min-w-0 rounded-lg border border-[#E5E7EB] px-3 text-sm bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10';

  if (!otpSent) {
    return (
      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={onSend} disabled={disabled} className={sendBtnCls}>
          {sendLabel}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-2 flex items-center gap-2">
      <button type="button" onClick={onSend} disabled={disabled} className={`${sendBtnCls} flex-shrink-0`}>
        {resendLabel}
      </button>
      <input
        type="text"
        inputMode="numeric"
        maxLength={6}
        value={otp}
        onChange={onOtpChange}
        placeholder="Enter 6-digit OTP"
        aria-label="One-time password"
        className={otpCls}
      />
      <button
        type="button"
        onClick={onVerify}
        disabled={otp.length !== 6}
        className={`${verifyBtnCls} flex-shrink-0`}
      >
        Verify OTP
      </button>
    </div>
  );
}

export function EmailOtpVerifyField({
  label = 'Email Address',
  email,
  onEmailChange,
  isValidEmail,
  otpSent,
  otp,
  onOtpChange,
  verified,
  onSend,
  onVerify,
  inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all',
  size = 'desktop',
}) {
  const iconLeft = size === 'mobile' ? 'left-4' : 'left-3.5';
  const inputPad = size === 'mobile' ? 'pl-11' : 'pl-10';
  const compact = size === 'mobile';
  const canSend = isValidEmail(email);

  return (
    <div>
      <FieldLabel verified={verified} verifiedText="Email verified">{label}</FieldLabel>
      <div className="relative">
        <Mail className={`absolute ${iconLeft} top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none`} />
        <input
          type="email"
          value={email}
          onChange={onEmailChange}
          placeholder="you@example.com"
          className={`${inputCls} ${inputPad}`}
        />
      </div>
      {email && !canSend && (
        <p className="mt-1 text-xs text-[#EF4444]">Please enter a valid email address.</p>
      )}
      {!verified && (
        <OtpActionRow
          otpSent={otpSent}
          otp={otp}
          onOtpChange={onOtpChange}
          onSend={onSend}
          onVerify={onVerify}
          disabled={!canSend}
          sendLabel="Send OTP"
          resendLabel="Resend OTP"
          compact={compact}
          accent="email"
        />
      )}
    </div>
  );
}

export function PhoneOtpVerifyField({
  label = 'Phone Number',
  countryCode,
  nationalNumber,
  onCountryCodeChange,
  onNationalNumberChange,
  isValidNationalPhone,
  otpSent,
  otp,
  onOtpChange,
  verified,
  onSend,
  onVerify,
  showOtp = true,
  size = 'desktop',
}) {
  const valid = isValidNationalPhone(nationalNumber, countryCode);
  const compact = size === 'mobile';

  if (!showOtp) {
    return (
      <div>
        <FieldLabel verified={false}>{label}</FieldLabel>
        <PhoneInput
          countryCode={countryCode}
          nationalNumber={nationalNumber}
          onCountryCodeChange={onCountryCodeChange}
          onNationalNumberChange={onNationalNumberChange}
          placeholder="Phone number"
        />
        {nationalNumber && !valid && (
          <p className="mt-1 text-xs text-[#EF4444]">Please enter a valid phone number.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <FieldLabel verified={verified} verifiedText="WhatsApp verified">{label}</FieldLabel>
      <PhoneInput
        countryCode={countryCode}
        nationalNumber={nationalNumber}
        onCountryCodeChange={onCountryCodeChange}
        onNationalNumberChange={onNationalNumberChange}
        placeholder="Phone number"
      />
      {nationalNumber && !valid && (
        <p className="mt-1 text-xs text-[#EF4444]">Please enter a valid phone number.</p>
      )}
      {!verified && (
        <OtpActionRow
          otpSent={otpSent}
          otp={otp}
          onOtpChange={onOtpChange}
          onSend={onSend}
          onVerify={onVerify}
          disabled={!valid}
          sendLabel="Send WhatsApp OTP"
          resendLabel="Resend WhatsApp OTP"
          compact={compact}
          accent="whatsapp"
        />
      )}
    </div>
  );
}
