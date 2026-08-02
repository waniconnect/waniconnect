import { ShieldCheck, X } from 'lucide-react';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#3F2E24] dark:text-[#E8E0D6]';
const textMuted = 'text-[#8B7355] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428 0%, #8B1A3A 100%)';

/**
 * Soft center / list trust prompts for email + identity (Aadhaar).
 * Not a sticky header banner.
 */
export function ChatTrustNudge({
  variant = 'center',
  title,
  body,
  ctaLabel = 'Verify now',
  onCta,
  onDismiss,
  benefits = [],
  privacyNote = '',
  tone = 'soft',
}) {
  const isBlocked = tone === 'blocked';
  const cardTone = isBlocked
    ? 'border-[#F0C7A0] bg-[#FFF8F0] dark:bg-[#2A2118] dark:border-[#8B6914]'
    : tone === 'strong'
      ? 'border-[#E8D5A3] bg-[#FBF6EC] dark:bg-[#241C14] dark:border-[#6B5420]'
      : `border ${shellBorder} bg-card`;

  return (
    <div
      className={`w-full max-w-md mx-auto rounded-[24px] ${cardTone} px-5 py-5 text-left shadow-[0px_2px_12px_rgba(0,0,0,0.04)] dark:shadow-none ${
        variant === 'list' ? 'my-2' : 'mt-6'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${brandTint}`}>
          <ShieldCheck className={`h-5 w-5 ${textBrand}`} strokeWidth={2.25} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={`text-base font-bold ${textHeading} leading-snug`}>{title}</p>
            {onDismiss ? (
              <button
                type="button"
                onClick={onDismiss}
                className={`shrink-0 rounded-full p-1 ${textMuted} hover:bg-black/5 dark:hover:bg-white/10`}
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          {body ? (
            <p className={`mt-1.5 text-sm ${textBody} leading-relaxed`}>{body}</p>
          ) : null}

          {benefits.length > 0 ? (
            <ul className={`mt-3 space-y-1.5 text-sm ${textBody}`}>
              {benefits.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className={`${textBrand} font-bold`}>✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {privacyNote ? (
            <p className={`mt-3 text-xs ${textMuted} leading-relaxed`}>{privacyNote}</p>
          ) : null}

          {onCta ? (
            <button
              type="button"
              onClick={onCta}
              className="mt-4 w-full min-h-[44px] rounded-2xl text-sm font-semibold text-white"
              style={{ background: PRIMARY_BTN_GRADIENT }}
            >
              {ctaLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
