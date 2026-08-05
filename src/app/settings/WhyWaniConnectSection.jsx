import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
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

const PLAN_FEATURE_KEYS = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8'];

const OUR_FEATURE_DEFS = [
  { id: 'of1', icon: Sparkles },
  { id: 'of2', icon: MessageCircle },
  { id: 'of3', icon: Lock },
  { id: 'of4', icon: Eye },
  { id: 'of5', icon: Star },
];

const PRINCIPLE_KEYS = ['p1', 'p2', 'p3', 'p4', 'p5'];

export function WhyWaniConnectSection() {
  const { t } = useTranslation();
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
                  {t('settings.subscription.revealed.badge')}
                </p>
                <p className={`text-[3.4rem] sm:text-[3.75rem] font-bold leading-none ${textHeading} tracking-tight`}>
                  {t('settings.subscription.revealed.price')}
                </p>
                <p className={`text-xl font-bold ${textHeading}`}>
                  {t('settings.subscription.revealed.title')}
                </p>
                <p className={`${bodyClass} max-w-md mx-auto`}>
                  {t('settings.subscription.revealed.subtitle')}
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
                  {t('settings.subscription.teaser.badge')}
                </p>
                <p className={`text-[3.4rem] sm:text-[3.75rem] font-bold leading-none ${textHeading} tracking-tight`}>
                  {t('settings.subscription.teaser.price')}
                </p>
                <p className={`text-xl font-bold ${textHeading}`}>
                  {t('settings.subscription.teaser.title')}
                </p>
                <p className={`${bodyClass} max-w-md mx-auto`}>
                  {t('settings.subscription.teaser.subtitle')}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <ul className="px-5 sm:px-7 py-5 space-y-3.5">
          {PLAN_FEATURE_KEYS.map((key) => (
            <li key={key} className="flex items-start gap-3">
              <span
                className="mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white"
                style={{ background: PRIMARY_BTN_GRADIENT }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
              </span>
              <span className={`text-[1.0625rem] font-semibold ${textHeading} leading-snug`}>
                {t(`settings.subscription.planFeatures.${key}`)}
              </span>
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
                  <p className={`text-sm font-bold ${textHeading}`}>
                    {t('settings.subscription.revealed.noPaymentTitle')}
                  </p>
                  <p className={`text-sm ${textBody} leading-relaxed`}>
                    {t('settings.subscription.revealed.noPaymentBody')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/search')}
                  className="w-full min-h-[52px] rounded-full text-[1rem] font-semibold text-white inline-flex items-center justify-center gap-2"
                  style={{ background: PRIMARY_BTN_GRADIENT }}
                >
                  <Heart className="w-4 h-4" fill="currentColor" />
                  {t('settings.subscription.revealed.cta')}
                </button>
                <p className={`text-center text-sm ${textMuted}`}>
                  {t('settings.subscription.revealed.footer')}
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
                  {t('settings.subscription.teaser.cta')}
                </button>
                <p className={`text-center text-sm ${textMuted}`}>
                  {t('settings.subscription.teaser.ctaHint')}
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
            <p className={`text-xs font-semibold uppercase tracking-wider ${textBrand}`}>
              {t('settings.subscription.store.eyebrow')}
            </p>
            <h2 className={titleClass}>{t('settings.subscription.store.title')}</h2>
            <p className={bodyClass}>{t('settings.subscription.store.body')}</p>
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
              <h2 className={titleClass}>{t('settings.subscription.whyBuilt.title')}</h2>
              <p className={bodyClass}>{t('settings.subscription.whyBuilt.body')}</p>
            </div>
          </div>
        </div>
      </section>

      {OUR_FEATURE_DEFS.map((item) => {
        const Icon = item.icon;
        return (
          <section
            key={item.id}
            className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}
          >
            <div className="px-5 py-6 sm:px-6 space-y-3">
              <div className="flex items-start gap-3.5">
                <div className={`w-11 h-11 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${textBrand}`} strokeWidth={2.25} />
                </div>
                <div className="min-w-0 space-y-2">
                  <h2 className={titleClass}>
                    {t(`settings.subscription.ourFeatures.${item.id}.title`)}
                  </h2>
                  <p className={bodyClass}>
                    {t(`settings.subscription.ourFeatures.${item.id}.body`)}
                  </p>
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
            <h2 className={`${titleClass} pt-2`}>{t('settings.subscription.promise.title')}</h2>
          </div>
          <p className={bodyClass}>{t('settings.subscription.promise.intro')}</p>
          <ul className="space-y-3">
            {PRINCIPLE_KEYS.map((key) => (
              <li key={key} className="flex items-start gap-3">
                <Check className={`w-5 h-5 mt-0.5 shrink-0 ${textBrand}`} strokeWidth={2.5} />
                <span className={`${bodyClass} font-semibold ${textHeading}`}>
                  {t(`settings.subscription.promise.${key}`)}
                </span>
              </li>
            ))}
          </ul>
          <p className={bodyClass}>{t('settings.subscription.promise.outro')}</p>
        </div>
      </section>

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-8 sm:px-6 sm:py-10 space-y-5 text-center">
          <div className={`mx-auto w-14 h-14 rounded-full ${brandTint} flex items-center justify-center`}>
            <Heart className={`w-7 h-7 ${textBrand}`} strokeWidth={2.25} />
          </div>
          <div className="space-y-2">
            <h2 className={`text-2xl font-bold ${textHeading}`}>
              {t('settings.subscription.closing.title')}
            </h2>
            <p className={`${bodyClass} max-w-md mx-auto`}>
              {t('settings.subscription.closing.body')}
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
            {revealed
              ? t('settings.subscription.closing.ctaRevealed')
              : t('settings.subscription.closing.ctaTeaser')}
          </button>
        </div>
      </section>
    </div>
  );
}
