import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart, Sparkles, ShieldCheck, Users, Zap, ChevronDown,
  Instagram, Twitter, Facebook, Youtube,
  ArrowRight, Check, Menu, X, MessageCircle, Star,
  Gift, Cpu, Lock, Smartphone, HelpCircle, MapPin, GraduationCap, Bell, Quote,
} from 'lucide-react';

const brandFavicon = `${process.env.PUBLIC_URL || ''}/brand-favicon.png`;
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
const brandCreamWarm = '#FAF0E8';
const brandTagline = '#7A5C20';
const brandTaglineMid = '#9A7229';
const brandTaglineBright = '#B8860B';

const brandFont = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const brandFontDevanagari = "'Noto Serif Devanagari', serif";

const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;
const primaryBtnShadow = '0 4px 20px rgba(107,20,40,0.35)';
const accentTextGradient = `linear-gradient(90deg, ${brandMaroon}, ${brandGoldDark})`;
const heroBgGradient = `linear-gradient(135deg, ${brandCream} 0%, #ffffff 55%, ${brandCreamWarm} 100%)`;
const sectionBgLight = `linear-gradient(180deg, ${brandCream} 0%, #FFFCF8 35%, ${brandCreamDark} 100%)`;
const sectionBgMaroon = `linear-gradient(165deg, ${brandMaroonDeep} 0%, ${brandMaroon} 45%, ${brandMaroonDark} 100%)`;

const landingNavLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#success-stories', label: 'Success Stories' },
  { href: '#faq', label: 'FAQ' },
];

const heroHighlights = [
  { value: '120+', label: 'Success Stories' },
  { value: '94%', label: 'Family joy' },
  { value: '4.8★', label: 'Community rating' },
];
const ctaBgGradient = `linear-gradient(135deg, ${brandMaroonDeep} 0%, ${brandMaroon} 45%, ${brandTaglineMid} 100%)`;

const successStories = [
  {
    names: 'Priya & Rahul',
    location: 'Mumbai',
    matched: 'Matched in 3 months',
    quote: 'We found each other through वाणी Connect and instantly felt aligned on values, family expectations, and future goals. Our families connected beautifully too.',
    score: 96,
    photo: 'https://images.unsplash.com/photo-1722805740177-04256b6517f2?auto=format&fit=crop&w=800&q=85',
  },
  {
    names: 'Ananya & Vikram',
    location: 'Pune',
    matched: 'Married Feb 2025',
    quote: 'The verification process gave us confidence from day one. Smart matching surfaced profiles we would never have found otherwise — truly grateful to the platform.',
    score: 94,
    photo: 'https://images.unsplash.com/photo-1721635513002-287a3a3b2fa1?auto=format&fit=crop&w=800&q=85',
    featured: true,
  },
  {
    names: 'Shreya & Karan',
    location: 'Nashik',
    matched: 'Matched in 5 months',
    quote: 'What stood out was how community-focused the experience felt. Every conversation was meaningful, and we knew we were meeting the right people within the Wani community.',
    score: 91,
    photo: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=85',
  },
];

const successStats = [
  { value: '120+', label: 'Love stories', sub: 'Written across India' },
  { value: '4.8', label: 'Excellence', sub: 'Average community rating', stars: 5 },
];

