import { useState } from 'react';
import { BadgeCheck, Info, ShieldCheck } from 'lucide-react';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SHEET_SECTION_CLASS } from './profileTypography';

export const TRUST_SEAL_VERIFIED =
  'Verified on WaniConnect — contact details on this profile have passed our verification checks.';

export const TRUST_SEAL_PENDING =
  'Verification pending on WaniConnect. Full meaning and remaining checks stay listed here.';

/**
 * Phase 4 — verification “trust seal” moment (WaniConnect copy, not Boss/Hiring).
 * Same verification data as the identity badges; presentation only.
 */
export function ProfileTrustSeal({
  verified = false,
  verificationMeaning,
  verificationHintTitle,
  unmetVerificationChecks = [],
  isOwnProfile = false,
  onVerify,
  flush = false,
}) {
  const [showHint, setShowHint] = useState(false);
  const checks = Array.isArray(unmetVerificationChecks) ? unmetVerificationChecks : [];

  return (
    <section
      data-profile-story-shell="trust-seal"
      className={
        flush
          ? PROFILE_SHEET_SECTION_CLASS
          : 'rounded-[28px] border border-[#E8DDD4] dark:border-border bg-gradient-to-br from-[#FDF8F3] to-white dark:from-muted dark:to-card p-5 shadow-[0px_2px_16px_rgba(107,20,40,0.05)]'
      }
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full ${
            verified
              ? 'bg-[#22C55E] text-white'
              : 'bg-[#6B142812] dark:bg-[#E8D5A325] text-[#6B1428] dark:text-[#E8D5A3]'
          }`}
        >
          {verified ? (
            <BadgeCheck className="w-6 h-6" aria-hidden="true" />
          ) : (
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`${PROFILE_SECTION_TITLE_CLASS} mb-3`}>
            Trust on WaniConnect
          </p>
          {verified ? (
            <>
              <h3 className="text-lg font-semibold text-foreground leading-snug">
                Verified
              </h3>
              <p className="text-sm text-[#6B5344] dark:text-muted-foreground mt-1.5 leading-relaxed">
                {verificationMeaning || TRUST_SEAL_VERIFIED}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-semibold text-foreground leading-snug">
                  Verification pending
                </h3>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-muted-foreground p-1 rounded-full hover:bg-[#FDF8F3]/70 dark:hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428]"
                  aria-label="Show verification details"
                  aria-expanded={showHint}
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#6B5344] dark:text-muted-foreground mt-1.5 leading-relaxed">
                {TRUST_SEAL_PENDING}
              </p>
              {verificationMeaning ? (
                <p className="text-xs text-[#9CA3AF] mt-2 leading-relaxed">{verificationMeaning}</p>
              ) : null}
              {showHint && checks.length > 0 ? (
                <ul className="mt-3 space-y-1.5 rounded-xl border border-[#E8DDD4] dark:border-[#3F3F3F] bg-[#FDF8F3]/80 dark:bg-[#121212] p-3">
                  <li className="text-sm font-semibold text-foreground list-none mb-1">
                    {verificationHintTitle || 'Still needed for contact verification'}
                  </li>
                  {checks.map((item) => (
                    <li key={item} className="text-sm text-[#374151] dark:text-foreground leading-5">
                      - {item}
                    </li>
                  ))}
                </ul>
              ) : null}
              {isOwnProfile && onVerify ? (
                <button
                  type="button"
                  onClick={onVerify}
                  className="mt-3 inline-flex min-h-[40px] items-center rounded-full px-3.5 text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
                >
                  Verify Profile
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
