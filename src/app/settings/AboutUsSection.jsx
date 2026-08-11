import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  Compass,
  Globe2,
  Heart,
  Lock,
  MessageCircle,
  Scale,
  Sparkles,
  Users,
} from 'lucide-react';
import { MembershipTransparencyContent } from '../plans/MembershipTransparencyContent';
import { formatMembershipPrice, MEMBERSHIP_PRICE_INR } from '../../config/membershipTransparency';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
/** Higher-contrast body copy for parent-age readability */
const textBody = 'text-[#3F2E24] dark:text-[#E8E0D6]';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const bodyClass = `text-[1.125rem] sm:text-[1.1875rem] ${textBody} leading-[1.75]`;
const titleClass = `text-[1.25rem] sm:text-[1.375rem] font-bold ${textHeading} leading-snug tracking-tight`;

const SECTION_DEFS = [
  { id: 'vision', icon: Compass, paragraphKeys: ['p1', 'p2', 'p3'] },
  { id: 'privacy', icon: Lock, paragraphKeys: ['p1', 'p2', 'p3'] },
  { id: 'whatsapp', icon: MessageCircle, paragraphKeys: ['p1', 'p2', 'p3'] },
  { id: 'families', icon: Users, paragraphKeys: ['p1', 'p2', 'p3'] },
  { id: 'community', icon: Globe2, paragraphKeys: ['p1', 'p2'] },
  { id: 'together', icon: Heart, paragraphKeys: ['p1', 'p2', 'p3'] },
];

const HIGHLIGHT_DEFS = [
  { id: 'equal', icon: Scale },
  { id: 'private', icon: Lock },
  { id: 'family', icon: Users },
  { id: 'matching', icon: Sparkles },
];

function SectionCard({ icon: Icon, title, paragraphs }) {
  return (
    <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
      <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className={`w-12 h-12 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
            <Icon className={`w-6 h-6 ${textBrand}`} strokeWidth={2.25} />
          </div>
          <h2 className={`${titleClass} pt-1.5`}>{title}</h2>
        </div>
        <div className="space-y-4">
          {paragraphs.map((text, index) => (
            <p key={index} className={bodyClass}>
              {text}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutUsSection() {
  const { t } = useTranslation();
  const price = formatMembershipPrice(MEMBERSHIP_PRICE_INR);

  return (
    <div className="space-y-6">
      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-8 sm:px-6 sm:py-10 space-y-5 text-center">
          <div className="mx-auto w-20 h-20 rounded-full overflow-hidden ring-4 ring-[#6B142820] dark:ring-[#E8D5A320] bg-[#FDF8F3] dark:bg-muted flex items-center justify-center">
            <img
              src="/brand-logo-mark.png"
              alt={t('settings.about.logoAlt')}
              className="w-14 h-14 object-contain"
            />
          </div>
          <div className="space-y-3">
            <p className={`text-sm font-semibold uppercase tracking-wider ${textBrand}`}>
              {t('settings.about.eyebrow')}
            </p>
            <h2 className={`text-[1.75rem] sm:text-[2rem] font-bold ${textHeading} tracking-tight leading-tight`}>
              {t('settings.about.brand')}
            </h2>
            <p className={`${bodyClass} max-w-lg mx-auto`}>
              {t('settings.about.tagline')}
            </p>
          </div>
        </div>
      </section>

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-4">
          <p className={bodyClass}>{t('settings.about.introP1')}</p>
          <p className={bodyClass}>{t('settings.about.introP2')}</p>
          <p className={bodyClass}>{t('settings.about.introP3')}</p>
          <p className={`${bodyClass} font-semibold ${textHeading}`}>
            {t('settings.about.introP4')}
          </p>
        </div>
      </section>

      <div>
        <p className={`text-base font-semibold ${textHeading} px-1 mb-3`}>
          {t('settings.about.differentTitle')}
        </p>
        <div className="space-y-3">
          {HIGHLIGHT_DEFS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className={`${surfaceCard} rounded-[20px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none px-5 py-5 flex items-start gap-4`}
              >
                <div className={`w-12 h-12 rounded-2xl ${brandTint} inline-flex items-center justify-center shrink-0`}>
                  <Icon className={`w-6 h-6 ${textBrand}`} strokeWidth={2.25} />
                </div>
                <div className="min-w-0 space-y-1.5 pt-0.5">
                  <p className={`text-[1.125rem] font-bold ${textHeading}`}>
                    {t(`settings.about.highlights.${item.id}.title`)}
                  </p>
                  <p className={bodyClass}>
                    {t(`settings.about.highlights.${item.id}.body`)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <section className="space-y-4">
        <div className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
          <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-3">
            <p className={`text-sm font-semibold uppercase tracking-wider ${textBrand}`}>
              {t('settings.about.transparency.eyebrow')}
            </p>
            <h2 className={titleClass}>{t('settings.about.transparency.title')}</h2>
            <p className={bodyClass}>
              {t('settings.about.transparency.body', { price })}
            </p>
            <Link
              to="/plans"
              className={`inline-flex min-h-[44px] items-center text-[1.0625rem] font-semibold ${textBrand} underline-offset-4 hover:underline`}
            >
              {t('settings.about.transparency.link')}
            </Link>
          </div>
        </div>
        <MembershipTransparencyContent compact showHero={false} idPrefix="settings-about" />
      </section>

      {SECTION_DEFS.map((section) => (
        <SectionCard
          key={section.id}
          icon={section.icon}
          title={t(`settings.about.sections.${section.id}.title`)}
          paragraphs={section.paragraphKeys.map((key) =>
            t(`settings.about.sections.${section.id}.${key}`),
          )}
        />
      ))}

      <section className={`${surfaceCard} rounded-[24px] shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none overflow-hidden`}>
        <div className="px-5 py-6 sm:px-6 sm:py-7 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className={`w-12 h-12 rounded-2xl ${brandTint} flex items-center justify-center shrink-0`}>
              <Heart className={`w-6 h-6 ${textBrand}`} strokeWidth={2.25} />
            </div>
            <h2 className={`${titleClass} pt-1.5`}>{t('settings.about.messageTitle')}</h2>
          </div>
          <p className={bodyClass}>{t('settings.about.messageP1')}</p>
          <p className={`${bodyClass} font-semibold ${textHeading}`}>
            {t('settings.about.messageP2')}
          </p>
        </div>
      </section>
    </div>
  );
}
