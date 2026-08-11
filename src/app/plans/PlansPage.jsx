import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';
import { MembershipTransparencyContent } from './MembershipTransparencyContent';
import { formatMembershipPrice, MEMBERSHIP_PRICE_INR } from '../../config/membershipTransparency';

/**
 * Public Plan & transparency page — equal membership philosophy.
 * Landing #pricing stays free-reveal; this page explains the future ₹299/year model.
 */
export function PlansPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const price = formatMembershipPrice(MEMBERSHIP_PRICE_INR);

  return (
    <div className="min-h-[100dvh] bg-[#F7F3EE] dark:bg-background text-[#1A0A0A] dark:text-foreground">
      <header className="sticky top-0 z-20 border-b border-[#E8DDD4]/80 dark:border-border bg-[#F7F3EE]/95 dark:bg-background/95 backdrop-blur-md pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-0.5 px-1">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                navigate(-1);
                return;
              }
              navigate('/welcome');
            }}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center text-[#4A0D1C] dark:text-foreground active:opacity-70"
            aria-label={t('welcome.goBack')}
          >
            <ChevronLeft className="h-7 w-7" strokeWidth={2.25} />
          </button>
          <h1 className="truncate font-bold text-[1.2rem] sm:text-[1.35rem] leading-none tracking-tight text-[#4A0D1C] dark:text-foreground">
            {t('plans.pageTitle')}
          </h1>
        </div>
      </header>

      <main
        className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-8"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 6rem)' }}
      >
        <MembershipTransparencyContent />

        <section className="mt-8 sm:mt-10 rounded-[24px] border border-[#E8DDD4] dark:border-border bg-[#6B1428] text-[#F7F3EE] overflow-hidden">
          <div className="px-5 py-7 sm:px-7 sm:py-8 space-y-4 text-center">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
              {t('plans.cta.title')}
            </h2>
            <p className="text-[15px] sm:text-base leading-relaxed text-[#F7F3EE]/90 max-w-md mx-auto">
              {t('plans.cta.body', { price })}
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
              <Link
                to="/signup"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#F7F3EE] px-7 text-[15px] font-bold text-[#6B1428] shadow-sm active:scale-[0.98] transition-transform"
              >
                {t('plans.cta.signup')}
              </Link>
              <a
                href="#where-it-goes"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border-2 border-[#F7F3EE]/55 px-7 text-[15px] font-semibold text-[#F7F3EE] active:scale-[0.98] transition-transform"
              >
                {t('plans.cta.seeWhere')}
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
