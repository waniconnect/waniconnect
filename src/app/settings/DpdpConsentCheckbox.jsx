import { useId, useState } from 'react';
import {
  getLegalPublicUrl,
  LEGAL_GRIEVANCE_EMAIL,
  LEGAL_LAST_UPDATED,
} from './legalShared';

/** Keep aligned with backend CURRENT_POLICY_VERSION. */
export const DPDP_CONSENT_POLICY_VERSION = '2026-08-14';

/**
 * Single unticked checkbox + short DPDP notice for signup / invite.
 * variant:
 *  - self: candidate creating their own account
 *  - creator: parent/relative creating a profile for someone else
 *  - invite: candidate (or family manager) accepting an invite
 */
export function DpdpConsentCheckbox({
  checked = false,
  onChange,
  variant = 'self',
  className = '',
  disabled = false,
  error = '',
}) {
  const id = useId();
  const [noticeOpen, setNoticeOpen] = useState(false);

  const link = (route, label) => (
    <a
      href={getLegalPublicUrl(route)}
      target="_blank"
      rel="noopener noreferrer"
      className="underline underline-offset-2 font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
      onClick={(e) => e.stopPropagation()}
    >
      {label}
    </a>
  );

  const labelText = variant === 'creator'
    ? (
      <>
        I am an adult authorised by the candidate (or I am their parent/guardian where applicable).
        I confirm they have agreed that I may share their details (including WhatsApp) to create
        this matrimony profile. I agree to the {link('privacy', 'Privacy Policy')},{' '}
        {link('terms', 'Consumer Terms')}, and {link('usage', 'Usage Policy')}.
      </>
    )
    : variant === 'invite'
      ? (
        <>
          I am an adult and I agree that Wani Connect may process my personal data for my account,
          matrimony matching, and related features. I agree to the {link('privacy', 'Privacy Policy')},{' '}
          {link('terms', 'Consumer Terms')}, and {link('usage', 'Usage Policy')}.
        </>
      )
      : (
        <>
          I am an adult and I agree that Wani Connect may process my personal data for my account,
          matrimony matching, and related features. I agree to the {link('privacy', 'Privacy Policy')},{' '}
          {link('terms', 'Consumer Terms')}, and {link('usage', 'Usage Policy')}.
        </>
      );

  return (
    <div className={`w-full space-y-2 ${className}`.trim()}>
      <button
        type="button"
        onClick={() => setNoticeOpen((v) => !v)}
        className="w-full text-left text-[11px] sm:text-xs text-[#8C7A6B] dark:text-muted-foreground underline-offset-2 hover:underline"
      >
        {noticeOpen ? 'Hide data notice' : 'Read short privacy notice (DPDP)'}
      </button>

      {noticeOpen ? (
        <div className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted/40 px-3.5 py-3 text-[11px] sm:text-xs leading-relaxed text-[#6B5344] dark:text-muted-foreground space-y-2">
          <p>
            <strong className="text-foreground">Data Fiduciary:</strong> Wani Connect (waniconnect.com).
          </p>
          <p>
            <strong className="text-foreground">We collect:</strong> name, WhatsApp number, date of birth,
            gender, profile biodata you enter, photos you upload, and usage needed to run matching and chat.
            {variant === 'creator' ? ' As a creator, you also provide the candidate’s details on their behalf.' : null}
          </p>
          <p>
            <strong className="text-foreground">Purposes:</strong> create your account, show profiles for
            matrimony matching, messaging after mutual interest, safety/moderation, and support.
          </p>
          <p>
            <strong className="text-foreground">Your rights:</strong> access, correct, erase, and withdraw
            consent from Settings (or delete your account). Grievance:{' '}
            <a className="underline font-medium" href={`mailto:${LEGAL_GRIEVANCE_EMAIL}`}>{LEGAL_GRIEVANCE_EMAIL}</a>.
            You may also complain to the Data Protection Board of India.
          </p>
          <p>Notice version {DPDP_CONSENT_POLICY_VERSION} · Policies updated {LEGAL_LAST_UPDATED}.</p>
        </div>
      ) : null}

      <label
        htmlFor={id}
        className={`flex items-start gap-3 rounded-2xl border px-3.5 py-3 cursor-pointer select-none transition-colors ${
          error
            ? 'border-red-300 bg-red-50/80 dark:border-red-900/50 dark:bg-red-950/20'
            : checked
              ? 'border-[#BBF7D0] bg-[#F0FDF4] dark:border-emerald-900/40 dark:bg-emerald-950/20'
              : 'border-[#E8DDD4] bg-white/80 dark:border-border dark:bg-card/80'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <input
          id={id}
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 rounded border-[#C4A882] text-[#6B1428] focus:ring-[#6B1428]"
          checked={Boolean(checked)}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.checked)}
        />
        <span className="min-w-0 text-[12px] sm:text-[13px] leading-snug text-[#4A3A2A] dark:text-foreground">
          {labelText}
        </span>
      </label>
      {error ? (
        <p className="text-[11px] text-red-600 dark:text-red-400 px-0.5">{error}</p>
      ) : null}
    </div>
  );
}
