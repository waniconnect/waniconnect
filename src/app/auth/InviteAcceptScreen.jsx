import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import {
  CheckCircle, Eye, EyeOff, Heart, KeyRound, Lock, MessageCircle, ShieldCheck, UserRound,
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
import { useDismissBootSplash } from '../utils/dismissBootSplash';
import {
  DpdpConsentCheckbox,
  DPDP_CONSENT_POLICY_VERSION,
} from '../settings/DpdpConsentCheckbox';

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

function buildInviteHighlights({ creatorName, candidateName, isCreatorInvite, creatorRelation }) {
  if (isCreatorInvite) {
    const who = candidateName || 'A candidate';
    const relation = creatorRelation || 'family';
    return [
      {
        icon: UserRound,
        title: `Invited by ${who}`,
        description: `${who} asked you to join as ${relation} on their Wani Connect profile.`,
      },
      {
        icon: ShieldCheck,
        title: 'Your family login',
        description: 'Verify with WhatsApp, then set a password for your creator account.',
      },
      {
        icon: Heart,
        title: 'Shared profile access',
        description: 'After you join, you can help update the same profile together.',
      },
      {
        icon: MessageCircle,
        title: 'Candidate chats',
        description: 'Matches and chat stay with the candidate — only they can message matches.',
      },
    ];
  }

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
      description: 'Verify with WhatsApp, then set a password. Your login stays independent of the creator.',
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
  // TWA/WhatsApp deep link: without this, #wani-boot-splash stays forever over the OTP UI.
  useDismissBootSplash();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [phoneOtpError, setPhoneOtpError] = useState('');
  const [success, setSuccess] = useState(false);
  const [whatsappSendError, setWhatsappSendError] = useState('');

  const [codesSent, setCodesSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const phoneVerifyingRef = useRef(false);
  const phoneOtpRef = useRef('');
  const emailVerifiedRef = useRef(false);
  const phoneVerifiedRef = useRef(false);
  const autoBootstrapRef = useRef(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showCPwd, setShowCPwd] = useState(false);
  const [inviteToken, setInviteToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('t') || slug || '';
  });

  const [inviteInfo, setInviteInfo] = useState(null);
  const [legalConsentAccepted, setLegalConsentAccepted] = useState(false);
  const [legalConsentError, setLegalConsentError] = useState('');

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

  const applyInviteValidation = useCallback((data) => {
    const emailDone = Boolean(data.emailOtpVerified || data.otpVerified);
    const phoneDone = Boolean(data.phoneOtpVerified);
    setEmailVerified(emailDone);
    setPhoneVerified(phoneDone);
    emailVerifiedRef.current = emailDone;
    phoneVerifiedRef.current = phoneDone;
    if (phoneDone) setPhoneOtpSent(true);
    if (emailDone || phoneDone) {
      setCodesSent(true);
    }
    setInviteInfo(data);
  }, []);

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
        applyInviteValidation(data);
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
  }, [inviteToken, applyInviteValidation]);

  useEffect(() => {
    autoBootstrapRef.current = false;
  }, [inviteToken]);

  const candidateName = inviteInfo?.profile?.candidateFullName || '';
  const creatorName = inviteInfo?.creatorName || '';
  const creatorRelation = inviteInfo?.creatorRelation || '';
  const isCreatorInvite = inviteInfo?.kind === 'creator' || inviteInfo?.direction === 'TO_CREATOR';
  const maskedPhone = maskPhone(inviteInfo?.invitePhone, inviteInfo?.invitePhoneCountryCode);
  const inviteValid = Boolean(inviteInfo?.valid);
  const inviteExpired = Boolean(inviteInfo?.expired);
  const requiresPhone = Boolean(inviteInfo?.requiresPhoneVerification ?? inviteInfo?.invitePhone);
  const requiresEmail = Boolean(inviteInfo?.requiresEmailVerification ?? inviteInfo?.inviteEmail);
  const bothVerified = (!requiresEmail || emailVerified) && (!requiresPhone || phoneVerified);

  useEffect(() => {
    phoneOtpRef.current = phoneOtp;
  }, [phoneOtp]);
  useEffect(() => {
    emailVerifiedRef.current = emailVerified;
  }, [emailVerified]);
  useEffect(() => {
    phoneVerifiedRef.current = phoneVerified;
  }, [phoneVerified]);

  // Poll while waiting for the verify-email link (legacy / creator-family invites only).
  useEffect(() => {
    if (!requiresEmail || !inviteToken || !codesSent || emailVerified || !inviteValid || bothVerified) {
      return undefined;
    }
    let cancelled = false;
    const tick = async () => {
      try {
        const data = await validateInviteToken(inviteToken);
        if (cancelled) return;
        if (data.emailOtpVerified || data.otpVerified) {
          applyInviteValidation(data);
        }
      } catch {
        // Ignore transient poll errors.
      }
    };
    const id = setInterval(tick, 4000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [
    inviteToken,
    codesSent,
    emailVerified,
    inviteValid,
    bothVerified,
    requiresEmail,
    applyInviteValidation,
  ]);

  useEffect(() => {
    if (!bothVerified) return;
    setPhoneOtpError('');
    setError('');
    setWhatsappSendError('');
  }, [bothVerified]);

  const canSetPassword = useMemo(
    () => bothVerified && password.length >= 8 && password === confirmPassword,
    [bothVerified, password, confirmPassword],
  );

  const brandHighlights = useMemo(
    () => buildInviteHighlights({
      creatorName,
      candidateName,
      isCreatorInvite,
      creatorRelation,
    }),
    [creatorName, candidateName, isCreatorInvite, creatorRelation],
  );

  /** Quiet background email verify link — only for invites that still carry an email. */
  const sendEmailVerificationQuietly = useCallback(async () => {
    if (!requiresEmail || !inviteToken || emailVerifiedRef.current) return;
    try {
      const result = await sendInviteOtp(inviteToken, 'EMAIL');
      if (result?.alreadyVerified) {
        setEmailVerified(true);
        emailVerifiedRef.current = true;
      }
    } catch {
      // Silent — user only sees WhatsApp on this screen.
    }
  }, [inviteToken, requiresEmail]);

  const sendPhoneCode = useCallback(async () => {
    if (!inviteToken || !requiresPhone) return;
    setError('');
    setWhatsappSendError('');
    try {
      const result = await sendInviteOtp(inviteToken, 'WHATSAPP');
      setPhoneOtpSent(true);
      if (result?.alreadyVerified) {
        setPhoneVerified(true);
        phoneVerifiedRef.current = true;
      }
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send WhatsApp OTP.';
      setWhatsappSendError(message);
      throw err;
    }
  }, [inviteToken, requiresPhone]);

  // Auto-start: WhatsApp OTP (+ quiet email only when still required).
  useEffect(() => {
    if (loading || !inviteValid || bothVerified || autoBootstrapRef.current) return undefined;
    autoBootstrapRef.current = true;
    let cancelled = false;

    (async () => {
      setCodesSent(true);
      if (requiresEmail) void sendEmailVerificationQuietly();
      if (!requiresPhone) return;
      try {
        await sendPhoneCode();
        if (!cancelled) {
          toast.success('WhatsApp code sent.', { position: 'top-center' });
        }
      } catch {
        // WhatsApp error UI handles retry.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    loading,
    inviteValid,
    bothVerified,
    requiresPhone,
    requiresEmail,
    sendEmailVerificationQuietly,
    sendPhoneCode,
  ]);

  const handleVerifyPhone = useCallback(async (codeFromBoxes) => {
    if (!inviteToken || phoneVerifiedRef.current || phoneVerifyingRef.current) return;
    const code = String(codeFromBoxes ?? phoneOtpRef.current ?? phoneOtp ?? '')
      .replace(/\D/g, '')
      .slice(0, 6);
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
      if (requiresEmail) void sendEmailVerificationQuietly();
    } catch (err) {
      const message = err?.response?.data?.message || 'Invalid or expired WhatsApp OTP.';
      setPhoneOtpError(Array.isArray(message) ? message[0] : message);
      showAuthError(Array.isArray(message) ? message[0] : message);
      throw err;
    } finally {
      phoneVerifyingRef.current = false;
    }
  }, [inviteToken, phoneOtp, requiresEmail, sendEmailVerificationQuietly]);

  const onPhoneOtpChange = useCallback((value) => {
    // Keep ref in sync immediately so verify never races a late useEffect update.
    phoneOtpRef.current = value;
    setPhoneOtp(value);
    setPhoneOtpError('');
  }, []);

  const handleAcceptInvite = async () => {
    if (!inviteToken || !canSetPassword) return;
    if (!legalConsentAccepted) {
      setLegalConsentError('Please tick the consent checkbox to continue.');
      toast.error('Please accept the Privacy Policy and Terms to continue.', { position: 'top-center' });
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const result = await acceptInvite({
        token: inviteToken,
        password,
        legalConsentAccepted: true,
        legalConsentPolicyVersion: DPDP_CONSENT_POLICY_VERSION,
      });
      const gaps = Array.isArray(result?.matchingGaps) ? result.matchingGaps : [];
      trackSignupEvent(isCreatorInvite ? 'creator_invite_accepted' : 'invite_accepted', {
        hasMatchingGaps: gaps.length > 0,
      });
      try {
        if (!isCreatorInvite) {
          sessionStorage.setItem(
            'waniconnect.postInviteRoute',
            gaps.length > 0 ? 'finish-profile' : 'home',
          );
        }
      } catch {
        // ignore
      }
      setSuccess(true);
      toast.success(
        isCreatorInvite
          ? 'Family login ready. Sign in to continue.'
          : 'Account ready. Sign in to continue.',
        { position: 'top-center' },
      );
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to complete account setup.';
      setError(Array.isArray(message) ? message[0] : message);
      showAuthError(Array.isArray(message) ? message[0] : message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrimary = () => {
    if (success || !inviteValid) {
      navigate('/login');
      return;
    }
    if (!bothVerified) {
      if (requiresPhone && !phoneVerified) {
        const code = String(phoneOtp || '').replace(/\D/g, '');
        if (code.length === 6) {
          handleVerifyPhone(code).catch(() => {});
          return;
        }
        toast('Enter the WhatsApp code to continue.', { position: 'top-center' });
      }
      return;
    }
    handleAcceptInvite();
  };

  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const phoneOtpReady = String(phoneOtp || '').replace(/\D/g, '').length === 6;

  const nextDisabled = (() => {
    if (loading || submitting) return true;
    if (success || !inviteValid) return false;
    if (!bothVerified) {
      // Allow manual continue/retry once 6 digits are entered.
      if (requiresPhone && !phoneVerified) return !phoneOtpReady;
      return true;
    }
    return !canSetPassword || passwordMismatch || !legalConsentAccepted;
  })();

  const nextLabel = (() => {
    if (success) return 'Go to Sign In';
    if (!inviteValid) return 'Go to Sign In';
    if (!bothVerified) {
      if (requiresPhone && !phoneVerified) {
        return phoneOtpReady ? 'Verify WhatsApp code' : 'Enter WhatsApp code';
      }
      return 'Continue';
    }
    return 'Activate account';
  })();

  const title = (() => {
    if (loading) return 'Loading invite…';
    if (success) return isCreatorInvite ? 'Family login ready' : 'Account ready';
    if (!inviteValid) {
      return inviteExpired ? 'This invite has expired' : 'Invite unavailable';
    }
    if (bothVerified) return 'Set your password';
    if (requiresPhone && phoneVerified) return 'Almost ready';
    if (requiresPhone) return 'Verify WhatsApp';
    return 'Almost ready';
  })();

  const subtitle = (() => {
    if (loading) return 'Checking your invitation.';
    if (success) {
      return isCreatorInvite
        ? 'Your password is set. Sign in with the email saved for this invite to help manage the shared profile.'
        : 'Your password is set. Sign in next — Home will guide you if profile essentials or a photo are still needed for matching.';
    }
    if (!inviteValid) {
      return inviteExpired
        ? (isCreatorInvite
          ? 'Ask them to open Settings → Family access and send a new invite.'
          : 'Ask the person who invited you to open Home and tap Send new invite. Then use the fresh email link.')
        : (error || 'This invite link is no longer valid.');
    }
    if (bothVerified) {
      return isCreatorInvite
        ? 'Choose a password for your family manager login.'
        : 'Choose a password for your candidate login. Matching and chat unlock on your account after you sign in.';
    }
    if (requiresPhone && phoneVerified) {
      return 'Finishing setup — this page updates automatically.';
    }
    if (requiresPhone) {
      return 'Enter the one-time code sent to WhatsApp. Codes expire in about 10 minutes.';
    }
    return 'Finishing invite setup — this page updates automatically.';
  })();

  const brandHeadline = (() => {
    if (!inviteValid && !loading) {
      return inviteExpired ? 'This invite needs a refresh.' : 'This invite is no longer active.';
    }
    return isCreatorInvite
      ? 'Join as family manager.'
      : 'Your profile is ready to claim.';
  })();
  const brandSubhead = (() => {
    if (!inviteValid && !loading) {
      return isCreatorInvite
        ? 'Ask them to send a new invite from Settings → Family access.'
        : 'Ask the person who invited you to send a new invite from their Home screen.';
    }
    if (isCreatorInvite) {
      return candidateName
        ? `${candidateName} invited you${creatorRelation ? ` as ${creatorRelation}` : ''} to help manage their profile.`
        : 'You were invited to help manage a shared profile on Wani Connect.';
    }
    if (creatorName) {
      return `${creatorName} created a shared profile for ${candidateName || 'you'} on Wani Connect.`;
    }
    return 'Someone created a shared profile for you on Wani Connect.';
  })();

  const footnote = (() => {
    if (success) {
      return isCreatorInvite
        ? 'You can sign in with the email saved on this invite.'
        : 'You can sign in with WhatsApp or the email linked to this invite.';
    }
    if (!inviteValid) return 'Need help? Ask them to resend, or contact support.';
    if (maskedPhone) return `Code sent to ${maskedPhone}`;
    return 'Confirm this invite to set your login.';
  })();

  return (
    <FlowScreen
      variant="signin"
      titleEyebrow={success ? 'Done' : (isCreatorInvite ? 'Family invite' : 'Candidate invite')}
      title={title}
      subtitle={subtitle}
      footnote={footnote}
      footnoteIcon={MessageCircle}
      brandEyebrow="Invitation"
      brandHeadline={brandHeadline}
      brandSubhead={brandSubhead}
      brandHighlights={brandHighlights}
      onNext={handlePrimary}
      footerNote={bothVerified && inviteValid && !success ? (
        <DpdpConsentCheckbox
          variant="invite"
          checked={legalConsentAccepted}
          error={legalConsentError}
          onChange={(next) => {
            setLegalConsentAccepted(next);
            if (next) setLegalConsentError('');
          }}
        />
      ) : null}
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
                  ? 'invite-verify'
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
              {isCreatorInvite
                ? (candidateName
                  ? `${candidateName} invited you to help manage their shared profile.`
                  : 'You were invited to help manage a shared profile.')
                : (creatorName
                  ? `${creatorName} invited you to claim this shared profile.`
                  : 'You were invited to claim a shared profile.')}
            </p>
            <ul className="space-y-1.5 text-[13px] text-[#6B7280]">
              {isCreatorInvite ? (
                <>
                  <li>• Verify WhatsApp for your family login</li>
                  <li>• Help update the same shared profile</li>
                  <li>• Only the candidate can chat with matches</li>
                </>
              ) : (
                <>
                  <li>• Verify WhatsApp for your own login</li>
                  <li>• Both of you can update the same profile</li>
                  <li>• Only you can chat with matches</li>
                </>
              )}
            </ul>
          </div>

          {!bothVerified ? (
            <div className="space-y-3" style={{ colorScheme: 'light' }}>
              {requiresPhone && !phoneVerified ? (
                <div className="space-y-1.5">
                  <OtpBlock
                    heading="WhatsApp code"
                    destination={maskedPhone || 'Invite WhatsApp'}
                    hideEdit
                    otp={phoneOtp}
                    onOtpChange={onPhoneOtpChange}
                    verified={phoneVerified}
                    otpSent={phoneOtpSent || codesSent}
                    onSend={sendPhoneCode}
                    onVerify={handleVerifyPhone}
                  />
                  {phoneOtpError ? (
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
              ) : (
                <div className="rounded-2xl border border-[#E8DDD4] bg-white px-4 py-8 flex justify-center">
                  <span className="w-8 h-8 rounded-full border-2 border-[#6B1428]/25 border-t-[#6B1428] animate-spin" />
                </div>
              )}

              {error ? <p className="text-[13px] text-[#DC2626]" role="alert">{error}</p> : null}
            </div>
          ) : null}

          {bothVerified ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 flex items-center gap-2.5 text-[14px] text-[#166534]">
                <CheckCircle className="w-4 h-4 flex-shrink-0" />
                {requiresPhone ? 'WhatsApp verified' : 'Invite verified'}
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
              {isCreatorInvite
                ? 'Sign in with the email saved on this invite to help manage the shared profile.'
                : 'Sign in with your invite email. Finish any matching essentials (including a photo) from Home when you’re ready.'}
            </p>
          </div>
        </div>
      ) : null}
    </FlowScreen>
  );
}
