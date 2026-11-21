import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import { CheckCircle2, MailWarning } from 'lucide-react';
import { verifyEmailLink, resendEmailVerification } from '../../services/authService';
import { verifyInviteEmailLink } from '../../services/inviteService';
import { getMySettings } from '../../services/settingsService';
import { useAuthContext } from '../../context/AuthContext';
import { FlowScreen, FlowFormAlert } from './signup/SignupFlowShell';
import { useDismissBootSplash } from '../utils/dismissBootSplash';

/**
 * Public page opened from email verification links.
 * Signup: /verify-email?token=…
 * Invite: /verify-email?token=…&purpose=invite&inviteToken=…
 */
export function VerifyEmailScreen() {
  useDismissBootSplash();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { token: authToken, user, updateUser } = useAuthContext();
  const token = String(params.get('token') || '').trim();
  const purpose = String(params.get('purpose') || '').trim().toLowerCase();
  const isInvite = purpose === 'invite';
  const inviteTokenFromQuery = String(params.get('inviteToken') || '').trim();

  const [status, setStatus] = useState(token ? 'loading' : 'invalid');
  const [message, setMessage] = useState(
    token ? 'Verifying your email…' : 'This verification link is invalid.',
  );
  const [inviteToken, setInviteToken] = useState(inviteTokenFromQuery);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const result = isInvite
          ? await verifyInviteEmailLink(token)
          : await verifyEmailLink(token);
        if (cancelled) return;
        const nextStatus = result?.status || (result?.success ? 'verified' : 'invalid');
        setStatus(nextStatus);
        setMessage(result?.message || 'Unable to verify this link.');
        if (result?.inviteToken) setInviteToken(result.inviteToken);

        // Keep AuthContext in sync so Home "Verified" does not stay stale.
        const verifiedOk = nextStatus === 'verified' || nextStatus === 'already_verified';
        if (!isInvite && verifiedOk && authToken && typeof updateUser === 'function') {
          updateUser({
            emailVerified: true,
            ...(result?.email ? { email: result.email } : {}),
            ...(result?.emailVerifiedAt ? { emailVerifiedAt: result.emailVerifiedAt } : {}),
          });
          try {
            const settings = await getMySettings();
            if (cancelled || !settings?.account) return;
            updateUser({
              emailVerified: Boolean(settings.account.emailVerified),
              phoneVerified: Boolean(settings.account.phoneVerified),
              ...(settings.account.email ? { email: settings.account.email } : {}),
              ...(settings.account.phone ? { phone: settings.account.phone } : {}),
              ...(settings.account.phoneCountryCode
                ? { phoneCountryCode: settings.account.phoneCountryCode }
                : {}),
            });
          } catch {
            /* local patch above is enough for journey Verified */
          }
        }
      } catch (err) {
        if (cancelled) return;
        setStatus('invalid');
        setMessage(err?.response?.data?.message || 'This verification link is invalid.');
      }
    })();
    return () => { cancelled = true; };
  }, [token, isInvite, authToken, updateUser]);

  const handleResend = async () => {
    if (isInvite) {
      const dest = inviteToken
        ? `/invite/claim?t=${encodeURIComponent(inviteToken)}`
        : '/login';
      navigate(dest);
      return;
    }
    if (!authToken) {
      navigate('/login', { state: { from: '/verify-email', reason: 'resend-email' } });
      return;
    }
    setResending(true);
    try {
      await resendEmailVerification();
      toast.success('Verification email sent. Check your inbox.');
      setMessage('A new verification email is on its way. It is valid for 7 days.');
      setStatus('resent');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const isSuccess = status === 'verified' || status === 'already_verified';
  const isExpired = status === 'expired';
  const loggedIn = Boolean(authToken);

  const continueInvite = () => {
    const dest = inviteToken
      ? `/invite/claim?t=${encodeURIComponent(inviteToken)}`
      : '/login';
    navigate(dest);
  };

  return (
    <FlowScreen
      progress={isSuccess ? 100 : 35}
      title={
        isSuccess
          ? 'Email verified'
          : isExpired
            ? 'Link expired'
            : status === 'loading'
              ? 'Verifying…'
              : status === 'resent'
                ? 'Check your email'
                : 'Verification failed'
      }
      subtitle={
        isSuccess
          ? (isInvite
            ? 'Return to your invite page to finish WhatsApp verification and set a password.'
            : 'You can use email login and password reset with this address.')
          : isExpired
            ? 'This verification link has expired.'
            : null
      }
      nextLabel={
        isSuccess
          ? (isInvite ? 'Continue invite' : 'Continue')
          : isInvite
            ? 'Back to invite'
            : loggedIn
              ? 'Go to Home'
              : 'Sign in'
      }
      nextLoading={status === 'loading'}
      onNext={() => {
        if (isInvite) {
          continueInvite();
          return;
        }
        navigate(loggedIn ? '/home' : '/login');
      }}
      onBack={() => {
        if (isInvite) {
          continueInvite();
          return;
        }
        navigate(loggedIn ? '/home' : '/login');
      }}
      showBack
    >
      {status === 'loading' ? (
        <div className="flex justify-center py-8">
          <span className="w-8 h-8 rounded-full border-2 border-[#6B1428]/25 border-t-[#6B1428] animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className={`rounded-2xl border px-4 py-4 flex items-start gap-3 ${
            isSuccess
              ? 'border-[#BBF7D0] bg-[#F0FDF4]'
              : 'border-[#E8DDD4] bg-[#FFF9F5]'
          }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="w-5 h-5 text-[#15803D] flex-shrink-0 mt-0.5" />
            ) : (
              <MailWarning className="w-5 h-5 text-[#6B1428] flex-shrink-0 mt-0.5" />
            )}
            <p className="text-[14px] leading-snug text-[#1A1A1A]">{message}</p>
          </div>

          {isExpired ? (
            <div className="space-y-3">
              {isInvite ? (
                <>
                  <FlowFormAlert message="Open your invite page and tap Resend verification email." />
                  <button
                    type="button"
                    onClick={continueInvite}
                    className="w-full min-h-12 rounded-2xl text-[15px] font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
                  >
                    Back to invite
                  </button>
                </>
              ) : loggedIn ? (
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="w-full min-h-12 rounded-2xl text-[15px] font-bold text-white disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
                >
                  {resending ? 'Sending…' : 'Resend verification email'}
                </button>
              ) : (
                <>
                  <FlowFormAlert message="Sign in to resend a new verification email (valid for 7 days)." />
                  <button
                    type="button"
                    onClick={() => navigate('/login', { state: { from: '/verify-email', reason: 'resend-email' } })}
                    className="w-full min-h-12 rounded-2xl text-[15px] font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
                  >
                    Sign in to resend
                  </button>
                </>
              )}
            </div>
          ) : null}

          {!isInvite && loggedIn && !user?.emailVerified && (status === 'invalid' || status === 'resent') ? (
            <button
              type="button"
              disabled={resending}
              onClick={handleResend}
              className="w-full min-h-11 rounded-xl text-[14px] font-semibold border border-[#E8DDD4] text-[#6B1428] disabled:opacity-50"
            >
              {resending ? 'Sending…' : 'Resend verification email'}
            </button>
          ) : null}
        </div>
      )}
    </FlowScreen>
  );
}
