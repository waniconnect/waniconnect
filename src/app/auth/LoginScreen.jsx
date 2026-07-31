import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  Eye, EyeOff, Heart, Lock, Mail, MessageCircle, Phone, ShieldCheck,
} from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import {
  login as loginUser,
  sendEmailLoginOtp,
  sendWhatsAppLoginOtp,
  verifyEmailLoginOtp,
  verifyWhatsAppLoginOtp,
} from '../../services/authService';
import {
  isValidNationalPhone,
  PhoneCodeSelect,
} from '../components/PhoneInput';
import { getPhoneCountryCodes, normalizePhoneDigits, getWhatsAppFormatHint } from '../utils/phoneData';
import {
  FlowField, FlowFormAlert, FlowScreen, OtpBoxes,
  flowInputCls, flowInputErrorCls, flowPhoneCodeTriggerCls, flowPhoneCodeWrapperCls, flowPhoneCodeErrorCls,
  focusFlowField,
} from './signup/SignupFlowShell';
import { formatWhatsAppOtpError } from '../utils/whatsappOtpErrors';
import { useTurnstileCaptcha } from './TurnstileWidget';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';
import { MobileAppOnlyScreen } from './MobileAppOnlyScreen';
import { LegalConsentNote } from '../settings/legalShared';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';
const phoneCountryCodes = getPhoneCountryCodes();

const SIGN_IN_HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Separate secure accounts',
    description: 'Creators and candidates each use their own login.',
  },
  {
    icon: Lock,
    title: 'Password or one-time code',
    description: 'Sign in with password, WhatsApp OTP, or email OTP.',
  },
  {
    icon: Heart,
    title: 'Pick up where you left off',
    description: 'Your matches and profile stay exactly as you left them.',
  },
];

function inputClass(hasError, extra = '') {
  return `${flowInputCls} ${hasError ? flowInputErrorCls : ''} ${extra}`.trim();
}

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

function maxNationalDigits(countryCode) {
  return Math.max(4, 15 - String(countryCode || '91').length);
}

/** WhatsApp-first / Email switch — not a combined identifier field. */
function IdChannelToggle({ channel, onChange, disabled = false }) {
  return (
    <div
      className="flex rounded-2xl border border-[#E8DDD4] bg-[#FDF8F3] p-1"
      role="tablist"
      aria-label="Sign in with"
    >
      <button
        type="button"
        role="tab"
        aria-selected={channel === 'whatsapp'}
        disabled={disabled}
        onClick={() => onChange('whatsapp')}
        className={`flex-1 min-h-11 rounded-xl px-3 text-[14px] font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
          channel === 'whatsapp'
            ? 'bg-[#6B1428] text-white shadow-sm'
            : 'text-[#6B5344] hover:text-[#1A1A1A]'
        }`}
      >
        <MessageCircle className="w-4 h-4 flex-shrink-0" aria-hidden />
        WhatsApp
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={channel === 'email'}
        disabled={disabled}
        onClick={() => onChange('email')}
        className={`flex-1 min-h-11 rounded-xl px-3 text-[14px] font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
          channel === 'email'
            ? 'bg-[#6B1428] text-white shadow-sm'
            : 'text-[#6B5344] hover:text-[#1A1A1A]'
        }`}
      >
        <Mail className="w-4 h-4 flex-shrink-0" aria-hidden />
        Email
      </button>
    </div>
  );
}

