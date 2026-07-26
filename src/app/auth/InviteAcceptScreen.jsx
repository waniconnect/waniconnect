import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import {
  CheckCircle, Eye, EyeOff, Heart, KeyRound, Lock, Mail, MessageCircle, ShieldCheck, UserRound,
} from 'lucide-react';
import {
  acceptInvite,
  sendInviteOtp,
  validateInviteToken,
  verifyInviteOtp,
} from '../../services/inviteService';
import { trackSignupEvent } from '../../services/signupAnalytics';
import {
  FlowField, FlowScreen, flowInputCls,
} from './signup/SignupFlowShell';
import { OtpBlock } from './signup/SignupAccountFields';

function maskEmail(email) {
  const value = String(email || '').trim();
  if (!value.includes('@')) return '';
  const [local, domain] = value.split('@');
  if (!domain) return '';
  if (local.length <= 2) return `${local.slice(0, 1)}•••@${domain}`;
  return `${local.slice(0, 1)}••••${local.slice(-1)}@${domain}`;
}

function maskPhone(phone, countryCode = '91') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const cc = String(countryCode || '91').replace(/\D/g, '') || '91';
  if (digits.length <= 4) return `+${cc} ${digits}`;
  const first = digits[0];
  const last4 = digits.slice(-4);
  const middleCount = Math.max(1, digits.length - 5);
  return `+${cc} ${first}${'*'.repeat(middleCount)}${last4}`;
}

function buildInviteHighlights({ creatorName, candidateName }) {
  const who = creatorName || 'Someone you know';
  const you = candidateName || 'you';
  return [
    {
      icon: UserRound,
      title: `Invited by ${who}`,
      description: `${who} created a shared profile for ${you} on Wani Connect.`,
    },
    {
      icon: ShieldCheck,
      title: 'Your own login',
      description: 'Verify email and WhatsApp, then set a password. Your login stays independent of the creator.',
    },
    {
      icon: Heart,
      title: 'One shared profile',
      description: 'After you join, both of you can access and update the same profile.',
    },
    {
      icon: MessageCircle,
      title: 'Only you chat',
      description: 'Matches and chat stay with the candidate — only you can message matches.',
    },
  ];
}