function SuccessStatBadge({ stat, entranceDelay, floatDelay, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1.15, delay: entranceDelay, ease: 'easeOut' }}
      className="w-[9.5rem] sm:w-[10.5rem] shrink-0"
    >
      <motion.div
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 4.8 + index * 0.5, repeat: Infinity, ease: 'easeInOut', delay: floatDelay }}
      >
        <div
          className="relative rounded-xl overflow-hidden border border-white/15"
          style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow }}
        >
          <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ background: 'radial-gradient(circle at 100% 0%, rgba(255,255,255,0.35) 0%, transparent 55%)' }} />
          <div className="relative px-3.5 py-3 sm:px-4 sm:py-3.5 text-center sm:text-left">
            <span
              className="text-2xl sm:text-[1.65rem] font-semibold leading-none block text-white"
              style={{ fontFamily: brandFont }}
            >
              {stat.value}
            </span>
            {stat.stars && (
              <div className="flex items-center justify-center sm:justify-start gap-0.5 mt-1">
                {[...Array(stat.stars)].map((_, si) => (
                  <Star key={si} className="w-2.5 h-2.5 fill-[#E8D5A3] text-[#E8D5A3]" />
                ))}
              </div>
            )}
            <p className="text-xs font-medium text-white/90 mt-1" style={{ fontFamily: brandFont }}>
              {stat.label}
            </p>
            {stat.sub ? (
              <p className="text-[9px] text-white/65 uppercase tracking-[0.1em] mt-0.5 leading-snug">{stat.sub}</p>
            ) : null}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function SuccessStoryCard({ story, index }) {
  const featured = story.featured;

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.12 }}
      className={`group relative flex flex-col ${featured ? 'lg:-mt-6 lg:mb-6' : ''}`}
    >
      <div
        className={`relative flex flex-col h-full rounded-[1.35rem] overflow-hidden bg-white transition-all duration-500 group-hover:shadow-[0_24px_60px_rgba(107,20,40,0.18)] ${featured ? 'shadow-[0_20px_50px_rgba(107,20,40,0.15)] ring-1 ring-[#C4A052]/40' : 'shadow-[0_12px_40px_rgba(107,20,40,0.1)]'}`}
      >
        <div className={`relative overflow-hidden ${featured ? 'h-64 sm:h-72' : 'h-52 sm:h-56'}`}>
          <img
            src={story.photo}
            alt=""
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#3D0F1A] via-[#3D0F1A]/50 to-transparent opacity-90" />
          <div className="absolute inset-0 opacity-20 mix-blend-overlay" style={{ background: `linear-gradient(135deg, ${brandGold}40, transparent)` }} />
          {featured && (
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider text-[#3D0F1A]" style={{ background: `linear-gradient(135deg, ${brandGoldLight}, ${brandGold})` }}>
              <Sparkles className="w-3 h-3" /> Featured story
            </div>
          )}
          <div className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 rounded-full backdrop-blur-md bg-white/15 border border-white/25">
            <Heart className="w-3 h-3 text-[#E8D5A3] fill-[#E8D5A3]" />
            <span className="text-xs font-bold text-white">{story.score}%</span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-5 pt-12">
            <h3 className="text-lg sm:text-xl font-semibold text-white mb-0.5" style={{ fontFamily: brandFont }}>
              {story.names}
            </h3>
            <p className="text-xs text-white/70 flex items-center gap-1">
              <MapPin className="w-3 h-3" />{story.location}
              <span className="mx-1.5 opacity-40">·</span>
              <span style={{ color: brandGoldLight }}>{story.matched}</span>
            </p>
          </div>
        </div>
        <div className="relative flex-1 p-5 sm:p-6" style={{ background: `linear-gradient(180deg, #FFFCF8 0%, ${brandCream} 100%)` }}>
          <Quote className="absolute top-4 right-5 w-8 h-8 opacity-[0.12]" style={{ color: brandMaroon }} aria-hidden="true" />
          <p className="text-sm text-[#5C4033] leading-relaxed italic relative z-10" style={{ fontFamily: brandFont }}>
            &ldquo;{story.quote}&rdquo;
          </p>
          <div className="flex items-center justify-between mt-5 pt-4 border-t border-[#E8DDD4]/80">
            <div className="flex gap-0.5">
              {[...Array(5)].map((_, si) => (
                <Star key={si} className="w-3.5 h-3.5 fill-[#C4A052] text-[#C4A052]" />
              ))}
            </div>
            <span className="text-[10px] uppercase tracking-[0.14em] font-medium" style={{ color: brandTaglineMid }}>
              Verified match
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function BrandDivider() {
  const shimmerLine = {
    background: `linear-gradient(90deg, transparent 0%, ${brandGoldLight} 30%, ${brandGold} 50%, ${brandGoldLight} 70%, transparent 100%)`,
    backgroundSize: '200% 100%',
  };

  return (
    <div className="flex items-center w-full my-0" aria-hidden="true">
      <div className="h-0.5 flex-1 overflow-hidden">
        <motion.div
          className="h-full w-full"
          style={shimmerLine}
          animate={{ backgroundPosition: ['100% 0%', '-100% 0%'] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
        />
      </div>
      <div className="flex items-center gap-[6px] px-2 shrink-0">
        <motion.span
          className="w-1 h-1 rounded-full"
          style={{ backgroundColor: brandGold }}
          animate={{ opacity: [0.45, 1, 0.45], scale: [0.85, 1.15, 0.85] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.svg
          width="11"
          height="11"
          viewBox="0 0 9 9"
          fill="none"
          aria-hidden="true"
          animate={{
            scale: [1, 1.18, 1],
            filter: [
              'drop-shadow(0 0 0px rgba(196,160,82,0))',
              'drop-shadow(0 0 4px rgba(232,213,163,0.95))',
              'drop-shadow(0 0 0px rgba(196,160,82,0))',
            ],
          }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d="M4.5 0.5L5.6 3.1L8.2 4.2L5.6 5.3L4.5 7.9L3.4 5.3L0.8 4.2L3.4 3.1L4.5 0.5Z"
            fill={brandGold}
            stroke={brandGoldLight}
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        </motion.svg>
        <motion.span
          className="w-1 h-1 rounded-full"
          style={{ backgroundColor: brandGold }}
          animate={{ opacity: [0.45, 1, 0.45], scale: [0.85, 1.15, 0.85] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
        />
      </div>
      <div className="h-0.5 flex-1 overflow-hidden">
        <motion.div
          className="h-full w-full"
          style={shimmerLine}
          animate={{ backgroundPosition: ['-100% 0%', '100% 0%'] }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    </div>
  );
}

function BrandFavicon({ className = 'h-9 w-9' }) {
  return (
    <img
      src={brandFavicon}
      alt=""
      role="presentation"
      className={`object-contain shrink-0 ${className}`}
      width={36}
      height={36}
      decoding="async"
    />
  );
}

function BrandTitleRow({ variant = 'default' }) {
  const titleColor = variant === 'light' ? brandGoldLight : brandMaroon;
  const connectColor = variant === 'light' ? '#FFFCF8' : brandMaroon;
  const containerRef = useRef(null);
  const textRef = useRef(null);

  const fitTitle = useCallback(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const maxWidth = container.clientWidth;
    if (maxWidth <= 0) return;

    let lo = 10;
    let hi = 40;
    for (let i = 0; i < 14; i += 1) {
      const mid = (lo + hi) / 2;
      text.style.fontSize = `${mid}px`;
      if (text.scrollWidth <= maxWidth) lo = mid;
      else hi = mid;
    }
    const nextSize = `${lo}px`;
    if (text.style.fontSize !== nextSize) {
      text.style.fontSize = nextSize;
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    const scheduleFit = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(fitTitle);
    };
    scheduleFit();
    const observer = new ResizeObserver(scheduleFit);
    const container = containerRef.current;
    if (container) observer.observe(container);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [fitTitle]);

  return (
    <div ref={containerRef} className="w-full leading-none">
      <p
        ref={textRef}
        className="whitespace-nowrap font-semibold w-max max-w-full"
        style={{ fontSize: '22px' }}
      >
        <span style={{ fontFamily: brandFontDevanagari, color: titleColor }}>वाणी</span>
        <span className="ml-[0.3em]" style={{ fontFamily: brandFont, color: connectColor }}>Connect</span>
      </p>
    </div>
  );
}

function BrandTaglineRow() {
  const containerRef = useRef(null);
  const textRef = useRef(null);

  const fitTagline = useCallback(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const maxWidth = container.clientWidth;
    if (maxWidth <= 0) return;

    let lo = 7;
    let hi = 14;
    for (let i = 0; i < 14; i += 1) {
      const mid = (lo + hi) / 2;
      text.style.fontSize = `${mid}px`;
      if (text.scrollWidth <= maxWidth) lo = mid;
      else hi = mid;
    }
    const nextSize = `${lo}px`;
    if (text.style.fontSize !== nextSize) {
      text.style.fontSize = nextSize;
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    const scheduleFit = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(fitTagline);
    };
    scheduleFit();
    const observer = new ResizeObserver(scheduleFit);
    const container = containerRef.current;
    if (container) observer.observe(container);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [fitTagline]);

  return (
    <div ref={containerRef} className="w-full leading-none overflow-hidden">
      <motion.p
        ref={textRef}
        className="whitespace-nowrap font-semibold w-max max-w-full mx-auto tracking-[0.02em]"
        style={{
          fontFamily: brandFont,
          fontWeight: 600,
          fontSize: '12px',
          color: brandTagline,
          background: `linear-gradient(90deg, ${brandTagline} 0%, ${brandTaglineMid} 30%, ${brandTaglineBright} 50%, ${brandTaglineMid} 70%, ${brandTagline} 100%)`,
          backgroundSize: '200% 100%',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
        animate={{ backgroundPosition: ['0% 50%', '200% 50%'] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
      >
        Where Traditions Meet True Connections
      </motion.p>
    </div>
  );
}

function BrandLockup({ className = '', showTagline = true, variant = 'default' }) {
  return (
    <div className={`flex items-center gap-2 sm:gap-2.5 min-w-0 ${className}`}>
      <img
        src={brandLogoMark}
        alt=""
        role="presentation"
        className="h-14 w-14 sm:h-16 sm:w-16 md:h-[4.5rem] md:w-[4.5rem] object-contain shrink-0"
        decoding="async"
      />
      <div className="flex flex-col justify-center gap-0 min-w-0 w-[13rem] sm:w-[15.5rem]">
        <BrandTitleRow variant={variant} />
        {showTagline && (
          <>
            <BrandDivider />
            <BrandTaglineRow />
          </>
        )}
      </div>
    </div>
  );
}

function BrandLogoMark({ className = 'h-full w-full' }) {
  return (
    <img
      src={brandLogoMark}
      alt=""
      role="presentation"
      className={`object-contain ${className}`}
      decoding="async"
    />
  );
}

const faqs = [
  {
    icon: Gift,
    color: brandGoldDark,
    accent: brandGold,
    badge: 'Most Asked',
    q: 'Is Wani Connect free to use?',
    a: 'Yes! Creating a profile and browsing matches is completely free with no hidden charges. Premium membership unlocks additional features like direct messaging and priority visibility.',
  },
  {
    icon: Cpu,
    color: brandMaroon,
    accent: brandMaroonLight,
    badge: null,
    q: 'How does the smart matching work?',
    a: 'Our AI-powered engine analyses your preferences, values, education, family background, and lifestyle to compute a compatibility score with every profile — helping you find meaningful connections faster.',
  },
  {
    icon: ShieldCheck,
    color: '#22C55E',
    accent: '#16A34A',
    badge: 'Most Asked',
    q: 'How are profiles verified?',
    a: "Every profile goes through a multi-step verification process including identity and photo verification. Verified profiles display a green badge so you always know who you're connecting with.",
  },
  {
    icon: Lock,
    color: brandTaglineMid,
    accent: brandGoldDark,
    badge: null,
    q: 'Is my personal information kept private?',
    a: "Absolutely. Your contact details are never shared without your consent. You control what's visible on your profile, and all data is encrypted and stored securely.",
  },
  {
    icon: Heart,
    color: brandMaroonLight,
    accent: brandMaroon,
    badge: null,
    q: 'Is Wani Connect exclusively for the Wani community?',
    a: 'Yes. Wani Connect is built exclusively for the Wani community — a trusted, community-first platform designed to help Wani families find compatible life partners within their own community.',
  },
  {
    icon: Smartphone,
    color: brandGoldDark,
    accent: brandTaglineBright,
    badge: null,
    q: 'Can I use Wani Connect on my mobile phone?',
    a: 'Yes! Wani Connect is available on both Android (Google Play) and iOS (App Store). You can also access the full experience via our web platform on any browser.',
  },
];

const faqHighlights = [
  { icon: Sparkles, text: 'Free to browse & register' },
  { icon: ShieldCheck, text: 'Verified Wani profiles' },
  { icon: Lock, text: 'Private & encrypted' },
];

function FaqAccordionItem({ faq, index, isOpen, onToggle }) {
  const num = String(index + 1).padStart(2, '0');

  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: index * 0.07 }}
      className="relative"
    >
      <div
        className={`relative rounded-2xl overflow-hidden transition-all duration-300 ${isOpen ? 'shadow-[0_16px_48px_rgba(107,20,40,0.12)]' : 'shadow-[0_4px_20px_rgba(107,20,40,0.06)]'}`}
        style={{
          background: isOpen
            ? `linear-gradient(135deg, #FFFCF8 0%, ${brandCream} 100%)`
            : '#ffffff',
          border: isOpen ? `1px solid ${brandGold}50` : '1px solid #E8DDD4',
        }}
      >
        {isOpen && (
          <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full" style={{ background: `linear-gradient(180deg, ${brandGold}, ${brandMaroon})` }} />
        )}
        <span
          className="absolute top-3 right-5 text-5xl font-black leading-none select-none pointer-events-none opacity-[0.04]"
          style={{ fontFamily: brandFont, color: brandMaroon }}
          aria-hidden="true"
        >
          {num}
        </span>
        <button
          type="button"
          onClick={onToggle}
          className="w-full flex items-start gap-4 px-5 sm:px-6 py-5 text-left relative z-10"
        >
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300 shadow-sm"
            style={{
              background: isOpen
                ? `linear-gradient(135deg, ${faq.color}, ${faq.accent})`
                : `${faq.color}14`,
            }}
          >
            <faq.icon className="w-5 h-5 transition-colors duration-300" style={{ color: isOpen ? '#fff' : faq.color }} />
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <div className="flex items-start gap-2 flex-wrap pr-8">
              <span
                className={`text-base sm:text-[1.05rem] font-semibold leading-snug transition-colors duration-300 ${isOpen ? 'text-[#2D1810]' : 'text-[#3D2820]'}`}
              >
                {faq.q}
              </span>
              {faq.badge && (
                <span
                  className="inline-flex items-center gap-1 text-[9px] font-semibold px-2 py-0.5 rounded-full text-white uppercase tracking-wider whitespace-nowrap mt-0.5"
                  style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})` }}
                >
                  <Star className="w-2.5 h-2.5 fill-white" />
                  {faq.badge}
                </span>
              )}
            </div>
          </div>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-300 mt-0.5"
            style={{
              backgroundColor: isOpen ? `${brandGold}25` : '#F5EDE4',
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          >
            <ChevronDown className="w-4 h-4" style={{ color: isOpen ? brandMaroon : '#9A8578' }} />
          </div>
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="px-5 sm:px-6 pb-5 sm:pb-6 pl-[4.5rem] sm:pl-[5.25rem] relative">
                <Quote className="absolute left-14 sm:left-16 top-0 w-5 h-5 opacity-20" style={{ color: brandGold }} aria-hidden="true" />
                <p className="text-sm sm:text-[0.9375rem] text-[#5C4033] leading-relaxed" style={{ fontFamily: brandFont }}>
                  {faq.a}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function FaqSidebarPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5 }}
      className="relative lg:sticky lg:top-28"
    >
      <div
        className="absolute -inset-px rounded-[1.65rem] opacity-50"
        style={{ background: `linear-gradient(160deg, ${brandGold}, transparent, ${brandGold}60)` }}
      />
      <div
        className="relative rounded-[1.55rem] p-7 sm:p-8 overflow-hidden"
        style={{ background: `linear-gradient(155deg, ${brandMaroonDeep} 0%, ${brandMaroon} 55%, ${brandMaroonDark} 100%)` }}
      >
        <div className="absolute inset-0 pointer-events-none opacity-25" style={{ background: 'radial-gradient(ellipse at 0% 0%, rgba(196,160,82,0.5) 0%, transparent 55%)' }} />
        <div className="relative">
          <div className="flex items-center gap-2 mb-5">
            <span className="h-px w-8" style={{ background: brandGold }} />
            <span className="text-[10px] uppercase tracking-[0.2em] font-medium" style={{ color: brandGoldLight }}>Guidance</span>
          </div>
          <h3
            className="text-2xl sm:text-3xl font-semibold text-white leading-tight mb-3"
            style={{ fontFamily: brandFont }}
          >
            Clarity for your matrimonial journey
          </h3>
          <p className="text-sm text-white/55 leading-relaxed mb-7">
            Thoughtful answers to the questions Wani families ask most — so you can move forward with confidence.
          </p>
          <div className="space-y-3">
            {faqHighlights.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${brandGold}25` }}>
                  <Icon className="w-4 h-4" style={{ color: brandGoldLight }} />
                </div>
                <span className="text-sm text-white/85">{text}</span>
              </div>
            ))}
          </div>
          <div className="mt-8 pt-6 border-t border-white/10 flex items-center gap-3">
            <div className="text-3xl font-semibold" style={{ fontFamily: brandFont, color: brandGoldLight }}>
              {faqs.length}
            </div>
            <p className="text-xs text-white/50 leading-snug">
              curated answers<br />at your fingertips
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

const howItWorksSteps = [
  {
    icon: Users,
    num: '01',
    title: 'Register for Free',
    desc: 'Create your profile in minutes. Add your details, preferences, and photos to get started.',
    iconGradient: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
    featured: false,
  },
  {
    icon: Sparkles,
    num: '02',
    title: 'Connect with Matches',
    desc: 'Browse AI-curated matches, filter by your preferences, and shortlist profiles you like.',
    iconGradient: `linear-gradient(135deg, ${brandGoldDark}, ${brandGold})`,
    featured: true,
  },
  {
    icon: MessageCircle,
    num: '03',
    title: 'Start Conversations',
    desc: 'Become a Premium Member and start chatting with your matches. Take the next step together.',
    iconGradient: `linear-gradient(135deg, ${brandMaroonLight}, ${brandGoldDark})`,
    featured: false,
  },
];

function HowItWorksStepCard({ step, index }) {
  const { featured } = step;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: index * 0.12 }}
      className={`relative z-10 flex flex-col h-full ${featured ? 'lg:-translate-y-3' : ''}`}
    >
      {featured && (
        <div
          className="absolute -inset-px rounded-[1.6rem] opacity-70 pointer-events-none"
          style={{ background: `linear-gradient(160deg, ${brandGold}, transparent 40%, ${brandGold}80)` }}
        />
      )}
      <div
        className={`relative flex flex-col h-full rounded-[1.5rem] overflow-hidden transition-all duration-500 group-hover:shadow-[0_20px_50px_rgba(0,0,0,0.25)] ${featured ? 'shadow-[0_16px_44px_rgba(0,0,0,0.2)] ring-1 ring-[#C4A052]/50' : 'shadow-[0_10px_36px_rgba(0,0,0,0.15)]'}`}
        style={{ background: `linear-gradient(180deg, #FFFCF8 0%, ${brandCream} 100%)` }}
      >
        <div className="px-6 sm:px-7 pt-6 sm:pt-7 pb-6 sm:pb-7 flex-1 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] px-2.5 py-1 rounded-full"
              style={{ color: brandMaroon, background: `${brandGold}22`, border: `1px solid ${brandGold}40` }}
            >
              Step {step.num}
            </span>
            <span
              className="text-4xl font-black leading-none select-none opacity-[0.06]"
              style={{ fontFamily: brandFont, color: brandMaroon }}
              aria-hidden="true"
            >
              {step.num}
            </span>
          </div>
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 shadow-md"
            style={{ background: step.iconGradient }}
          >
            <step.icon className="w-6 h-6 text-white" />
          </div>
          <h3
            className="text-xl sm:text-[1.35rem] font-semibold text-[#2D1810] mb-2.5 leading-snug"
            style={{ fontFamily: brandFont }}
          >
            {step.title}
          </h3>
          <p className="text-sm text-[#6B5344] leading-relaxed flex-1">{step.desc}</p>
          {featured && (
            <div className="mt-5 pt-4 border-t border-[#E8DDD4]/80 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" style={{ color: brandGoldDark }} />
              <span className="text-[10px] uppercase tracking-[0.14em] font-medium" style={{ color: brandTaglineMid }}>
                AI-powered matching
              </span>
            </div>
          )}
        </div>
        {featured && (
          <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${brandMaroon}, ${brandGold}, ${brandMaroonLight})` }} />
        )}
      </div>
    </motion.div>
  );
}

const platformFeatures = [
  {
    icon: Sparkles,
    tag: 'Intelligence',
    title: 'Smart Matching',
    desc: 'AI-powered compatibility scores based on your preferences, values, and lifestyle. Find matches that truly resonate.',
    iconGradient: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`,
    featured: true,
  },
  {
    icon: ShieldCheck,
    tag: 'Trust',
    title: 'Verified Profiles',
    desc: 'Every profile goes through a thorough verification process. Browse with confidence — no fake profiles.',
    iconGradient: 'linear-gradient(135deg, #22C55E, #16A34A)',
    featured: false,
  },
  {
    icon: Users,
    tag: 'Community',
    title: 'Community First',
    desc: 'Built exclusively for the Wani community. A trusted platform used by thousands of Wani families across India.',
    iconGradient: `linear-gradient(135deg, ${brandMaroonLight}, ${brandGoldDark})`,
    featured: false,
  },
  {
    icon: Zap,
    tag: 'Elegance',
    title: 'Modern Experience',
    desc: "A clean, fast, and private platform designed for today's generation. No clutter, just meaningful connections.",
    iconGradient: `linear-gradient(135deg, ${brandGoldDark}, ${brandGold})`,
    featured: false,
  },
];

const featureStats = [
  { value: '100%', label: 'Community-focused' },
  { value: 'Zero', label: 'Fake profiles' },
];

function FeatureLuxuryCard({ feature, index }) {
  const { featured } = feature;

  return (
    <motion.article
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.09 }}
      className="group relative h-full"
    >
      {featured && (
        <div
          className="absolute -inset-px rounded-[1.45rem] opacity-60 pointer-events-none transition-opacity group-hover:opacity-90"
          style={{ background: `linear-gradient(135deg, ${brandGold}, transparent 50%, ${brandMaroon}40)` }}
        />
      )}
      <div
        className={`relative h-full flex flex-col rounded-[1.35rem] overflow-hidden transition-all duration-500 group-hover:shadow-[0_20px_48px_rgba(107,20,40,0.14)] group-hover:-translate-y-1 ${featured ? 'ring-1 ring-[#C4A052]/45 shadow-[0_12px_40px_rgba(107,20,40,0.1)]' : 'shadow-[0_8px_28px_rgba(107,20,40,0.07)]'}`}
        style={{ background: `linear-gradient(165deg, #ffffff 0%, ${brandCream} 100%)`, border: `1px solid ${featured ? `${brandGold}55` : '#E8DDD4'}` }}
      >
        <div className="p-6 sm:p-7 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-3 mb-5">
            <span
              className="text-[9px] font-semibold uppercase tracking-[0.2em] px-2 py-0.5 rounded-full"
              style={{ color: brandTaglineMid, background: `${brandGold}15` }}
            >
              {feature.tag}
            </span>
            {featured && (
              <span
                className="inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})` }}
              >
                <Star className="w-2.5 h-2.5 fill-white" />
                Signature
              </span>
            )}
          </div>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-sm transition-transform duration-300 group-hover:scale-105"
            style={{ background: feature.iconGradient }}
          >
            <feature.icon className="w-5 h-5 text-white" />
          </div>
          <h3
            className="text-xl font-semibold text-[#2D1810] mb-2.5 leading-snug"
            style={{ fontFamily: brandFont }}
          >
            {feature.title}
          </h3>
          <p className="text-sm text-[#6B5344] leading-relaxed flex-1">{feature.desc}</p>
          <div className="mt-5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ color: brandMaroon }}>
            <span>Learn more</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>
        <div
          className="h-0.5 w-0 group-hover:w-full transition-all duration-500 ease-out"
          style={{ background: `linear-gradient(90deg, ${brandMaroon}, ${brandGold})` }}
        />
      </div>
    </motion.article>
  );
}

const avatarColors = [brandMaroon, brandGold, '#22C55E', brandGoldDark, brandMaroonLight];
const avatarLetters = ['A', 'R', 'P', 'S', 'N'];

function LandingNavLink({ href, label, onClick, light = false }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`group relative text-sm transition-colors tracking-wide py-1 ${light ? 'text-white/75 hover:text-white' : 'text-[#6B5344] hover:text-[#6B1428]'}`}
      style={{ fontFamily: brandFont }}
    >
      {label}
      <span
        className="absolute bottom-0 left-0 h-px w-0 group-hover:w-full transition-all duration-300 ease-out"
        style={{ background: `linear-gradient(90deg, ${brandMaroon}, ${brandGold})` }}
      />
    </a>
  );
}

function LandingNavbar({ mobileMenuOpen, setMobileMenuOpen, navigate }) {
  return (
    <nav className="sticky top-0 z-50 border-b border-white/10" style={{ backgroundColor: brandMaroonDeep }}>
      <div
        className="absolute bottom-0 left-0 right-0 h-px pointer-events-none opacity-50"
        style={{ background: `linear-gradient(90deg, transparent, ${brandGold}60, transparent)` }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-4">
        <a href="#" className="flex items-center min-w-0 max-w-[calc(100vw-4rem)] sm:max-w-none shrink">
          <BrandLockup variant="light" />
        </a>
        <div className="hidden md:flex items-center gap-7 lg:gap-8">
          {landingNavLinks.map((link) => (
            <LandingNavLink key={link.href} href={link.href} label={link.label} light />
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-sm font-medium px-4 py-2 rounded-xl border border-white/25 text-white/90 hover:text-white hover:border-white/40 transition-colors"
            style={{ fontFamily: brandFont }}
          >
            Sign In
          </button>
          <div className="relative">
            <div className="absolute -inset-px rounded-xl opacity-50" style={{ background: `linear-gradient(135deg, ${brandGold}, transparent)` }} />
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="relative text-sm font-semibold text-white px-5 py-2.5 rounded-xl hover:opacity-90 transition-opacity"
              style={{ background: primaryBtnGradient, boxShadow: '0 2px 14px rgba(107,20,40,0.28)' }}
            >
              Get Started
            </button>
          </div>
        </div>
        <button type="button" onClick={() => setMobileMenuOpen((v) => !v)} className="md:hidden text-white/90 p-1" aria-label="Toggle menu">
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-white/10 px-6 py-4 flex flex-col gap-4 overflow-hidden"
            style={{ backgroundColor: brandMaroonDeep }}
          >
            {landingNavLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-white/80 hover:text-white"
                style={{ fontFamily: brandFont }}
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => { navigate('/login'); setMobileMenuOpen(false); }} className="flex-1 text-sm border border-white/25 rounded-xl py-2.5 text-white/90">
                Sign In
              </button>
              <button type="button" onClick={() => { navigate('/signup'); setMobileMenuOpen(false); }} className="flex-1 text-sm text-white rounded-xl py-2.5" style={{ background: primaryBtnGradient }}>
                Get Started
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

function HeroVisualStack() {
  return (
    <div className="hidden lg:flex justify-center items-center relative h-[480px] w-full">
      <div
        className="absolute inset-4 rounded-[2rem] pointer-events-none opacity-40"
        style={{ border: `1px solid ${brandGold}35`, background: `radial-gradient(ellipse at 50% 50%, ${brandMaroon}08 0%, transparent 70%)` }}
      />
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-16 left-0 w-24 h-24 rounded-full pointer-events-none opacity-20"
        style={{ background: `radial-gradient(circle, ${brandGold}40 0%, transparent 70%)` }}
      />

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.2 }}
        className="relative z-10 w-72"
      >
        <div className="absolute -inset-px rounded-[1.65rem] opacity-55" style={{ background: `linear-gradient(145deg, ${brandGold}, transparent 40%, ${brandMaroon}30)` }} />
        <div className="relative bg-white rounded-[1.55rem] p-5 shadow-[0_20px_56px_rgba(107,20,40,0.14)] ring-1 ring-[#E8DDD4]/80">
          <div className="absolute top-4 right-4 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wider text-white" style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})` }}>
            <Sparkles className="w-2.5 h-2.5" />
            Top match
          </div>
          <div className="w-full h-44 rounded-2xl mb-4 flex flex-col justify-end p-4 relative overflow-hidden" style={{ background: `linear-gradient(145deg, ${brandMaroonDeep}, ${brandMaroonLight})` }}>
            <div className="absolute inset-0 opacity-25" style={{ background: 'radial-gradient(circle at 30% 20%, rgba(232,213,163,0.5) 0%, transparent 55%)' }} />
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white font-bold text-2xl mb-2" style={{ fontFamily: brandFont }}>
              A
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-[#22C55E]" style={{ boxShadow: '0 0 6px rgba(34,197,94,0.8)' }} />
              <span className="text-white/75 text-xs tracking-wide">Active now</span>
            </div>
          </div>
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[#2D1810] text-base" style={{ fontFamily: brandFont }}>N Sonje, 24</span>
                <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
              </div>
              <div className="flex items-center gap-2 text-xs text-[#6B5344] mt-1">
                <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" /> PwC, MBA</span>
                <span className="opacity-40">·</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> Mumbai</span>
              </div>
            </div>
            <button type="button" className="w-10 h-10 rounded-xl flex items-center justify-center border" style={{ backgroundColor: `${brandMaroon}10`, borderColor: `${brandGold}40` }} aria-label="Like profile">
              <Heart className="w-4 h-4 fill-[#6B1428]/20" style={{ color: brandMaroon }} />
            </button>
          </div>
          <div className="rounded-xl p-3 border" style={{ background: brandCream, borderColor: '#E8DDD4' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase tracking-[0.12em] text-[#6B5344]">Compatibility</span>
              <span className="text-sm font-semibold" style={{ fontFamily: brandFont, color: brandMaroon }}>94%</span>
            </div>
            <div className="h-2 bg-[#E8DDD4] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: '94%', background: `linear-gradient(90deg, ${brandMaroon}, ${brandGold})` }} />
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, delay: 0.45 }}
        className="absolute top-6 -right-2 z-20 w-52"
        style={{ transform: 'rotate(2deg)' }}
      >
        <div className="bg-white rounded-2xl p-4 shadow-[0_12px_36px_rgba(107,20,40,0.12)] border border-[#E8DDD4]/90">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-base shrink-0" style={{ background: `linear-gradient(135deg, ${brandGoldDark}, ${brandMaroonLight})`, fontFamily: brandFont }}>
              R
            </div>
            <div>
              <div className="font-semibold text-[#2D1810] text-sm" style={{ fontFamily: brandFont }}>Yash Badhan, 27</div>
              <div className="text-xs text-[#6B5344]">Amdocs · Pune</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold whitespace-nowrap" style={{ color: brandMaroon }}>98% Match</span>
            <div className="flex-1 h-1.5 bg-[#E8DDD4] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: '98%', background: `linear-gradient(90deg, ${brandMaroon}, ${brandGold})` }} />
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.7 }}
        className="absolute -bottom-2 -left-8 z-20 bg-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-[0_8px_28px_rgba(107,20,40,0.12)] border border-[#E8DDD4]/80"
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `linear-gradient(135deg, ${brandMaroon}, ${brandGoldDark})` }}>
          <Bell className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="text-xs font-semibold text-[#2D1810]" style={{ fontFamily: brandFont }}>New Match Found</div>
          <div className="text-[10px] text-[#6B5344]">3 profiles match your preferences</div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-6 left-2 sm:left-4 z-20"
      >
        <div className="rounded-xl bg-white/95 border flex items-center justify-center shadow-md p-2 sm:p-2.5" style={{ borderColor: `${brandGold}45` }}>
          <img
            src={brandLogoMark}
            alt=""
            role="presentation"
            className="h-14 w-14 sm:h-16 sm:w-16 lg:h-[4.5rem] lg:w-[4.5rem] object-contain"
            decoding="async"
          />
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        className="absolute bottom-24 right-0 z-20"
      >
        <div className="w-10 h-10 rounded-xl border flex items-center justify-center shadow-sm" style={{ backgroundColor: brandCreamDark, borderColor: `${brandGold}50` }}>
          <Heart className="w-4 h-4 fill-[#C4A052]/30" style={{ color: brandGoldDark }} />
        </div>
      </motion.div>
    </div>
  );
}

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
    <div className="min-h-screen" style={{ colorScheme: 'light', backgroundColor: brandCream }}>

      <LandingNavbar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} navigate={navigate} />

      {/* Hero */}
      <section className="relative overflow-hidden" style={{ background: heroBgGradient }}>
        <div className="absolute inset-0 opacity-[0.035] pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(196,160,82,1) 1px,transparent 1px),linear-gradient(90deg,rgba(196,160,82,1) 1px,transparent 1px)', backgroundSize: '56px 56px' }} />
        <div className="absolute top-0 left-0 w-[520px] h-[520px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(107,20,40,0.09) 0%, transparent 70%)', transform: 'translate(-35%,-35%)' }} />
        <div className="absolute bottom-0 right-0 w-[440px] h-[440px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(196,160,82,0.14) 0%, transparent 70%)', transform: 'translate(35%,35%)' }} />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 lg:py-20 relative">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-10 items-center">
            <motion.div initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }} className="relative">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="inline-flex items-center gap-2 mb-6 sm:mb-7"
              >
                <span className="h-px w-6 sm:w-8" style={{ background: `linear-gradient(90deg, transparent, ${brandGold})` }} />
                <span
                  className="inline-flex items-center gap-2 bg-white/90 border text-[10px] sm:text-xs font-semibold uppercase tracking-[0.14em] px-3.5 py-1.5 rounded-full shadow-sm"
                  style={{ color: brandMaroon, borderColor: `${brandGold}45` }}
                >
                  <Sparkles className="w-3.5 h-3.5" style={{ color: brandGold }} />
                  The Modern <span style={{ fontFamily: brandFontDevanagari }}>वाणी</span> Matrimony
                </span>
                <span className="h-px w-6 sm:w-8" style={{ background: `linear-gradient(90deg, ${brandGold}, transparent)` }} />
              </motion.div>

              <h1
                className="text-[2.6rem] sm:text-5xl lg:text-[3.5rem] font-bold text-[#2D1810] leading-[1.12] mb-5 sm:mb-6"
                style={{ fontFamily: brandFont }}
              >
                Where{' '}
                <span style={{ fontFamily: brandFontDevanagari, color: brandMaroon }}>वाणी</span>{' '}
                <span style={{ WebkitTextFillColor: 'transparent', background: accentTextGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
                  Hearts
                </span>
                <br />
                <span className="inline-flex items-baseline gap-3">
                  Connect
                </span>
              </h1>

              <p className="text-[#6B5344] text-base sm:text-lg leading-relaxed mb-7 max-w-lg">
                Find your perfect life partner within the Wani community — smart matching, verified profiles, and an experience as refined as the traditions you hold dear.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <div className="relative inline-flex">
                  <div className="absolute -inset-px rounded-2xl opacity-55" style={{ background: `linear-gradient(135deg, ${brandGold}, transparent)` }} />
                  <button
                    type="button"
                    onClick={() => navigate('/signup')}
                    className="relative inline-flex items-center justify-center gap-2 text-white font-semibold px-7 py-3.5 rounded-2xl hover:opacity-90 transition-opacity"
                    style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow, fontFamily: brandFont }}
                  >
                    Find Your Match
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="inline-flex items-center justify-center gap-2 bg-white/90 border font-semibold px-7 py-3.5 rounded-2xl hover:border-[#6B1428]/35 transition-colors shadow-sm"
                  style={{ borderColor: `${brandGold}50`, color: '#2D1810', fontFamily: brandFont }}
                >
                  Sign In
                </button>
                <a
                  href="#success-stories"
                  className="inline-flex sm:hidden items-center justify-center gap-1.5 text-sm font-medium py-3"
                  style={{ color: brandMaroon, fontFamily: brandFont }}
                >
                  Success Stories <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <div
                className="mb-8 max-w-md grid grid-cols-3 rounded-2xl overflow-hidden border border-white/15"
                style={{ background: primaryBtnGradient, boxShadow: primaryBtnShadow }}
              >
                {heroHighlights.map((h, i) => (
                  <div
                    key={h.label}
                    className={`px-3 py-3.5 text-center ${i > 0 ? 'border-l border-white/15' : ''}`}
                  >
                    <span
                      className="text-lg sm:text-xl font-semibold text-white block leading-none"
                      style={{ fontFamily: brandFont }}
                    >
                      {h.value}
                    </span>
                    <span className="text-[8px] sm:text-[9px] uppercase tracking-[0.1em] text-white/70 mt-1 block">{h.label}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/80 border border-[#E8DDD4]/90 shadow-[0_6px_24px_rgba(107,20,40,0.06)] max-w-sm">
                <div className="flex -space-x-2.5 shrink-0">
                  {avatarColors.map((c, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-[10px] font-bold shadow-sm"
                      style={{ backgroundColor: c, fontFamily: brandFont }}
                    >
                      {avatarLetters[i]}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex gap-0.5 mb-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 fill-[#C4A052] text-[#C4A052]" />
                    ))}
                  </div>
                  <p className="text-xs text-[#6B5344]">
                    Trusted by <span className="font-semibold text-[#2D1810]" style={{ fontFamily: brandFont }}>50+</span> Wani families
                  </p>
                </div>
              </div>
            </motion.div>

            <HeroVisualStack />
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-8 hidden sm:block">
          <BrandDivider />
        </div>
      </section>

    

      {/* Features */}
      <section
        id="features"
        className="relative py-20 sm:py-28 overflow-hidden"
        style={{ background: sectionBgMaroon }}
      >
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(196,160,82,1) 1px,transparent 1px),linear-gradient(90deg,rgba(196,160,82,1) 1px,transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[280px] pointer-events-none opacity-30" style={{ background: `radial-gradient(ellipse, ${brandGold}25 0%, transparent 70%)` }} />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-8 lg:gap-12 mb-10 sm:mb-12">
            <div
              className="flex flex-row gap-3 justify-center sm:justify-start shrink-0 pointer-events-none"
              aria-hidden="true"
            >
              {featureStats.map((stat, i) => (
                <SuccessStatBadge
                  key={stat.label}
                  stat={stat}
                  entranceDelay={0.25 + i * 0.15}
                  floatDelay={0.5 + i * 0.25}
                  index={i}
                />
              ))}
            </div>

            <div className="text-center sm:text-right flex-1 min-w-0 relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="inline-flex items-center gap-2 mb-5 sm:ml-auto"
              >
                <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, transparent, ${brandGold})` }} />
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandGoldLight }}>Why वाणी Connect</span>
                <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, ${brandGold}, transparent)` }} />
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.08 }}
                className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-white mb-4 leading-tight"
                style={{ fontFamily: brandFont }}
              >
                The platform the{' '}
                <span style={{ fontFamily: brandFontDevanagari, color: brandGoldLight }}>वाणी</span>{' '}
                community{' '}
                <span style={{ WebkitTextFillColor: 'transparent', background: `linear-gradient(90deg, ${brandGoldLight}, ${brandGold})`, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
                  deserves
                </span>
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.14 }}
                className="text-white/55 max-w-xl mx-auto sm:ml-auto sm:mr-0 text-sm sm:text-base leading-relaxed"
              >
                Modern, private, and community-first — every detail refined for families who expect nothing less than excellence.
              </motion.p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-6 relative z-10">
            {platformFeatures.map((feature, i) => (
              <FeatureLuxuryCard key={feature.title} feature={feature} index={i} />
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="flex justify-center mt-14 sm:mt-16 max-w-xs mx-auto w-full"
            aria-hidden="true"
          >
            <BrandDivider />
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="relative py-20 sm:py-28 overflow-hidden"
        style={{ background: sectionBgLight }}
      >
        <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full pointer-events-none opacity-30" style={{ background: `radial-gradient(circle, ${brandMaroon}10 0%, transparent 70%)`, transform: 'translate(30%,-40%)' }} />
        <div className="absolute bottom-1/4 left-0 w-[320px] h-[320px] rounded-full pointer-events-none opacity-25" style={{ background: `radial-gradient(circle, ${brandGold}15 0%, transparent 70%)`, transform: 'translate(-40%,0)' }} />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          <div className="text-center mb-12 sm:mb-16">
            <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="inline-flex items-center gap-2 mb-5">
              <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, transparent, ${brandGold})` }} />
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandTaglineMid }}>How It Works</span>
              <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, ${brandGold}, transparent)` }} />
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.08 }}
              className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#2D1810] mb-4 leading-tight"
              style={{ fontFamily: brandFont }}
            >
              Find your match in{' '}
              <span style={{ WebkitTextFillColor: 'transparent', background: accentTextGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
                three steps
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.14 }}
              className="text-[#6B5344] max-w-lg mx-auto text-sm sm:text-base leading-relaxed"
            >
              Getting started is easy, completely free, and designed for Wani families seeking meaningful connections.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-12 sm:mb-14"
          >
            {['Free to register', 'Community-first', 'Verified profiles'].map((pill) => (
              <span
                key={pill}
                className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-medium uppercase tracking-[0.12em] px-4 py-2 rounded-full border bg-white/80"
                style={{ color: brandMaroon, borderColor: `${brandGold}45` }}
              >
                <Check className="w-3.5 h-3.5" style={{ color: brandGoldDark }} />
                {pill}
              </span>
            ))}
          </motion.div>

          <div className="relative">
            <div
              className="hidden lg:block absolute left-[18%] right-[18%] top-[5.5rem] h-px z-0 pointer-events-none"
              style={{ background: `linear-gradient(90deg, transparent, ${brandGold}50 15%, ${brandGold}50 85%, transparent)` }}
              aria-hidden="true"
            />
            <div className="hidden lg:flex absolute left-[18%] right-[18%] top-[5.35rem] justify-between z-0 pointer-events-none" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span key={i} className="w-2 h-2 rotate-45 border" style={{ borderColor: brandGold, backgroundColor: i === 1 ? brandGold : brandMaroonDeep }} />
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 lg:gap-8 relative">
              {howItWorksSteps.map((step, i) => (
                <HowItWorksStepCard key={step.title} step={step} index={i} />
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mt-14 sm:mt-16"
          >
            <div className="inline-block relative">
              <div className="absolute -inset-px rounded-2xl opacity-60" style={{ background: `linear-gradient(90deg, transparent, ${brandGold}, transparent)` }} />
              <button
                type="button"
                onClick={() => navigate('/signup')}
                className="relative inline-flex items-center gap-2 font-semibold px-8 sm:px-10 py-3.5 sm:py-4 rounded-2xl hover:opacity-90 transition-opacity text-sm sm:text-base"
                style={{
                  background: `linear-gradient(135deg, ${brandGoldLight}, ${brandGold})`,
                  color: brandMaroonDeep,
                  boxShadow: '0 8px 32px rgba(196,160,82,0.4)',
                  fontFamily: brandFont,
                }}
              >
                Create Free Profile
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
           
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative py-20 sm:py-28 overflow-hidden" style={{ background: sectionBgMaroon }}>
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: 'linear-gradient(rgba(196,160,82,1) 1px,transparent 1px),linear-gradient(90deg,rgba(196,160,82,1) 1px,transparent 1px)', backgroundSize: '48px 48px' }} />
        <div className="absolute top-1/2 right-0 w-[360px] h-[360px] rounded-full pointer-events-none opacity-20" style={{ background: `radial-gradient(circle, ${brandGold}22 0%, transparent 70%)`, transform: 'translate(40%,-50%)' }} />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          <div className="text-center mb-12 sm:mb-16 lg:mb-14">
            <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="inline-flex items-center gap-2 mb-5">
              <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, transparent, ${brandGold})` }} />
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandGoldLight }}>FAQ</span>
              <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, ${brandGold}, transparent)` }} />
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.08 }}
              className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-white mb-4 leading-tight"
              style={{ fontFamily: brandFont }}
            >
              Questions answered with{' '}
              <span style={{ WebkitTextFillColor: 'transparent', background: `linear-gradient(90deg, ${brandGoldLight}, ${brandGold})`, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
                care & clarity
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.14 }}
              className="text-white/55 max-w-lg mx-auto text-sm sm:text-base"
            >
              Everything you need to know before beginning your search for a life partner.
            </motion.p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(260px,320px)_1fr] gap-8 lg:gap-10 items-start">
            <FaqSidebarPanel />
            <div className="flex flex-col gap-3 sm:gap-4">
              {faqs.map((faq, i) => (
                <FaqAccordionItem
                  key={faq.q}
                  faq={faq}
                  index={i}
                  isOpen={openFaq === i}
                  onToggle={() => setOpenFaq(openFaq === i ? null : i)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Success Stories */}
      <section id="success-stories" className="relative py-20 sm:py-28 overflow-hidden" style={{ background: `linear-gradient(180deg, ${brandCream} 0%, #FFFCF8 40%, ${brandCreamDark} 100%)` }}>
        <div className="absolute top-0 left-0 w-[420px] h-[420px] rounded-full pointer-events-none opacity-40" style={{ background: `radial-gradient(circle, ${brandGold}25 0%, transparent 70%)`, transform: 'translate(-40%,-40%)' }} />
        <div className="absolute bottom-0 right-0 w-[380px] h-[380px] rounded-full pointer-events-none opacity-30" style={{ background: `radial-gradient(circle, ${brandMaroon}15 0%, transparent 70%)`, transform: 'translate(35%,35%)' }} />
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative">
          <div className="relative lg:min-h-[11rem] mb-8 sm:mb-10">
            <div className="text-center lg:text-left lg:max-w-2xl relative z-10 mx-auto lg:mx-0">
              <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="inline-flex items-center gap-2 mb-5">
                <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, transparent, ${brandGold})` }} />
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandTaglineMid }}>Success Stories</span>
                <span className="h-px w-8 sm:w-12" style={{ background: `linear-gradient(90deg, ${brandGold}, transparent)` }} />
              </motion.div>
              <motion.h2
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.08 }}
                className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#2D1810] mb-4 leading-tight"
                style={{ fontFamily: brandFont }}
              >
                Where traditions bloom into{' '}
                <span style={{ WebkitTextFillColor: 'transparent', background: accentTextGradient, WebkitBackgroundClip: 'text', backgroundClip: 'text' }}>
                  lifelong love
                </span>
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.14 }}
                className="text-[#6B5344] max-w-xl mx-auto lg:mx-0 text-sm sm:text-base leading-relaxed"
              >
                Celebrating Wani families who found their perfect match — real stories, real weddings, real happiness.
              </motion.p>
            </div>

            <div
              className="flex flex-row items-stretch justify-center lg:justify-end gap-3 sm:gap-4 mt-7 lg:mt-0 lg:absolute lg:right-0 xl:right-4 lg:top-1/2 lg:-translate-y-1/2 z-20 pointer-events-none"
              aria-hidden="true"
            >
              <SuccessStatBadge stat={successStats[0]} entranceDelay={0.35} floatDelay={0.6} index={0} />
              <SuccessStatBadge stat={successStats[1]} entranceDelay={0.65} floatDelay={0.9} index={1} />
            </div>
          </div>

          <div className="relative lg:pt-2 lg:pb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-end relative z-10">
              {successStories.map((story, i) => (
                <SuccessStoryCard key={story.names} story={story} index={i} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      {/* <section className="py-16 sm:py-24 relative overflow-hidden" style={{ background: ctaBgGradient }}>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(232,213,163,0.5) 0%, transparent 40%), radial-gradient(circle at 80% 20%, rgba(255,255,255,0.3) 0%, transparent 40%)' }} />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center relative">
          <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <div className="inline-flex rounded-2xl bg-white/95 items-center justify-center mx-auto mb-6 shadow-lg p-2.5 sm:p-3">
              <img
                src={brandLogoMark}
                alt=""
                role="presentation"
                className="h-14 w-14 sm:h-16 sm:w-16 md:h-[4.5rem] md:w-[4.5rem] object-contain"
                decoding="async"
              />
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4">Ready to find your perfect match?</h2>
            <p className="text-white/80 text-base sm:text-lg mb-10 max-w-xl mx-auto">Join thousands of Wani families who have found their life partners on Wani Connect.</p>
            <div className="flex flex-col sm:flex-row justify-center gap-4 mb-8">
              <button onClick={() => navigate('/signup')} className="inline-flex items-center justify-center gap-2 bg-white font-semibold px-8 py-3.5 rounded-xl hover:bg-white/90 transition-opacity" style={{ color: brandMaroon }}>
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
      </section> */}

      {/* Footer */}
      <footer id="about" style={{ backgroundColor: brandMaroonDeep }} className="text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-14">
            <div className="sm:col-span-2">
              <div className="flex items-center gap-2.5 mb-4">
                <BrandFavicon className="h-9 w-9" />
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
                <a key={label} href="#" aria-label={label} className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center transition-colors hover:bg-[#C4A052]">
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
