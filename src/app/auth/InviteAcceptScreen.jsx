import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { motion } from 'motion/react';
import toast from 'react-hot-toast';
import { Heart, KeyRound, Lock, Eye, EyeOff, Mail, CheckCircle } from 'lucide-react';
import {
  acceptInvite,
  sendInviteOtp,
  validateInviteToken,
  verifyInviteOtp,
} from '../../services/inviteService';

export function InviteAcceptScreen() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);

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

  const inputCls =
    'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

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
      // Backward compatibility: old links used /invite/:token.
      setInviteToken(slug);
    }
  }, [location.search, slug, inviteToken, navigate]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!inviteToken) {
        const message = 'Invite token is missing.';
        setError(message);
        showAuthError(message);
        setLoading(false);
        return;
      }
      try {
        const data = await validateInviteToken(inviteToken);
        if (!mounted) return;
        if (!data.valid) {
          const message = data.expired ? 'This invite link has expired.' : 'This invite is not valid anymore.';
          setError(message);
          showAuthError(message);
        }
        setInviteInfo(data);
      } catch (err) {
        if (!mounted) return;
        const message = err?.response?.data?.message || 'Unable to load invite details.';
        setError(message);
        showAuthError(message);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [inviteToken]);

  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setTimeout(() => setOtpTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [otpTimer]);

  const canSetPassword = useMemo(
    () => otpVerified && password.length >= 8 && password === confirmPassword,
    [otpVerified, password, confirmPassword],
  );

  const handleSendOtp = async () => {
    if (!inviteToken) return;
    setError('');
    setSubmitting(true);
    try {
      await sendInviteOtp(inviteToken);
      setOtpSent(true);
      setOtpTimer(30);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send invite OTP.';
      setError(message);
      showAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!inviteToken) return;
    if (otp.length !== 6) {
      const message = 'Please enter the 6-digit OTP.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await verifyInviteOtp(inviteToken, otp);
      setOtpVerified(true);
    } catch (err) {
      const message = err?.response?.data?.message || 'Invalid or expired OTP.';
      setError(message);
      showAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptInvite = async () => {
    if (!inviteToken || !canSetPassword) return;
    setError('');
    setSubmitting(true);
    try {
      await acceptInvite({ token: inviteToken, otpCode: otp, password });
      setSuccess(true);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to complete account setup.';
      setError(message);
      showAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
        <p className="text-sm text-[#6B7280]">Loading invite…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6" style={{ colorScheme: 'light' }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-lg"
      >
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3 shadow-lg" style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}>
            <Heart className="w-7 h-7 text-white fill-white" />
          </div>
          <p className="text-sm font-semibold text-[#1A1A1A]">वाणी Connect</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-[0_4px_32px_rgba(0,0,0,0.06)]">
          {success ? (
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#DCFCE7] mb-4">
                <CheckCircle className="w-8 h-8 text-[#16A34A]" />
              </div>
              <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">Account setup complete</h2>
              <p className="text-sm text-[#6B7280] mb-6">Your password has been set successfully. You can now sign in.</p>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-[#1A1A1A] mb-1">Complete your invite</h2>
              <p className="text-sm text-[#6B7280] mb-6">
                {inviteInfo?.profile?.candidateFullName
                  ? `Welcome ${inviteInfo.profile.candidateFullName}. Verify OTP from your email and set your password.`
                  : 'Verify OTP from your email and set your password.'}
              </p>

              {!inviteInfo?.valid ? (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
                  {error || 'This invite is not available.'}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5">
                    <p className="text-xs text-[#6B7280] mb-2">Step 1: Send OTP to your registered invite email</p>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={submitting || otpTimer > 0}
                      className="w-full py-3 rounded-xl border border-[#6C5CE7] text-sm font-semibold text-[#6C5CE7] hover:bg-[#F5F3FF] disabled:opacity-50"
                    >
                      {otpTimer > 0 ? `Resend OTP (${otpTimer}s)` : otpSent ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5">
                    <p className="text-xs text-[#6B7280] mb-2">Step 2: Verify OTP</p>
                    <div className="relative mb-2">
                      <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        className={`${inputCls} pl-10 tracking-widest text-center font-bold`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      disabled={submitting || otp.length !== 6 || !otpSent}
                      className="w-full py-3 rounded-xl bg-[#6C5CE7] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50"
                    >
                      {otpVerified ? 'OTP Verified' : 'Verify OTP'}
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 space-y-3">
                    <p className="text-xs text-[#6B7280]">Step 3: Set your login password</p>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
                      <input
                        type="text"
                        readOnly
                        value="Invite email verified via OTP"
                        className={`${inputCls} pl-10 text-[#6B7280]`}
                      />
                    </div>

                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
                      <input
                        type={showPwd ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create password (min 8 chars)"
                        className={`${inputCls} pl-10 pr-10`}
                      />
                      <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
                      <input
                        type={showCPwd ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm password"
                        className={`${inputCls} pl-10 pr-10`}
                      />
                      <button type="button" onClick={() => setShowCPwd((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]">
                        {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleAcceptInvite}
                      disabled={!canSetPassword || submitting}
                      className="w-full py-3.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
                    >
                      {submitting ? 'Completing…' : 'Set Password & Activate Account'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
