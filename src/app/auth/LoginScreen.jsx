import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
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
import { getPhoneCountryCodes, normalizePhoneDigits } from '../utils/phoneData';
import {
  FlowField, FlowFormAlert, FlowScreen, OtpBoxes,
  flowInputCls, flowInputErrorCls, flowPhoneCodeTriggerCls, flowPhoneCodeWrapperCls, flowPhoneCodeErrorCls,
  focusFlowField,
} from './signup/SignupFlowShell';
import { formatWhatsAppOtpError } from '../utils/whatsappOtpErrors';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';
import { MobileAppOnlyScreen } from './MobileAppOnlyScreen';
import { LegalConsentNote } from '../settings/legalShared';
import { useDismissBootSplash } from '../utils/dismissBootSplash';

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';
const phoneCountryCodes = getPhoneCountryCodes();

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

export function LoginScreen() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { login: authLogin, isAuthenticated, user } = useAuthContext();
  useDismissBootSplash();

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  /** whatsapp (default) | password | emailOtp */
  const [loginMethod, setLoginMethod] = useState('whatsapp');
  /** For password mode: sign in with phone or email identifier */
  const [passwordVia, setPasswordVia] = useState('whatsapp');
  /** Password / email OTP stay collapsed until tapped */
  const [moreOptionsOpen, setMoreOptionsOpen] = useState(false);
  const [phoneCountryCode, setPhoneCountryCode] = useState('91');
  const [statusMessage, setStatusMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');

  const phoneMaxDigits = maxNationalDigits(phoneCountryCode);
  const isWhatsAppPassword = loginMethod === 'password' && passwordVia === 'whatsapp';

  const signInHighlights = useMemo(() => ([
    {
      icon: MessageCircle,
      title: t('login.brand.highlightWhatsappTitle'),
      description: t('login.brand.highlightWhatsappBody'),
    },
    {
      icon: ShieldCheck,
      title: t('login.brand.highlightSecureTitle'),
      description: t('login.brand.highlightSecureBody'),
    },
    {
      icon: Lock,
      title: t('login.brand.highlightOtherTitle'),
      description: t('login.brand.highlightOtherBody'),
    },
  ]), [t]);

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

  const goWhatsAppOtp = () => {
    setLoginMethod('whatsapp');
    setMoreOptionsOpen(false);
    resetOtpState();
    setFieldErrors({});
    setFormError('');
    setPassword('');
  };

  const goPassword = (via = 'whatsapp') => {
    setLoginMethod('password');
    setPasswordVia(via);
    setMoreOptionsOpen(false);
    resetOtpState();
    setFieldErrors({});
    setFormError('');
  };

  const goEmailOtp = () => {
    setLoginMethod('emailOtp');
    setMoreOptionsOpen(false);
    resetOtpState();
    setFieldErrors({});
    setFormError('');
    setPassword('');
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
    let next = result.user?.role === 'VENDOR' ? '/business/dashboard' : '/home';
    try {
      const postInvite = sessionStorage.getItem('waniconnect.postInviteRoute');
      if (postInvite) {
        sessionStorage.removeItem('waniconnect.postInviteRoute');
        if (postInvite === 'finish-profile') {
          next = '/profile/me/edit?step=1';
          toast.success(t('login.toast.welcomeFinish'), {
            position: 'top-center',
            duration: 5000,
          });
        } else {
          toast.success(t('login.toast.welcome'), { position: 'top-center' });
        }
      }
    } catch {
      // ignore
    }
    navigate(next, { replace: true });
  };

  const validatePhoneBlur = () => {
    if (!phone.trim()) {
      setFieldErrors((prev) => ({ ...prev, phone: t('login.errors.phoneRequired') }));
      return;
    }
    if (!isValidNationalPhone(phone, phoneCountryCode)) {
      setFieldErrors((prev) => ({ ...prev, phone: t('login.errors.phoneInvalid') }));
    }
  };

  const validateEmailBlur = () => {
    if (!email.trim()) {
      setFieldErrors((prev) => ({ ...prev, email: t('login.errors.emailRequired') }));
      return;
    }
    if (!isValidEmailAddress(email)) {
      setFieldErrors((prev) => ({ ...prev, email: t('login.errors.emailInvalid') }));
    }
  };

  const validatePasswordBlur = () => {
    if (!password) {
      setFieldErrors((prev) => ({ ...prev, password: t('login.errors.passwordRequired') }));
    }
  };

  const handlePasswordLogin = async () => {
    const errors = {};
    if (isWhatsAppPassword) {
      if (!phone.trim()) errors.phone = t('login.errors.phoneRequired');
      else if (!isValidNationalPhone(phone, phoneCountryCode)) {
        errors.phone = t('login.errors.phoneInvalid');
      }
    } else if (!email.trim()) {
      errors.email = t('login.errors.emailRequired');
    } else if (!isValidEmailAddress(email)) {
      errors.email = t('login.errors.emailInvalid');
    }
    if (!password) errors.password = t('login.errors.passwordRequired');
    if (Object.keys(errors).length) {
      showFieldErrors(errors);
      return;
    }
    setStatusMessage(t('login.status.signingIn'));
    setFormError('');
    setLoading(true);
    try {
      const result = await loginUser({
        identifier: isWhatsAppPassword ? phone.trim() : email.trim(),
        password,
        ...(isWhatsAppPassword ? { phoneCountryCode } : {}),
      });
      completeLogin(result);
    } catch (err) {
      if (!err?.response) {
        showFormError(t('login.errors.serverUnreachable'));
      } else {
        showFormError(err?.response?.data?.message || t('login.errors.credentials'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendWhatsAppOtp = async () => {
    const national = normalizePhoneDigits(phone);
    if (!isValidNationalPhone(national, phoneCountryCode)) {
      showFieldErrors({ phone: t('login.errors.phoneInvalid') });
      return;
    }
    setStatusMessage(t('login.status.sendingWhatsapp'));
    setFormError('');
    setLoading(true);
    try {
      const result = await sendWhatsAppLoginOtp(national, phoneCountryCode);
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      if (result?.devOtp) {
        toast(`Dev OTP: ${result.devOtp}`, { position: 'top-center', icon: '📱', duration: 12000 });
      }
      setStatusMessage(t('login.status.whatsappSent'));
    } catch (err) {
      const raw = err?.response?.data?.message;
      const apiMessage = Array.isArray(raw) ? raw[0] : raw;
      if (
        typeof apiMessage === 'string'
        && /no account found/i.test(apiMessage)
      ) {
        showFieldErrors({ phone: t('login.errors.accountNotFound') });
      } else {
        showFormError(formatWhatsAppOtpError(err, t('login.errors.whatsappSendFailed')));
      }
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
      showFieldErrors({ otp: t('login.errors.otpWhatsapp') });
      return;
    }
    const national = normalizePhoneDigits(phone);
    setStatusMessage(t('login.status.verifyingWhatsapp'));
    setFormError('');
    setLoading(true);
    try {
      const result = await verifyWhatsAppLoginOtp(national, phoneCountryCode, completedOtp);
      completeLogin(result);
    } catch (err) {
      showFieldErrors({ otp: err?.response?.data?.message || t('login.errors.otpInvalid') });
    } finally {
      setLoading(false);
    }
  };

  const handleSendEmailOtp = async () => {
    const value = email.trim().toLowerCase();
    if (!isValidEmailAddress(value)) {
      showFieldErrors({ email: t('login.errors.emailInvalid') });
      return;
    }
    setStatusMessage(t('login.status.sendingEmail'));
    setFormError('');
    setLoading(true);
    try {
      await sendEmailLoginOtp(value);
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      setStatusMessage(t('login.status.emailSent'));
    } catch (err) {
      showFormError(err?.response?.data?.message || t('login.errors.emailSendFailed'));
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
      showFieldErrors({ otp: t('login.errors.otpEmail') });
      return;
    }
    setStatusMessage(t('login.status.verifyingEmail'));
    setFormError('');
    setLoading(true);
    try {
      const result = await verifyEmailLoginOtp(email.trim().toLowerCase(), completedOtp);
      completeLogin(result);
    } catch (err) {
      showFieldErrors({ otp: err?.response?.data?.message || t('login.errors.otpInvalid') });
    } finally {
      setLoading(false);
    }
  };

  const handlePrimary = () => {
    if (loginMethod === 'password') {
      handlePasswordLogin();
      return;
    }
    if (loginMethod === 'whatsapp') {
      handleWhatsAppLogin();
      return;
    }
    if (loginMethod === 'emailOtp') {
      handleEmailOtpLogin();
    }
  };

  const title = loginMethod === 'whatsapp' && otpSent
    ? t('login.title.whatsappCode')
    : loginMethod === 'emailOtp' && otpSent
      ? t('login.title.emailCode')
      : loginMethod === 'password'
        ? t('login.title.password')
        : loginMethod === 'emailOtp'
          ? t('login.title.email')
          : t('login.title.whatsapp');

  const subtitle = loginMethod === 'whatsapp' && otpSent
    ? t('login.subtitle.whatsappCodeSent', { destination: maskPhoneNumber(phoneCountryCode, phone) })
    : loginMethod === 'emailOtp' && otpSent
      ? t('login.subtitle.emailCodeSent', { destination: maskEmailAddress(email) })
      : loginMethod === 'password'
        ? isWhatsAppPassword
          ? t('login.subtitle.passwordWhatsapp')
          : t('login.subtitle.passwordEmail')
        : loginMethod === 'emailOtp'
          ? t('login.subtitle.email')
          : t('login.subtitle.whatsapp');

  const titleEyebrow = loginMethod === 'whatsapp' && otpSent
    ? t('login.eyebrow.whatsappVerify')
    : loginMethod === 'emailOtp' && otpSent
      ? t('login.eyebrow.emailVerify')
      : loginMethod === 'password'
        ? t('login.eyebrow.password')
        : loginMethod === 'emailOtp'
          ? t('login.eyebrow.email')
          : t('login.eyebrow.welcome');

  const nextLabel = loginMethod === 'whatsapp' && !otpSent
    ? (loading ? t('login.actions.sendingCode') : t('login.actions.continueWhatsapp'))
    : loginMethod === 'emailOtp' && !otpSent
      ? (loading ? t('login.actions.sendingCode') : t('login.actions.sendEmailCode'))
      : loginMethod === 'whatsapp' || loginMethod === 'emailOtp'
        ? t('login.actions.verifySignIn')
        : t('login.actions.signIn');

  const showPhoneField = (loginMethod === 'whatsapp' && !otpSent)
    || (loginMethod === 'password' && passwordVia === 'whatsapp');
  const showEmailField = (loginMethod === 'emailOtp' && !otpSent)
    || (loginMethod === 'password' && passwordVia === 'email');

  if (isAuthenticated) {
    return <Navigate to={user?.role === 'VENDOR' ? '/business/dashboard' : '/home'} replace />;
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
        brandEyebrow={t('login.brand.eyebrow')}
        brandHeadline={t('login.brand.headline')}
        brandSubhead={t('login.brand.subhead')}
        brandHighlights={signInHighlights}
        onNext={handlePrimary}
        nextDisabled={loading}
        nextLoading={loading}
        nextLabel={nextLabel}
        showNext={!(loginMethod === 'whatsapp' && !otpSent)}
        showBack={false}
        onSkip={() => navigate('/signup')}
        skipLabel={t('login.actions.createAccount')}
        bodyKey={`${loginMethod}-${passwordVia}-${otpSent ? 'otp' : 'form'}`}
        footerNote={<LegalConsentNote />}
      >
        {formError ? <FlowFormAlert message={formError} /> : null}

        {showPhoneField ? (
          <FlowField
            label={t('login.fields.whatsappNumber')}
            fieldKey="phone"
            error={fieldErrors.phone}
          >
            <div className="flex items-stretch gap-2.5" data-phone-row>
              <PhoneCodeSelect
                value={phoneCountryCode}
                options={phoneCountryCodes}
                onChange={(code) => {
                  setPhoneCountryCode(code);
                  setPhone((current) => normalizePhoneDigits(current).slice(0, maxNationalDigits(code)));
                  resetOtpState();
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
                  placeholder={t('login.fields.whatsappPlaceholder')}
                  maxLength={phoneMaxDigits}
                  value={phone}
                  onChange={(event) => {
                    setPhone(normalizePhoneDigits(event.target.value).slice(0, phoneMaxDigits));
                    clearFieldError('phone');
                    setFormError('');
                    resetOtpState();
                  }}
                  onBlur={validatePhoneBlur}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && loginMethod === 'whatsapp') handleWhatsAppLogin();
                  }}
                  aria-invalid={fieldErrors.phone ? 'true' : undefined}
                  className={inputClass(Boolean(fieldErrors.phone), 'pl-11')}
                />
              </div>
            </div>
          </FlowField>
        ) : null}

        {showEmailField ? (
          <FlowField label={t('login.fields.email')} fieldKey="email" error={fieldErrors.email}>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={t('login.fields.emailPlaceholder')}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearFieldError('email');
                  setFormError('');
                  resetOtpState();
                }}
                onBlur={validateEmailBlur}
                aria-invalid={fieldErrors.email ? 'true' : undefined}
                className={inputClass(Boolean(fieldErrors.email), 'pl-11')}
              />
            </div>
          </FlowField>
        ) : null}

        {loginMethod === 'password' ? (
          <FlowField label={t('login.fields.password')} fieldKey="password" error={fieldErrors.password}>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder={t('login.fields.passwordPlaceholder')}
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
                aria-label={showPwd ? t('login.fields.hidePassword') : t('login.fields.showPassword')}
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
                {t('login.actions.forgotPassword')}
              </button>
            </div>
          </FlowField>
        ) : null}

        {loginMethod === 'whatsapp' && otpSent ? (
          <>
            <FlowField label={t('login.fields.whatsappCode')} fieldKey="otp" error={fieldErrors.otp}>
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
                  clearFieldError('otp');
                  setFormError('');
                  if (next.length === 6) handleWhatsAppLogin(next);
                }}
                label={t('login.fields.whatsappCode')}
              />
            </FlowField>
            <div className="flex flex-col items-start gap-2.5 -mt-2">
              <button
                type="button"
                onClick={handleSendWhatsAppOtp}
                disabled={loading || resendSeconds > 0}
                className="block text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4"
              >
                {resendSeconds > 0
                  ? t('login.actions.resendIn', { seconds: resendSeconds })
                  : t('login.actions.resendCode')}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetOtpState();
                  setFieldErrors({});
                  setFormError('');
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6B5344]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                {t('login.actions.changeNumber')}
              </button>
            </div>
          </>
        ) : null}

        {loginMethod === 'emailOtp' && otpSent ? (
          <>
            <FlowField label={t('login.fields.emailCode')} fieldKey="otp" error={fieldErrors.otp}>
              <OtpBoxes
                value={otp}
                onChange={(next) => {
                  setOtp(next);
                  clearFieldError('otp');
                  setFormError('');
                  if (next.length === 6) handleEmailOtpLogin(next);
                }}
                label={t('login.fields.emailCode')}
              />
            </FlowField>
            <div className="flex flex-col items-start gap-2.5 -mt-2">
              <button
                type="button"
                onClick={handleSendEmailOtp}
                disabled={loading || resendSeconds > 0}
                className="block text-[13px] font-semibold text-[#6B1428] disabled:text-[#A69384] disabled:no-underline underline underline-offset-4"
              >
                {resendSeconds > 0
                  ? t('login.actions.resendIn', { seconds: resendSeconds })
                  : t('login.actions.resendCode')}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetOtpState();
                  setFieldErrors({});
                  setFormError('');
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#6B5344]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                {t('login.actions.changeEmail')}
              </button>
            </div>
          </>
        ) : null}

        {/* WhatsApp-first: alternate methods stay behind “More sign-in options” */}
        {!otpSent ? (
          <div className="space-y-3 pt-0.5">
            {loginMethod === 'whatsapp' ? (
              <>
                <button
                  type="button"
                  onClick={handlePrimary}
                  disabled={loading}
                  className="w-full min-h-14 rounded-2xl flex items-center justify-center gap-2 text-[16px] font-bold text-white transition-all disabled:opacity-40 active:scale-[0.99] hover:opacity-95"
                  style={{
                    background: 'linear-gradient(135deg, #6B1428, #8B2540)',
                    boxShadow: '0 3px 12px rgba(107,20,40,0.16)',
                  }}
                >
                  {loading ? (
                    <>
                      <span className="w-5 h-5 rounded-full border-2 border-white/35 border-t-white animate-spin" />
                      {t('login.actions.sendingCode')}
                    </>
                  ) : (
                    <>
                      <MessageCircle className="w-4 h-4 flex-shrink-0" aria-hidden />
                      {t('login.actions.continueWhatsapp')}
                    </>
                  )}
                </button>
                <div className="flex items-center gap-3 pt-0.5" aria-hidden="true">
                  <span className="h-px flex-1 bg-[#E8DDD4]" />
                  <span className="text-[12px] font-medium tracking-wide text-[#A69384]">
                    {t('login.actions.or')}
                  </span>
                  <span className="h-px flex-1 bg-[#E8DDD4]" />
                </div>
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setMoreOptionsOpen((open) => !open)}
                    aria-expanded={moreOptionsOpen}
                    className="mx-auto flex items-center gap-1.5 py-1 text-[13px] font-medium text-[#8A7568] transition-colors hover:text-[#6B1428]"
                  >
                    {t('login.actions.moreOptions')}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${moreOptionsOpen ? 'rotate-180' : ''}`}
                      aria-hidden
                    />
                  </button>
                  {moreOptionsOpen ? (
                    <div className="grid gap-2 pt-0.5" role="list">
                      <button
                        type="button"
                        role="listitem"
                        onClick={() => goPassword('whatsapp')}
                        className="group flex w-full items-center gap-3 rounded-2xl bg-[#F7F1EA] px-3.5 py-3 text-left transition-colors hover:bg-[#F0E6DC] active:scale-[0.99]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#6B1428] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                          <Lock className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-[#1A1A1A]">{t('login.actions.passwordOption')}</span>
                          <span className="block text-[12px] leading-snug text-[#8A7568]">
                            {t('login.actions.passwordOptionHint')}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#C4A89A] group-hover:text-[#6B1428]" aria-hidden />
                      </button>
                      <button
                        type="button"
                        role="listitem"
                        onClick={goEmailOtp}
                        className="group flex w-full items-center gap-3 rounded-2xl bg-[#F7F1EA] px-3.5 py-3 text-left transition-colors hover:bg-[#F0E6DC] active:scale-[0.99]"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#6B1428] shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                          <Mail className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-[#1A1A1A]">{t('login.actions.emailOtpOption')}</span>
                          <span className="block text-[12px] leading-snug text-[#8A7568]">
                            {t('login.actions.emailOtpOptionHint')}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#C4A89A] group-hover:text-[#6B1428]" aria-hidden />
                      </button>
                    </div>
                  ) : null}
                </div>
              </>
            ) : null}

            {loginMethod === 'password' ? (
              <div className="flex flex-col items-start gap-2.5">
                <button
                  type="button"
                  onClick={goWhatsAppOtp}
                  className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8A7568]"
                >
                  <MessageCircle className="h-4 w-4 text-[#128C7E]" aria-hidden />
                  {t('login.actions.backWhatsapp')}
                </button>
                {passwordVia === 'whatsapp' ? (
                  <button
                    type="button"
                    onClick={() => goPassword('email')}
                    className="text-[13px] font-medium text-[#8A7568] underline underline-offset-4"
                  >
                    {t('login.actions.useEmailPassword')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goPassword('whatsapp')}
                    className="text-[13px] font-medium text-[#8A7568] underline underline-offset-4"
                  >
                    {t('login.actions.useWhatsappPassword')}
                  </button>
                )}
              </div>
            ) : null}

            {loginMethod === 'emailOtp' ? (
              <div className="flex flex-col items-start gap-2.5">
                <button
                  type="button"
                  onClick={goWhatsAppOtp}
                  className="inline-flex items-center gap-2 text-[13px] font-medium text-[#8A7568]"
                >
                  <MessageCircle className="h-4 w-4 text-[#128C7E]" aria-hidden />
                  {t('login.actions.backWhatsapp')}
                </button>
                <button
                  type="button"
                  onClick={() => goPassword('email')}
                  className="text-[13px] font-medium text-[#8A7568] underline underline-offset-4"
                >
                  {t('login.actions.useEmailPassword')}
                </button>
              </div>
            ) : null}
          </div>
        ) : loginMethod !== 'whatsapp' ? (
          <button
            type="button"
            onClick={goWhatsAppOtp}
            className="inline-flex items-center gap-2 self-start text-[13px] font-medium text-[#8A7568]"
          >
            <MessageCircle className="h-4 w-4 text-[#128C7E]" aria-hidden />
            {t('login.actions.backWhatsapp')}
          </button>
        ) : null}
      </FlowScreen>
    </>
  );
}
