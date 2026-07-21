import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import toast from 'react-hot-toast';
import {
  CheckCircle,
  ChevronLeft,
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
import { OtpCodeInput } from '../components/OtpCodeInput';
import { getPhoneCountryCodes, normalizePhoneDigits } from '../utils/phoneData';

const STEPS = ['Account', 'Enter OTP', 'New Password'];
const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;
const brandMaroon = '#6B1428';
const brandMaroonLight = '#8B2540';
const brandCream = '#FDF8F3';
const primaryGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const phoneCountryCodes = getPhoneCountryCodes();

const emailButtonStyle = {
  color: '#5C4033',
  border: '1px solid transparent',
  background: 'linear-gradient(#FFFCF8, #FFFCF8) padding-box, linear-gradient(90deg, #D9655B, #D5A83D, #5E9E6D, #628CC5) border-box',
  boxShadow: '0 3px 14px rgba(107,20,40,0.08)',
};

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
  return `+${countryCode} ${'*'.repeat(digits.length - 4)}${digits.slice(-4)}`;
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
          ? 'Enter a valid registered mobile number.'
          : 'Enter a valid registered email address.',
      );
      return;
    }

    setLoading(true);
    setStatusMessage(
      channel === 'whatsapp'
        ? 'Sending a password reset OTP to WhatsApp.'
        : 'Sending a password reset OTP to your email.',
    );
    try {
      const result = await forgotPassword(normalizedIdentifier, recoveryOptions);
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
      setStatusMessage('Password reset OTP sent successfully.');
    } catch (error) {
      showAuthError(
        error?.response?.data?.message
          || `Could not ${resend ? 'resend' : 'send'} the OTP. Please try again.`,
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = (completedOtp = otp) => {
    if (completedOtp.length !== 6) {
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

  const inputClass = 'w-full rounded-xl border border-[#E8DDD4] bg-[#FFFCF8] px-4 py-3.5 text-sm text-[#2D1810] outline-none transition-all placeholder:text-[#9A8578] focus:border-[#6B1428] focus:ring-2 focus:ring-[#6B1428]/10';

  return (
    <div className="min-h-screen flex" style={{ colorScheme: 'light' }}>
      <aside
        className="relative hidden w-[44%] flex-shrink-0 flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14"
        style={{ background: 'linear-gradient(155deg, #3D0F1A 0%, #6B1428 52%, #4A0D1C 100%)' }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'linear-gradient(rgba(232,213,163,1) 1px,transparent 1px),linear-gradient(90deg,rgba(232,213,163,1) 1px,transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <motion.div
          className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(196,160,82,0.22), transparent 68%)',
            filter: 'blur(22px)',
          }}
          animate={{ scale: [1, 1.13, 1], x: [0, -18, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(139,37,64,0.65), transparent 68%)',
            filter: 'blur(26px)',
          }}
          animate={{ scale: [1, 1.15, 1], y: [0, -18, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />

        <motion.div
          className="relative z-10 flex items-center gap-3"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <img
            src={brandLogoMark}
            alt=""
            role="presentation"
            className="h-16 w-16 object-contain"
          />
          <div>
            <p className="text-xl font-bold text-white">
              <span className="font-serif text-[#E8D5A3]">वाणी</span> Connect
            </p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/45">
              Where traditions meet connections
            </p>
          </div>
        </motion.div>

        <div className="relative z-10 my-auto max-w-lg py-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
          >
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#C4A052]/35 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D5A3]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Secure account recovery
            </span>
            <h1 className="mb-4 text-4xl font-bold leading-tight text-white xl:text-5xl">
              Regain access,
              <br />
              <span
                style={{
                  background: 'linear-gradient(90deg, #E8D5A3, #C4A052)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                safely and simply.
              </span>
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-white/60 xl:text-base">
              Verify your registered email or WhatsApp number and create a secure new password in a few steps.
            </p>
          </motion.div>

          <div className="mt-10 space-y-3">
            {[
              [KeyRound, 'One-time verification', 'Your recovery code expires automatically.'],
              [ShieldCheck, 'Protected at every step', 'Your account details remain private.'],
              [Sparkles, 'Continue your journey', 'Return to your matches without losing progress.'],
            ].map(([Icon, title, description], index) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.28 + index * 0.1 }}
                className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.08] p-3.5 backdrop-blur-sm"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#C4A052]/15 text-[#E8D5A3]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-white/45">{description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs leading-relaxed text-white/40">
          Your password is encrypted and never shared with anyone.
        </p>
      </aside>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-5 sm:p-8 lg:p-10"
        style={{ background: `linear-gradient(180deg, ${brandCream}, #FFFCF8 55%, #F5EDE4)` }}
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#C4A052]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-[8%] h-96 w-96 rounded-full bg-[#6B1428]/[0.06] blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: 'radial-gradient(#6B1428 0.7px, transparent 0.7px)',
            backgroundSize: '18px 18px',
          }}
        />
        <motion.main
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative z-10 w-full max-w-lg"
        >
        <div className="mb-6 flex flex-col items-center lg:hidden">
          <div className="mb-2 rounded-2xl border border-[#C4A052]/35 bg-white p-2 shadow-md">
            <img
              src={brandLogoMark}
              alt=""
              role="presentation"
              className="h-14 w-14 object-contain"
            />
          </div>
          <p className="font-bold text-[#2D1810]">
            <span className="font-serif text-[#6B1428]">वाणी</span> Connect
          </p>
        </div>

        <section className="relative overflow-hidden rounded-[28px] border border-[#E4D5CA] bg-white/95 p-6 shadow-[0_22px_70px_rgba(83,39,35,0.13)] backdrop-blur-sm sm:p-9">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#6B1428] via-[#C4A052] to-[#6B1428]" />
          <div className="pointer-events-none absolute right-0 top-0 h-28 w-28 rounded-bl-full bg-gradient-to-bl from-[#C4A052]/10 to-transparent" />
          <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {statusMessage}
          </p>

          {step === 3 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-3 text-center"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E9F9EE]">
                <CheckCircle className="h-8 w-8 text-[#259B50]" />
              </div>
              <h1 className="mb-2 text-2xl font-bold text-[#2D1810]">Password reset</h1>
              <p className="mb-6 text-sm leading-relaxed text-[#6B5344]">
                Your password has been updated. You can now sign in using your new password.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full rounded-xl py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{
                  background: primaryGradient,
                  boxShadow: '0 4px 18px rgba(107,20,40,0.28)',
                }}
              >
                Go to Sign In
              </button>
            </motion.div>
          ) : (
            <>
              <div className="mb-8 flex items-center gap-2 rounded-2xl border border-[#EFE3DA] bg-[#FDF9F5] p-3.5">
                {STEPS.map((label, index) => (
                  <div key={label} className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold shadow-sm transition-all ${
                        index < step
                          ? 'bg-[#259B50] text-white'
                          : index === step
                            ? 'bg-[#6B1428] text-white'
                            : 'bg-[#F1E9E2] text-[#9A8578]'
                      }`}
                    >
                      {index < step ? '✓' : index + 1}
                    </span>
                    <span
                      className={`truncate text-[10px] font-semibold ${
                        index === step ? 'text-[#6B1428]' : 'text-[#9A8578]'
                      }`}
                    >
                      {label}
                    </span>
                    {index < STEPS.length - 1 && (
                      <span className={`h-px flex-1 ${index < step ? 'bg-[#259B50]/40' : 'bg-[#E8DDD4]'}`} />
                    )}
                  </div>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="account"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                  >
                    <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#6B1428]/[0.07] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6B1428]">
                      <KeyRound className="h-3 w-3" />
                      Account recovery
                    </span>
                    <h1 className="mb-2 text-3xl font-bold tracking-[-0.02em] text-[#2D1810]">Forgot your password?</h1>
                    <p className="mb-6 max-w-md text-sm leading-relaxed text-[#6B5344]">
                      Enter your registered email or mobile number. We’ll send a secure reset code.
                    </p>

                    <div className="mb-5 rounded-2xl border border-[#EFE3DA] bg-[#FDF9F5] p-4">
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wide text-[#5C4033]">
                            Email or Mobile Number
                          </label>
                          <p className="mt-1 text-[11px] text-[#9A8578]">
                            We’ll automatically choose email or WhatsApp.
                          </p>
                        </div>
                        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white text-[#6B1428] shadow-sm ring-1 ring-[#E8DDD4]">
                          {identifierKind === 'phone'
                            ? <Phone className="h-3.5 w-3.5" />
                            : <Mail className="h-3.5 w-3.5" />}
                        </span>
                      </div>

                    <motion.div layout className="mb-2 flex gap-2">
                      <AnimatePresence initial={false}>
                        {identifierKind === 'phone' && (
                          <motion.div
                            key="country-code"
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 68, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            transition={{ duration: 0.18 }}
                          >
                            <PhoneCodeSelect
                              value={phoneCountryCode}
                              options={phoneCountryCodes}
                              onChange={(code) => {
                                setPhoneCountryCode(code);
                                if (code === '91') {
                                  setIdentifier((current) => normalizePhoneDigits(current).slice(0, 10));
                                }
                              }}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <motion.div layout className="relative min-w-0 flex-1">
                        {identifierKind === 'phone' ? (
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#128C7E]" />
                        ) : (
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8578]" />
                        )}
                        <input
                          type="text"
                          inputMode={identifierKind === 'phone' ? 'tel' : 'email'}
                          autoComplete="username"
                          value={identifier}
                          maxLength={identifierKind === 'phone' && phoneCountryCode === '91' ? 10 : undefined}
                          placeholder={identifierKind === 'phone' ? 'Registered mobile number' : 'Enter email or registered mobile'}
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
                          className={`${inputClass} pl-10`}
                        />
                      </motion.div>
                    </motion.div>

                    {identifier.trim() && !validIdentifier && (
                      <p className="mt-2 text-[11px] text-[#9A8578]">
                        {identifierKind === 'phone'
                          ? `Enter a valid number for +${phoneCountryCode}.`
                          : identifierKind === 'email'
                            ? 'Enter a complete email address.'
                            : 'Continue entering your email or mobile number.'}
                      </p>
                    )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#7D6659] ring-1 ring-[#E8DDD4]">
                          <KeyRound className="h-2.5 w-2.5 text-[#C4A052]" />
                          3-minute code
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[10px] font-medium text-[#7D6659] ring-1 ring-[#E8DDD4]">
                          <ShieldCheck className="h-2.5 w-2.5 text-[#259B50]" />
                          Private and secure
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => sendOtp()}
                      disabled={!validIdentifier || loading}
                      className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:opacity-90 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55 ${
                        channel === 'whatsapp' || !identifierKind ? 'text-white' : ''
                      }`}
                      style={!identifierKind
                        ? {
                          background: primaryGradient,
                          boxShadow: '0 4px 18px rgba(107,20,40,0.20)',
                        }
                        : channel === 'whatsapp'
                        ? {
                          background: 'linear-gradient(135deg, #128C7E, #25D366)',
                          boxShadow: '0 4px 18px rgba(18,140,126,0.24)',
                        }
                        : emailButtonStyle}
                    >
                      {!identifierKind ? (
                        <KeyRound className="h-4 w-4" />
                      ) : channel === 'whatsapp' ? (
                        <MessageCircle className="h-4 w-4" />
                      ) : (
                        <Mail className="h-4 w-4 text-[#D65348]" />
                      )}
                      {loading
                        ? 'Sending OTP…'
                        : !identifierKind
                          ? 'Continue securely'
                          : channel === 'whatsapp'
                          ? 'Send OTP on WhatsApp'
                          : 'Send Email OTP'}
                    </button>
                    <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-[#9A8578]">
                      <ShieldCheck className="h-3 w-3 text-[#6B1428]" />
                      We never reveal whether an account exists.
                    </p>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="otp"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                  >
                    <h1 className="mb-1 text-2xl font-bold text-[#2D1810]">Enter your OTP</h1>
                    <p className="mb-1 text-sm text-[#6B5344]">
                      We sent a six-digit code to{' '}
                      <span className="font-semibold text-[#2D1810]">{maskedDestination}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={resetToAccountStep}
                      className="mb-6 text-xs font-semibold text-[#6B1428] hover:underline"
                    >
                      Change {channel === 'whatsapp' ? 'mobile number' : 'email'}
                    </button>

                    <OtpCodeInput
                      value={otp}
                      onChange={setOtp}
                      onComplete={handleVerifyOtp}
                      accent={channel === 'whatsapp' ? 'green' : 'maroon'}
                    />

                    <div className="mb-6 mt-4 flex items-center justify-between">
                      <span className="text-[11px] text-[#7D6659]">Didn’t receive it?</span>
                      <button
                        type="button"
                        onClick={() => sendOtp({ resend: true })}
                        disabled={otpTimer > 0 || loading}
                        className="text-xs font-semibold disabled:opacity-40"
                        style={{ color: channel === 'whatsapp' ? '#128C7E' : brandMaroon }}
                      >
                        {otpTimer > 0 ? `Resend in ${otpTimer}s` : 'Resend OTP'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleVerifyOtp()}
                      disabled={otp.length !== 6}
                      className="w-full rounded-xl py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                      style={{ background: primaryGradient }}
                    >
                      Continue
                    </button>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="password"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.18 }}
                  >
                    <h1 className="mb-1 text-2xl font-bold text-[#2D1810]">Create a new password</h1>
                    <p className="mb-6 text-sm text-[#6B5344]">
                      Choose a strong password you haven’t used before.
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#5C4033]">New Password</label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8578]" />
                          <input
                            type={showPwd ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(event) => setNewPassword(event.target.value)}
                            placeholder="Create a strong password"
                            className={`${inputClass} pl-10 pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPwd((visible) => !visible)}
                            aria-label={showPwd ? 'Hide password' : 'Show password'}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9A8578]"
                          >
                            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {newPassword && (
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
                        )}
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-[#5C4033]">Confirm New Password</label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A8578]" />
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
                            className={`${inputClass} pl-10 pr-10 ${
                              confirmPassword && !passwordsMatch ? 'border-[#C84A4A]' : ''
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPwd((visible) => !visible)}
                            aria-label={showConfirmPwd ? 'Hide confirmation password' : 'Show confirmation password'}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9A8578]"
                          >
                            {showConfirmPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {confirmPassword && (
                          <p className={`mt-1.5 text-xs ${passwordsMatch ? 'text-[#258547]' : 'text-[#C84A4A]'}`}>
                            {passwordsMatch ? '✓ Passwords match' : '✗ Passwords do not match'}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetPassword}
                      disabled={!passwordIsStrong || !passwordsMatch || loading}
                      className="mt-6 w-full rounded-xl py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                      style={{
                        background: primaryGradient,
                        boxShadow: '0 4px 18px rgba(107,20,40,0.28)',
                      }}
                    >
                      {loading ? 'Resetting Password…' : 'Reset Password'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => {
                  if (step === 0) navigate('/login');
                  else if (step === 1) resetToAccountStep();
                  else setStep(1);
                }}
                className="mx-auto mt-5 flex items-center gap-1.5 text-xs text-[#7D6659] hover:text-[#2D1810]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {step === 0 ? 'Back to Sign In' : 'Back'}
              </button>
            </>
          )}
        </section>
      </motion.main>
      </div>
    </div>
  );
}