export function LoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin, isAuthenticated } = useAuthContext();

  /** Default: WhatsApp phone. Email is an explicit alternate channel. */
  const [idChannel, setIdChannel] = useState('whatsapp');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  /** password | whatsapp | emailOtp */
  const [loginMethod, setLoginMethod] = useState('password');
  const [phoneCountryCode, setPhoneCountryCode] = useState('91');
  const [statusMessage, setStatusMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const captcha = useTurnstileCaptcha();

  const loginMode = loginMethod;
  const isWhatsAppChannel = idChannel === 'whatsapp';
  const phoneMaxDigits = maxNationalDigits(phoneCountryCode);

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev?.[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const showFieldErrors = (errors) => {
    setFieldErrors(errors);
    setFormError('');
    const firstKey = Object.keys(errors)[0];
    if (firstKey) requestAnimationFrame(() => focusFlowField(firstKey));
  };

  const showFormError = (message) => {
    setFormError(message || '');
    setFieldErrors({});
  };

  const resetOtpState = () => {
    setOtpSent(false);
    setOtp('');
    setResendSeconds(0);
  };

  const switchIdChannel = (next) => {
    if (next === idChannel) return;
    setIdChannel(next);
    setLoginMethod('password');
    resetOtpState();
    setFieldErrors({});
    setFormError('');
  };

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');
    const hadDark = html.classList.contains('dark');
    const prevHtmlBg = html.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    const prevRootBg = root?.style.backgroundColor || '';
    html.classList.remove('dark');
    html.style.backgroundColor = '#FDF8F3';
    body.style.backgroundColor = '#FDF8F3';
    if (root) root.style.backgroundColor = '#FDF8F3';
    const obs = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    obs.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => {
      obs.disconnect();
      if (hadDark) html.classList.add('dark');
      html.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
      if (root) root.style.backgroundColor = prevRootBg;
    };
  }, []);

  useEffect(() => {
    const forcedMessage = sessionStorage.getItem(FORCED_LOGOUT_MESSAGE_KEY);
    if (!forcedMessage) return;
    sessionStorage.removeItem(FORCED_LOGOUT_MESSAGE_KEY);
    setFormError(forcedMessage);
  }, []);

  useEffect(() => {
    if (resendSeconds <= 0) return undefined;
    const timer = window.setInterval(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const completeLogin = (result) => {
    authLogin(result.accessToken, result.user, result.profileId ?? null);
    let next = '/home';
    try {
      const postInvite = sessionStorage.getItem('waniconnect.postInviteRoute');
      if (postInvite) {
        sessionStorage.removeItem('waniconnect.postInviteRoute');
        if (postInvite === 'finish-profile') {
          next = '/profile/me/edit?step=1';
          toast.success('Welcome — finish your profile to unlock matching.', {
            position: 'top-center',
            duration: 5000,
          });
        } else {
          toast.success('Welcome to WaniConnect.', { position: 'top-center' });
        }
      }
    } catch {
      // ignore
    }
    navigate(next, { replace: true });
  };

  const validatePhoneBlur = () => {
    if (!phone.trim()) {
      setFieldErrors((prev) => ({ ...prev, phone: 'Please enter your WhatsApp number.' }));
      return;
    }
    if (!isValidNationalPhone(phone, phoneCountryCode)) {
      setFieldErrors((prev) => ({ ...prev, phone: 'Enter a valid WhatsApp number for the selected country.' }));
    }
  };

  const validateEmailBlur = () => {
    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: 'Please enter your email address.' }));
      return;
    }
    if (!isValidEmailAddress(email)) {
      setFieldErrors((prev) => ({ ...prev, email: 'Enter a valid email address.' }));
    }
  };

  const validatePasswordBlur = () => {
    if (!password) {
      setFieldErrors((prev) => ({ ...prev, password: 'Please enter your password.' }));
    }
  };

  const handlePasswordLogin = async () => {
    const errors = {};
    if (isWhatsAppChannel) {
      if (!phone.trim()) errors.phone = 'Please enter your WhatsApp number.';
      else if (!isValidNationalPhone(phone, phoneCountryCode)) {
        errors.phone = 'Enter a valid WhatsApp number for the selected country.';
      }
    } else if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!isValidEmailAddress(email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!password) errors.password = 'Please enter your password.';
    if (Object.keys(errors).length) {
      showFieldErrors(errors);
      return;
    }
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showFormError(captchaCheck.message);
      return;
    }
    setStatusMessage('Signing in securely.');
    setFormError('');
    setLoading(true);
    try {
      const result = await loginUser({
        identifier: isWhatsAppChannel ? phone.trim() : email.trim(),
        password,
        ...(isWhatsAppChannel ? { phoneCountryCode } : {}),
        ...(captchaCheck.token ? { captchaToken: captchaCheck.token } : {}),
      });
      captcha.reset();
      completeLogin(result);
    } catch (err) {
      captcha.reset();
      if (!err?.response) {
        showFormError('Unable to reach server. Please ensure backend is running and try again.');
      } else {
        showFormError(err?.response?.data?.message || 'Invalid credentials. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendWhatsAppOtp = async () => {
    const national = normalizePhoneDigits(phone);
    if (!isValidNationalPhone(national, phoneCountryCode)) {
      showFieldErrors({ phone: 'Enter a valid WhatsApp number for the selected country.' });
      return;
    }
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showFormError(captchaCheck.message);
      return;
    }
    setStatusMessage('Sending a one-time code to WhatsApp.');
    setFormError('');
    setLoading(true);
    try {
      const result = await sendWhatsAppLoginOtp(national, phoneCountryCode, captchaCheck.token);
      captcha.reset();
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      if (result?.devOtp) {
        toast(`Dev OTP: ${result.devOtp}`, { position: 'top-center', icon: '📱', duration: 12000 });
      }
      setStatusMessage('WhatsApp OTP sent successfully.');
    } catch (err) {
      captcha.reset();
      showFormError(formatWhatsAppOtpError(err, 'Could not send WhatsApp OTP. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppLogin = async (completedOtp = otp) => {
    if (!otpSent) {
      await handleSendWhatsAppOtp();
      return;
    }
    if (String(completedOtp).length !== 6) {
      showFieldErrors({ otp: 'Enter the 6-digit OTP sent to WhatsApp.' });
      return;
    }
    const national = normalizePhoneDigits(phone);
    setStatusMessage('Verifying your WhatsApp OTP.');
    setFormError('');
    setLoading(true);
    try {
      const result = await verifyWhatsAppLoginOtp(national, phoneCountryCode, completedOtp);
      completeLogin(result);
    } catch (err) {
      showFieldErrors({ otp: err?.response?.data?.message || 'Invalid or expired OTP. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmailOtp = async () => {
    const value = email.trim().toLowerCase();
    if (!isValidEmailAddress(value)) {
      showFieldErrors({ email: 'Enter a valid email address.' });
      return;
    }
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showFormError(captchaCheck.message);
      return;
    }
    setStatusMessage('Sending a one-time code to your email.');
    setFormError('');
    setLoading(true);
    try {
      await sendEmailLoginOtp(value, captchaCheck.token);
      captcha.reset();
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      setStatusMessage('Email OTP sent successfully.');
    } catch (err) {
      captcha.reset();
      showFormError(err?.response?.data?.message || 'Could not send email OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailOtpLogin = async (completedOtp = otp) => {
    if (!otpSent) {
      await handleSendEmailOtp();
      return;
    }
    if (String(completedOtp).length !== 6) {
      showFieldErrors({ otp: 'Enter the 6-digit OTP sent to your email.' });
      return;
    }
    setStatusMessage('Verifying your email OTP.');
    setFormError('');
    setLoading(true);
    try {
      const result = await verifyEmailLoginOtp(email.trim().toLowerCase(), completedOtp);
      completeLogin(result);
    } catch (err) {
      showFieldErrors({ otp: err?.response?.data?.message || 'Invalid or expired OTP. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handlePrimary = () => {
    if (loginMode === 'password') {
      handlePasswordLogin();
      return;
    }
    if (loginMode === 'whatsapp') {
      handleWhatsAppLogin();
      return;
    }
    if (loginMode === 'emailOtp') {
      handleEmailOtpLogin();
    }
  };

  const nextDisabled = loading
    || captcha.loading
    || (captcha.enabled && loginMode === 'password' && !captcha.token)
    || (captcha.enabled && (loginMode === 'whatsapp' || loginMode === 'emailOtp') && !otpSent && !captcha.token);

  const title = loginMode === 'whatsapp' && otpSent
    ? 'Enter WhatsApp code'
    : loginMode === 'emailOtp' && otpSent
      ? 'Enter email code'
      : 'Sign in';

  const subtitle = loginMode === 'whatsapp' && otpSent
    ? `We sent a 6-digit code to ${maskPhoneNumber(phoneCountryCode, phone)}.`
    : loginMode === 'emailOtp' && otpSent
      ? `We sent a 6-digit code to ${maskEmailAddress(email)}.`
      : isWhatsAppChannel
        ? 'Sign in with the WhatsApp number on your account.'
        : 'Sign in with the email on your account.';

  const titleEyebrow = loginMode === 'whatsapp' && otpSent
    ? 'WhatsApp verification'
    : loginMode === 'emailOtp' && otpSent
      ? 'Email verification'
      : 'Welcome back';

  const showIdentityForm = loginMode === 'password' || !otpSent;

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  if (!isAllowedMobileAppDevice()) {
    return <MobileAppOnlyScreen variant="sign-in" />;
  }

  return (
    <>
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{statusMessage}</p>

      <FlowScreen
        variant="signin"
        titleEyebrow={titleEyebrow}
        title={title}
        subtitle={subtitle}
        brandEyebrow="Welcome back"
        brandHeadline="Your journey continues here."
        brandSubhead="Sign in with the WhatsApp number linked to your creator or candidate account. Email is available if you prefer."
        brandHighlights={SIGN_IN_HIGHLIGHTS}
        onNext={handlePrimary}
        nextDisabled={nextDisabled}
        nextLoading={loading}
        nextLabel={
          loginMode === 'whatsapp' && !otpSent
            ? 'Send WhatsApp code'
            : loginMode === 'emailOtp' && !otpSent
              ? 'Send email code'
              : loginMode === 'whatsapp' || loginMode === 'emailOtp'
                ? 'Verify and sign in'
                : 'Sign in'
        }
        showBack={false}
        onSkip={() => navigate('/signup')}
        skipLabel="Create account"
        bodyKey={`${idChannel}-${loginMode || 'idle'}-${otpSent ? 'otp' : 'form'}`}
        footerNote={<LegalConsentNote />}
      >
        {formError ? <FlowFormAlert message={formError} /> : null}

        {showIdentityForm ? (
          <>
            <IdChannelToggle
              channel={idChannel}
              disabled={otpSent}
              onChange={switchIdChannel}
            />

            {isWhatsAppChannel ? (
              <FlowField
                label="WhatsApp number"
                fieldKey="phone"
                error={fieldErrors.phone}
                hint={!fieldErrors.phone ? getWhatsAppFormatHint(phoneCountryCode) : undefined}
              >
                <div className="flex items-stretch gap-2.5" data-phone-row>
                  <PhoneCodeSelect
                    value={phoneCountryCode}
                    options={phoneCountryCodes}
                    onChange={(code) => {
                      setPhoneCountryCode(code);
                      setPhone((current) => normalizePhoneDigits(current).slice(0, maxNationalDigits(code)));
                      resetOtpState();
                      setLoginMethod('password');
                      clearFieldError('phone');
                      setFormError('');
                    }}
                    wrapperClassName={flowPhoneCodeWrapperCls}
                    triggerClassName={`${flowPhoneCodeTriggerCls} ${fieldErrors.phone ? flowPhoneCodeErrorCls : ''}`.trim()}
                  />
                  <div className="relative flex-1 min-w-0">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      placeholder="WhatsApp number"
                      maxLength={phoneMaxDigits}
                      value={phone}
                      onChange={(event) => {
                        setPhone(normalizePhoneDigits(event.target.value).slice(0, phoneMaxDigits));
                        clearFieldError('phone');
                        setFormError('');
                        resetOtpState();
                        if (loginMethod !== 'password') setLoginMethod('password');
                      }}
                      onBlur={validatePhoneBlur}
                      aria-invalid={fieldErrors.phone ? 'true' : undefined}
                      className={inputClass(Boolean(fieldErrors.phone), 'pl-11')}
                    />
                  </div>
                </div>
              </FlowField>
            ) : (
              <FlowField
                label="Email address"
                fieldKey="email"
                error={fieldErrors.email}
              >
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="yourname@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      clearFieldError('email');
                      setFormError('');
                      resetOtpState();
                      if (loginMethod !== 'password') setLoginMethod('password');
                    }}
                    onBlur={validateEmailBlur}
                    aria-invalid={fieldErrors.email ? 'true' : undefined}
                    className={inputClass(Boolean(fieldErrors.email), 'pl-11')}
                  />
                </div>
              </FlowField>
            )}
          </>
        ) : null}

        {loginMode === 'password' && (
          <FlowField label="Password" fieldKey="password" error={fieldErrors.password}>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearFieldError('password');
                  setFormError('');
                }}
                onBlur={validatePasswordBlur}
                onKeyDown={(event) => { if (event.key === 'Enter') handlePasswordLogin(); }}
                aria-invalid={fieldErrors.password ? 'true' : undefined}
                className={inputClass(Boolean(fieldErrors.password), 'pl-11 pr-12')}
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
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="text-[13px] font-semibold underline underline-offset-4 text-[#6B1428]"
              >
                Forgot password?
              </button>
            </div>
          </FlowField>
        )}

        {loginMode === 'password' && (
          <div className="space-y-3">
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-[#E8DDD4]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A69384]">or</span>
              <span className="h-px flex-1 bg-[#E8DDD4]" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (isWhatsAppChannel) {
                  if (!isValidNationalPhone(phone, phoneCountryCode)) {
                    showFieldErrors({
                      phone: phone.trim()
                        ? 'Enter a valid WhatsApp number for the selected country.'
                        : 'Enter your WhatsApp number first.',
                    });
                    return;
                  }
                  setLoginMethod('whatsapp');
                } else {
                  if (!isValidEmailAddress(email)) {
                    showFieldErrors({
                      email: email.trim()
                        ? 'Enter a valid email address.'
                        : 'Enter your email address first.',
                    });
                    return;
                  }
                  setLoginMethod('emailOtp');
                }
                resetOtpState();
                setFormError('');
                setFieldErrors({});
              }}
              className="w-full min-h-14 rounded-2xl border border-[#E8DDD4] bg-white px-4 text-[15px] font-semibold text-[#6B5344] transition-all hover:border-[#C4A89A] active:scale-[0.99] flex items-center justify-center gap-2.5"
            >
              {isWhatsAppChannel ? (
                <MessageCircle className="w-4 h-4 text-[#128C7E] flex-shrink-0" />
              ) : (
                <Mail className="w-4 h-4 text-[#6B1428] flex-shrink-0" />
              )}
              {isWhatsAppChannel
                ? 'Send a one-time code on WhatsApp'
                : 'Email me a one-time code'}
            </button>
          </div>
        )}

        {captcha.enabled
          && (loginMode === 'password' || !otpSent || resendSeconds === 0)
          && captcha.widget}

        {loginMode === 'whatsapp' && otpSent && (
          <>
            <FlowField label="WhatsApp code" fieldKey="otp" error={fieldErrors.otp}>
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
                  clearFieldError('otp');
                  setFormError('');
                  if (next.length === 6) handleWhatsAppLogin(next);
                }}
                label="WhatsApp code"
              />
            </FlowField>
            <div className="flex flex-col items-start gap-2.5 -mt-2">
              <button
                type="button"
                onClick={handleSendWhatsAppOtp}
                disabled={loading || resendSeconds > 0}
                className="block text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4"
              >
                {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : 'Resend code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  resetOtpState();
                  setFieldErrors({});
                  setFormError('');
                }}
                className="block text-[13px] font-semibold text-[#6B1428] underline underline-offset-4"
              >
                Use password instead
              </button>
            </div>
          </>
        )}

        {loginMode === 'whatsapp' && !otpSent && (
          <p className="flex items-center gap-2 text-[14px] text-[#6B5344]">
            <MessageCircle className="w-4 h-4 text-[#128C7E]" />
            Get a one-time code on WhatsApp
          </p>
        )}

        {loginMode === 'emailOtp' && otpSent && (
          <>
            <FlowField label="Email code" fieldKey="otp" error={fieldErrors.otp}>
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
                  clearFieldError('otp');
                  setFormError('');
                  if (next.length === 6) handleEmailOtpLogin(next);
                }}
                label="Email code"
              />
            </FlowField>
            <div className="flex flex-col items-start gap-2.5 -mt-2">
              <button
                type="button"
                onClick={handleSendEmailOtp}
                disabled={loading || resendSeconds > 0}
                className="block text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4"
              >
                {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : 'Resend code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  resetOtpState();
                  setFieldErrors({});
                  setFormError('');
                }}
                className="block text-[13px] font-semibold text-[#6B1428] underline underline-offset-4"
              >
                Use password instead
              </button>
            </div>
          </>
        )}

        {loginMode === 'emailOtp' && !otpSent && (
          <p className="flex items-center gap-2 text-[14px] text-[#6B5344]">
            <Mail className="w-4 h-4 text-[#6B1428]" />
            Get a one-time code in your inbox
          </p>
        )}

        {(loginMode === 'whatsapp' || loginMode === 'emailOtp') && !otpSent && (
          <button
            type="button"
            onClick={() => {
              setLoginMethod('password');
              resetOtpState();
              setFieldErrors({});
              setFormError('');
            }}
            className="block text-[13px] font-semibold text-[#6B1428] underline underline-offset-4 self-start"
          >
            Use password instead
          </button>
        )}
      </FlowScreen>
    </>
  );
}
