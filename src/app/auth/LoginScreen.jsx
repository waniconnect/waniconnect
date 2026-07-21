import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, Users, Star, Phone, Info, Sparkles, MessageCircle, ChevronDown } from 'lucide-react';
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
import { OtpCodeInput } from '../components/OtpCodeInput';
import { getPhoneCountryCodes, normalizePhoneDigits } from '../utils/phoneData';

const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

const brandMaroon = '#6B1428';
const brandMaroonDark = '#4A0D1C';
const brandMaroonDeep = '#3D0F1A';
const brandMaroonLight = '#8B2540';
const brandGold = '#C4A052';
const brandGoldLight = '#E8D5A3';
const brandGoldDark = '#B8860B';
const brandCream = '#FDF8F3';
const brandCreamDark = '#F5EDE4';

const brandFont = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const primaryBtnShadow = '0 4px 20px rgba(107,20,40,0.35)';
const panelBgMaroon = `linear-gradient(165deg, ${brandMaroonDeep} 0%, ${brandMaroon} 45%, ${brandMaroonDark} 100%)`;
const accentTextGradient = `linear-gradient(90deg, ${brandGoldLight}, ${brandGold})`;
const emailOtpButtonStyle = {
  color: '#5C4033',
  border: '1px solid transparent',
  background: 'linear-gradient(#FFFCF8, #FFFCF8) padding-box, linear-gradient(90deg, #D9655B, #D5A83D, #5E9E6D, #628CC5) border-box',
  boxShadow: '0 3px 14px rgba(107,20,40,0.08)',
};
const whatsAppOtpButtonStyle = {
  border: '1px solid transparent',
  background: 'linear-gradient(#FFFCF8, #FFFCF8) padding-box, linear-gradient(90deg, #128C7E, #25D366) border-box',
  boxShadow: '0 3px 14px rgba(18,140,126,0.10)',
};

const FORCED_LOGOUT_MESSAGE_KEY = 'forcedLogoutMessage';
const phoneCountryCodes = getPhoneCountryCodes();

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

