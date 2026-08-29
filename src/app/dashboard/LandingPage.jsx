import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';
import {
  ArrowRight,
  Bell,
  Check,
  Eye,
  Heart,
  Lock,
  Menu,
  MessageCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
  Instagram,
  Twitter,
  Facebook,
  Youtube,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getLegalPublicUrl } from '../settings/legalShared';
import { useDismissBootSplash } from '../utils/dismissBootSplash';
import { requestPlayEarlyAccess } from '../../services/playEarlyAccessService';

const brandFavicon = `${process.env.PUBLIC_URL || ''}/brand-favicon.png`;
const brandLogoMark = `${process.env.PUBLIC_URL || ''}/brand-logo-mark.png`;

const brandMaroon = '#6B1428';
const brandMaroonDark = '#4A0D1C';
const brandMaroonDeep = '#3D0F1A';
const brandMaroonLight = '#8B2540';
const brandGold = '#C4A052';
const brandGoldLight = '#E8D5A3';
const brandCream = '#F7F3EE';
const brandInk = '#2D1810';
const brandBody = '#5C4033';
const brandMuted = '#8B7355';
const brandRose = '#F3E4E7';
const brandRoseDeep = '#E8CFD5';

/** Display: warm editorial. Body: readable for all ages. */
const fontDisplay = "'Fraunces', 'Noto Serif Devanagari', Georgia, serif";
const fontBody = "'Source Sans 3', 'Noto Sans Devanagari', system-ui, sans-serif";
const fontDevanagari = "'Noto Serif Devanagari', 'Fraunces', serif";

const primaryBtnGradient = `linear-gradient(135deg, ${brandMaroon}, ${brandMaroonLight})`;

const NAV_LINKS = [
  { href: '#why', key: 'why' },
  { href: '#families', key: 'families' },
  { href: '#how', key: 'how' },
  { href: '/plans', key: 'plans', isRoute: true },
  { href: '#pricing', key: 'pricing' },
  { href: '#trust', key: 'trust' },
  { href: '#about', key: 'about' },
];

function NavExploreLink({ link, className, style, onNavigate, children }) {
  if (link.isRoute) {
    return (
      <Link to={link.href} className={className} style={style} onClick={onNavigate}>
        {children}
      </Link>
    );
  }
  return (
    <a href={link.href} className={className} style={style} onClick={onNavigate}>
      {children}
    </a>
  );
}

const PILLARS = [
  { icon: Scale, key: 'equal' },
  { icon: Lock, key: 'privacy' },
  { icon: Heart, key: 'interest' },
  { icon: Users, key: 'families' },
];

const CONTRAST_KEYS = ['visibility', 'limits', 'contacts', 'audience'];

const STEPS = [
  { step: '01', icon: Sparkles, key: 'create' },
  { step: '02', icon: Eye, key: 'discover' },
  { step: '03', icon: MessageCircle, key: 'connect' },
];

const TRUST_POINTS = [
  { icon: ShieldCheck, titleKey: 'verifiedTitle', bodyKey: 'verifiedBody' },
  { icon: MessageCircle, titleKey: 'safeTitle', bodyKey: 'safeBody' },
  { icon: Users, titleKey: 'familyTitle', bodyKey: 'familyBody' },
  { icon: Scale, titleKey: 'editionTitle', bodyKey: 'editionBody' },
];

const VALUE_KEYS = [
  'equalVisibility',
  'mutualInterestFirst',
  'familyReady',
  'waniCommunity',
  'privacyByDesign',
  'communityEdition',
];

/** Pricing journey content. */
const PRICING_COMMON_KEYS = [
  'unlimitedInterests',
  'advanceSearch',
  'mutualMatch',
  'equalHome',
  'shortlist',
  'privacy',
];

const PRICING_ROLE_FEATURES = {
  candidate: ['discoverSelf', 'chat', 'verified', 'ownPace'],
  parent: ['createForChild', 'browseForThem', 'manageProfile', 'noChat'],
};

const PRICING_ROLES = [
  { key: 'candidate', icon: User },
  { key: 'parent', icon: Users },
];

const PRICING_PRIVACY = [
  { key: 'photos', icon: Eye },
  { key: 'activity', icon: Sparkles },
  { key: 'firstMessage', icon: MessageCircle },
  { key: 'receipts', icon: Check },
];

const PRICING_STAGES = 4;

function PricingCheck({ label, onDark = false }) {
  return (
    <li className="flex items-start gap-2">
      <Check
        className="mt-0.5 h-4 w-4 shrink-0"
        style={{ color: onDark ? brandGoldLight : brandMaroon }}
        strokeWidth={2.75}
      />
      <span
        className="text-left text-[0.95rem] font-medium leading-snug"
        style={{ color: onDark ? 'rgba(255,255,255,0.92)' : brandMaroonDark }}
      >
        {label}
      </span>
    </li>
  );
}

/**
 * Scroll-driven pricing journey — each scroll chapter reveals the next beat,
 * with tap interactions (price reveal, Candidate/Parent) like the hero invite.
 */
