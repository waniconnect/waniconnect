import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  CheckCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  forgotPassword,
  resetPassword as resetPasswordApi,
} from '../../services/authService';
import {
  isValidNationalPhone,
  PhoneCodeSelect,
} from '../components/PhoneInput';
import { getPhoneCountryCodes, normalizePhoneDigits } from '../utils/phoneData';
import {
  FlowField, FlowScreen, OtpBoxes, flowInputCls, flowPhoneCodeTriggerCls, flowPhoneCodeWrapperCls,
} from './signup/SignupFlowShell';
import { formatWhatsAppOtpError } from '../utils/whatsappOtpErrors';
import { useTurnstileCaptcha } from './TurnstileWidget';

const phoneCountryCodes = getPhoneCountryCodes();

const RECOVERY_HIGHLIGHTS = [
  {
    icon: KeyRound,
    title: 'One-time verification',
    description: 'Your recovery code expires automatically.',
  },
  {
    icon: ShieldCheck,
    title: 'Protected at every step',
    description: 'Your account details remain private.',
  },
  {
    icon: Sparkles,
    title: 'Continue your journey',
    description: 'Return to your matches without losing progress.',
  },
];

function isValidEmailAddress(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

function maskEmailAddress(value) {
  const [local, domain] = String(value || '').trim().split('@');
  if (!local || !domain) return value;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}

function maskPhoneNumber(countryCode, value) {
  const digits = normalizePhoneDigits(value);
  if (digits.length <= 4) return `+${countryCode} ${digits}`;
  if (digits.length === 5) return `+${countryCode} ${digits[0]}****${digits.slice(-4)}`;
  const first = digits[0];
  const last4 = digits.slice(-4);
  const middleCount = Math.max(1, digits.length - 5);
  return `+${countryCode} ${first}${'*'.repeat(middleCount)}${last4}`;
}

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [identifier, setIdentifier] = useState('');
  const [phoneCountryCode, setPhoneCountryCode] = useState('91');
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const captcha = useTurnstileCaptcha();

  const letterCount = (identifier.match(/[a-z]/gi) || []).length;
  const numericInput = identifier.trim() !== ''
    && /^[+\d\s\-()]+$/.test(identifier.trim());
  const identifierKind = letterCount >= 3
    ? 'email'
    : numericInput
      ? 'phone'
      : null;
  const normalizedIdentifier = identifierKind === 'phone'
    ? normalizePhoneDigits(identifier)
    : identifier.trim().toLowerCase();
  const channel = identifierKind === 'phone' ? 'whatsapp' : 'email';
  const validIdentifier = identifierKind === 'phone'
    ? isValidNationalPhone(normalizedIdentifier, phoneCountryCode)
    : identifierKind === 'email' && isValidEmailAddress(identifier);
  const maskedDestination = channel === 'whatsapp'
    ? maskPhoneNumber(phoneCountryCode, identifier)
    : maskEmailAddress(identifier);

  const passwordChecks = [
    { label: '8+ characters', ok: newPassword.length >= 8 },
    { label: '1 number', ok: /[0-9]/.test(newPassword) },
    { label: '1 special character', ok: /[^a-zA-Z0-9]/.test(newPassword) },
  ];
  const passwordIsStrong = passwordChecks.every((check) => check.ok);
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;

  const showAuthError = (message) => {
    setStatusMessage(message);
    toast.error(message, { position: 'top-center' });
  };

  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains('dark');
    html.classList.remove('dark');
    const observer = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      if (hadDark) html.classList.add('dark');
    };
  }, []);

  useEffect(() => {
    if (otpTimer <= 0) return undefined;
    const timer = window.setInterval(() => {
      setOtpTimer((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpTimer]);

  const recoveryOptions = {
    channel,
    ...(channel === 'whatsapp' ? { phoneCountryCode } : {}),
  };

  const sendOtp = async ({ resend = false } = {}) => {
    if (!validIdentifier) {
      showAuthError(
        identifierKind === 'phone'
          ? 'Enter a valid registered WhatsApp number.'
          : 'Enter a valid registered email address.',
      );
      return;
    }

    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showAuthError(captchaCheck.message);
      return;
    }

    setLoading(true);
    setStatusMessage(
      channel === 'whatsapp'
        ? 'Sending a password reset OTP to WhatsApp.'
        : 'Sending a password reset OTP to your email.',
    );
    try {
      const result = await forgotPassword(normalizedIdentifier, {
        ...recoveryOptions,
        ...(captchaCheck.token ? { captchaToken: captchaCheck.token } : {}),
      });
      captcha.reset();
      setOtp('');
      setOtpTimer(30);
      if (!resend) setStep(1);
      if (result?.devOtp) {
        toast(`Dev OTP: ${result.devOtp}`, {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success(
          channel === 'whatsapp'
            ? 'OTP sent on WhatsApp.'
            : 'OTP sent to your email.',
          { position: 'top-center' },
        );
      }
      setStatusMessage(
        channel === 'whatsapp'
          ? 'Enter the code sent on WhatsApp.'
          : 'Enter the code sent to your email.',
      );
    } catch (error) {
      captcha.reset();
      showAuthError(
        channel === 'whatsapp'
          ? formatWhatsAppOtpError(error, 'Could not send WhatsApp OTP. Please try again.')
          : (error?.response?.data?.message
            || `Could not ${resend ? 'resend' : 'send'} the OTP. Please try again.`),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = (completedOtp = otp) => {
    if (String(completedOtp).length !== 6) {
      showAuthError('Enter the complete 6-digit OTP.');
      return;
    }
    setOtp(completedOtp);
    setStatusMessage('OTP entered. Create your new password.');
    setStep(2);
  };

  const handleResetPassword = async () => {
    if (!passwordIsStrong) {
      showAuthError('Use at least 8 characters, 1 number, and 1 special character.');
      return;
    }
    if (!passwordsMatch) {
      showAuthError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setStatusMessage('Resetting your password securely.');
    try {
      await resetPasswordApi(
        normalizedIdentifier,
        otp,
        newPassword,
        recoveryOptions,
      );
      setStatusMessage('Password reset successfully.');
      setStep(3);
    } catch (error) {
      showAuthError(
        error?.response?.data?.message
          || 'Invalid or expired OTP. Please request a new code.',
      );
    } finally {
      setLoading(false);
    }
  };

  const resetToAccountStep = () => {
    setStep(0);
    setOtp('');
    setOtpTimer(0);
    setNewPassword('');
    setConfirmPassword('');
    setStatusMessage('');
  };

  const handlePrimary = () => {
    if (step === 0) {
      sendOtp();
      return;
    }
    if (step === 1) {
      handleVerifyOtp();
      return;
    }
    if (step === 2) {
      handleResetPassword();
    }
  };

  const handleBack = () => {
    if (step === 0) {
      navigate('/login');
      return;
    }
    if (step === 1) {
      resetToAccountStep();
      return;
    }
    if (step === 2) {
      setStep(1);
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const nextDisabled = step === 0
    ? (!validIdentifier || captcha.loading || (captcha.enabled && !captcha.token))
    : step === 1
      ? otp.length !== 6
      : step === 2
        ? !passwordIsStrong || !passwordsMatch
        : false;

  const nextLabel = step === 0
    ? (loading
      ? 'Sending code…'
      : !identifierKind
        ? 'Continue securely'
        : channel === 'whatsapp'
          ? 'Send WhatsApp code'
          : 'Send email code')
    : step === 1
      ? 'Continue'
      : loading
        ? 'Resetting password…'
        : 'Reset password';

  const title = step === 3
    ? 'Password reset'
    : step === 2
      ? 'Create a new password'
      : step === 1
        ? 'Enter your code'
        : 'Forgot your password?';

  const subtitle = step === 3
    ? 'Your password has been updated. You can now sign in using your new password.'
    : step === 2
      ? 'Choose a strong password you haven’t used before.'
      : step === 1
        ? `We sent a 6-digit code to ${maskedDestination}.`
        : 'Enter your registered email or WhatsApp number. We’ll send a secure reset code.';

  if (step === 3) {
    return (
      <>
        <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{statusMessage}</p>
        <FlowScreen
          variant="signin"
          title={title}
          subtitle={subtitle}
          footnote="Your password is encrypted and never shared with anyone."
          brandEyebrow="Account recovery"
          brandHeadline="Regain access, safely and simply."
          brandSubhead="Verify your registered email or WhatsApp number and create a secure new password."
          brandHighlights={RECOVERY_HIGHLIGHTS}
          onNext={() => navigate('/login')}
          nextLabel="Go to Sign In"
          showBack={false}
          bodyKey="success"
        >
          <div className="flex flex-col items-center py-2 text-center">
            <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-[#E9F9EE]">
              <CheckCircle className="h-8 w-8 text-[#259B50]" />
            </div>
          </div>
        </FlowScreen>
      </>
    );
  }

  return (
    <>
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{statusMessage}</p>

      <FlowScreen
        variant="signin"
        titleEyebrow={step === 0 ? 'Account recovery' : step === 1 ? 'Verification' : 'New password'}
        title={title}
        subtitle={subtitle}
        brandEyebrow="Account recovery"
        brandHeadline="Regain access, safely and simply."
        brandSubhead="Verify your registered email or WhatsApp number and create a secure new password."
        brandHighlights={RECOVERY_HIGHLIGHTS}
        onNext={handlePrimary}
        nextDisabled={nextDisabled || loading}
        nextLoading={loading}
        nextLabel={nextLabel}
        showBack
        onBack={handleBack}
        bodyKey={`forgot-${step}`}
      >
        {step === 0 && (
          <FlowField
            label="Email or WhatsApp number"
            hint={
              !identifierKind
                ? 'Enter your email or WhatsApp number. We’ll show the channel before sending.'
                : channel === 'whatsapp'
                  ? `We’ll send a reset code on WhatsApp to ${maskPhoneNumber(phoneCountryCode, identifier) || 'this number'}. Prefer email? Enter your email above.`
                  : `We’ll send a reset code to ${maskEmailAddress(identifier) || 'this email'}. Prefer WhatsApp? Enter your WhatsApp number above.`
            }
          >
            <div className="flex items-stretch gap-2.5" data-phone-row>
              {identifierKind === 'phone' && (
                <PhoneCodeSelect
                  value={phoneCountryCode}
                  options={phoneCountryCodes}
                  onChange={(code) => {
                    setPhoneCountryCode(code);
                    if (code === '91') {
                      setIdentifier((current) => normalizePhoneDigits(current).slice(0, 10));
                    }
                  }}
                  wrapperClassName={flowPhoneCodeWrapperCls}
                  triggerClassName={flowPhoneCodeTriggerCls}
                />
              )}
              <div className="relative flex-1 min-w-0">
                {identifierKind === 'phone' ? (
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                ) : (
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                )}
                <input
                  type="text"
                  inputMode={identifierKind === 'phone' ? 'tel' : 'email'}
                  autoComplete="username"
                  value={identifier}
                  maxLength={identifierKind === 'phone' && phoneCountryCode === '91' ? 10 : undefined}
                  placeholder="Email or registered mobile"
                  onChange={(event) => {
                    const rawValue = event.target.value;
                    const nextValue = identifierKind === 'phone'
                      && /^[+\d\s\-()]*$/.test(rawValue)
                      ? normalizePhoneDigits(rawValue).slice(
                        0,
                        phoneCountryCode === '91'
                          ? 10
                          : Math.max(4, 15 - phoneCountryCode.length),
                      )
                      : rawValue;
                    setIdentifier(nextValue);
                    setStatusMessage('');
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && validIdentifier) sendOtp();
                  }}
                  className={`${flowInputCls} pl-11`}
                />
              </div>
            </div>
          </FlowField>
        )}

        {step === 0 && identifierKind === 'phone' && (
          <p className="flex items-center gap-2 text-[14px] text-[#6B5344] -mt-1">
            <MessageCircle className="w-4 h-4 text-[#128C7E]" />
            We’ll send a reset code on WhatsApp.
          </p>
        )}

        {step === 0 && identifierKind === 'email' && (
          <p className="flex items-center gap-2 text-[14px] text-[#6B5344] -mt-1">
            <Mail className="w-4 h-4 text-[#6B1428]" />
            We’ll send a reset code to this email.
          </p>
        )}

        {captcha.enabled && (step === 0 || (step === 1 && otpTimer === 0)) && captcha.widget}

        {step === 1 && (
          <>
            <FlowField label={channel === 'whatsapp' ? 'WhatsApp code' : 'Email code'}>
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
                  if (next.length === 6) handleVerifyOtp(next);
                }}
                label={channel === 'whatsapp' ? 'WhatsApp code' : 'Email code'}
              />
            </FlowField>
            <button
              type="button"
              onClick={() => sendOtp({ resend: true })}
              disabled={loading || otpTimer > 0}
              className="text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4 -mt-2"
            >
              {otpTimer > 0 ? `Resend code in ${otpTimer}s` : 'Resend code'}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <FlowField label="New password">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                <input
                  type={showPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="Create a strong password"
                  className={`${flowInputCls} pl-11 pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((visible) => !visible)}
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A69384]"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {passwordChecks.map(({ label, ok }) => (
                    <span
                      key={label}
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        ok
                          ? 'bg-[#E9F9EE] text-[#258547]'
                          : 'bg-[#FFF0F0] text-[#C84A4A]'
                      }`}
                    >
                      {ok ? '✓' : '✗'} {label}
                    </span>
                  ))}
                </div>
              ) : null}
            </FlowField>

            <FlowField label="Confirm new password">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                <input
                  type={showConfirmPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && passwordIsStrong && passwordsMatch) {
                      handleResetPassword();
                    }
                  }}
                  placeholder="Re-enter your new password"
                  className={`${flowInputCls} pl-11 pr-12 ${
                    confirmPassword && !passwordsMatch ? 'border-[#C84A4A]' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd((visible) => !visible)}
                  aria-label={showConfirmPwd ? 'Hide confirmation password' : 'Show confirmation password'}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A69384]"
                >
                  {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {confirmPassword ? (
                <p className={`mt-1.5 text-xs ${passwordsMatch ? 'text-[#258547]' : 'text-[#C84A4A]'}`}>
                  {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
                </p>
              ) : null}
            </FlowField>
          </>
        )}
      </FlowScreen>
    </>
  );
}
