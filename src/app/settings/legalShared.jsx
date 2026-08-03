import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';

export const LEGAL_APP_NAME = 'Wani Connect';
export const LEGAL_SUPPORT_EMAIL = 'support@waniconnect.com';
export const LEGAL_PRIVACY_EMAIL = 'privacy@waniconnect.in';
export const LEGAL_LEGAL_EMAIL = 'legal@waniconnect.in';
export const LEGAL_LAST_UPDATED = 'July 31, 2026';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
export const legalSurfaceCard = `bg-card border ${shellBorder}`;
export const legalTextHeading = 'text-[#4A0D1C] dark:text-foreground';
export const legalTextBody = 'text-[#7A5C20] dark:text-muted-foreground';
export const legalTextMuted = 'text-muted-foreground';
export const legalTextBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
export const legalLinkClass = `${legalTextBrand} font-semibold hover:underline`;

export function LegalSection({ title, children }) {
  return (
    <section className={`mb-8 last:mb-0 pb-8 last:pb-0 border-b last:border-b-0 ${shellBorder}`}>
      <h2 className={`text-base sm:text-lg font-semibold ${legalTextHeading} mb-3 tracking-tight`}>{title}</h2>
      <div className={`space-y-3 text-[15px] sm:text-base ${legalTextMuted} leading-relaxed`}>{children}</div>
    </section>
  );
}

export function LegalP({ children }) {
  return <p>{children}</p>;
}

export function LegalLi({ children }) {
  return (
    <li className="flex gap-2.5">
      <span className={`${legalTextBrand} mt-1.5 flex-shrink-0 text-xs`}>●</span>
      <span>{children}</span>
    </li>
  );
}

export function LegalDocShell({ title, children, footer }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="sticky top-0 z-10 bg-[#F7F3EE] dark:bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto w-full max-w-3xl h-14 px-1 flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="shrink-0 inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-foreground active:opacity-70"
            aria-label="Go back"
          >
            <ChevronLeft className="w-7 h-7" strokeWidth={2.25} />
          </button>
          <h1 className={`font-bold text-[1.35rem] leading-none tracking-tight ${legalTextHeading}`}>{title}</h1>
        </div>
      </header>

      <main
        className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-6 sm:py-8"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 2rem)' }}
      >
        <p className={`text-sm ${legalTextMuted} mb-6`}>Last updated: {LEGAL_LAST_UPDATED}</p>
        <div className={`${legalSurfaceCard} rounded-[24px] p-5 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-none`}>
          {children}
        </div>
        {footer ? <div className={`text-center text-sm ${legalTextMuted} mt-8`}>{footer}</div> : null}
      </main>
    </div>
  );
}

/** Compact two-line consent footer (Claude-style). Links are inline so each row stays one line. */
export function LegalConsentNote({ className = '' }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const link = (path, label) => (
    <a
      href={path}
      onClick={(event) => {
        event.preventDefault();
        navigate(path);
      }}
      className="underline underline-offset-[2.5px] decoration-current text-inherit font-medium"
    >
      {label}
    </a>
  );

  return (
    <p
      className={`w-full px-0.5 text-center text-[11px] sm:text-[12px] leading-[1.45] tracking-[0.005em] text-[#8C7A6B] ${className}`.trim()}
    >
      <span className="block sm:whitespace-nowrap">
        {t('login.legal.agreePrefix')}{' '}
        {link('/terms', t('login.legal.consumerTerms'))}
      </span>
      <span className="block sm:whitespace-nowrap">
        {t('login.legal.and')}{' '}
        {link('/usage', t('login.legal.usagePolicy'))}
        {t('login.legal.acknowledge')}{' '}
        {link('/privacy', t('login.legal.privacyPolicy'))}
        {t('login.legal.period')}
      </span>
    </p>
  );
}