export function LoginScreen() {
  const navigate = useNavigate();
  const { login: authLogin } = useAuthContext();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [, setError] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [loginMethod, setLoginMethod] = useState('password');
  const [phoneCountryCode, setPhoneCountryCode] = useState('91');
  const [showSignInHelp, setShowSignInHelp] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const letterCount = (identifier.match(/[a-z]/gi) || []).length;
  const numericInput = identifier.trim() !== ''
    && /^[+\d\s\-()]+$/.test(identifier.trim());
  const identifierKind = letterCount >= 3
    ? 'email'
    : numericInput
      ? 'phone'
      : null;
  const loginMode = identifierKind ? loginMethod : null;
  const emailOtpAvailable = identifierKind === 'email'
    && isValidEmailAddress(identifier);
  const showAuthError = (message) => {
    setStatusMessage(message);
    toast.error(message, { position: 'top-center' });
  };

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
    navigate('/home');
  };

  const handlePasswordLogin = async () => {
    if (!identifier.trim() || !password) {
      const message = 'Please enter your email/phone and password.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setStatusMessage('Signing in securely.');
    setLoading(true);
    try {
      const result = await loginUser({
        identifier: identifier.trim(),
        password,
        ...(identifierKind === 'phone' ? { phoneCountryCode } : {}),
      });
      completeLogin(result);
    } catch (err) {
      if (!err?.response) {
        const message = 'Unable to reach server. Please ensure backend is running and try again.';
        setError(message);
        showAuthError(message);
      } else {
        const message = err?.response?.data?.message || 'Invalid credentials. Please try again.';
        setError(message);
        showAuthError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendWhatsAppOtp = async () => {
    const national = normalizePhoneDigits(identifier);
    if (!isValidNationalPhone(national, phoneCountryCode)) {
      showAuthError('Enter a valid WhatsApp number.');
      return;
    }
    setError('');
    setStatusMessage('Sending a one-time code to WhatsApp.');
    setLoading(true);
    try {
      const result = await sendWhatsAppLoginOtp(national, phoneCountryCode);
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      if (result?.devOtp) {
        toast(`Dev OTP: ${result.devOtp}`, {
          position: 'top-center',
          icon: '📱',
          duration: 12000,
        });
      } else {
        toast.success('OTP sent on WhatsApp.', { position: 'top-center' });
      }
      setStatusMessage('WhatsApp OTP sent successfully.');
    } catch (err) {
      showAuthError(
        err?.response?.data?.message
          || 'Could not send WhatsApp OTP. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppLogin = async (completedOtp = otp) => {
    if (!otpSent) {
      await handleSendWhatsAppOtp();
      return;
    }
    if (completedOtp.length !== 6) {
      showAuthError('Enter the 6-digit OTP sent to WhatsApp.');
      return;
    }
    const national = normalizePhoneDigits(identifier);
    setError('');
    setStatusMessage('Verifying your WhatsApp OTP.');
    setLoading(true);
    try {
      const result = await verifyWhatsAppLoginOtp(
        national,
        phoneCountryCode,
        completedOtp,
      );
      completeLogin(result);
    } catch (err) {
      showAuthError(
        err?.response?.data?.message
          || 'Invalid or expired OTP. Please try again.',
      );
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
    setError('');
    setStatusMessage('Sending a one-time code to your email.');
    setLoading(true);
    try {
      await sendEmailLoginOtp(email);
      setOtpSent(true);
      setOtp('');
      setResendSeconds(30);
      toast.success('OTP sent to your email.', { position: 'top-center' });
      setStatusMessage('Email OTP sent successfully.');
    } catch (err) {
      showAuthError(
        err?.response?.data?.message
          || 'Could not send email OTP. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleEmailOtpLogin = async (completedOtp = otp) => {
    if (!otpSent) {
      await handleSendEmailOtp();
      return;
    }
    if (completedOtp.length !== 6) {
      showAuthError('Enter the 6-digit OTP sent to your email.');
      return;
    }
    setError('');
    setStatusMessage('Verifying your email OTP.');
    setLoading(true);
    try {
      const result = await verifyEmailLoginOtp(
        identifier.trim().toLowerCase(),
        completedOtp,
      );
      completeLogin(result);
    } catch (err) {
      showAuthError(
        err?.response?.data?.message
          || 'Invalid or expired OTP. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    'w-full py-3.5 rounded-xl border text-sm text-[#2D1810] placeholder:text-[#9A8578] bg-[#FFFCF8] transition-all focus:outline-none focus:ring-2 focus:ring-[#6B1428]/10';

  return (
    <div className="min-h-screen flex" style={{ colorScheme: 'light' }}>
      {/* Left decorative panel */}
      <div
        className="hidden lg:flex lg:w-[45%] flex-col justify-between p-12 relative overflow-hidden flex-shrink-0"
        style={{ background: panelBgMaroon }}
      >
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(rgba(196,160,82,1) 1px,transparent 1px),linear-gradient(90deg,rgba(196,160,82,1) 1px,transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 500,
            height: 500,
            top: '-20%',
            left: '-20%',
            background: `radial-gradient(circle, ${brandGold}35 0%, transparent 65%)`,
            filter: 'blur(48px)',
          }}
          animate={{ x: [0, 42, 0], y: [0, 32, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 400,
            height: 400,
            bottom: '-14%',
            right: '-10%',
            background: `radial-gradient(circle, ${brandMaroonLight}50 0%, transparent 65%)`,
            filter: 'blur(44px)',
          }}
          animate={{ x: [0, -32, 0], y: [0, -24, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />

        <motion.div
          className="flex items-center gap-2.5 sm:gap-3 relative z-10"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <img
            src={brandLogoMark}
            alt=""
            role="presentation"
            className="h-14 w-14 sm:h-16 sm:w-16 xl:h-[4.5rem] xl:w-[4.5rem] object-contain shrink-0"
            decoding="async"
          />
          <div className="min-w-0">
            <span className="font-bold text-white text-xl xl:text-2xl block leading-tight" style={{ fontFamily: brandFont }}>
              <span style={{ fontFamily: "'Noto Serif Devanagari', serif", color: brandGoldLight }}>वाणी</span>{' '}
              Connect
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-white/45">Where traditions meet connections</span>
          </div>
        </motion.div>

        <div className="relative z-10">
          <motion.h2
            className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4"
            style={{ fontFamily: brandFont }}
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.09 } } }}
          >
            {['Find', 'your'].map((word) => (
              <motion.span
                key={word}
                className="inline-block mr-2"
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
                }}
              >
                {word}
              </motion.span>
            ))}
            <br />
            <motion.span
              className="relative inline-block mr-2"
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
              }}
            >
              <motion.span
                className="absolute inset-0 rounded-xl"
                style={{
                  background: 'linear-gradient(105deg, rgba(196,160,82,0.25), rgba(255,255,255,0.06))',
                  border: `1px solid ${brandGold}50`,
                  margin: '-2px -6px',
                }}
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              <span
                className="relative z-10 px-1.5"
                style={{
                  background: accentTextGradient,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                perfect match
              </span>
            </motion.span>
            <motion.span
              className="inline-block"
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
              }}
            >
              today.
            </motion.span>
          </motion.h2>
          <motion.p
            className="text-white/60 text-base mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
          >
            The most trusted Wani matrimonial platform. Hundreds of verified profiles waiting for you.
          </motion.p>

          <div className="relative h-52">
            <motion.div className="absolute bottom-0 left-5 right-5" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.45 }}>
              <motion.div
                className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-4"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                style={{ rotate: 2 }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold" style={{ background: `linear-gradient(135deg, ${brandGoldDark}, ${brandMaroonLight})` }}>P</div>
                  <div>
                    <div className="text-white text-sm font-semibold" style={{ fontFamily: brandFont }}>Parveen W., 26</div>
                    <div className="text-white/55 text-xs">Doctor · Srinagar</div>
                  </div>
                  <span className="ml-auto text-[10px] font-bold" style={{ color: brandGoldLight }}>91%</span>
                </div>
              </motion.div>
            </motion.div>

            <motion.div className="absolute bottom-4 left-2 right-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.6 }}>
              <motion.div
                className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-4"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 1.8 }}
                style={{ rotate: -1 }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold" style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})` }}>S</div>
                  <div>
                    <div className="text-white text-sm font-semibold" style={{ fontFamily: brandFont }}>Sameer W., 29</div>
                    <div className="text-white/55 text-xs">Engineer · Pune</div>
                  </div>
                  <span className="ml-auto text-[10px] font-bold" style={{ color: brandGoldLight }}>95%</span>
                </div>
              </motion.div>
            </motion.div>

            <motion.div className="absolute bottom-9 left-0 right-0" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.75 }}>
              <motion.div
                className="relative bg-white rounded-2xl p-4 shadow-xl overflow-hidden ring-1 ring-[#C4A052]/30"
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
              >
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: `linear-gradient(105deg, transparent 35%, ${brandGold}12 50%, transparent 65%)` }}
                  animate={{ x: ['-100%', '220%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 4 }}
                />
                <div className="flex items-center gap-3 relative">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                    style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})` }}
                  >
                    A
                  </div>
                  <div>
                    <div className="text-[#2D1810] text-sm font-semibold" style={{ fontFamily: brandFont }}>S Amrutkar, 24</div>
                    <div className="text-[#6B5344] text-xs">Deloitte, MBA · Mumbai</div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="text-xs font-bold" style={{ color: brandMaroon }}>98%</div>
                    <div className="flex gap-px mt-0.5 justify-end">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-2.5 h-2.5 fill-[#C4A052] text-[#C4A052]" />
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 relative z-10">
          {[[Users, '50+ Families'], [ShieldCheck, 'Verified'], [Sparkles, 'Private']].map(([Icon, label], i) => (
            <motion.div
              key={label}
              className="flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 border border-white/15 bg-white/10"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.9 + i * 0.12, ease: 'easeOut' }}
              whileHover={{ scale: 1.06 }}
            >
              <Icon className="w-3.5 h-3.5" style={{ color: brandGoldLight }} />
              <span className="text-white/80 text-xs font-medium">{label}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Right: form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10" style={{ background: `linear-gradient(180deg, ${brandCream} 0%, #FFFCF8 50%, ${brandCreamDark} 100%)` }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-lg"
        >
          <div className="lg:hidden flex flex-col items-center mb-8">
            <div
              className="inline-flex items-center justify-center rounded-2xl mb-3 shadow-md border p-2 sm:p-2.5"
              style={{ background: '#fff', borderColor: `${brandGold}45` }}
            >
              <img
                src={brandLogoMark}
                alt=""
                role="presentation"
                className="h-14 w-14 sm:h-16 sm:w-16 object-contain"
                decoding="async"
              />
            </div>
            <h1 className="text-xl font-bold text-[#2D1810]" style={{ fontFamily: brandFont }}>
              <span style={{ fontFamily: "'Noto Serif Devanagari', serif", color: brandMaroon }}>वाणी</span> Connect
            </h1>
          </div>

          <div className="bg-white rounded-2xl p-8 sm:p-10 shadow-[0_8px_40px_rgba(107,20,40,0.08)] border border-[#E8DDD4]/80">
            <div className="inline-flex items-center gap-2 mb-4">
              <span className="h-px w-6" style={{ background: `linear-gradient(90deg, transparent, ${brandGold})` }} />
              <span className="text-[10px] uppercase tracking-[0.16em] font-semibold" style={{ color: '#9A7229' }}>Sign in</span>
              <span className="h-px w-6" style={{ background: `linear-gradient(90deg, ${brandGold}, transparent)` }} />
            </div>
            <h2 className="text-3xl font-bold text-[#2D1810] mb-1" style={{ fontFamily: brandFont }}>Welcome back</h2>
            <p className="text-[#6B5344] text-base mb-7">Sign in to continue finding your match</p>

            <div
              className="rounded-xl border px-3.5 py-2.5 mb-6"
              style={{ borderColor: `${brandGold}40`, background: brandCream }}
            >
              <button
                type="button"
                onClick={() => setShowSignInHelp((visible) => !visible)}
                aria-expanded={showSignInHelp}
                className="flex w-full items-center gap-2 text-left"
              >
                <Info className="w-3.5 h-3.5 flex-shrink-0" style={{ color: brandMaroon }} />
                <span className="flex-1 text-[11px] font-semibold text-[#5C4033]">
                  Profile Creator or Candidate?
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#9A8578] transition-transform ${showSignInHelp ? 'rotate-180' : ''}`}
                />
              </button>
              <AnimatePresence initial={false}>
                {showSignInHelp && (
                  <motion.p
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden pl-5.5 pt-2 text-[11px] leading-relaxed text-[#6B5344]"
                  >
                    Both sign in independently with their own credentials. Candidate chats are exclusively accessible to the candidate.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
              {statusMessage}
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1.5 uppercase tracking-wide">
                Email or Mobile Number
              </label>
              <motion.div layout className="flex gap-2">
                <AnimatePresence initial={false}>
                  {identifierKind === 'phone' && (
                    <motion.div
                      key="country-code"
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: 68, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-visible"
                    >
                      <PhoneCodeSelect
                        value={phoneCountryCode}
                        options={phoneCountryCodes}
                        onChange={(code) => {
                          setPhoneCountryCode(code);
                          if (code === '91') {
                            setIdentifier((current) => normalizePhoneDigits(current).slice(0, 10));
                          }
                          setOtpSent(false);
                          setOtp('');
                          setResendSeconds(0);
                          setLoginMethod('password');
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
                <motion.div layout className="relative min-w-0 flex-1">
                  {identifierKind === 'phone' ? (
                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#128C7E] pointer-events-none" />
                  ) : (
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9A8578] pointer-events-none" />
                  )}
                  <input
                    type="text"
                    inputMode={identifierKind === 'phone' ? 'tel' : 'email'}
                    autoComplete="username"
                    placeholder={identifierKind === 'phone' ? 'Registered mobile number' : 'Enter your email or registered mobile'}
                    maxLength={identifierKind === 'phone' && phoneCountryCode === '91' ? 10 : undefined}
                    value={identifier}
                    onChange={(event) => {
                      const rawValue = event.target.value;
                      const nextValue = identifierKind === 'phone'
                        && /^[+\d\s\-()]*$/.test(rawValue)
                        ? normalizePhoneDigits(event.target.value).slice(
                          0,
                          phoneCountryCode === '91'
                            ? 10
                            : Math.max(4, 15 - phoneCountryCode.length),
                        )
                        : rawValue;
                      setIdentifier(nextValue);
                      setOtpSent(false);
                      setOtp('');
                      setResendSeconds(0);
                      setLoginMethod('password');
                    }}
                    className={`${inputCls} pl-10 pr-4`}
                    style={{ borderColor: identifierKind === 'phone' ? '#B9DED7' : '#E8DDD4' }}
                    onFocus={(event) => {
                      event.target.style.borderColor = identifierKind === 'phone'
                        ? '#128C7E'
                        : brandMaroon;
                    }}
                    onBlur={(event) => {
                      event.target.style.borderColor = identifierKind === 'phone'
                        ? '#B9DED7'
                        : '#E8DDD4';
                    }}
                  />
                </motion.div>
              </motion.div>
            </div>

            <AnimatePresence mode="wait">
            {loginMode === 'password' && (
              <motion.div
                key="password-login"
                className="mt-5"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[#5C4033] uppercase tracking-wide">Password</label>
                  <button
                    type="button"
                    onClick={() => navigate('/forgot-password')}
                    className="text-xs font-semibold hover:underline"
                    style={{ color: brandMaroon }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9A8578] pointer-events-none" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    onKeyDown={(event) => { if (event.key === 'Enter') handlePasswordLogin(); }}
                    className={`${inputCls} pl-10 pr-10`}
                    style={{ borderColor: '#E8DDD4' }}
                    onFocus={(event) => { event.target.style.borderColor = brandMaroon; }}
                    onBlur={(event) => { event.target.style.borderColor = '#E8DDD4'; }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((visible) => !visible)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9A8578] hover:text-[#6B5344]"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                <div className="relative mt-7">
                  <div className="absolute -inset-px rounded-xl opacity-50" style={{ background: `linear-gradient(135deg, ${brandGold}, transparent)` }} />
                  <button
                    type="button"
                    onClick={handlePasswordLogin}
                    disabled={loading}
                    className="relative w-full py-4 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
                    style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow, fontFamily: brandFont }}
                  >
                    {loading ? 'Signing in…' : 'Sign In'}
                  </button>
                </div>

                {identifierKind === 'phone' && (
                  <div className="mt-5">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="h-px flex-1 bg-[#E8DDD4]" />
                      <span className="text-[11px] font-medium uppercase tracking-wide text-[#9A8578]">or</span>
                      <span className="h-px flex-1 bg-[#E8DDD4]" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('whatsapp');
                        setError('');
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-opacity hover:opacity-90"
                      style={whatsAppOtpButtonStyle}
                    >
                      <MessageCircle className="h-4 w-4 text-[#128C7E]" />
                      <span
                        className="bg-clip-text text-transparent"
                        style={{ backgroundImage: 'linear-gradient(90deg, #128C7E, #25B95D)' }}
                      >
                        Sign in via WhatsApp OTP
                      </span>
                    </button>
                  </div>
                )}

                {emailOtpAvailable && (
                  <div className="mt-5">
                    <div className="flex items-center gap-3 mb-4">
                      <span className="h-px flex-1 bg-[#E8DDD4]" />
                      <span className="text-[11px] font-medium uppercase tracking-wide text-[#9A8578]">or</span>
                      <span className="h-px flex-1 bg-[#E8DDD4]" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMethod('emailOtp');
                        setError('');
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-opacity hover:opacity-90"
                      style={emailOtpButtonStyle}
                    >
                      <Mail className="h-4 w-4 text-[#D65348]" />
                      <span
                        className="bg-clip-text text-transparent"
                        style={{ backgroundImage: 'linear-gradient(90deg, #D9655B, #C69A32, #4F9060, #547EB7)' }}
                      >
                        Sign in via Email OTP
                      </span>
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {loginMode === 'whatsapp' && (
              <motion.div
                key="whatsapp-login"
                className="mt-5"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('password');
                    setOtpSent(false);
                    setOtp('');
                    setError('');
                  }}
                  className="mb-4 flex items-center gap-1.5 text-xs font-semibold hover:underline"
                  style={{ color: brandMaroon }}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Use password instead
                </button>
                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendWhatsAppOtp}
                    disabled={loading}
                    className="w-full py-4 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
                    style={{
                      background: 'linear-gradient(135deg, #128C7E, #25D366)',
                      boxShadow: '0 4px 20px rgba(18,140,126,0.28)',
                      fontFamily: brandFont,
                    }}
                  >
                    {loading ? 'Sending OTP…' : 'Send OTP on WhatsApp'}
                  </button>
                ) : (
                  <div className="rounded-2xl border border-[#CFE8E2] bg-[#F4FCF9] p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-sm font-semibold text-[#2D1810]">Enter WhatsApp OTP</p>
                        <p className="text-[11px] text-[#7D6659] mt-0.5">
                          Sent to {maskPhoneNumber(phoneCountryCode, identifier)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSendWhatsAppOtp}
                        disabled={loading || resendSeconds > 0}
                        className="text-xs font-semibold disabled:opacity-50"
                        style={{ color: '#128C7E' }}
                      >
                        {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend'}
                      </button>
                    </div>

                    <OtpCodeInput
                      value={otp}
                      onChange={setOtp}
                      onComplete={handleWhatsAppLogin}
                      accent="green"
                    />

                    <button
                      type="button"
                      onClick={() => handleWhatsAppLogin()}
                      disabled={loading || otp.length !== 6}
                      className="w-full mt-4 py-3.5 rounded-xl text-white font-semibold text-sm transition-opacity disabled:opacity-45"
                      style={{
                        background: 'linear-gradient(135deg, #128C7E, #25D366)',
                        boxShadow: '0 4px 18px rgba(18,140,126,0.22)',
                      }}
                    >
                      {loading ? 'Verifying…' : 'Verify OTP & Sign In'}
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {loginMode === 'emailOtp' && (
              <motion.div
                key="email-otp-login"
                className="mt-5"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('password');
                    setOtpSent(false);
                    setOtp('');
                    setError('');
                  }}
                  className="mb-4 flex items-center gap-1.5 text-xs font-semibold hover:underline"
                  style={{ color: brandMaroon }}
                >
                  <Lock className="h-3.5 w-3.5" />
                  Use password instead
                </button>

                {!otpSent ? (
                  <button
                    type="button"
                    onClick={handleSendEmailOtp}
                    disabled={loading}
                    className="w-full py-4 rounded-xl font-semibold text-sm transition-opacity hover:opacity-90 disabled:opacity-60"
                    style={{ ...emailOtpButtonStyle, fontFamily: brandFont }}
                  >
                    {loading ? 'Sending OTP…' : 'Send OTP via Email'}
                  </button>
                ) : (
                  <div className="rounded-2xl border border-[#E7D8D5] bg-[#FFFAF9] p-4 sm:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-sm font-semibold text-[#2D1810]">Enter Email OTP</p>
                        <p className="text-[11px] text-[#7D6659] mt-0.5">
                          Sent to {maskEmailAddress(identifier)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSendEmailOtp}
                        disabled={loading || resendSeconds > 0}
                        className="text-xs font-semibold disabled:opacity-50"
                        style={{ color: '#EA4335' }}
                      >
                        {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend'}
                      </button>
                    </div>

                    <OtpCodeInput
                      value={otp}
                      onChange={setOtp}
                      onComplete={handleEmailOtpLogin}
                    />

                    <button
                      type="button"
                      onClick={() => handleEmailOtpLogin()}
                      disabled={loading || otp.length !== 6}
                      className="w-full mt-4 py-3.5 rounded-xl text-white font-semibold text-sm transition-opacity disabled:opacity-45"
                      style={{
                        background: primaryBtnGradient,
                        boxShadow: primaryBtnShadow,
                      }}
                    >
                      {loading ? 'Verifying…' : 'Verify OTP & Sign In'}
                    </button>
                  </div>
                )}
              </motion.div>
            )}
            </AnimatePresence>

            <p className="text-center text-sm text-[#6B5344] mt-5">
              Don&apos;t have an account?{' '}
              <button type="button" onClick={() => navigate('/signup')} className="font-semibold hover:underline" style={{ color: brandMaroon }}>
                Create Account
              </button>
            </p>
          </div>

          <p className="text-center text-xs text-[#9A8578] mt-5">
            By continuing, you agree to our{' '}
            <button type="button" onClick={() => navigate('/terms')} className="hover:underline font-medium" style={{ color: brandMaroon }}>Terms of Use</button>
            {' '}&amp;{' '}
            <button type="button" onClick={() => navigate('/privacy')} className="hover:underline font-medium" style={{ color: brandMaroon }}>Privacy Policy</button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
