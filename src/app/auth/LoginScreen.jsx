import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, Mail, Lock, Eye, EyeOff, ShieldCheck, Users, Star, Phone, KeyRound } from 'lucide-react';

// Detects if the value looks like a phone number (digits, spaces, +, dashes)
function isPhone(val) {
  const stripped = val.replace(/[\s\-()]/g, '');
  return /^[+]?[0-9]{7,15}$/.test(stripped);
}

export function LoginScreen() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  // OTP mode state
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpTimer, setOtpTimer] = useState(0);

  const phoneDetected = isPhone(identifier);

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

  // Reset OTP mode if user changes identifier to non-phone
  useEffect(() => {
    if (!phoneDetected && otpMode) {
      setOtpMode(false);
      setOtpSent(false);
      setOtp('');
    }
  }, [phoneDetected]);

  const handleSendOtp = () => {
    setOtpSent(true);
    setOtpTimer(30);
  };

  const handleSwitchToOtp = () => {
    setOtpMode(true);
    setPassword('');
    setShowPwd(false);
  };

  const handleCancelOtp = () => {
    setOtpMode(false);
    setOtpSent(false);
    setOtp('');
  };

  const inputCls = 'w-full py-3.5 rounded-xl border border-[#E5E7EB] text-sm text-[#1A1A1A] placeholder:text-[#9CA3AF] bg-[#F8F9FB] focus:outline-none focus:border-[#6C5CE7] focus:ring-2 focus:ring-[#6C5CE7]/10 transition-all';

  return (
    <div className="min-h-screen flex" style={{ colorScheme: 'light' }}>

      {/* ── Left decorative panel ── */}
      <div
        className="hidden lg:flex lg:w-[45%] flex-col justify-between p-12 relative overflow-hidden flex-shrink-0"
        style={{ background: 'linear-gradient(145deg, #6C5CE7 0%, #E84393 100%)' }}
      >
        {/* Animated gradient blobs */}
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 500, height: 500,
            top: '-20%', left: '-20%',
            background: 'radial-gradient(circle, rgba(162,155,254,0.5) 0%, transparent 65%)',
            filter: 'blur(48px)',
          }}
          animate={{ x: [0, 42, 0], y: [0, 32, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 400, height: 400,
            bottom: '-14%', right: '-10%',
            background: 'radial-gradient(circle, rgba(255,90,160,0.55) 0%, transparent 65%)',
            filter: 'blur(44px)',
          }}
          animate={{ x: [0, -32, 0], y: [0, -24, 0], scale: [1, 1.15, 1] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
        <motion.div
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 260, height: 260,
            top: '36%', right: '6%',
            background: 'radial-gradient(circle, rgba(255,210,140,0.35) 0%, transparent 65%)',
            filter: 'blur(32px)',
          }}
          animate={{ x: [0, 20, -10, 0], y: [0, -18, 10, 0] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        />

        {/* Dot grid overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.22) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
            opacity: 0.5,
          }}
        />

        {/* Floating particles */}
        {[
          { left: '8%',  size: 4, dur: 6,   del: 0   },
          { left: '22%', size: 3, dur: 7.5, del: 1.3 },
          { left: '40%', size: 5, dur: 5.5, del: 0.6 },
          { left: '58%', size: 3, dur: 8,   del: 2.1 },
          { left: '74%', size: 4, dur: 6.5, del: 1.7 },
          { left: '89%', size: 3, dur: 7,   del: 0.9 },
        ].map((p, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white pointer-events-none"
            style={{ width: p.size, height: p.size, left: p.left, bottom: '6%' }}
            animate={{ y: [0, -200], opacity: [0.4, 0] }}
            transition={{ duration: p.dur, repeat: Infinity, delay: p.del, ease: 'linear' }}
          />
        ))}

        {/* Logo */}
        <motion.div
          className="flex items-center gap-3 relative z-10"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          <div className="relative">
            <motion.div
              className="absolute inset-0 rounded-xl"
              style={{ backgroundColor: 'rgba(255,255,255,0.35)' }}
              animate={{ scale: [1, 1.7, 1], opacity: [0.45, 0, 0.45] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center relative z-10">
              <Heart className="w-5 h-5 text-white fill-white" />
            </div>
          </div>
          <span className="font-bold text-white text-xl">वाणी Connect</span>
        </motion.div>

        {/* Headline + stacked profile cards */}
        <div className="relative z-10">
          <motion.h2
            className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4"
            initial="hidden"
            animate="visible"
            variants={{ visible: { transition: { staggerChildren: 0.09 } } }}
          >
            {/* "Find your" — plain white, word by word */}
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

            {/* "perfect match" — glowing gradient pill highlight */}
            <motion.span
              className="relative inline-block mr-2"
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
              }}
            >
              {/* Pill background */}
              <motion.span
                className="absolute inset-0 rounded-xl"
                style={{
                  background: 'linear-gradient(105deg, rgba(255,255,255,0.22), rgba(255,255,255,0.08))',
                  border: '1px solid rgba(255,255,255,0.3)',
                  margin: '-2px -6px',
                }}
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
              {/* Shimmer sweep over the pill */}
              <motion.span
                className="absolute inset-0 rounded-xl pointer-events-none overflow-hidden"
                style={{ margin: '-2px -6px' }}
              >
                <motion.span
                  className="absolute inset-0"
                  style={{
                    background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.28) 50%, transparent 70%)',
                  }}
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 3.5 }}
                />
              </motion.span>
              <span className="relative z-10 px-1.5" style={{
                background: 'linear-gradient(90deg, #fff 20%, #E0D9FF 60%, #FFAAD4 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}>
                perfect match
              </span>
            </motion.span>

            {/* "today." */}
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
            className="text-white/65 text-base mb-10 leading-relaxed"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
          >
            The most trusted Wani matrimonial platform. Hundreds of verified profiles waiting for you.
          </motion.p>

          {/* Stacked cards */}
          <div className="relative h-52">

            {/* Back card */}
            <motion.div
              className="absolute bottom-0 left-5 right-5"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.45, ease: 'easeOut' }}
            >
              <motion.div
                className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-4"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                style={{ rotate: 2 }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white text-sm font-bold">P</div>
                  <div>
                    <div className="text-white text-sm font-semibold">Parveen W., 26</div>
                    <div className="text-white/55 text-xs">Doctor · Srinagar</div>
                  </div>
                  <span className="ml-auto text-[10px] font-bold text-[#A8F0B0]">91%</span>
                </div>
              </motion.div>
            </motion.div>

            {/* Middle card */}
            <motion.div
              className="absolute bottom-4 left-2 right-2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6, ease: 'easeOut' }}
            >
              <motion.div
                className="bg-white/15 backdrop-blur-sm border border-white/25 rounded-2xl p-4"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 1.8 }}
                style={{ rotate: -1 }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white text-sm font-bold">S</div>
                  <div>
                    <div className="text-white text-sm font-semibold">Sameer W., 29</div>
                    <div className="text-white/55 text-xs">Engineer · Pune</div>
                  </div>
                  <span className="ml-auto text-[10px] font-bold text-[#A8F0B0]">95%</span>
                </div>
              </motion.div>
            </motion.div>

            {/* Front card (featured) */}
            <motion.div
              className="absolute bottom-9 left-0 right-0"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.75, ease: 'easeOut' }}
            >
              <motion.div
                className="relative bg-white rounded-2xl p-4 shadow-xl overflow-hidden"
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
              >
                {/* Shimmer sweep */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(105deg, transparent 35%, rgba(108,92,231,0.07) 50%, transparent 65%)' }}
                  animate={{ x: ['-100%', '220%'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut', repeatDelay: 4 }}
                />
                <div className="flex items-center gap-3 relative">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white text-sm font-bold"
                    style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}
                  >A</div>
                  <div>
                    <div className="text-[#1A1A1A] text-sm font-semibold">Aarti Amrutkar, 24</div>
                    <div className="text-[#6B7280] text-xs">Deloitte, MBA · Mumbai</div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="text-xs font-bold text-[#6C5CE7]">98%</div>
                    <div className="flex gap-px mt-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-2.5 h-2.5 fill-[#F59E0B] text-[#F59E0B]" />
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>

          </div>
        </div>

        {/* Trust badges */}
        <div className="grid grid-cols-3 gap-3 relative z-10">
          {[[Users, '500+ Families'], [ShieldCheck, 'Verified'], [Heart, 'Private']].map(([Icon, label], i) => (
            <motion.div
              key={label}
              className="flex items-center justify-center gap-1.5 bg-white/10 rounded-xl px-3 py-2.5"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.9 + i * 0.12, ease: 'easeOut' }}
              whileHover={{ scale: 1.06 }}
            >
              <Icon className="w-3.5 h-3.5 text-white" />
              <span className="text-white/80 text-xs font-medium">{label}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ── Right: form panel ── */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-[#F8F9FB]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-lg"
        >
          {/* Mobile-only logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3 shadow-lg"
              style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)' }}>
              <Heart className="w-7 h-7 text-white fill-white" />
            </div>
            <h1 className="text-xl font-bold text-[#1A1A1A]">वाणी Connect</h1>
          </div>

          <div className="bg-white rounded-2xl p-10 shadow-[0_4px_32px_rgba(0,0,0,0.06)]">
            <h2 className="text-3xl font-bold text-[#1A1A1A] mb-1">Welcome back</h2>
            <p className="text-[#6B7280] text-base mb-7">Sign in to continue finding your match</p>

            <div className="space-y-5">
              {/* Identifier field */}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1.5">Email or Mobile Number</label>
                <div className="relative">
                  {phoneDetected
                    ? <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                    : <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                  }
                  <input
                    type="text"
                    inputMode={phoneDetected ? 'tel' : 'email'}
                    placeholder="Enter your email or phone number"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className={`${inputCls} pl-10 pr-4`}
                  />
                </div>
              </div>

              {/* Password or OTP section */}
              <AnimatePresence mode="wait">
                {!otpMode ? (
                  <motion.div key="pwd" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#374151]">Password</label>
                      <button
                        type="button"
                        onClick={() => navigate('/forgot-password')}
                        className="text-xs text-[#6C5CE7] font-semibold hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                      <input
                        type={showPwd ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`${inputCls} pl-10 pr-10`}
                      />
                      <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280]">
                        {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="otp" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-[#374151]">One-Time Password</label>
                      <button type="button" onClick={handleCancelOtp} className="text-xs text-[#6B7280] hover:text-[#1A1A1A]">
                        Use password instead
                      </button>
                    </div>
                    {!otpSent ? (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        className="w-full py-3 rounded-xl border-2 border-dashed border-[#6C5CE7] text-sm font-semibold text-[#6C5CE7] hover:bg-[#F5F3FF] transition-colors"
                      >
                        Send OTP to {identifier}
                      </button>
                    ) : (
                      <>
                        <div className="relative">
                          <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            placeholder="Enter 6-digit OTP"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                            className={`${inputCls} pl-10 tracking-widest text-center font-bold text-lg`}
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] text-[#6B7280]">Sent to {identifier}. Valid 10 min.</p>
                          <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={otpTimer > 0}
                            className="text-xs text-[#6C5CE7] font-semibold hover:underline disabled:opacity-40 disabled:no-underline"
                          >
                            {otpTimer > 0 ? `Resend (${otpTimer}s)` : 'Resend OTP'}
                          </button>
                        </div>
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Sign In button */}
            <button
              onClick={() => navigate('/home')}
              className="w-full py-4 rounded-xl text-white font-semibold text-sm mt-7 hover:opacity-90 transition-opacity"
              style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 16px rgba(108,92,231,0.3)' }}
            >
              {otpMode && otpSent ? 'Verify & Sign In' : 'Sign In'}
            </button>

            {/* Login via OTP — shown only when phone is detected and not already in OTP mode */}
            <AnimatePresence>
              {phoneDetected && !otpMode && (
                <motion.button
                  key="otp-btn"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  type="button"
                  onClick={handleSwitchToOtp}
                  className="w-full py-3 rounded-xl border border-[#6C5CE7] text-sm font-semibold text-[#6C5CE7] mt-3 hover:bg-[#F5F3FF] transition-colors"
                >
                  Login via OTP instead
                </motion.button>
              )}
            </AnimatePresence>

            <p className="text-center text-sm text-[#6B7280] mt-5">
              Don&#39;t have an account?{' '}
              <button onClick={() => navigate('/signup')} className="text-[#6C5CE7] font-semibold hover:underline">
                Create Account
              </button>
            </p>
          </div>

          <p className="text-center text-xs text-[#9CA3AF] mt-5">
            By continuing, you agree to our{' '}
            <button onClick={() => navigate('/terms')} className="text-[#6C5CE7] hover:underline font-medium">Terms of Use</button>
            {' '}&amp;{' '}
            <button onClick={() => navigate('/privacy')} className="text-[#6C5CE7] hover:underline font-medium">Privacy Policy</button>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