export function InviteAcceptScreen() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [emailOtpError, setEmailOtpError] = useState('');
  const [phoneOtpError, setPhoneOtpError] = useState('');
  const [success, setSuccess] = useState(false);
  const [whatsappSendError, setWhatsappSendError] = useState('');

  const [codesSent, setCodesSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const emailVerifyingRef = useRef(false);
  const phoneVerifyingRef = useRef(false);
  const emailOtpRef = useRef('');
  const phoneOtpRef = useRef('');
  const emailVerifiedRef = useRef(false);
  const phoneVerifiedRef = useRef(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showCPwd, setShowCPwd] = useState(false);
  const [inviteToken, setInviteToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('t') || slug || '';
  });

  const [inviteInfo, setInviteInfo] = useState(null);

  const showAuthError = (message) => {
    toast.error(message, { position: 'top-center' });
  };

  // Keep invite accept cream/light even if the app theme is dark.
  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains('dark');
    html.classList.remove('dark');
    const obs = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    obs.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => {
      obs.disconnect();
      if (hadDark) html.classList.add('dark');
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tokenFromQuery = params.get('t');

    if (tokenFromQuery && tokenFromQuery !== inviteToken) {
      setInviteToken(tokenFromQuery);
    }

    if (tokenFromQuery) {
      if (slug) {
        navigate(`/invite/${slug}`, { replace: true });
      }
      return;
    }

    if (!inviteToken && slug) {
      setInviteToken(slug);
    }
  }, [location.search, slug, inviteToken, navigate]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!inviteToken) {
        setError('Invite token is missing.');
        setInviteInfo({ valid: false, expired: false });
        setLoading(false);
        return;
      }
      try {
        const data = await validateInviteToken(inviteToken);
        if (!mounted) return;
        if (!data.valid) {
          setError(data.expired
            ? 'This invite link has expired.'
            : 'This invite is not valid anymore.');
        }
        setEmailVerified(Boolean(data.emailOtpVerified || data.otpVerified));
        setPhoneVerified(Boolean(data.phoneOtpVerified));
        if (data.emailOtpVerified || data.otpVerified) setEmailOtpSent(true);
        if (data.phoneOtpVerified) setPhoneOtpSent(true);
        if (
          (data.emailOtpVerified || data.otpVerified)
          && (!data.requiresPhoneVerification || data.phoneOtpVerified)
        ) {
          setCodesSent(true);
        }
        setInviteInfo(data);
      } catch (err) {
        if (!mounted) return;
        const message = err?.response?.data?.message || 'Unable to load invite details.';
        setError(message);
        setInviteInfo({ valid: false, expired: false });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [inviteToken]);

  const candidateName = inviteInfo?.profile?.candidateFullName || '';
  const creatorName = inviteInfo?.creatorName || '';
  const maskedEmail = maskEmail(inviteInfo?.inviteEmail);
  const maskedPhone = maskPhone(inviteInfo?.invitePhone, inviteInfo?.invitePhoneCountryCode);
  const inviteValid = Boolean(inviteInfo?.valid);
  const inviteExpired = Boolean(inviteInfo?.expired);
  const requiresPhone = Boolean(inviteInfo?.requiresPhoneVerification ?? inviteInfo?.invitePhone);
  const bothVerified = emailVerified && (!requiresPhone || phoneVerified);

  useEffect(() => {
    emailOtpRef.current = emailOtp;
  }, [emailOtp]);
  useEffect(() => {
    phoneOtpRef.current = phoneOtp;
  }, [phoneOtp]);
  useEffect(() => {
    emailVerifiedRef.current = emailVerified;
  }, [emailVerified]);
  useEffect(() => {
    phoneVerifiedRef.current = phoneVerified;
  }, [phoneVerified]);

  // OTP errors must not linger on the password step.
  useEffect(() => {
    if (!bothVerified) return;
    setEmailOtpError('');
    setPhoneOtpError('');
    setError('');
    setWhatsappSendError('');
  }, [bothVerified]);

  const canSetPassword = useMemo(
    () => bothVerified && password.length >= 8 && password === confirmPassword,
    [bothVerified, password, confirmPassword],
  );

  const brandHighlights = useMemo(
    () => buildInviteHighlights({ creatorName, candidateName }),
    [creatorName, candidateName],
  );

  const sendEmailCode = useCallback(async () => {
    if (!inviteToken) return;
    setError('');
    const result = await sendInviteOtp(inviteToken, 'EMAIL');
    setEmailOtpSent(true);
    if (result?.alreadyVerified) setEmailVerified(true);
  }, [inviteToken]);

  const sendPhoneCode = useCallback(async () => {
    if (!inviteToken || !requiresPhone) return;
    setError('');
    setWhatsappSendError('');
    try {
      const result = await sendInviteOtp(inviteToken, 'WHATSAPP');
      setPhoneOtpSent(true);
      if (result?.alreadyVerified) setPhoneVerified(true);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send WhatsApp OTP.';
      setWhatsappSendError(message);
      throw err;
    }
  }, [inviteToken, requiresPhone]);

  const handleSendAllCodes = async () => {
    if (!inviteToken) return;
    setSubmitting(true);
    setError('');
    setWhatsappSendError('');
    try {
      await sendEmailCode();
      if (requiresPhone) {
        try {
          await sendPhoneCode();
        } catch {
          // Email may have succeeded; keep the verify UI so they can retry WhatsApp.
        }
      }
      setCodesSent(true);
      toast.success(
        requiresPhone
          ? 'Codes sent to your email and WhatsApp.'
          : 'Code sent to your invite email.',
        { position: 'top-center' },
      );
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send verification codes.';
      setError(message);
      showAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmail = useCallback(async () => {
    if (!inviteToken || emailVerifiedRef.current || emailVerifyingRef.current) return;
    const code = String(emailOtpRef.current || '').replace(/\D/g, '');
    if (code.length !== 6) return;
    emailVerifyingRef.current = true;
    setEmailOtpError('');
    try {
      await verifyInviteOtp(inviteToken, code, 'EMAIL');
      emailVerifiedRef.current = true;
      setEmailVerified(true);
      setEmailOtpError('');
      toast.success('Email verified.', { position: 'top-center' });
    } catch (err) {
      const message = err?.response?.data?.message || 'Invalid or expired email OTP.';
      setEmailOtpError(Array.isArray(message) ? message[0] : message);
      showAuthError(Array.isArray(message) ? message[0] : message);
    } finally {
      emailVerifyingRef.current = false;
    }
  }, [inviteToken]);

  const handleVerifyPhone = useCallback(async () => {
    if (!inviteToken || phoneVerifiedRef.current || phoneVerifyingRef.current) return;
    const code = String(phoneOtpRef.current || '').replace(/\D/g, '');
    if (code.length !== 6) return;
    phoneVerifyingRef.current = true;
    setPhoneOtpError('');
    try {
      await verifyInviteOtp(inviteToken, code, 'WHATSAPP');
      phoneVerifiedRef.current = true;
      setPhoneVerified(true);
      setWhatsappSendError('');
      setPhoneOtpError('');
      toast.success('WhatsApp verified.', { position: 'top-center' });
    } catch (err) {
      const message = err?.response?.data?.message || 'Invalid or expired WhatsApp OTP.';
      setPhoneOtpError(Array.isArray(message) ? message[0] : message);
      showAuthError(Array.isArray(message) ? message[0] : message);
    } finally {
      phoneVerifyingRef.current = false;
    }
  }, [inviteToken]);

  const onEmailOtpChange = useCallback((value) => {
    setEmailOtp(value);
    setEmailOtpError('');
  }, []);

  const onPhoneOtpChange = useCallback((value) => {
    setPhoneOtp(value);
    setPhoneOtpError('');
  }, []);

  const handleAcceptInvite = async () => {
    if (!inviteToken || !canSetPassword) return;
    setError('');
    setSubmitting(true);
    try {
      const result = await acceptInvite({
        token: inviteToken,
        password,
      });
      const gaps = Array.isArray(result?.matchingGaps) ? result.matchingGaps : [];
      trackSignupEvent('invite_accepted', {
        hasMatchingGaps: gaps.length > 0,
      });
      try {
        sessionStorage.setItem(
          'waniconnect.postInviteRoute',
          gaps.length > 0 ? 'finish-profile' : 'home',
        );
      } catch {
        // ignore
      }
      setSuccess(true);
      toast.success('Account ready. Sign in to continue.', { position: 'top-center' });
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to complete account setup.';
      setError(message);
      showAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimary = () => {
    if (success || !inviteValid) {
      navigate('/login');
      return;
    }
    if (!codesSent) {
      handleSendAllCodes();
      return;
    }
    if (!bothVerified) {
      toast('Enter the codes from email and WhatsApp to continue.', { position: 'top-center' });
      return;
    }
    handleAcceptInvite();
  };

  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const nextDisabled = (() => {
    if (loading || submitting) return true;
    if (success || !inviteValid) return false;
    if (!codesSent) return false;
    if (!bothVerified) return true;
    return !canSetPassword || passwordMismatch;
  })();

  const nextLabel = (() => {
    if (success) return 'Go to Sign In';
    if (!inviteValid) return 'Go to Sign In';
    if (!codesSent) return requiresPhone ? 'Send email & WhatsApp codes' : 'Send email code';
    if (!bothVerified) return 'Verify both codes';
    return 'Activate account';
  })();

  const title = (() => {
    if (loading) return 'Loading invite…';
    if (success) return 'Account ready';
    if (!inviteValid) {
      return inviteExpired ? 'This invite has expired' : 'Invite unavailable';
    }
    if (bothVerified) return 'Set your password';
    if (codesSent) return 'Verify email & WhatsApp';
    return 'Claim your login';
  })();

  const subtitle = (() => {
    if (loading) return 'Checking your invitation.';
    if (success) {
      return 'Your password is set. Sign in next — Home will guide you if profile essentials or a photo are still needed for matching.';
    }
    if (!inviteValid) {
      return inviteExpired
        ? 'Ask the person who invited you to open Home and tap Send new invite. Then use the fresh email link.'
        : (error || 'This invite link is no longer valid. Ask them to send a new invite from Home.');
    }
    if (bothVerified) {
      return 'Choose a password for your candidate login. Matching and chat unlock on your account after you sign in.';
    }
    if (codesSent) {
      return requiresPhone
        ? 'Enter both one-time codes on this page. Codes expire in about 10 minutes.'
        : 'Enter the email one-time code. It expires in about 10 minutes.';
    }
    if (candidateName) {
      return `Welcome ${candidateName}. Verify your invite contacts, then set a password — no biodata or photos on this step.`;
    }
    return 'Verify your invite contacts, then set a password — no biodata or photos on this step.';
  })();

  const brandHeadline = (() => {
    if (!inviteValid && !loading) {
      return inviteExpired ? 'This invite needs a refresh.' : 'This invite is no longer active.';
    }
    return 'Your profile is ready to claim.';
  })();
  const brandSubhead = (() => {
    if (!inviteValid && !loading) {
      return 'Ask the person who invited you to send a new invite from their Home screen.';
    }
    if (creatorName) {
      return `${creatorName} created a shared profile for ${candidateName || 'you'} on Wani Connect.`;
    }
    return 'Someone created a shared profile for you on Wani Connect.';
  })();

  const footnote = (() => {
    if (success) return 'You can sign in with the email that received this invite.';
    if (!inviteValid) return 'Need help? Ask them to resend, or contact support.';
    if (maskedEmail && maskedPhone) return `Codes go to ${maskedEmail} and ${maskedPhone}`;
    if (maskedEmail) return `OTP goes to ${maskedEmail}`;
    return 'OTP goes to the contacts on this invite.';
  })();

  return (
    <FlowScreen
      variant="signin"
      titleEyebrow={success ? 'Done' : 'Candidate invite'}
      title={title}
      subtitle={subtitle}
      footnote={footnote}
      footnoteIcon={Mail}
      brandEyebrow="Invitation"
      brandHeadline={brandHeadline}
      brandSubhead={brandSubhead}
      brandHighlights={brandHighlights}
      onNext={handlePrimary}
      nextDisabled={nextDisabled}
      nextLoading={submitting || loading}
      nextLabel={nextLabel}
      showBack={false}
      onSkip={success || !inviteValid ? undefined : () => navigate('/login')}
      skipLabel="Already have a login? Sign in"
      bodyKey={
        loading
          ? 'invite-loading'
          : success
            ? 'invite-success'
            : !inviteValid
              ? 'invite-invalid'
              : bothVerified
                ? 'invite-password'
                : codesSent
                  ? 'invite-otp'
                  : 'invite-send'
      }
    >
      {loading ? (
        <p className="text-[15px] text-[#8C7A6B]">Loading invite details…</p>
      ) : null}

      {!loading && !success && inviteValid ? (
        <>
          <div className="lg:hidden rounded-2xl border border-[#E8DDD4] bg-white px-4 py-4 space-y-2.5">
            <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B]">
              Why you’re here
            </p>
            <p className="text-[14px] text-[#1A1A1A] leading-snug">
              {creatorName
                ? `${creatorName} invited you to claim this shared profile.`
                : 'You were invited to claim a shared profile.'}
            </p>
            <ul className="space-y-1.5 text-[13px] text-[#6B7280]">
              <li>• Verify email and WhatsApp for your own login</li>
              <li>• Both of you can update the same profile</li>
              <li>• Only you can chat with matches</li>
            </ul>
          </div>

          {!codesSent ? (
            <div
              className="rounded-2xl border border-[#E8DDD4] bg-white px-4 py-4 space-y-3"
              style={{ colorScheme: 'light' }}
            >
              <p className="text-[14px] text-[#1A1A1A] leading-relaxed">
                We’ll send one-time codes to confirm this invitation belongs to you
                {requiresPhone ? ' — email and WhatsApp, like signup.' : '.'}
              </p>
              {maskedEmail ? (
                <p className="text-[13px] text-[#6B7280]">Email · {maskedEmail}</p>
              ) : null}
              {requiresPhone && maskedPhone ? (
                <p className="text-[13px] text-[#6B7280]">WhatsApp · {maskedPhone}</p>
              ) : null}
              {!requiresPhone ? (
                <p className="text-[13px] text-[#9A3412]">
                  No WhatsApp was saved on this invite. Email verification alone is enough for now.
                </p>
              ) : null}
              {error ? <p className="text-[13px] text-[#DC2626]" role="alert">{error}</p> : null}
            </div>
          ) : null}

          {codesSent && !bothVerified ? (
            <div className="space-y-3" style={{ colorScheme: 'light' }}>
              <div className="space-y-1.5">
                <OtpBlock
                  heading="Email code"
                  destination={maskedEmail || 'Invite email'}
                  hideEdit
                  otp={emailOtp}
                  onOtpChange={onEmailOtpChange}
                  verified={emailVerified}
                  otpSent={emailOtpSent}
                  onSend={sendEmailCode}
                  onVerify={handleVerifyEmail}
                />
                {emailOtpError && !emailVerified ? (
                  <p className="text-[13px] text-[#DC2626] px-1" role="alert">{emailOtpError}</p>
                ) : null}
              </div>

              {requiresPhone ? (
                <div className="space-y-1.5">
                  <OtpBlock
                    heading="WhatsApp code"
                    destination={maskedPhone || 'Invite WhatsApp'}
                    hideEdit
                    otp={phoneOtp}
                    onOtpChange={onPhoneOtpChange}
                    verified={phoneVerified}
                    otpSent={phoneOtpSent}
                    onSend={sendPhoneCode}
                    onVerify={handleVerifyPhone}
                  />
                  {phoneOtpError && !phoneVerified ? (
                    <p className="text-[13px] text-[#DC2626] px-1" role="alert">{phoneOtpError}</p>
                  ) : null}
                  {whatsappSendError ? (
                    <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 space-y-2">
                      <p className="text-[13px] text-[#B91C1C]">{whatsappSendError}</p>
                      <button
                        type="button"
                        onClick={() => sendPhoneCode().catch(() => {})}
                        className="min-h-9 px-3 rounded-xl text-xs font-semibold bg-[#6B1428] text-white"
                      >
                        Retry WhatsApp code
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {bothVerified ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 flex items-center gap-2.5 text-[14px] text-[#166534]">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                {requiresPhone ? 'Email and WhatsApp verified' : 'Email verified'}
              </div>

              <FlowField
                label="Create password"
                hint="At least 8 characters."
                error={password && password.length < 8 ? 'Password must be at least 8 characters.' : undefined}
              >
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Create password"
                    className={`${flowInputCls} pl-11 pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#A69384]"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FlowField>

              <FlowField
                label="Confirm password"
                error={passwordMismatch ? 'Passwords do not match.' : undefined}
              >
                <div className="relative">
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#A69384] pointer-events-none" />
                  <input
                    type={showCPwd ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Confirm password"
                    className={`${flowInputCls} pl-11 pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCPwd((v) => !v)}
                    aria-label={showCPwd ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#A69384]"
                  >
                    {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </FlowField>
            </div>
          ) : null}
        </>
      ) : null}

      {!loading && !success && !inviteValid ? (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-4 space-y-2">
          <p className="text-[14px] font-semibold text-[#991B1B]">
            {inviteExpired ? 'Invite expired' : 'Invite not available'}
          </p>
          <p className="text-[14px] text-[#991B1B] leading-relaxed">
            {error || 'Ask the person who invited you to send a new invite from Home.'}
          </p>
        </div>
      ) : null}

      {!loading && success ? (
        <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-[#16A34A] flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[15px] font-semibold text-[#166534]">You’re all set</p>
            <p className="mt-1 text-[14px] text-[#166534] leading-relaxed">
              Sign in with your invite email. Finish any matching essentials (including a photo) from Home when you’re ready.
            </p>
          </div>
        </div>
      ) : null}
    </FlowScreen>
  );
}
