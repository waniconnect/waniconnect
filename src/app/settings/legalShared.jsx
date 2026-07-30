import { useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';

export const LEGAL_APP_NAME = 'Wani Connect';
export const LEGAL_SUPPORT_EMAIL = 'support@waniconnect.com';
export const LEGAL_PRIVACY_EMAIL = 'privacy@waniconnect.in';
export const LEGAL_LEGAL_EMAIL = 'legal@waniconnect.in';
export const LEGAL_LAST_UPDATED = 'July 31, 2026';

const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
export const legalSurfaceCard = `bg-white dark:bg-[#1c1f2e] border ${shellBorder}`;
export const legalTextHeading = 'text-[#4A0D1C] dark:text-[#e8e9f3]';
export const legalTextBody = 'text-[#7A5C20] dark:text-[#8b8fa8]';
export const legalTextMuted = 'text-[#6B7280] dark:text-[#9CA3AF]';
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

export function LegalDocShell({ eyebrow = 'Legal', title, children, footer }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-[100dvh] bg-[#F7F3EE] dark:bg-[#141726]">
      <header className="sticky top-0 z-10 border-b border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7F3EE]/95 dark:bg-[#141726]/95 backdrop-blur-sm px-4 pt-[max(0.35rem,env(safe-area-inset-top))] pb-3 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`flex items-center gap-1.5 min-h-[44px] min-w-[44px] justify-center rounded-full text-sm font-medium ${legalTextBody} hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors`}
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className={`text-xs font-semibold uppercase tracking-wider ${legalTextBody}`}>{eyebrow}</p>
            <h1 className={`font-semibold text-[1.35rem] leading-tight ${legalTextHeading}`}>{title}</h1>
          </div>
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
  const link = (path, label) => (
    <a
      href={path}
      onClick={(event) => {
        event.preventDefault();
        navigate(path);
      }}
      className="underline underline-offset-[2.5px] decoration-current text-inherit"
    >
      {label}
    </a>
  );

  return (
    <p
      className={`w-full px-0.5 text-center text-[clamp(9px,2.65vw,11px)] leading-[1.35] tracking-[0.005em] text-[#8C7A6B] ${className}`.trim()}
    >
      <span className="block whitespace-nowrap">
        By continuing, you agree to Wani&nbsp;Connect&apos;s {link('/terms', 'Consumer Terms')}
      </span>
      <span className="block whitespace-nowrap">
        and {link('/usage', 'Usage Policy')}, and acknowledge their {link('/privacy', 'Privacy Policy')}.
      </span>
    </p>
  );
}
