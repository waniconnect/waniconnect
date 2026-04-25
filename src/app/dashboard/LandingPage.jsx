import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Sparkles, ShieldCheck, Users, Zap, ChevronDown,
  Instagram, Twitter, Facebook, Youtube,
  ArrowRight, Check, Menu, X, MessageCircle, Star,
  DollarSign, Cpu, Lock, Smartphone, HelpCircle, MapPin, GraduationCap, Bell,
} from 'lucide-react';

const faqs = [
  {
    icon: DollarSign,
    color: '#22C55E',
    bg: '#22C55E12',
    badge: 'Most Asked',
    q: 'Is Wani Connect free to use?',
    a: 'Yes! Creating a profile and browsing matches is completely free with no hidden charges. Premium membership unlocks additional features like direct messaging and priority visibility.',
  },
  {
    icon: Cpu,
    color: '#6C5CE7',
    bg: '#6C5CE712',
    badge: null,
    q: 'How does the smart matching work?',
    a: 'Our AI-powered engine analyses your preferences, values, education, family background, and lifestyle to compute a compatibility score with every profile — helping you find meaningful connections faster.',
  },
  {
    icon: ShieldCheck,
    color: '#3B82F6',
    bg: '#3B82F612',
    badge: 'Most Asked',
    q: 'How are profiles verified?',
    a: "Every profile goes through a multi-step verification process including identity and photo verification. Verified profiles display a green badge so you always know who you're connecting with.",
  },
  {
    icon: Lock,
    color: '#F59E0B',
    bg: '#F59E0B12',
    badge: null,
    q: 'Is my personal information kept private?',
    a: "Absolutely. Your contact details are never shared without your consent. You control what's visible on your profile, and all data is encrypted and stored securely.",
  },
  {
    icon: Heart,
    color: '#E84393',
    bg: '#E8439312',
    badge: null,
    q: 'Is Wani Connect exclusively for the Wani community?',
    a: 'Yes. Wani Connect is built exclusively for the Wani community — a trusted, community-first platform designed to help Wani families find compatible life partners within their own community.',
  },
  {
    icon: Smartphone,
    color: '#8B5CF6',
    bg: '#8B5CF612',
    badge: null,
    q: 'Can I use Wani Connect on my mobile phone?',
    a: 'Yes! Wani Connect is available on both Android (Google Play) and iOS (App Store). You can also access the full experience via our web platform on any browser.',
  },
];

const avatarColors = ['#6C5CE7', '#E84393', '#22C55E', '#F59E0B', '#3B82F6'];
const avatarLetters = ['A', 'R', 'P', 'S', 'N'];

