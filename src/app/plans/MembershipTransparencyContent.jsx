import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChevronDown,
  Cloud,
  Code2,
  Database,
  HeartHandshake,
  Lock,
  MessageCircle,
  Server,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import {
  MEMBERSHIP_COST_ROWS,
  MEMBERSHIP_DOES_NOT_BUY,
  MEMBERSHIP_PRICE_INR,
  MEMBERSHIP_SUPPORT_CATEGORIES,
  formatMembershipPrice,
} from '../../config/membershipTransparency';

const CATEGORY_ICONS = {
  infrastructure: Server,
  storage: Cloud,
  security: Shield,
  communication: MessageCircle,
  maintenance: Wrench,
  development: Code2,
};

/**
 * Shared transparency body used on /plans and Settings → About.
 * @param {{ compact?: boolean, showHero?: boolean, idPrefix?: string }} props
 */
export function MembershipTransparencyContent({
  compact = false,
  showHero = true,
  idPrefix = 'membership',
}) {
  const { t } = useTranslation();
  const reactId = useId();
  const numbersPanelId = `${idPrefix}-numbers-${reactId}`;
  const [numbersOpen, setNumbersOpen] = useState(false);

  const price = formatMembershipPrice(MEMBERSHIP_PRICE_INR);
  const shell = 'border border-[#E8DDD4] dark:border-border bg-card';
  const heading = 'text-[#4A0D1C] dark:text-foreground';
  const body = 'text-[#5C4033] dark:text-muted-foreground';
  const brand = 'text-[#6B1428] dark:text-[#E8D5A3]';
  const tint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';

  return (
    <div className={compact ? 'space-y-5' : 'space-y-8 sm:space-y-10'}>
      {showHero ? (
        <section className={`${shell} rounded-[24px] overflow-hidden`}>
          <div className={`px-5 ${compact ? 'py-6' : 'py-8 sm:py-10'} sm:px-7 space-y-4 text-center`}>
            <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${brand}`}>
              {t('plans.hero.eyebrow')}
            </p>
            <div className="space-y-1">
              <p
                className={`${heading} font-semibold tracking-tight leading-none`}
                style={{ fontSize: compact ? '2.75rem' : 'clamp(3rem, 10vw, 4.25rem)' }}
              >
                {price}
              </p>
              <p className={`text-base sm:text-lg font-medium ${body}`}>
                {t('plans.hero.perYear')}
              </p>
            </div>
            <h2 className={`text-xl sm:text-2xl font-bold ${heading}`}>
              {t('plans.hero.membershipName')}
            </h2>
            <p className={`text-base sm:text-lg font-semibold ${heading}`}>
              {t('plans.hero.oneLine')}
            </p>
            <p className={`text-[15px] sm:text-base leading-relaxed max-w-xl mx-auto ${body}`}>
              {t('plans.hero.noPayToWin')}
            </p>
            <div className={`mx-auto max-w-lg rounded-2xl ${tint} px-4 py-3.5`}>
              <p className={`text-sm sm:text-[15px] font-semibold leading-snug ${heading}`}>
                {t('plans.hero.timingTitle')}
              </p>
              <p className={`mt-1.5 text-sm leading-relaxed ${body}`}>
                {t('plans.hero.timingBody')}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section id="where-it-goes" className={`${shell} rounded-[24px] overflow-hidden scroll-mt-20`}>
        <div className={`px-5 ${compact ? 'py-5' : 'py-6 sm:py-7'} sm:px-7 space-y-5`}>
          <div className="space-y-1.5">
            <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${brand}`}>
              {t('plans.where.eyebrow')}
            </p>
            <h3 className={`text-lg sm:text-xl font-bold ${heading}`}>
              {t('plans.where.title', { price })}
            </h3>
            <p className={`text-sm sm:text-[15px] leading-relaxed ${body}`}>
              {t('plans.where.subtitle')}
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {MEMBERSHIP_SUPPORT_CATEGORIES.map((item) => {
              const Icon = CATEGORY_ICONS[item.id] || Database;
              return (
                <li
                  key={item.id}
                  className="flex gap-3 rounded-2xl border border-[#E8DDD4]/80 dark:border-border bg-[#FDF8F3]/70 dark:bg-muted/40 px-3.5 py-3.5"
                >
                  <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                    <Icon className={`h-5 w-5 ${brand}`} strokeWidth={2.1} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-[15px] font-semibold ${heading}`}>
                      {t(`plans.where.items.${item.id}.title`)}
                    </span>
                    <span className={`mt-0.5 block text-sm leading-snug ${body}`}>
                      {t(`plans.where.items.${item.id}.body`)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className={`${shell} rounded-[24px] overflow-hidden`}>
        <div className={`px-5 ${compact ? 'py-5' : 'py-6 sm:py-7'} sm:px-7 space-y-4`}>
          <div className="space-y-1.5">
            <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${brand}`}>
              {t('plans.notBuy.eyebrow')}
            </p>
            <h3 className={`text-lg sm:text-xl font-bold ${heading}`}>
              {t('plans.notBuy.title', { price })}
            </h3>
          </div>
          <ul className="space-y-2.5">
            {MEMBERSHIP_DOES_NOT_BUY.map((id) => (
              <li key={id} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C] dark:bg-[#F87171]/15 dark:text-[#FCA5A5]">
                  <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
                </span>
                <span className={`text-[15px] sm:text-base leading-snug ${heading}`}>
                  {t(`plans.notBuy.items.${id}`)}
                </span>
              </li>
            ))}
          </ul>
          <p className={`pt-1 text-[15px] sm:text-base font-semibold leading-snug ${heading}`}>
            {t('plans.notBuy.closing')}
          </p>
        </div>
      </section>

      <section className={`${shell} rounded-[24px] overflow-hidden`}>
        <div className={`px-5 ${compact ? 'py-5' : 'py-6 sm:py-7'} sm:px-7 space-y-3`}>
          <div className="flex items-start gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
              <HeartHandshake className={`h-5 w-5 ${brand}`} strokeWidth={2.1} aria-hidden />
            </span>
            <h3 className={`text-lg sm:text-xl font-bold ${heading} pt-1.5`}>
              {t('plans.promise.title')}
            </h3>
          </div>
          <p className={`text-[15px] sm:text-base leading-relaxed ${body}`}>
            {t('plans.promise.p1')}
          </p>
          <p className={`text-[15px] sm:text-base leading-relaxed ${body}`}>
            {t('plans.promise.p2')}
          </p>
          <p className={`text-[15px] sm:text-base font-semibold leading-relaxed ${heading}`}>
            {t('plans.promise.p3')}
          </p>
        </div>
      </section>

      <section id="see-the-numbers" className={`${shell} rounded-[24px] overflow-hidden scroll-mt-20`}>
        <button
          type="button"
          aria-expanded={numbersOpen}
          aria-controls={numbersPanelId}
          onClick={() => setNumbersOpen((v) => !v)}
          className={`flex w-full items-center justify-between gap-3 px-5 ${compact ? 'py-4' : 'py-5'} sm:px-7 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]`}
        >
          <span>
            <span className={`block text-xs font-semibold uppercase tracking-[0.16em] ${brand}`}>
              {t('plans.numbers.eyebrow')}
            </span>
            <span className={`mt-1 block text-base sm:text-lg font-bold ${heading}`}>
              {t('plans.numbers.title')}
            </span>
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 ${brand} transition-transform ${numbersOpen ? 'rotate-180' : ''}`}
            aria-hidden
          />
        </button>
        {numbersOpen ? (
          <div id={numbersPanelId} className="border-t border-[#E8DDD4] dark:border-border px-5 pb-5 sm:px-7 sm:pb-6">
            <p className={`pt-4 text-sm leading-relaxed ${body}`}>
              {t('plans.numbers.disclaimer')}
            </p>
            <dl className="mt-4 space-y-3">
              {MEMBERSHIP_COST_ROWS.map((row) => {
                const hasAmount = row.amountInr != null && Number.isFinite(Number(row.amountInr));
                const value = hasAmount
                  ? (row.isCount
                    ? Number(row.amountInr).toLocaleString('en-IN')
                    : formatMembershipPrice(row.amountInr))
                  : t('plans.numbers.toBeUpdated');
                return (
                  <div
                    key={row.id}
                    className="flex items-baseline justify-between gap-4 border-b border-[#E8DDD4]/70 dark:border-border/70 pb-2.5 last:border-0"
                  >
                    <dt className={`text-sm sm:text-[15px] ${body}`}>
                      {t(`plans.numbers.rows.${row.id}`)}
                    </dt>
                    <dd className={`text-sm sm:text-[15px] font-semibold tabular-nums ${hasAmount ? heading : brand}`}>
                      {value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        ) : null}
      </section>

      <section className={`${shell} rounded-[24px] overflow-hidden`}>
        <div className={`px-5 ${compact ? 'py-5' : 'py-6 sm:py-7'} sm:px-7 space-y-3`}>
          <div className="flex items-start gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>
              <Lock className={`h-5 w-5 ${brand}`} strokeWidth={2.1} aria-hidden />
            </span>
            <h3 className={`text-lg sm:text-xl font-bold ${heading} pt-1.5`}>
              {t('plans.open.title')}
            </h3>
          </div>
          <p className={`text-[15px] sm:text-base leading-relaxed ${body}`}>
            {t('plans.open.p1')}
          </p>
          <p className={`text-[15px] sm:text-base font-semibold leading-relaxed ${heading}`}>
            {t('plans.open.p2')}
          </p>
        </div>
      </section>
    </div>
  );
}
