import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { Heart, Mail, KeyRound, Lock, Eye, EyeOff, ChevronLeft, CheckCircle } from 'lucide-react';
import { forgotPassword, resetPassword as resetPasswordApi } from '../../services/authService';

const STEPS = ['Identify', 'Verify OTP', 'Reset Password'];

export function ForgotPasswordScreen() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0); // 0 = identify, 1 = verify OTP, 2 = reset password, 3 = success
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showCPwd, setShowCPwd] = useState(false);

  const [loading, setLoading] = useState(false);
  const [, setError] = useState('');
  const showAuthError = (message) => {
    toast.error(message, { position: 'top-center' });
  };

  const inputCls = 'w-full py-3 px-4 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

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
    if (otpTimer <= 0) return;
    const t = setTimeout(() => setOtpTimer((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [otpTimer]);

  const handleSendOtp = async () => {
    if (!identifier.trim()) return;
    if (!identifier.includes('@')) {
      const message = 'Please enter your registered email address.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setLoading(true);
    try {
      await forgotPassword(identifier.trim());
      setStep(1);
      setOtpTimer(30);
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to send OTP. Please try again.';
      setError(message);
      showAuthError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!identifier.includes('@')) {
      const message = 'Please enter your registered email address.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setLoading(true);
    try {
      await forgotPassword(identifier.trim());
      setOtpTimer(30);
      setOtp('');
    } catch (err) {
      const message = err?.response?.data?.message || 'Failed to resend OTP.';
      setError(message);
      showAuthError(message);
    } finally {
      setLoading(false);
    }
  };

  // OTP is validated client-side here; verification happens atomically at reset step
  const handleVerifyOtp = () => {
    if (otp.length !== 6) {
      const message = 'Please enter the full 6-digit OTP.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setStep(2);
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword !== confirmPassword) return;
    if (newPassword.length < 8) {
      const message = 'Password must be at least 8 characters.';
      setError(message);
      showAuthError(message);
      return;
    }
    setError('');
    setLoading(true);
    try {
      await resetPasswordApi(identifier.trim(), otp, newPassword);
      setStep(3);
    } catch (err) {
      const message = err?.response?.data?.message || 'Invalid or expired OTP. Please start over.';
      setError(message);
      showAuthError(message);
    } finally {
      setLoading(false);
    }
  };

  const pwdChecks = [
    { label: '8+ chars', ok: newPassword.length >= 8 },
    { label: '1 number', ok: /[0-9]/.test(newPassword) },
    { label: '1 special', ok: /[^a-zA-Z0-9]/.test(newPassword) },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FB] p-6" style={{ colorScheme: 'light' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3 shadow-lg"
            style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}
          >
            <Heart className="w-7 h-7 text-white fill-white" />
          </div>
          <p className="text-sm font-semibold text-[#1A1A1A]">वाणी Connect</p>
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-[0_4px_32px_rgba(0,0,0,0.06)]">

          {/* Success state */}
          {step === 3 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#DCFCE7] mb-4">
                <CheckCircle className="w-8 h-8 text-[#16A34A]" />
              </div>
              <h2 className="text-xl font-bold text-[#1A1A1A] mb-2">Password Reset!</h2>
              <p className="text-sm text-[#6B7280] mb-6 leading-relaxed">
                Your password has been updated successfully. You can now sign in with your new password.
              </p>
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
              >
                Go to Sign In
              </button>
            </motion.div>
          ) : (
            <>
              {/* Step indicator */}
              {step < 3 && (
                <div className="flex items-center gap-2 mb-6">
                  {STEPS.map((s, i) => (
                    <div key={s} className="flex items-center gap-2 flex-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 transition-all ${
                        i < step ? 'bg-[#22C55E] text-white' : i === step ? 'bg-[#6C5CE7] text-white' : 'bg-[#E5E7EB] text-[#9CA3AF]'
                      }`}>
                        {i < step ? '✓' : i + 1}
                      </div>
                      <span className={`text-[10px] font-semibold truncate ${i === step ? 'text-[#6C5CE7]' : i < step ? 'text-[#22C55E]' : 'text-[#9CA3AF]'}`}>{s}</span>
                      {i < STEPS.length - 1 && <div className={`flex-1 h-px ${i < step ? 'bg-[#22C55E]/40' : 'bg-[#E5E7EB]'}`} />}
                    </div>
                  ))}
                </div>
              )}

              <AnimatePresence mode="wait">
                {/* Step 0 — Identify */}
                {step === 0 && (
                  <motion.div key="step0" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                    <h2 className="text-xl font-bold text-[#1A1A1A] mb-1">Forgot your password?</h2>
                    <p className="text-sm text-[#6B7280] mb-6">Enter your registered email. We'll send you a one-time code to reset your password.</p>

                    <div className="relative mb-6">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                      <input
                        type="email"
                        inputMode="email"
                        placeholder="Enter your email address"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        className={`${inputCls} pl-10`}
                      />
                    </div>

                    <button
                      onClick={handleSendOtp}
                      disabled={!identifier.trim() || loading}
                      className="w-full py-3.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
                    >
                      {loading ? 'Sending…' : 'Send OTP'}
                    </button>
                  </motion.div>
                )}

                {/* Step 1 — Verify OTP */}
                {step === 1 && (
                  <motion.div key="step1" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                    <h2 className="text-xl font-bold text-[#1A1A1A] mb-1">Verify OTP</h2>
                    <p className="text-sm text-[#6B7280] mb-1">
                      Enter the 6-digit code sent to{' '}
                      <span className="font-semibold text-[#1A1A1A]">{identifier}</span>
                    </p>
                    <button type="button" onClick={() => setStep(0)} className="text-xs text-[#6C5CE7] font-semibold hover:underline mb-6 inline-block">
                      Change email
                    </button>

                    <div className="relative mb-3">
                      <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit OTP"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        className={`${inputCls} pl-10 tracking-widest text-center text-lg font-bold`}
                      />
                    </div>

                    <div className="flex items-center justify-between mb-6">
                      <p className="text-[11px] text-[#6B7280]">Didn't receive it?</p>
                      <button
                        type="button"
                        onClick={handleResendOtp}
                        disabled={otpTimer > 0 || loading}
                        className="text-xs text-[#6C5CE7] font-semibold hover:underline disabled:opacity-40 disabled:no-underline"
                      >
                        {otpTimer > 0 ? `Resend in ${otpTimer}s` : 'Resend OTP'}
                      </button>
                    </div>

                    <button
                      onClick={handleVerifyOtp}
                      disabled={otp.length < 6 || loading}
                      className="w-full py-3.5 rounded-xl text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
                    >
                      Verify OTP
                    </button>
                  </motion.div>
                )}

                {/* Step 2 — Reset Password */}
                {step === 2 && (
                  <motion.div key="step2" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.2 }}>
                    <h2 className="text-xl font-bold text-[#1A1A1A] mb-1">Set New Password</h2>
                    <p className="text-sm text-[#6B7280] mb-6">Choose a strong password you haven't used before.</p>

                    <div className="space-y-4 mb-2">
                      <div>
                        <label className="block text-xs font-semibold text-[#374151] mb-1.5">New Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                          <input
                            type={showPwd ? 'text' : 'password'}
                            placeholder="Create a strong password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className={`${inputCls} pl-10 pr-10`}
                          />
                          <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                            {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {newPassword && (
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            {pwdChecks.map(({ label, ok }) => (
                              <span key={label} className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${ok ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#FEF2F2] text-[#EF4444]'}`}>
                                {ok ? '✓' : '✗'} {label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#374151] mb-1.5">Confirm New Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                          <input
                            type={showCPwd ? 'text' : 'password'}
                            placeholder="Re-enter your new password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={`${inputCls} pl-10 pr-10 ${confirmPassword && newPassword !== confirmPassword ? 'border-[#EF4444] focus:border-[#EF4444]' : ''}`}
                          />
                          <button type="button" onClick={() => setShowCPwd((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                            {showCPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {confirmPassword && newPassword !== confirmPassword && (
                          <p className="text-xs text-[#EF4444] mt-1.5">✗ Passwords do not match</p>
                        )}
                        {confirmPassword && newPassword === confirmPassword && confirmPassword.length > 0 && (
                          <p className="text-xs text-[#16A34A] mt-1.5">✓ Passwords match</p>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={handleResetPassword}
                      disabled={!newPassword || newPassword !== confirmPassword || loading}
                      className="w-full py-3.5 rounded-xl text-white font-semibold text-sm mt-5 hover:opacity-90 transition-opacity disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
                    >
                      {loading ? 'Resetting…' : 'Reset Password'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => { if (step > 0) { setStep((s) => s - 1); setError(''); } else navigate('/login'); }}
                className="flex items-center gap-1.5 text-xs text-[#6B7280] hover:text-[#1A1A1A] mt-5 mx-auto"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                {step === 0 ? 'Back to Sign In' : 'Back'}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