export function SplashScreen() {
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const hadDark = html.classList.contains('dark');
    html.classList.remove('dark');
    const observer = new MutationObserver(() => {
      if (html.classList.contains('dark')) html.classList.remove('dark');
    });
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => {
      observer.disconnect();
      if (hadDark) html.classList.add('dark');
    };
  }, []);

  return (
    <div className="min-h-screen bg-white" style={{ colorScheme: 'light' }}>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-lg flex items-center justify-center shadow-[0_2px_8px_rgba(108,92,231,0.4)]">
              <Heart className="w-4 h-4 text-white fill-white" />
            </div>
            <span className="font-bold text-[#1A1A1A] text-lg">वाणी Connect</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-[#6B7280] hover:text-[#1A1A1A] transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm text-[#6B7280] hover:text-[#1A1A1A] transition-colors">How it works</a>
            <a href="#faq" className="text-sm text-[#6B7280] hover:text-[#1A1A1A] transition-colors">FAQ</a>
            <a href="#about" className="text-sm text-[#6B7280] hover:text-[#1A1A1A] transition-colors">About</a>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <button onClick={() => navigate('/login')} className="text-sm font-medium text-[#6B7280] hover:text-[#1A1A1A] transition-colors px-4 py-2">Sign In</button>
            <button onClick={() => navigate('/signup')} className="text-sm font-medium text-white px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 2px 12px rgba(108,92,231,0.35)' }}>Get Started</button>
          </div>
          <button onClick={() => setMobileMenuOpen((v) => !v)} className="md:hidden text-[#6B7280]">
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="md:hidden border-t border-[#E5E7EB] bg-white px-6 py-4 flex flex-col gap-4 overflow-hidden">
              <a href="#features" className="text-sm text-[#6B7280]" onClick={() => setMobileMenuOpen(false)}>Features</a>
              <a href="#how-it-works" className="text-sm text-[#6B7280]" onClick={() => setMobileMenuOpen(false)}>How it works</a>
              <a href="#faq" className="text-sm text-[#6B7280]" onClick={() => setMobileMenuOpen(false)}>FAQ</a>
              <div className="flex gap-3 pt-2">
                <button onClick={() => navigate('/login')} className="flex-1 text-sm border border-[#E5E7EB] rounded-xl py-2.5 text-[#6B7280]">Sign In</button>
                <button onClick={() => navigate('/signup')} className="flex-1 text-sm bg-[#6C5CE7] text-white rounded-xl py-2.5">Get Started</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #F5F3FF 0%, #ffffff 55%, #FFF0F9 100%)' }}>
        <div className="absolute top-0 left-0 w-[500px] h-[500px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(108,92,231,0.09) 0%, transparent 70%)', transform: 'translate(-30%,-30%)' }} />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(232,67,147,0.07) 0%, transparent 70%)', transform: 'translate(30%,30%)' }} />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-24 relative">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">

            {/* Left */}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <div className="inline-flex items-center gap-2 bg-white border border-[#E5E7EB] text-[#6C5CE7] text-xs font-semibold px-3.5 py-1.5 rounded-full mb-6 shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                The Modern वाणी Matrimony Platform
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-[#1A1A1A] leading-[1.15] mb-6">
                Where{' '}
                <span style={{ WebkitTextFillColor: 'transparent', background: 'linear-gradient(90deg,#6C5CE7,#E84393)', WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
                  वाणी Hearts
                </span>
                <br />Connect.
              </h1>
              <p className="text-[#6B7280] text-base sm:text-lg leading-relaxed mb-8 max-w-lg">
                Find your perfect life partner within the Wani community. Smart matching, verified profiles, and a modern experience built for you.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <button onClick={() => navigate('/signup')} className="inline-flex items-center justify-center gap-2 text-white font-semibold px-7 py-3.5 rounded-xl hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg,#6C5CE7,#A29BFE)', boxShadow: '0 4px 20px rgba(108,92,231,0.4)' }}>
                  Find Your Match <ArrowRight className="w-4 h-4" />
                </button>
                <button onClick={() => navigate('/login')} className="inline-flex items-center justify-center gap-2 bg-white border border-[#E5E7EB] text-[#1A1A1A] font-semibold px-7 py-3.5 rounded-xl hover:border-[#6C5CE7] hover:text-[#6C5CE7] transition-colors shadow-sm">
                  Sign In
                </button>
              </div>
              {/* Social proof */}
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2.5">
                  {avatarColors.map((c, i) => (
                    <div key={i} className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-[10px] font-bold shadow-sm" style={{ backgroundColor: c }}>
                      {avatarLetters[i]}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex gap-0.5 mb-0.5">
                    {[...Array(5)].map((_, i) => <Star key={i} className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />)}
                  </div>
                  <p className="text-xs text-[#6B7280]">Trusted by <span className="font-semibold text-[#1A1A1A]">5 Lakh+</span> families</p>
                </div>
              </div>
            </motion.div>

            {/* Right visual */}
            <div className="hidden lg:flex justify-center items-center relative h-[460px]">
              {/* Main card */}
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 }} className="bg-white rounded-3xl p-5 w-72 relative z-10" style={{ boxShadow: '0 16px 60px rgba(108,92,231,0.18)' }}>
                <div className="w-full h-44 rounded-2xl mb-4 flex flex-col justify-end p-4 relative overflow-hidden" style={{ background: 'linear-gradient(145deg,#6C5CE7,#A29BFE)' }}>
                  <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.4) 0%, transparent 50%)' }} />
                  <div className="w-14 h-14 rounded-2xl bg-white/25 backdrop-blur-sm flex items-center justify-center text-white font-bold text-2xl mb-2">A</div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-[#22C55E]" style={{ boxShadow: '0 0 6px rgba(34,197,94,0.8)' }} />
                    <span className="text-white/80 text-xs">Active now</span>
                  </div>
                </div>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-[#1A1A1A] text-base">Sakshi Sonje, 24</span>
                      <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#6B7280] mt-1">
                      <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" /> PwC, MBA</span>
                      <span>·</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> Mumbai</span>
                    </div>
                  </div>
                  <button className="w-10 h-10 rounded-xl bg-[#FFF0F9] flex items-center justify-center">
                    <Heart className="w-4 h-4 text-[#E84393]" />
                  </button>
                </div>
                <div className="bg-[#F8F9FB] rounded-xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-[#6B7280]">Compatibility Score</span>
                    <span className="text-xs font-bold text-[#6C5CE7]">94%</span>
                  </div>
                  <div className="h-2 bg-[#E5E7EB] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: '94%', background: 'linear-gradient(90deg,#6C5CE7,#A29BFE)' }} />
                  </div>
                </div>
              </motion.div>

              {/* Second floating card */}
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.5 }} className="absolute top-4 -right-4 bg-white rounded-2xl p-4 w-52 z-20" style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.1)', transform: 'rotate(3deg)' }}>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-base flex-shrink-0" style={{ background: 'linear-gradient(135deg,#E84393,#A29BFE)' }}>R</div>
                  <div>
                    <div className="font-semibold text-[#1A1A1A] text-sm">Rohit Badhan, 27</div>
                    <div className="text-xs text-[#6B7280]">Amdocs, Software Engineer · Pune</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#22C55E] whitespace-nowrap">98% Match</span>
                  <div className="flex-1 h-1.5 bg-[#E5E7EB] rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: '98%', background: 'linear-gradient(90deg,#22C55E,#A29BFE)' }} />
                  </div>
                </div>
              </motion.div>

              {/* Toast notification */}
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.75 }} className="absolute -bottom-4 -left-6 bg-white rounded-2xl px-4 py-3 flex items-center gap-3 z-20" style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.12)' }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'linear-gradient(135deg,#6C5CE7,#E84393)' }}>
                  <Bell className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1A1A1A]">New Match Found!</div>
                  <div className="text-[10px] text-[#6B7280]">3 profiles match your preferences</div>
                </div>
              </motion.div>

              {/* Floating heart */}
              <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} className="absolute top-10 left-2">
                <div className="w-10 h-10 rounded-xl bg-[#FFF0F9] border border-[#E84393]/20 flex items-center justify-center shadow-sm">
                  <Heart className="w-5 h-5 text-[#E84393] fill-[#E84393]" />
                </div>
              </motion.div>
              {/* Floating sparkle */}
              <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }} className="absolute bottom-20 right-2">
                <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] border border-[#6C5CE7]/20 flex items-center justify-center shadow-sm">
                  <Sparkles className="w-4 h-4 text-[#6C5CE7]" />
                </div>
              </motion.div>
            </div>

          </div>
        </div>
      </section>

    

      {/* Features */}
      <section id="features" className="py-16 sm:py-24" style={{ background: 'linear-gradient(180deg,#F8F7FF 0%,#ffffff 100%)' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12 sm:mb-16">
            <span className="inline-block text-xs font-semibold text-[#6C5CE7] uppercase tracking-widest bg-[#F5F3FF] border border-[#EDE9FE] px-3 py-1.5 rounded-full mb-4">Why वाणी Connect</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1A1A1A] mb-4">The platform the वाणी community deserves</h2>
            <p className="text-[#6B7280] max-w-lg mx-auto text-sm sm:text-base">Modern, private, and community-first. Everything you need to find your perfect match.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {[
              { icon: Sparkles,    color: '#6C5CE7', bg: 'linear-gradient(135deg,#F5F3FF,#EDE9FE)', border: '#DDD6FE', title: 'Smart Matching',    desc: 'AI-powered compatibility scores based on your preferences, values, and lifestyle. Find matches that truly resonate.' },
              { icon: ShieldCheck, color: '#22C55E', bg: 'linear-gradient(135deg,#F0FDF4,#DCFCE7)', border: '#BBF7D0', title: 'Verified Profiles', desc: 'Every profile goes through a thorough verification process. Browse with confidence — no fake profiles.' },
              { icon: Users,       color: '#E84393', bg: 'linear-gradient(135deg,#FFF0F9,#FFE4F3)', border: '#FBCFE8', title: 'Community First',   desc: 'Built exclusively for the Wani community. A trusted platform used by thousands of Wani families across India.' },
              { icon: Zap,         color: '#F59E0B', bg: 'linear-gradient(135deg,#FFFBEB,#FEF3C7)', border: '#FDE68A', title: 'Modern Experience', desc: "A clean, fast, and private platform designed for today's generation. No clutter, just meaningful connections." },
            ].map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }} className="p-6 rounded-2xl border transition-all hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(0,0,0,0.08)]" style={{ background: f.bg, borderColor: f.border }}>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-sm" style={{ backgroundColor: f.color + '20' }}>
                  <f.icon className="w-5 h-5" style={{ color: f.color }} />
                </div>
                <h3 className="text-[#1A1A1A] font-semibold text-base mb-2">{f.title}</h3>
                <p className="text-[#6B7280] text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-16 sm:py-24 relative overflow-hidden" style={{ background: '#1A1A2E' }}>
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          <div className="text-center mb-12 sm:mb-16">
            <span className="inline-block text-xs font-semibold text-[#A29BFE] uppercase tracking-widest bg-white/10 px-3 py-1.5 rounded-full mb-4">How It Works</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4">Find your match in 3 simple steps</h2>
            <p className="text-white/50 max-w-md mx-auto text-sm sm:text-base">Getting started is easy and completely free.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {[
              { icon: Users,         gradient: 'from-[#6C5CE7] to-[#A29BFE]', num: '01', title: 'Register for Free',    desc: 'Create your profile in minutes. Add your details, preferences, and photos to get started.' },
              { icon: Sparkles,      gradient: 'from-[#E84393] to-[#A29BFE]', num: '02', title: 'Connect with Matches', desc: 'Browse AI-curated matches, filter by your preferences, and shortlist profiles you like.' },
              { icon: MessageCircle, gradient: 'from-[#22C55E] to-[#A29BFE]', num: '03', title: 'Start Conversations',  desc: 'Become a Premium Member and start chatting with your matches. Take the next step together.' },
            ].map((step, i) => (
              <motion.div key={step.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.12 }} className="relative bg-white/5 border border-white/10 rounded-3xl p-7">
                <div className="text-5xl font-black text-white/5 absolute top-5 right-6 leading-none select-none">{step.num}</div>
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.gradient} flex items-center justify-center mb-5 shadow-lg`}>
                  <step.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-12">
            <button onClick={() => navigate('/signup')} className="inline-flex items-center gap-2 font-semibold px-8 py-3.5 rounded-xl hover:opacity-90 transition-opacity" style={{ background: 'linear-gradient(135deg,#A29BFE,#ffffff)', color: '#1A1A2E', boxShadow: '0 4px 20px rgba(162,155,254,0.4)' }}>
              Create Free Profile <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 sm:py-24 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12 sm:mb-16">
            <span className="inline-block text-xs font-semibold text-[#6C5CE7] uppercase tracking-widest bg-[#F5F3FF] border border-[#EDE9FE] px-3 py-1.5 rounded-full mb-4">FAQ</span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#1A1A1A] mb-4">Frequently Asked Questions</h2>
            <p className="text-[#6B7280] text-sm sm:text-base">Everything you need to know about Wani Connect.</p>
          </div>
          <div className="flex flex-col gap-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.3, delay: i * 0.06 }} className="rounded-2xl border overflow-hidden transition-all duration-200" style={isOpen ? { backgroundColor: faq.bg, borderColor: 'transparent', boxShadow: '0 4px 24px rgba(0,0,0,0.07)' } : { borderColor: '#E5E7EB', backgroundColor: '#fff' }}>
                  <button onClick={() => setOpenFaq(isOpen ? null : i)} className="w-full flex items-center gap-4 px-5 py-4 text-left">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-200" style={{ backgroundColor: isOpen ? faq.color : '#F3F4F6' }}>
                      <faq.icon className="w-4 h-4" style={{ color: isOpen ? '#fff' : faq.color }} />
                    </div>
                    <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[#1A1A1A]">{faq.q}</span>
                      {faq.badge && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#6C5CE7] text-white whitespace-nowrap">
                          <Star className="w-2.5 h-2.5 fill-white" />{faq.badge}
                        </span>
                      )}
                    </div>
                    <ChevronDown className="w-4 h-4 text-[#6B7280] flex-shrink-0 transition-transform duration-200" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                        <p className="px-5 pb-5 pl-[72px] text-sm text-[#374151] leading-relaxed">{faq.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
          <div className="mt-10 text-center">
            <div className="inline-flex items-center gap-2 bg-[#F8F9FB] border border-[#E5E7EB] rounded-2xl px-6 py-4">
              <HelpCircle className="w-4 h-4 text-[#6C5CE7]" />
              <span className="text-sm text-[#6B7280]">Still have questions?</span>
              <a href="#" className="text-sm font-semibold text-[#6C5CE7] hover:underline">Contact Support →</a>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 sm:py-24 relative overflow-hidden" style={{ background: 'linear-gradient(135deg,#6C5CE7 0%,#E84393 100%)' }}>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(255,255,255,0.4) 0%, transparent 40%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.4) 0%, transparent 40%)' }} />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
              <Heart className="w-8 h-8 text-white fill-white" />
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4">Ready to find your perfect match?</h2>
            <p className="text-white/80 text-base sm:text-lg mb-10 max-w-xl mx-auto">Join thousands of Wani families who have found their life partners on Wani Connect.</p>
            <div className="flex flex-col sm:flex-row justify-center gap-4 mb-8">
              <button onClick={() => navigate('/signup')} className="inline-flex items-center justify-center gap-2 bg-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/90 transition-opacity" style={{ color: '#6C5CE7' }}>
                Create Free Profile <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/login')} className="inline-flex items-center justify-center gap-2 border border-white/40 text-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/10 transition-colors">
                Sign In
              </button>
            </div>
            <div className="flex justify-center flex-wrap gap-6">
              {['Best Matches', 'Verified Profiles', '100% Privacy'].map((item) => (
                <span key={item} className="flex items-center gap-1.5 text-white/80 text-sm">
                  <Check className="w-3.5 h-3.5 text-white" />{item}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer id="about" className="bg-[#111827] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-14">
            <div className="sm:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-[#6C5CE7] to-[#A29BFE] rounded-lg flex items-center justify-center">
                  <Heart className="w-4 h-4 text-white fill-white" />
                </div>
                <span className="font-bold text-white text-lg">वाणी Connect</span>
              </div>
              <p className="text-[#9CA3AF] text-sm leading-relaxed mb-6 max-w-xs">Wani Connect is an exclusive Wani matrimonial platform with thousands of verified Wani profiles. Founded with a simple objective — to help people find happiness.</p>
              <p className="text-xs text-[#6B7280] uppercase tracking-widest mb-3">Download the App</p>
              <div className="flex gap-3">
                <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 transition-colors px-4 py-2.5 rounded-xl text-sm text-white">
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.7 9.05 7.4c1.28.06 2.19.72 3.06.73.95-.01 1.98-.76 3.24-.72 1.38.06 2.41.62 3.03 1.63-2.77 1.68-2.32 5.67.53 6.79-.52 1.36-1.11 2.64-1.86 4.45zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" /></svg>
                  App Store
                </button>
                <button className="flex items-center gap-2 bg-white/10 hover:bg-white/20 transition-colors px-4 py-2.5 rounded-xl text-sm text-white">
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M3.18 23.76c.38.21.8.22 1.22 0l10.76-6.22-2.32-2.32-9.66 8.54zm14.36-8.3L4.4.24C4 .02 3.58.03 3.2.24L14.9 12l2.64 3.46zm2.9-4.33L18.14 9.7 15.74 12l2.4 2.3 2.32-1.33c.66-.38.66-1.15-.02-1.54zM4.4 23.76C4 24 3.58 23.97 3.2 23.76L14.9 12 4.4.24c.38-.21.8-.22 1.22 0l10.76 6.22L13.56 9z" /></svg>
                  Google Play
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs text-[#6B7280] uppercase tracking-widest mb-5">Company</p>
              <div className="flex flex-col gap-3.5">
                {[{label:'About Us',href:'#about'},{label:'Features',href:'#features'},{label:'How It Works',href:'#how-it-works'},{label:'Pricing',href:'#'}].map((l) => (
                  <a key={l.label} href={l.href} className="text-sm text-[#9CA3AF] hover:text-white transition-colors">{l.label}</a>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-[#6B7280] uppercase tracking-widest mb-5">Support</p>
              <div className="flex flex-col gap-3.5">
                {[{label:'Help Center',href:'#'},{label:'Feedback',href:'#'},{label:'Privacy Policy',href:'#'},{label:'Terms of Service',href:'#'}].map((l) => (
                  <a key={l.label} href={l.href} className="text-sm text-[#9CA3AF] hover:text-white transition-colors">{l.label}</a>
                ))}
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row items-center justify-between gap-5">
            <div>
              <p className="text-xs text-[#6B7280] text-center md:text-left">This website is strictly for matrimonial purpose only and not a dating website.</p>
              <p className="text-xs text-[#6B7280] mt-1 text-center md:text-left">Copyright © 2026 Wani Connect. All rights reserved.</p>
            </div>
            <div className="flex items-center gap-3">
              {[{icon:Instagram,label:'Instagram'},{icon:Twitter,label:'Twitter'},{icon:Facebook,label:'Facebook'},{icon:Youtube,label:'YouTube'}].map(({icon:Icon,label}) => (
                <a key={label} href="#" aria-label={label} className="w-9 h-9 bg-white/10 hover:bg-[#6C5CE7] rounded-lg flex items-center justify-center transition-colors">
                  <Icon className="w-4 h-4 text-white" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
