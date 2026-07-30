import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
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
  FlowField, FlowScreen, OtpBoxes, flowInputCls, flowPhoneCodeTriggerCls, flowPhoneCodeWrapperCls,
} from './signup/SignupFlowShell';
import { formatWhatsAppOtpError } from '../utils/whatsappOtpErrors';
import { useTurnstileCaptcha } from './TurnstileWidget';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';
import { MobileAppOnlyScreen } from './MobileAppOnlyScreen';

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
    description: 'Sign in with password, email OTP, or WhatsApp OTP.',
  },
  {
    icon: Heart,
    title: 'Pick up where you left off',
    description: 'Your matches and profile stay exactly as you left them.',
  },
];

function AuthMethodPill({ selected, onClick, children, icon: Icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-14 flex-1 rounded-2xl border px-3 text-[13px] font-semibold transition-all flex items-center justify-center gap-2 ${
        selected
          ? 'border-[#6B1428] bg-[#6B1428]/[0.06] text-[#6B1428] shadow-[0_0_0_1px_rgba(107,20,40,0.12)]'
          : 'border-[#E8DDD4] bg-white text-[#6B5344] hover:border-[#C4A89A]'
      }`}
    >
      {Icon ? <Icon className="w-4 h-4 flex-shrink-0" /> : null}
      <span className="truncate">{children}</span>
    </button>
  );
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

export function LoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [loginMethod, setLoginMethod] = useState('password');
  const [phoneCountryCode, setPhoneCountryCode] = useState('91');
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
  const loginMode = loginMethod;
  // null = unknown yet → combined CTA; otherwise channel matches the identifier.
  const otpChannel = identifierKind === 'phone'
    ? 'whatsapp'
    : identifierKind === 'email'
      ? 'emailOtp'
      : null;

  const showAuthError = (message) => {
    setStatusMessage(message);
    toast.error(message, { position: 'top-center' });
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
    toast.error(forcedMessage, { position: 'top-center' });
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
    navigate(next);
  };

  const handlePasswordLogin = async () => {
    if (!identifier.trim() || !password) {
      showAuthError('Please enter your email/phone and password.');
      return;
    }
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showAuthError(captchaCheck.message);
      return;
    }
    setStatusMessage('Signing in securely.');
    setLoading(true);
    try {
      const result = await loginUser({
        identifier: identifier.trim(),
        password,
        ...(identifierKind === 'phone' ? { phoneCountryCode } : {}),
        ...(captchaCheck.token ? { captchaToken: captchaCheck.token } : {}),
      });
      captcha.reset();
      completeLogin(result);
    } catch (err) {
      captcha.reset();
      if (!err?.response) {
        showAuthError('Unable to reach server. Please ensure backend is running and try again.');
      } else {
        showAuthError(err?.response?.data?.message || 'Invalid credentials. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendWhatsAppOtp = async () => {
    const national = normalizePhoneDigits(identifier);
    if (!isValidNationalPhone(national, phoneCountryCode)) {
      showAuthError('Enter a valid WhatsApp number for the selected country.');
      return;
    }
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showAuthError(captchaCheck.message);
      return;
    }
    setStatusMessage('Sending a one-time code to WhatsApp.');
    setLoading(true);
    try {
      const result = await sendWhatsAppLoginOtp(national, phoneCountryCode, captchaCheck.token);
      captcha.reset();
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      if (result?.devOtp) {
        toast(`Dev OTP: ${result.devOtp}`, { position: 'top-center', icon: '📱', duration: 12000 });
      } else {
        toast.success('OTP sent on WhatsApp.', { position: 'top-center' });
      }
      setStatusMessage('WhatsApp OTP sent successfully.');
    } catch (err) {
      captcha.reset();
      showAuthError(formatWhatsAppOtpError(err, 'Could not send WhatsApp OTP. Please try again.'));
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
      showAuthError('Enter the 6-digit OTP sent to WhatsApp.');
      return;
    }
    const national = normalizePhoneDigits(identifier);
    setStatusMessage('Verifying your WhatsApp OTP.');
    setLoading(true);
    try {
      const result = await verifyWhatsAppLoginOtp(national, phoneCountryCode, completedOtp);
      completeLogin(result);
    } catch (err) {
      showAuthError(err?.response?.data?.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmailOtp = async () => {
    const email = identifier.trim().toLowerCase();
    if (!isValidEmailAddress(email)) {
      showAuthError('Enter a valid email address.');
      return;
    }
    const captchaCheck = captcha.takeTokenOrError();
    if (!captchaCheck.ok) {
      showAuthError(captchaCheck.message);
      return;
    }
    setStatusMessage('Sending a one-time code to your email.');
    setLoading(true);
    try {
      await sendEmailLoginOtp(email, captchaCheck.token);
      captcha.reset();
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      toast.success('OTP sent to your email.', { position: 'top-center' });
      setStatusMessage('Email OTP sent successfully.');
    } catch (err) {
      captcha.reset();
      showAuthError(err?.response?.data?.message || 'Could not send email OTP. Please try again.');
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
      showAuthError('Enter the 6-digit OTP sent to your email.');
      return;
    }
    setStatusMessage('Verifying your email OTP.');
    setLoading(true);
    try {
      const result = await verifyEmailLoginOtp(identifier.trim().toLowerCase(), completedOtp);
      completeLogin(result);
    } catch (err) {
      showAuthError(err?.response?.data?.message || 'Invalid or expired OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetOtpState = () => {
    setOtpSent(false);
    setOtp('');
    setResendSeconds(0);
  };

  // Only bounce out of an OTP method when the identifier clearly conflicts
  // (email typed while on WhatsApp, or phone typed while on email OTP).
  // Empty/partial input must not hide or reset the OTP choice.
  useEffect(() => {
    if (loginMethod === 'emailOtp' && identifierKind === 'phone') {
      setLoginMethod('password');
      resetOtpState();
    }
    if (loginMethod === 'whatsapp' && identifierKind === 'email') {
      setLoginMethod('password');
      resetOtpState();
    }
  }, [identifierKind, loginMethod]);

  const handlePrimary = () => {
    if (!identifierKind) {
      showAuthError('Enter your email address or registered mobile number.');
      return;
    }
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

  const nextDisabled = !identifierKind
    || (loginMode === 'password' && (!identifier.trim() || !password))
    || (loginMode === 'whatsapp' && otpSent && otp.length !== 6)
    || (loginMode === 'emailOtp' && otpSent && otp.length !== 6)
    || captcha.loading
    || (captcha.enabled && loginMode === 'password' && !captcha.token)
    || (captcha.enabled && (loginMode === 'whatsapp' || loginMode === 'emailOtp') && !otpSent && !captcha.token);

  const title = loginMode === 'whatsapp' && otpSent
    ? 'Enter WhatsApp code'
    : loginMode === 'emailOtp' && otpSent
      ? 'Enter email code'
      : 'Sign in';

  const subtitle = loginMode === 'whatsapp' && otpSent
    ? `We sent a 6-digit code to ${maskPhoneNumber(phoneCountryCode, identifier)}.`
    : loginMode === 'emailOtp' && otpSent
      ? `We sent a 6-digit code to ${maskEmailAddress(identifier)}.`
      : 'Use the same email or WhatsApp number from your account.';

  const titleEyebrow = loginMode === 'whatsapp' && otpSent
    ? 'WhatsApp verification'
    : loginMode === 'emailOtp' && otpSent
      ? 'Email verification'
      : 'Welcome back';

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
        footnote="Creators and candidates each sign in with their own credentials."
        brandEyebrow="Welcome back"
        brandHeadline="Your journey continues here."
        brandSubhead="Sign in with the email or WhatsApp number linked to your creator or candidate account."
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
        bodyKey={`${loginMode || 'idle'}-${otpSent ? 'otp' : 'form'}`}
      >
        <FlowField
          label="Email or WhatsApp number"
          hint={
            identifierKind === 'phone'
              ? getWhatsAppFormatHint(phoneCountryCode)
              : 'Email or WhatsApp number — password or one-time code.'
          }
        >
          <div className="flex items-stretch gap-2.5">
            {identifierKind === 'phone' && (
              <PhoneCodeSelect
                value={phoneCountryCode}
                options={phoneCountryCodes}
                onChange={(code) => {
                  setPhoneCountryCode(code);
                  if (code === '91') {
                    setIdentifier((current) => normalizePhoneDigits(current).slice(0, 10));
                  }
                  resetOtpState();
                  setLoginMethod('password');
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
                placeholder="Email or WhatsApp number"
                maxLength={identifierKind === 'phone' && phoneCountryCode === '91' ? 10 : undefined}
                value={identifier}
                onChange={(event) => {
                  const rawValue = event.target.value;
                  const nextValue = identifierKind === 'phone' && /^[+\d\s\-()]*$/.test(rawValue)
                    ? normalizePhoneDigits(rawValue).slice(
                      0,
                      phoneCountryCode === '91' ? 10 : Math.max(4, 15 - phoneCountryCode.length),
                    )
                    : rawValue;
                  setIdentifier(nextValue);
                  resetOtpState();
                  if (loginMethod !== 'password') setLoginMethod('password');
                }}
                className={`${flowInputCls} pl-11`}
              />
            </div>
          </div>
        </FlowField>

        {loginMode === 'password' && (
          <FlowField label="Password">
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') handlePasswordLogin(); }}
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
                if (!otpChannel) {
                  showAuthError('Enter your email or mobile number first.');
                  return;
                }
                setLoginMethod(otpChannel);
                resetOtpState();
              }}
              className="w-full min-h-14 rounded-2xl border border-[#E8DDD4] bg-white px-4 text-[15px] font-semibold text-[#6B5344] transition-all hover:border-[#C4A89A] active:scale-[0.99] flex items-center justify-center gap-2.5"
            >
              {otpChannel === 'whatsapp' ? (
                <MessageCircle className="w-4 h-4 text-[#128C7E] flex-shrink-0" />
              ) : (
                <Mail className="w-4 h-4 text-[#6B1428] flex-shrink-0" />
              )}
              {otpChannel === 'whatsapp'
                ? 'Send a one-time code on WhatsApp'
                : otpChannel === 'emailOtp'
                  ? 'Email me a one-time code'
                  : 'Sign in with a one-time code'}
            </button>
          </div>
        )}

        {captcha.enabled
          && (loginMode === 'password' || !otpSent || resendSeconds === 0)
          && captcha.widget}

        {loginMode === 'whatsapp' && otpSent && (
          <>
            <FlowField label="WhatsApp code">
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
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
            <FlowField label="Email code">
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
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
