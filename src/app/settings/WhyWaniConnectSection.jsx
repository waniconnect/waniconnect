import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Eye,
  Heart,
  Lock,
  MessageCircle,
  Scale,
  Smartphone,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';

const BRAND_MAROON = '#6B1428';
const BRAND_MAROON_LIGHT = '#8B2540';
const PRIMARY_BTN_GRADIENT = `linear-gradient(135deg, ${BRAND_MAROON}, ${BRAND_MAROON_LIGHT})`;

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#3F2E24] dark:text-[#E8E0D6]';
const textMuted = 'text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const bodyClass = `text-[1.0625rem] sm:text-[1.125rem] ${textBody} leading-[1.7]`;
const titleClass = `text-[1.2rem] sm:text-[1.3rem] font-bold ${textHeading} leading-snug tracking-tight`;

const TEASER_PRICE = '₹···';
const TEASER_CTA = 'Continue to plan';

const PLAN_FEATURES = [
  'Unlimited send interests from day one',
  'Chat after mutual interest — no subscription',
  'No “allowed contacts” package — privacy is yours',
  'Equal visibility — no pay-to-boost profiles',
  'Shortlist always free',
  'Safe in-app chat with interest control',
  'Share contact only when you choose',
  'Same tools for every member',
];

const OUR_FEATURES = [
  {
    title: 'Unlimited interests from day one',
    body: 'If someone genuinely interests you, you should not wait for tomorrow because a quota ran out. Meaningful interest should never sit behind a daily limit.',
    icon: Sparkles,
  },
  {
    title: 'Chat after mutual interest — no paywall',
    body: 'Conversations open only when both sides accept interest. You can remove interest anytime. Trust grows freely; payment is never the gate to a conversation.',
    icon: MessageCircle,
  },
  {
    title: 'Contacts stay in your control',
    body: 'No amount should unlock your number. Share via message or privacy settings only when you choose — if you choose at all. Privacy should never have a price tag.',
    icon: Lock,
  },
  {
    title: 'Equal visibility forever',
    body: 'We do not boost profiles because someone can pay more. Every member deserves the same opportunity to be discovered. Compatibility — not spending — should decide meaningful connections.',
    icon: Eye,
  },
  {
    title: 'Shortlist is always free',
    body: 'Saving profiles is a basic essential. It should never require a paid plan. Your favourites remain yours. Always.',
    icon: Star,
  },
];

const PRINCIPLES = [
  'Equal visibility forever.',
  'Privacy always under your control.',
  'No pay-to-unlock contact details.',
  'No daily limits on genuine interest.',
  'Core matchmaking stays accessible to everyone.',
];