function PricingJourney({ onJoin }) {
  const { t } = useTranslation();
  const trackRef = useRef(null);
  const [stage, setStage] = useState(0);
  const [activeRole, setActiveRole] = useState('candidate');

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const next = Math.min(PRICING_STAGES - 1, Math.floor(v * PRICING_STAGES));
    setStage((prev) => (prev === next ? prev : next));
  });

  const goToStage = (target) => {
    const el = trackRef.current;
    if (!el) return;
    const absoluteTop = window.scrollY + el.getBoundingClientRect().top;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const progress = (target + 0.2) / PRICING_STAGES;
    window.scrollTo({ top: absoluteTop + scrollable * progress, behavior: 'smooth' });
  };

  const familyWho = t('welcome.pricing.notify.familyOf', {
    name: t('welcome.pricing.notify.sampleName'),
  });

  const stageLabel = t(`welcome.pricing.journey.stages.${stage}`);

  return (
    <div ref={trackRef} className="relative" style={{ height: `${PRICING_STAGES * 100}vh` }}>
      <div className="sticky top-0 flex min-h-[100dvh] items-center overflow-hidden py-10">
        {/* Atmosphere */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 55% 45% at 15% 20%, rgba(196,160,82,0.18) 0%, transparent 55%),
              radial-gradient(ellipse 50% 40% at 90% 80%, rgba(107,20,40,0.12) 0%, transparent 50%),
              ${brandCream}
            `,
          }}
          aria-hidden
        />

        {/* Stage rail — desktop side, mobile bottom */}
        <div className="absolute right-4 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 sm:right-6 md:flex" aria-hidden>
          {Array.from({ length: PRICING_STAGES }).map((_, i) => (
            <div
              key={i}
              className="h-2.5 w-2.5 rounded-full transition-all duration-300"
              style={{
                background: i === stage ? brandMaroon : `${brandMaroon}30`,
                transform: i === stage ? 'scale(1.35)' : 'scale(1)',
                boxShadow: i === stage ? `0 0 0 4px ${brandMaroon}22` : 'none',
              }}
            />
          ))}
        </div>
        <div
          className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 gap-2 md:hidden"
          aria-hidden
        >
          {Array.from({ length: PRICING_STAGES }).map((_, i) => (
            <div
              key={i}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === stage ? 22 : 8,
                background: i === stage ? brandMaroon : `${brandMaroon}35`,
              }}
            />
          ))}
        </div>

        <div className="relative mx-auto w-full max-w-3xl px-4 sm:px-6">
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandMaroon }}>
            {t('welcome.pricing.eyebrow')}
            <span className="mx-2 text-[#C4A052]/70">·</span>
            {stageLabel}
          </p>

          <AnimatePresence mode="wait">
            {stage === 0 ? (
              <motion.div
                key="stage-0"
                initial={{ opacity: 0, y: 28, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.98 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="text-center"
              >
                <h2
                  className="mb-4 text-[clamp(1.75rem,4.5vw,2.85rem)] font-semibold leading-[1.15]"
                  style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
                >
                  {t('welcome.pricing.title')}
                </h2>
                <p className="mx-auto mb-8 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: brandBody }}>
                  {t('welcome.pricing.bodyBefore')}
                  <span
                    className="mx-0.5 inline font-semibold"
                    style={{
                      fontFamily: fontDisplay,
                      color: brandMaroonDark,
                      background: `linear-gradient(180deg, transparent 62%, ${brandGold}55 62%)`,
                    }}
                  >
                    {t('welcome.pricing.bodyEmphasis')}
                  </span>
                  {t('welcome.pricing.bodyAfter')}
                </p>

                <div
                  className="relative mx-auto w-full max-w-sm overflow-hidden rounded-[1.75rem] px-8 py-10 text-center"
                  style={{
                    background: `
                      radial-gradient(ellipse 80% 50% at 50% 0%, rgba(196,160,82,0.28) 0%, transparent 55%),
                      linear-gradient(165deg, ${brandMaroonDeep} 0%, ${brandMaroon} 55%, #7A2A3C 100%)
                    `,
                    boxShadow: '0 28px 64px rgba(61,15,26,0.28)',
                  }}
                >
                  <div className="pointer-events-none absolute inset-3 rounded-[1.35rem] border border-white/10" aria-hidden />
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: brandGoldLight }}>
                    {t('welcome.pricing.planName')}
                  </p>
                  <p className="text-[4.5rem] font-semibold leading-none text-white" style={{ fontFamily: fontDisplay }}>
                    {t('welcome.pricing.teaser.price')}
                  </p>
                  <p className="mt-3 text-xl font-semibold text-white" style={{ fontFamily: fontDisplay }}>
                    {t('welcome.pricing.teaser.title')}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => goToStage(1)}
                  className="mx-auto mt-5 inline-flex min-h-[52px] w-full max-w-sm items-center justify-center gap-2 rounded-2xl px-6 text-[1.02rem] font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]/40"
                  style={{
                    background: primaryBtnGradient,
                    boxShadow: '0 14px 32px rgba(61,15,26,0.22)',
                  }}
                >
                  {t('welcome.pricing.teaser.cta')}
                  <Sparkles className="h-4 w-4" style={{ color: brandGoldLight }} />
                </motion.button>

                <p className="mt-8 text-sm font-medium" style={{ color: brandMuted }}>
                  {t('welcome.pricing.journey.scrollHint')}
                </p>
                <motion.div
                  animate={{ y: [0, 8, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                  className="mx-auto mt-3 h-8 w-5 rounded-full border-2"
                  style={{ borderColor: `${brandMaroon}45` }}
                  aria-hidden
                >
                  <motion.div
                    animate={{ y: [4, 14, 4], opacity: [1, 0.4, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    className="mx-auto mt-1.5 h-1.5 w-1.5 rounded-full"
                    style={{ background: brandMaroon }}
                  />
                </motion.div>
              </motion.div>
            ) : null}

            {stage === 1 ? (
              <motion.div
                key="stage-1"
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-6 text-center">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: brandGold }}>
                    {t('welcome.pricing.revealed.badge')}
                  </p>
                  <p className="text-[3.5rem] font-semibold leading-none sm:text-[4rem]" style={{ fontFamily: fontDisplay, color: brandMaroonDark }}>
                    {t('welcome.pricing.revealed.price')}
                  </p>
                  <h3 className="mt-3 text-2xl font-semibold" style={{ fontFamily: fontDisplay, color: brandMaroonDark }}>
                    {t('welcome.pricing.revealed.title')}
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-[1.02rem]" style={{ color: brandBody }}>
                    {t('welcome.pricing.revealed.subtitle')}
                  </p>
                  <p className="mt-5 text-lg font-semibold" style={{ fontFamily: fontDisplay, color: brandMaroonDark }}>
                    {t('welcome.pricing.commonTitle')}
                  </p>
                  <p className="mt-1 text-[0.98rem]" style={{ color: brandBody }}>
                    {t('welcome.pricing.journey.includedSub')}
                  </p>
                </div>
                <ul className="mx-auto grid max-w-xl gap-2.5 sm:grid-cols-2">
                  {PRICING_COMMON_KEYS.map((key, i) => (
                    <motion.li
                      key={key}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.08 + i * 0.07, duration: 0.4 }}
                      className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
                      style={{
                        background: '#FFFCF9',
                        border: '1px solid rgba(107,20,40,0.08)',
                        boxShadow: '0 10px 28px rgba(61,15,26,0.06)',
                      }}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ background: primaryBtnGradient }}
                      >
                        <Check className="h-4 w-4" strokeWidth={3} />
                      </span>
                      <span className="text-[0.98rem] font-semibold" style={{ color: brandMaroonDark }}>
                        {t(`welcome.pricing.features.${key}`)}
                      </span>
                    </motion.li>
                  ))}
                </ul>
                <p className="mt-8 text-center text-sm" style={{ color: brandMuted }}>
                  {t('welcome.pricing.journey.scrollNext')}
                </p>
              </motion.div>
            ) : null}

            {stage === 2 ? (
              <motion.div
                key="stage-2"
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-5 text-center">
                  <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em]" style={{ color: brandGold }}>
                    {t('welcome.pricing.unique.eyebrow')}
                  </p>
                  <h3 className="text-[clamp(1.45rem,3.5vw,2.1rem)] font-semibold leading-snug" style={{ fontFamily: fontDisplay, color: brandMaroonDark }}>
                    {t('welcome.pricing.unique.title')}
                  </h3>
                  <p className="mx-auto mt-2 max-w-xl text-[0.98rem] leading-relaxed" style={{ color: brandBody }}>
                    {t('welcome.pricing.unique.body')}
                  </p>
                </div>

                <div className="mx-auto grid max-w-lg grid-cols-2 gap-3" role="tablist">
                  {PRICING_ROLES.map((role) => {
                    const selected = activeRole === role.key;
                    return (
                      <motion.button
                        key={role.key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setActiveRole(role.key)}
                        className="rounded-[1.35rem] px-4 py-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]/40"
                        style={{
                          background: selected
                            ? `linear-gradient(160deg, ${brandMaroonDeep}, ${brandMaroon})`
                            : '#FFFCF9',
                          border: selected ? `2px solid ${brandGold}` : '2px solid rgba(107,20,40,0.1)',
                          boxShadow: selected ? '0 16px 36px rgba(61,15,26,0.18)' : '0 8px 20px rgba(61,15,26,0.05)',
                          cursor: 'pointer',
                        }}
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span
                            className="flex h-10 w-10 items-center justify-center rounded-xl"
                            style={{
                              background: selected ? 'rgba(255,255,255,0.15)' : `${brandMaroon}12`,
                              color: selected ? brandGoldLight : brandMaroon,
                            }}
                          >
                            <role.icon className="h-5 w-5" />
                          </span>
                          {selected ? <Check className="h-4 w-4" style={{ color: brandGoldLight }} strokeWidth={3} /> : null}
                        </div>
                        <p className="text-lg font-semibold" style={{ fontFamily: fontDisplay, color: selected ? '#fff' : brandMaroonDark }}>
                          {t(`welcome.pricing.roles.${role.key}.title`)}
                        </p>
                        <p className="mt-1 text-xs" style={{ color: selected ? 'rgba(255,255,255,0.7)' : brandMuted }}>
                          {t(`welcome.pricing.roles.${role.key}.hint`)}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeRole}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28 }}
                    className="mx-auto mt-4 max-w-lg rounded-[1.35rem] px-5 py-4"
                    style={{ background: `linear-gradient(160deg, ${brandMaroonDeep}, ${brandMaroon})` }}
                  >
                    <p className="mb-2 text-sm font-semibold" style={{ color: brandGoldLight }}>
                      {t(`welcome.pricing.roles.${activeRole}.featuresTitle`)}
                    </p>
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {(PRICING_ROLE_FEATURES[activeRole] || []).map((key) => (
                        <PricingCheck key={key} onDark label={t(`welcome.pricing.features.${key}`)} />
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            ) : null}

            {stage === 3 ? (
              <motion.div
                key="stage-3"
                initial={{ opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="mx-auto max-w-xl"
              >
                <div
                  className="overflow-hidden rounded-[1.75rem]"
                  style={{
                    background: `
                      radial-gradient(ellipse 70% 80% at 100% 0%, rgba(196,160,82,0.25) 0%, transparent 55%),
                      linear-gradient(155deg, ${brandMaroonDeep} 0%, ${brandMaroon} 100%)
                    `,
                    boxShadow: '0 28px 64px rgba(61,15,26,0.25)',
                  }}
                >
                  <div className="px-6 pt-7 text-center sm:px-8">
                    <Lock className="mx-auto mb-3 h-7 w-7" style={{ color: brandGoldLight }} />
                    <h3 className="text-2xl font-semibold text-white" style={{ fontFamily: fontDisplay }}>
                      {t('welcome.pricing.privacyTitle')}
                    </h3>
                    <p className="mt-1 text-sm text-white/65">{t('welcome.pricing.privacySub')}</p>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2.5 px-4 sm:px-6">
                    {PRICING_PRIVACY.map((item, i) => (
                      <motion.div
                        key={item.key}
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.08 + i * 0.08 }}
                        className="rounded-2xl px-3 py-3"
                        style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)' }}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl" style={{ background: 'rgba(232,213,163,0.2)', color: brandGoldLight }}>
                            <item.icon className="h-4 w-4" />
                          </span>
                          <span className="rounded-full px-2 py-0.5 text-[0.6rem] font-bold uppercase" style={{ background: brandGoldLight, color: brandMaroonDeep }}>
                            {t('welcome.pricing.privacyYou')}
                          </span>
                        </div>
                        <p className="text-left text-xs font-semibold text-white sm:text-[0.8rem]">
                          {t(`welcome.pricing.privacyChips.${item.key}`)}
                        </p>
                      </motion.div>
                    ))}
                  </div>

                  <div className="mx-4 mt-4 mb-2 flex items-center gap-3 rounded-2xl px-3.5 py-3 sm:mx-6" style={{ background: 'rgba(255,255,255,0.08)' }}>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold" style={{ background: brandGoldLight, color: brandMaroonDeep }}>
                      RA
                    </div>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="truncate text-sm font-semibold text-white">{t('welcome.pricing.notify.sampleName')}</p>
                      <p className="truncate text-xs text-white/60">
                        {t('welcome.pricing.notify.viewedBy', { who: familyWho })}
                        {' · '}
                        {t('welcome.pricing.notify.justNow')}
                      </p>
                    </div>
                    <Bell className="h-4 w-4" style={{ color: brandGoldLight }} />
                  </div>

                  <div className="space-y-3 px-4 pb-7 pt-4 sm:px-6">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl px-3 py-2.5 text-left" style={{ background: 'rgba(255,255,255,0.1)' }}>
                        <p className="text-[0.7rem] font-semibold text-white/70">{t('welcome.pricing.android.label')}</p>
                        <p className="text-xs font-bold" style={{ color: brandGoldLight }}>{t('welcome.pricing.android.status')}</p>
                      </div>
                      <div className="rounded-xl px-3 py-2.5 text-left" style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <p className="text-[0.7rem] font-semibold text-white/55">{t('welcome.pricing.ios.label')}</p>
                        <p className="text-xs font-bold text-white/45">{t('welcome.pricing.ios.status')}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onJoin}
                      className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-white text-base font-semibold"
                      style={{ color: brandMaroon }}
                    >
                      {t('welcome.pricing.revealed.cta')}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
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

function BrandWordmark({ light = false, size = 'md' }) {
  const titleSize = size === 'lg' ? 'text-3xl sm:text-4xl' : size === 'sm' ? 'text-lg' : 'text-xl sm:text-2xl';
  return (
    <span className={`${titleSize} font-semibold tracking-tight leading-none`}>
      <span style={{ fontFamily: fontDevanagari, color: light ? '#fff' : brandMaroon }}>वाणी</span>
      <span className="ml-[0.28em]" style={{ fontFamily: fontBody, color: light ? brandGoldLight : brandInk }}>
        Connect
      </span>
    </span>
  );
}

/** Decorative vine flourish flanking “You’re invited”. */
function InviteFlourish({ mirror = false, large = false }) {
  const w = large ? 56 : 42;
  const h = large ? 24 : 18;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 42 18"
      fill="none"
      aria-hidden
      className={`shrink-0 ${mirror ? '-scale-x-100' : ''}`}
    >
      <path
        d="M1 11c6-1 10-7 14-7 3 0 4 3 6 5s4 3 7 2c4-1 7-5 12-6"
        stroke={brandMaroon}
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M15 9c1.2-2.2 3.2-3.4 4.8-2.2 1.2.9.6 2.8-.8 3.6"
        stroke={brandGold}
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
      <circle cx="4" cy="11.5" r="1.15" fill={brandGold} opacity="0.75" />
    </svg>
  );
}

/** Official-style Google Play triangle mark (multicolor). */
function GooglePlayIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M3.6 2.2 13.2 12 3.6 21.8c-.4-.2-.6-.6-.6-1V3.2c0-.4.2-.8.6-1z" />
      <path fill="#FBBC04" d="M16.5 8.7 13.2 12l3.3 3.3 3.7-2.1c.9-.5.9-1.9 0-2.4l-3.7-2.1z" />
      <path fill="#4285F4" d="M3.6 21.8 13.2 12l3.3 3.3-11.4 6.5c-.6.3-1.3-.1-1.5-.7z" />
      <path fill="#34A853" d="M3.6 2.2c.2-.6.9-1 1.5-.7L16.5 8.7 13.2 12 3.6 2.2z" />
    </svg>
  );
}

/**
 * Flippable invitation card — front: You’re invited;
 * back: Sign up + Google Play early-access invite.
 */
function InviteCard({ onGetStarted }) {
  const { t } = useTranslation();
  const [flipped, setFlipped] = useState(false);
  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const emailFieldId = useId();
  const titleId = useId();

  const faceClass =
    'absolute inset-0 flex flex-col items-center justify-center px-5 py-8 text-center sm:px-7 sm:py-10';
  const faceStyle = {
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    borderRadius: '1.5rem',
    boxShadow: '0 28px 64px rgba(61,15,26,0.2), 0 0 0 1px rgba(107,20,40,0.08)',
  };

  const submitPlayInvite = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error(t('welcome.invite.play.invalidEmail'));
      return;
    }
    setSubmitting(true);
    try {
      await requestPlayEarlyAccess(trimmed, 'welcome_hero');
      toast.success(t('welcome.invite.play.success'));
      setEmail('');
      setPlayModalOpen(false);
    } catch (err) {
      toast.error(err?.response?.data?.message || t('welcome.invite.play.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="relative mx-auto w-full max-w-[320px] sm:max-w-[360px]" style={{ perspective: 1200 }}>
        <motion.div
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={flipped ? t('welcome.invite.ariaOpen') : t('welcome.invite.ariaFront')}
          onClick={() => setFlipped((v) => !v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFlipped((v) => !v);
            }
          }}
          className="relative w-full cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
          style={{ aspectRatio: '3 / 4' }}
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.985 }}
        >
          <motion.div
            className="relative h-full w-full"
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformStyle: 'preserve-3d' }}
          >
            {/* Front */}
            <div
              className={faceClass}
              style={{
                ...faceStyle,
                background: `linear-gradient(165deg, #FFFCF9 0%, ${brandRose} 48%, ${brandRoseDeep} 100%)`,
              }}
            >
              <div
                className="pointer-events-none absolute inset-3 rounded-[1.15rem] border"
                style={{ borderColor: 'rgba(107,20,40,0.12)' }}
                aria-hidden
              />
              <img
                src={brandLogoMark}
                alt=""
                width={120}
                height={120}
                className="relative mb-7 h-28 w-28 object-contain drop-shadow-md sm:mb-8 sm:h-32 sm:w-32"
                decoding="async"
              />
              <div className="relative flex items-center justify-center gap-2.5 sm:gap-3.5">
                <InviteFlourish large />
                <p
                  className="text-[1.85rem] font-semibold leading-none tracking-tight sm:text-[2.35rem]"
                  style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
                >
                  {t('welcome.invite.title')}
                </p>
                <InviteFlourish large mirror />
              </div>
              <p className="relative mt-8 text-xs font-medium uppercase tracking-[0.16em]" style={{ color: brandMuted }}>
                {t('welcome.invite.tapToOpen')}
              </p>
            </div>

            {/* Back */}
            <div
              className={faceClass}
              style={{
                ...faceStyle,
                transform: 'rotateY(180deg)',
                background: `linear-gradient(155deg, ${brandMaroonDeep} 0%, ${brandMaroon} 55%, ${brandMaroonLight} 100%)`,
              }}
            >
              <div
                className="pointer-events-none absolute inset-3 rounded-[1.15rem] border border-white/15"
                aria-hidden
              />
              <img
                src={brandFavicon}
                alt=""
                width={48}
                height={48}
                className="relative mb-3 h-11 w-11 object-contain"
                decoding="async"
              />
              <p
                className="relative mb-1.5 text-[1.45rem] font-semibold text-white sm:text-[1.65rem]"
                style={{ fontFamily: fontDisplay }}
              >
                {t('welcome.invite.beginTitle')}
              </p>
              <p className="relative mb-5 max-w-[15rem] text-sm leading-relaxed text-white/70">
                {t('welcome.invite.beginBody')}
              </p>
              <div className="relative flex w-full max-w-[260px] flex-col gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGetStarted?.();
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-white px-5 text-[15px] font-semibold shadow-lg transition-opacity hover:opacity-95"
                  style={{ color: brandMaroon }}
                >
                  {t('welcome.invite.signUp')}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlayModalOpen(true);
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-white/45 bg-white/10 px-3.5 text-left text-[12.5px] font-semibold leading-snug text-white transition-colors hover:bg-white/15 sm:text-[13px]"
                >
                  <GooglePlayIcon className="h-5 w-5 shrink-0" />
                  <span>{t('welcome.invite.play.cta')}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      <AnimatePresence>
        {playModalOpen ? (
          <motion.div
            className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              className="absolute inset-0 bg-black/55"
              aria-label={t('common.close')}
              onClick={() => !submitting && setPlayModalOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="relative z-10 w-full max-w-md rounded-t-[1.5rem] border border-[#E8DDD4] bg-[#FDF8F3] p-5 shadow-2xl sm:rounded-[1.5rem] sm:p-6"
              style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.25rem)' }}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-black/5">
                    <GooglePlayIcon className="h-6 w-6" />
                  </span>
                  <div>
                    <h2 id={titleId} className="text-lg font-bold text-[#4A0D1C]" style={{ fontFamily: fontDisplay }}>
                      {t('welcome.invite.play.modalTitle')}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-[#5C4033]">
                      {t('welcome.invite.play.modalBody')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#4A0D1C] hover:bg-black/5"
                  aria-label={t('common.close')}
                  disabled={submitting}
                  onClick={() => setPlayModalOpen(false)}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={submitPlayInvite} className="space-y-3">
                <label htmlFor={emailFieldId} className="block text-sm font-semibold text-[#4A0D1C]">
                  {t('welcome.invite.play.emailLabel')}
                </label>
                <input
                  id={emailFieldId}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('welcome.invite.play.emailPlaceholder')}
                  className="w-full min-h-[48px] rounded-xl border border-[#E8DDD4] bg-white px-3.5 text-[15px] text-[#1A0A0A] outline-none focus:ring-2 focus:ring-[#6B1428]/35"
                  disabled={submitting}
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full min-h-[48px] items-center justify-center rounded-xl text-[15px] font-bold text-white disabled:opacity-60"
                  style={{ background: primaryBtnGradient }}
                >
                  {submitting ? t('welcome.invite.play.submitting') : t('welcome.invite.play.submit')}
                </button>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

/** Coded family-access preview — atmospheric, not a generic white card. */
function FamilyAccessCard() {
  const { t } = useTranslation();
  const rows = [
    { roleKey: 'candidateRole', detailKey: 'candidateDetail', tone: brandMaroon },
    { roleKey: 'parentRole', detailKey: 'parentDetail', tone: brandGold },
    { roleKey: 'familyRole', detailKey: 'familyDetail', tone: brandMaroonLight },
  ];
  return (
    <div
      className="relative mx-auto w-full max-w-md overflow-hidden rounded-[1.75rem] p-1"
      style={{
        background: `linear-gradient(145deg, ${brandGold}88, ${brandMaroon}55, ${brandRoseDeep})`,
        boxShadow: '0 28px 64px rgba(61,15,26,0.16)',
      }}
    >
      <div
        className="rounded-[1.55rem] px-6 py-7 sm:px-8 sm:py-9"
        style={{ background: 'linear-gradient(180deg, #FFFCF9 0%, #F7F0F1 100%)' }}
      >
        <div className="mb-7 flex items-center gap-3">
          <BrandFavicon className="h-12 w-12" />
          <div>
            <p className="text-base font-semibold" style={{ fontFamily: fontDisplay, color: brandMaroonDark }}>
              {t('welcome.families.cardTitle')}
            </p>
            <p className="text-sm" style={{ color: brandMuted }}>
              {t('welcome.families.cardSubtitle')}
            </p>
          </div>
        </div>
        <ul className="space-y-3">
          {rows.map((row, i) => (
            <motion.li
              key={row.roleKey}
              initial={{ opacity: 0, x: 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.12 }}
              className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5"
              style={{ background: `${row.tone}12`, border: `1px solid ${row.tone}22` }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full text-white"
                  style={{ background: row.tone }}
                >
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold" style={{ color: brandMaroonDark }}>
                    {t(`welcome.families.${row.roleKey}`)}
                  </p>
                  <p className="text-xs" style={{ color: brandBody }}>
                    {t(`welcome.families.${row.detailKey}`)}
                  </p>
                </div>
              </div>
              <Check className="h-4 w-4 shrink-0" style={{ color: row.tone }} strokeWidth={2.5} />
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Mutual-interest journey — coded visual for privacy section. */
function MutualInterestFlow({ onDark = false }) {
  const { t } = useTranslation();
  const nodes = [
    { key: 'you', icon: Heart },
    { key: 'interest', icon: Sparkles },
    { key: 'mutual', icon: Check },
    { key: 'chat', icon: MessageCircle },
  ];
  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="flex items-center justify-between gap-2 sm:gap-3">
        {nodes.map((node, i) => (
          <div key={node.key} className="flex flex-1 items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.45 }}
              className="flex w-full flex-col items-center gap-2"
            >
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl text-white sm:h-16 sm:w-16"
                style={{
                  background: i === nodes.length - 1
                    ? `linear-gradient(145deg, ${brandGold}, ${brandGoldLight})`
                    : onDark
                      ? 'rgba(255,255,255,0.12)'
                      : `linear-gradient(145deg, ${brandMaroonDeep}, ${brandMaroon})`,
                  color: i === nodes.length - 1 ? brandMaroonDeep : '#fff',
                  boxShadow: i === nodes.length - 1 ? '0 12px 28px rgba(196,160,82,0.28)' : undefined,
                }}
              >
                <node.icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} style={{ color: i === nodes.length - 1 ? brandMaroonDeep : undefined }} />
              </div>
              <p
                className="text-xs font-semibold sm:text-sm"
                style={{ color: onDark ? 'rgba(255,255,255,0.85)' : brandMaroonDark }}
              >
                {t(`welcome.privacy.${node.key}`)}
              </p>
            </motion.div>
            {i < nodes.length - 1 ? (
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15 + i * 0.12, duration: 0.4 }}
                className="mx-1 hidden h-0.5 flex-1 origin-left rounded-full sm:block"
                style={{ background: `linear-gradient(90deg, ${brandGold}, ${brandMaroonLight})` }}
                aria-hidden
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function ValuesMarquee() {
  const { t } = useTranslation();
  const labels = VALUE_KEYS.map((key) => t(`welcome.values.${key}`));
  const items = [...labels, ...labels];
  return (
    <div className="overflow-hidden border-y border-white/5 py-3.5" style={{ background: brandMaroonDeep }}>
      <motion.div
        className="flex w-max gap-10 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 32, repeat: Infinity, ease: 'linear' }}
      >
        {items.map((label, i) => (
          <span
            key={`${label}-${i}`}
            className="inline-flex items-center gap-10 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-white/50"
          >
            {label}
            <span className="inline-block h-1 w-1 rounded-full" style={{ background: brandGold }} aria-hidden />
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function LandingNavbar({ open, setOpen, navigate }) {
  const { t } = useTranslation();
  return (
    <header className="absolute inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
        <a href="#top" className="flex min-w-0 items-center gap-2.5" aria-label={t('welcome.nav.homeAria')}>
          <BrandFavicon className="h-9 w-9" />
          <BrandWordmark light size="sm" />
        </a>

        <nav className="hidden items-center gap-8 lg:flex" aria-label={t('welcome.nav.primaryAria')}>
          {NAV_LINKS.map((link) => (
            <NavExploreLink
              key={link.href}
              link={link}
              className="text-sm font-medium text-white/90 drop-shadow-sm transition-colors hover:text-white"
              style={{ fontFamily: fontBody }}
            >
              {t(`welcome.nav.${link.key}`)}
            </NavExploreLink>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="hidden rounded-xl px-5 py-2.5 text-sm font-semibold text-white/95 drop-shadow-sm transition-colors hover:bg-black/10 lg:inline-flex"
            style={{ fontFamily: fontBody }}
          >
            {t('welcome.nav.signIn')}
          </button>

          <button
            type="button"
            className="rounded-lg p-2 text-white lg:hidden"
            aria-label={open ? t('welcome.nav.closeMenu') : t('welcome.nav.openMenu')}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="border-t border-white/10 px-4 py-4 lg:hidden"
            style={{ background: 'rgba(61,15,26,0.96)', backdropFilter: 'blur(12px)' }}
          >
            <div className="flex flex-col gap-3">
              {NAV_LINKS.map((link) => (
                <NavExploreLink
                  key={link.href}
                  link={link}
                  onNavigate={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10"
                  style={{ fontFamily: fontBody }}
                >
                  {t(`welcome.nav.${link.key}`)}
                </NavExploreLink>
              ))}
              <button
                type="button"
                onClick={() => { navigate('/login'); setOpen(false); }}
                className="mt-2 rounded-xl border border-white/25 py-2.5 text-sm font-semibold text-white"
              >
                {t('welcome.nav.signIn')}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

/**
 * Public welcome / marketing page (`/welcome`).
 * Brand-first hero; product story matches Community Edition, family access, and privacy.
 */
export function SplashScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  useDismissBootSplash();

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

  const familyHighlights = [
    { titleKey: 'eldersTitle', bodyKey: 'eldersBody' },
    { titleKey: 'candidatesTitle', bodyKey: 'candidatesBody' },
    { titleKey: 'accessTitle', bodyKey: 'accessBody' },
  ];

  return (
    <div id="top" className="min-h-[100dvh] text-[#2D1810]" style={{ colorScheme: 'light', fontFamily: fontBody }}>
      {/* ── Hero: one merged composition + flippable invite ── */}
      <section className="relative min-h-[100dvh] overflow-hidden">
        {/* Unified atmosphere — left maroon blends into soft rose on the right */}
        <div
          className="absolute inset-0"
          style={{
            background: `
              radial-gradient(ellipse 55% 50% at 78% 42%, rgba(232, 180, 188, 0.42) 0%, transparent 58%),
              radial-gradient(ellipse 70% 55% at 12% 80%, rgba(61,15,26,0.45) 0%, transparent 55%),
              radial-gradient(ellipse 50% 40% at 55% 15%, rgba(196,160,82,0.2) 0%, transparent 50%),
              linear-gradient(105deg,
                ${brandMaroonDeep} 0%,
                ${brandMaroon} 38%,
                #7A2A3C 62%,
                #9E4A5C 82%,
                #B86B7A 100%
              )
            `,
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23E8D5A3' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
          aria-hidden
        />

        <LandingNavbar
          open={menuOpen}
          setOpen={setMenuOpen}
          navigate={navigate}
        />

        <div className="relative mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-10 px-4 pb-14 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl"
          >
            <p
              className="mb-5 text-[clamp(2.75rem,8vw,4.25rem)] font-semibold leading-[1.05] tracking-tight text-white"
              style={{ fontFamily: fontDisplay }}
            >
              <span style={{ fontFamily: fontDevanagari }}>वाणी</span>
              <span className="ml-[0.22em]" style={{ color: brandGoldLight }}>Connect</span>
            </p>

            <h1
              className="mb-4 max-w-lg text-[1.35rem] font-medium leading-snug text-white/95 sm:text-[1.5rem]"
              style={{ fontFamily: fontBody }}
            >
              {t('welcome.hero.headline')}
            </h1>

            <p className="max-w-md text-base leading-relaxed text-white/70 sm:text-lg">
              {t('welcome.hero.subhead')}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="flex justify-center lg:justify-end"
          >
            <InviteCard
              onGetStarted={() => navigate('/signup')}
            />
          </motion.div>
        </div>
      </section>

      <ValuesMarquee />

      {/* ── Why us — editorial, one idea at a time ── */}
      <section id="why" className="relative scroll-mt-8 overflow-hidden" style={{ background: brandCream }}>
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-64 opacity-70"
          style={{ background: `radial-gradient(ellipse 80% 80% at 50% 0%, ${brandGold}28, transparent 70%)` }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.65 }}
            className="mx-auto mb-16 max-w-3xl text-center sm:mb-20"
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandMaroon }}>
              {t('welcome.why.eyebrow')}
            </p>
            <h2
              className="mb-5 text-[clamp(1.9rem,4.5vw,3.15rem)] font-semibold leading-[1.12] tracking-tight"
              style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
            >
              {t('welcome.why.title')}
            </h2>
            <p className="mx-auto max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: brandBody }}>
              {t('welcome.why.body')}
            </p>
          </motion.div>

          <div className="space-y-6 sm:space-y-8">
            {PILLARS.map((pillar, index) => {
              const reverse = index % 2 === 1;
              return (
                <motion.div
                  key={pillar.key}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.55, delay: 0.05 }}
                  className={`grid items-center gap-6 rounded-[1.75rem] px-6 py-7 sm:gap-10 sm:px-10 sm:py-10 lg:grid-cols-2 ${
                    reverse ? 'lg:[&>*:first-child]:order-2' : ''
                  }`}
                  style={{
                    background: index % 2 === 0
                      ? `linear-gradient(135deg, #fff 0%, ${brandRose}55 100%)`
                      : `linear-gradient(135deg, ${brandRose}40 0%, #fff 100%)`,
                    border: '1px solid rgba(107,20,40,0.06)',
                  }}
                >
                  <div>
                    <p className="mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em]" style={{ color: brandGold }}>
                      {t(`welcome.pillars.${pillar.key}.accent`)}
                    </p>
                    <h3
                      className="mb-3 text-2xl font-semibold sm:text-3xl"
                      style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
                    >
                      {t(`welcome.pillars.${pillar.key}.title`)}
                    </h3>
                    <p className="max-w-md text-[1.08rem] leading-relaxed" style={{ color: brandBody }}>
                      {t(`welcome.pillars.${pillar.key}.body`)}
                    </p>
                  </div>
                  <div className="flex justify-center lg:justify-end">
                    <div
                      className="flex h-28 w-28 items-center justify-center rounded-[2rem] sm:h-32 sm:w-32"
                      style={{
                        background: `linear-gradient(145deg, ${brandMaroonDeep}, ${brandMaroonLight})`,
                        boxShadow: '0 20px 40px rgba(61,15,26,0.22)',
                      }}
                    >
                      <pillar.icon className="h-10 w-10 text-white sm:h-12 sm:w-12" strokeWidth={1.75} />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
            className="mt-16 overflow-hidden rounded-[1.75rem] sm:mt-20"
            style={{ background: `linear-gradient(125deg, ${brandMaroonDeep} 0%, ${brandMaroon} 55%, #7A2A3C 100%)` }}
          >
            <div className="grid md:grid-cols-2">
              <div className="border-b border-white/10 p-7 sm:p-10 md:border-b-0 md:border-r">
                <p className="mb-6 text-xs font-semibold uppercase tracking-[0.16em] text-white/40">
                  {t('welcome.contrast.elsewhere')}
                </p>
                <ul className="space-y-4">
                  {CONTRAST_KEYS.map((key) => (
                    <li key={key} className="flex items-start gap-3 text-white/50">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-white/25" aria-hidden />
                      <span className="text-[1.05rem] line-through decoration-white/20">
                        {t(`welcome.contrast.${key}.bad`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="p-7 sm:p-10">
                <p className="mb-6 text-xs font-semibold uppercase tracking-[0.16em]" style={{ color: brandGoldLight }}>
                  {t('welcome.contrast.onBrand')}
                </p>
                <ul className="space-y-4">
                  {CONTRAST_KEYS.map((key) => (
                    <li key={key} className="flex items-start gap-3 text-white">
                      <Check className="mt-0.5 h-5 w-5 shrink-0" style={{ color: brandGoldLight }} strokeWidth={2.5} />
                      <span className="text-[1.05rem] font-medium">
                        {t(`welcome.contrast.${key}.good`)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Families — dark ── */}
      <section
        id="families"
        className="relative scroll-mt-8 overflow-hidden"
        style={{
          background: `
            radial-gradient(ellipse 50% 40% at 20% 10%, rgba(196,160,82,0.18) 0%, transparent 55%),
            radial-gradient(ellipse 45% 35% at 90% 80%, rgba(139,37,64,0.35) 0%, transparent 50%),
            ${brandMaroonDeep}
          `,
        }}
      >
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -28 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65 }}
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandGoldLight }}>
              {t('welcome.families.eyebrow')}
            </p>
            <h2
              className="mb-5 text-[clamp(1.9rem,4.2vw,3rem)] font-semibold leading-[1.12] tracking-tight text-white"
              style={{ fontFamily: fontDisplay }}
            >
              {t('welcome.families.title')}
              <span className="block" style={{ color: brandGoldLight }}>{t('welcome.families.titleAccent')}</span>
            </h2>
            <p className="mb-10 max-w-lg text-[1.08rem] leading-relaxed text-white/70 sm:text-lg">
              {t('welcome.families.body')}
            </p>
            <div className="space-y-5">
              {familyHighlights.map((item, i) => (
                <motion.div
                  key={item.titleKey}
                  initial={{ opacity: 0, x: -14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.08 + i * 0.1 }}
                  className="flex gap-4 border-l-2 pl-4"
                  style={{ borderColor: 'rgba(232,213,163,0.35)' }}
                >
                  <div>
                    <p className="text-lg font-semibold text-white" style={{ fontFamily: fontDisplay }}>
                      {t(`welcome.families.${item.titleKey}`)}
                    </p>
                    <p className="text-[1.02rem] text-white/65">{t(`welcome.families.${item.bodyKey}`)}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -inset-6 rounded-[2.5rem] opacity-50 blur-3xl"
              style={{ background: `radial-gradient(circle at 40% 40%, ${brandGold}66, transparent 65%)` }}
              aria-hidden
            />
            <FamilyAccessCard />
          </motion.div>
        </div>
      </section>

      {/* ── How it works — light ── */}
      <section
        id="how"
        className="relative scroll-mt-8 overflow-hidden"
        style={{ background: `linear-gradient(180deg, ${brandCream} 0%, #FFF8F5 100%)` }}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-60"
          style={{ background: `radial-gradient(ellipse 70% 80% at 50% 0%, ${brandGold}22, transparent 70%)` }}
          aria-hidden
        />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16 max-w-2xl sm:mb-20"
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandMaroon }}>
              {t('welcome.how.eyebrow')}
            </p>
            <h2
              className="text-[clamp(1.9rem,4.2vw,3rem)] font-semibold leading-[1.12]"
              style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
            >
              {t('welcome.how.title')}
              <span className="mt-1 block" style={{ color: brandMuted }}>{t('welcome.how.titleAccent')}</span>
            </h2>
          </motion.div>

          <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-3 md:gap-5">
            {STEPS.map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55, delay: index * 0.12 }}
                className="relative overflow-hidden rounded-[1.5rem] border border-[#E8DDD4] bg-white p-7 sm:p-8"
                style={{ boxShadow: '0 12px 36px rgba(107,20,40,0.06)' }}
              >
                <p
                  className="mb-6 text-5xl font-semibold leading-none tracking-tight sm:text-6xl"
                  style={{ fontFamily: fontDisplay, color: `${brandMaroon}22` }}
                >
                  {item.step}
                </p>
                <div
                  className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ background: `${brandMaroon}12`, color: brandMaroon }}
                >
                  <item.icon className="h-5 w-5" />
                </div>
                <h3
                  className="mb-3 text-xl font-semibold sm:text-2xl"
                  style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
                >
                  {t(`welcome.how.${item.key}Title`)}
                </h3>
                <p className="text-base leading-relaxed" style={{ color: brandBody }}>
                  {t(`welcome.how.${item.key}Body`)}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Privacy moment — dark ── */}
      <section
        className="relative scroll-mt-8 overflow-hidden"
        style={{
          background: `
            radial-gradient(ellipse 50% 40% at 80% 20%, rgba(196,160,82,0.16) 0%, transparent 55%),
            ${brandMaroonDeep}
          `,
        }}
      >
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.65 }}
            className="mx-auto mb-14 max-w-2xl text-center"
          >
            <Lock className="mx-auto mb-5 h-8 w-8" style={{ color: brandGoldLight }} />
            <h2
              className="mb-4 text-[clamp(1.85rem,4vw,2.85rem)] font-semibold leading-[1.15] text-white"
              style={{ fontFamily: fontDisplay }}
            >
              {t('welcome.privacy.title')}
            </h2>
            <p className="text-base leading-relaxed text-white/70 sm:text-lg">
              {t('welcome.privacy.body')}
            </p>
          </motion.div>
          <MutualInterestFlow onDark />
        </div>
      </section>

      {/* ── Pricing — scroll journey ── */}
      <section id="pricing" className="relative scroll-mt-8" style={{ background: brandCream }}>
        <PricingJourney
          onJoin={() => navigate('/signup')}
        />
      </section>

      {/* ── Trust ── */}
      <section id="trust" className="relative scroll-mt-8 overflow-hidden" style={{ background: '#FFFCF8' }}>
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-14 max-w-2xl sm:mb-16"
          >
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: brandMaroon }}>
              {t('welcome.trust.eyebrow')}
            </p>
            <h2
              className="mb-5 text-[clamp(1.9rem,4.2vw,3rem)] font-semibold leading-[1.12]"
              style={{ fontFamily: fontDisplay, color: brandMaroonDark }}
            >
              {t('welcome.trust.title')}
            </h2>
            <p className="text-[1.08rem] leading-relaxed sm:text-lg" style={{ color: brandBody }}>
              {t('welcome.trust.body')}
            </p>
          </motion.div>

          <div className="grid gap-5 sm:grid-cols-2">
            {TRUST_POINTS.map((point, index) => (
              <motion.div
                key={point.titleKey}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="group relative overflow-hidden rounded-[1.5rem] p-6 sm:p-8"
                style={{
                  background: index % 2 === 0
                    ? `linear-gradient(160deg, ${brandMaroonDeep}, ${brandMaroon})`
                    : `linear-gradient(160deg, #fff, ${brandRose})`,
                  border: index % 2 === 0 ? 'none' : '1px solid rgba(107,20,40,0.08)',
                }}
              >
                <div
                  className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{
                    background: index % 2 === 0 ? 'rgba(255,255,255,0.12)' : `${brandMaroon}12`,
                    color: index % 2 === 0 ? brandGoldLight : brandMaroon,
                  }}
                >
                  <point.icon className="h-5 w-5" />
                </div>
                <h3
                  className="mb-2 text-xl font-semibold"
                  style={{ fontFamily: fontDisplay, color: index % 2 === 0 ? '#fff' : brandMaroonDark }}
                >
                  {t(`welcome.trust.${point.titleKey}`)}
                </h3>
                <p
                  className="text-[1.05rem] leading-relaxed"
                  style={{ color: index % 2 === 0 ? 'rgba(255,255,255,0.7)' : brandBody }}
                >
                  {t(`welcome.trust.${point.bodyKey}`)}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer / About ── */}
      <footer id="about" className="scroll-mt-8 text-white" style={{ backgroundColor: brandMaroonDeep }}>
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mb-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <div className="mb-4 flex items-center gap-2.5">
                <BrandFavicon className="h-9 w-9" />
                <BrandWordmark light size="sm" />
              </div>
              <p className="mb-4 max-w-sm text-sm leading-relaxed text-white/65">
                {t('welcome.footer.tagline')}
              </p>
              <p className="text-xs uppercase tracking-[0.16em] text-white/40">{t('welcome.footer.motto')}</p>
            </div>

            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white/45">{t('welcome.footer.explore')}</p>
              <div className="flex flex-col gap-3">
                {NAV_LINKS.map((l) => (
                  <NavExploreLink
                    key={l.href}
                    link={l}
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {t(`welcome.nav.${l.key}`)}
                  </NavExploreLink>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white/45">Matrimony</p>
              <div className="flex flex-col gap-3">
                {[
                  { to: '/wani-matrimony', label: 'Wani matrimony' },
                  { to: '/ladshakhiya-wani-matrimony', label: 'Ladshakhiya Wani matrimony' },
                  { to: '/wani-vivah', label: 'Wani vivah' },
                  { to: '/wani-marriage', label: 'Wani marriage' },
                  { to: '/wani-community', label: 'Wani community' },
                  { to: '/sanskruti-parampara', label: 'Sanskruti parampara' },
                  { to: '/ladshakhiya-wani-vivah', label: 'लाडशाखीय वाणी विवाह' },
                  { to: '/guides/create-biodata', label: 'Biodata guide' },
                  { to: '/about', label: 'About Wani Connect' },
                  { to: '/contact', label: 'Contact' },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.16em] text-white/45">{t('welcome.footer.legal')}</p>
              <div className="flex flex-col gap-3">
                {[
                  { labelKey: 'privacyPolicy', href: 'privacy' },
                  { labelKey: 'consumerTerms', href: 'terms' },
                  { labelKey: 'usagePolicy', href: 'usage' },
                ].map((l) => (
                  <a
                    key={l.href}
                    href={getLegalPublicUrl(l.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-white/70 transition-colors hover:text-white"
                  >
                    {t(`welcome.footer.${l.labelKey}`)}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-5 border-t border-white/10 pt-8 md:flex-row">
            <div className="text-center md:text-left">
              <p className="text-xs text-white/45">
                {t('welcome.footer.matrimonialOnly')}
              </p>
              <p className="mt-1 text-xs text-white/45">{t('welcome.footer.copyright')}</p>
              <p className="mt-2 text-xs text-white/45">
                {t('welcome.footer.logoCredit')}{' '}
                <a
                  href="https://logo.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white/70 underline underline-offset-2 transition-colors hover:text-white"
                >
                  {t('welcome.footer.logoDev')}
                </a>
              </p>
            </div>
            <div className="flex items-center gap-3">
              {[
                { icon: Instagram, label: 'Instagram' },
                { icon: Twitter, label: 'Twitter' },
                { icon: Facebook, label: 'Facebook' },
                { icon: Youtube, label: 'YouTube' },
              ].map(({ icon: Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 transition-colors hover:bg-[#C4A052]"
                >
                  <Icon className="h-4 w-4 text-white" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