export function WhyWaniConnectSection() {
  const navigate = useNavigate();
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="space-y-6">
      <section className={`${surfaceCard} rounded-[28px] overflow-hidden shadow-[0px_10px_32px_rgba(107,20,40,0.12)] dark:shadow-none relative ring-2 ring-[#6B142830] dark:ring-[#E8D5A340]`}>
        <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: PRIMARY_BTN_GRADIENT }} aria-hidden="true" />

        <div className="px-5 pt-7 pb-3 sm:px-7 text-center space-y-2 bg-gradient-to-b from-[#FDF8F3] to-transparent dark:from-[#E8D5A312] dark:to-transparent">
          <AnimatePresence mode="wait" initial={false}>
            {revealed ? (
              <motion.div
                key="revealed-header"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="space-y-2"
              >
                <p className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${brandTint} ${textBrand}`}>
                  <Sparkles className="w-3.5 h-3.5" />
                  Community Edition
                </p>
                <p className={`text-[3.4rem] sm:text-[3.75rem] font-bold leading-none ${textHeading} tracking-tight`}>
                  ₹0
                </p>
                <p className={`text-xl font-bold ${textHeading}`}>You&apos;re already on the best plan</p>
                <p className={`${bodyClass} max-w-md mx-auto`}>
                  Everyone gets everything. One premium. One community. Equal opportunities.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="teaser-header"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28 }}
                className="space-y-2"
              >
                <p className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${brandTint} ${textBrand}`}>
                  <Sparkles className="w-3.5 h-3.5" />
                  Wani Connect Plan
                </p>
                <p className={`text-[3.4rem] sm:text-[3.75rem] font-bold leading-none ${textHeading} tracking-tight`}>
                  {TEASER_PRICE}
                </p>
                <p className={`text-xl font-bold ${textHeading}`}>Full access for every member</p>
                <p className={`${bodyClass} max-w-md mx-auto`}>
                  Unlimited interests, private chat after mutual interest, equal visibility, and shortlists — built for our community.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <ul className="px-5 sm:px-7 py-5 space-y-3.5">
          {PLAN_FEATURES.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span
                className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
              <span className={`text-[1.0625rem] font-semibold ${textHeading} leading-snug`}>{item}</span>
            </li>
          ))}
        </ul>

        <div className="px-5 sm:px-7 pb-7 space-y-3">
          <AnimatePresence mode="wait" initial={false}>
            {revealed ? (
              <motion.div
                key="revealed-cta"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-3"
              >
                <div className={`rounded-2xl ${brandTint} px-4 py-3.5 text-left space-y-2`}>
                  <p className={`text-sm font-bold ${textHeading}`}>No payment required</p>
                  <p className={`text-sm ${textBody} leading-relaxed`}>
                    You already have Community Edition. Same tools for every member — fairness is not an upgrade. Continue matching with trust, privacy, and equal opportunity.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/search')}
                  className="w-full min-h-[52px] rounded-full text-[1rem] font-semibold text-white inline-flex items-center justify-center gap-2"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  <Heart className="w-4 h-4" fill="currentColor" />
                  Continue with Community Edition
                </button>
                <p className={`text-center text-sm ${textMuted}`}>
                  One community. One premium. Equal opportunities.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="teaser-cta"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="space-y-3"
              >
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="w-full min-h-[52px] rounded-full text-[1rem] font-semibold text-white inline-flex items-center justify-center gap-2"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  {TEASER_CTA}
                </button>
                <p className={`text-center text-sm ${textMuted}`}>
                  Tap to see what this plan really means for you.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-5 sm:px-6 flex items-start gap-3.5">
          <div className={`w-11 h-11 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
            <Smartphone className={`w-5 h-5 ${textBrand}`} strokeWidth={2.25} />
          </div>
          <div className="min-w-0 space-y-1.5">
            <p className={`text-xs font-semibold uppercase tracking-wider ${textBrand}`}>Coming soon</p>
            <h2 className={titleClass}>Google Play Store &amp; Apple App Store</h2>
            <p className={bodyClass}>
              Wani Connect will soon be available on Google Play Store and Apple App Store — so families can continue this journey with the same care, privacy, and equal access on every device.
            </p>
          </div>
        </div>
      </section>

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 space-y-3">
          <div className="flex items-start gap-3.5">
            <div className={`w-11 h-11 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
              <Scale className={`w-5 h-5 ${textBrand}`} />
            </div>
            <div className="min-w-0 space-y-2">
              <h2 className={titleClass}>Why we built it this way</h2>
              <p className={bodyClass}>
                Finding a life partner is one of life&apos;s most important journeys. It should never depend on how much a family can spend. Our aim is simple: one great experience for everyone — rooted in respect, privacy, and equal opportunity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {OUR_FEATURES.map((item) => {
        const Icon = item.icon;
        return (
          <section
            key={item.title}
            className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}
          >
            <div className="px-5 py-6 sm:px-6 space-y-3">
              <div className="flex items-start gap-3.5">
                <div className={`w-11 h-11 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${textBrand}`} strokeWidth={2.25} />
                </div>
                <div className="min-w-0 space-y-2">
                  <h2 className={titleClass}>{item.title}</h2>
                  <p className={bodyClass}>{item.body}</p>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-11 h-11 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
              <Users className={`w-5 h-5 ${textBrand}`} />
            </div>
            <h2 className={`${titleClass} pt-2`}>Our promise to the community</h2>
          </div>
          <p className={bodyClass}>
            We will not promise that every future idea will always be free forever. We do promise these principles stay true as we grow:
          </p>
          <ul className="space-y-3">
            {PRINCIPLES.map((line) => (
              <li key={line} className="flex items-start gap-3">
                <Check className={`w-5 h-5 mt-0.5 shrink-0 ${textBrand}`} strokeWidth={2.5} />
                <span className={`${bodyClass} font-semibold ${textHeading}`}>{line}</span>
              </li>
            ))}
          </ul>
          <p className={bodyClass}>
            If one day you feel Wani Connect has helped your family, you may have a chance to support its future. Until then — and always for core matchmaking — enjoy what we built for the community, equally.
          </p>
        </div>
      </section>

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-8 sm:px-6 sm:py-10 space-y-5 text-center">
          <div className={`mx-auto w-14 h-14 rounded-full ${brandTint} flex items-center justify-center`}>
            <Heart className={`w-7 h-7 ${textBrand}`} strokeWidth={2.25} />
          </div>
          <div className="space-y-2">
            <h2 className={`text-2xl font-bold ${textHeading}`}>One community. One premium.</h2>
            <p className={`${bodyClass} max-w-md mx-auto`}>
              Community Edition is already yours. Fairness is not something you buy — it is how Wani Connect works.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!revealed) setRevealed(true);
              else navigate('/settings', { replace: true });
            }}
            className="w-full max-w-md mx-auto min-h-[52px] rounded-full text-[1rem] font-semibold text-white inline-flex items-center justify-center gap-2"
            style={{ background: PRIMARY_BTN_GRADIENT }}
          >
            {revealed ? 'No payment needed — continue' : TEASER_CTA}
          </button>
        </div>
      </section>
    </div>
  );
}
