import { BadgeCheck, MapPin, ShieldAlert } from 'lucide-react';
import {
  buildCompactTrustMetaLine,
  formatCompactPresenceLabel,
} from './profileViewModel';

function PresenceChip({ children, className = '', ariaLabel }) {
  return (
    <span
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap flex-shrink-0 ${className}`}
    >
      {children}
    </span>
  );
}

function StatAction({ onClick, ariaLabel, className = '', children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center flex-shrink-0 p-0 m-0 border-0 bg-transparent leading-none active:scale-[0.96] transition-transform ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Compact PWA identity block: name, stat row (match / verified / presence), work line, trust meta.
 */
export function ProfileCompactIdentityHeader({
  fullName,
  age = null,
  occupationTitle = null,
  companyName = null,
  workLocation = null,
  compatibilityPercent = null,
  verified = false,
  showCompatibility = false,
  online = false,
  lastSeenAt = null,
  showPresence = false,
  profileManagement = null,
  managedByCommunity = null,
  trustMetaTitle = null,
  onCompatibilityClick,
  onVerificationClick,
}) {
  const presenceText = formatCompactPresenceLabel({ online, lastSeenAt });
  const trustMeta = buildCompactTrustMetaLine({ profileManagement, managedByCommunity });
  const roleLine = [occupationTitle, companyName].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-2.5" data-profile-story-shell="identity-header">
      <h2 className="text-[1.65rem] font-bold text-[#1A1A1A] dark:text-[#e8e9f3] leading-tight truncate">
        {fullName}{age != null ? `, ${age}` : ''}
      </h2>

      <div className="flex flex-wrap items-center gap-3 min-h-[40px]">
        {showCompatibility && typeof compatibilityPercent === 'number' ? (
          <StatAction
            onClick={onCompatibilityClick}
            ariaLabel={`${Math.round(compatibilityPercent)} percent compatibility. View details`}
            className="text-[#C4A052] dark:text-[#D4B062]"
          >
            <span className="text-[1.2rem] font-bold tabular-nums tracking-tight">
              {Math.round(compatibilityPercent)}%
            </span>
          </StatAction>
        ) : null}

        <StatAction
          onClick={onVerificationClick}
          ariaLabel={verified ? 'Verified. View details' : 'Not verified. View details'}
        >
          {verified ? (
            <BadgeCheck
              className="w-8 h-8 flex-shrink-0 text-white fill-[#22C55E]"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : (
            <ShieldAlert
              className="w-8 h-8 flex-shrink-0 text-white fill-[#EF4444]"
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
        </StatAction>

        {showPresence ? (
          <PresenceChip
            className={
              online
                ? 'bg-[#22C55E14] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC] border border-[#22C55E]/25'
                : 'bg-[#F3F4F6] text-[#6B7280] dark:bg-[#2d3148] dark:text-[#9CA3AF] border border-[#E5E7EB] dark:border-[#3d4460]'
            }
            ariaLabel={online ? 'Active now' : `Last active ${presenceText}`}
          >
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${online ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'}`}
              aria-hidden="true"
            />
            {presenceText}
          </PresenceChip>
        ) : null}
      </div>

      {roleLine ? (
        <p className="text-[16px] font-medium text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">
          {roleLine}
        </p>
      ) : null}

      {workLocation ? (
        <p className="text-[15px] text-[#4B5563] dark:text-[#9CA3AF] leading-snug flex items-start gap-1.5">
          <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{workLocation}</span>
        </p>
      ) : null}

      {trustMeta ? (
        <p
          className="text-[14px] text-[#6B7280] dark:text-[#9CA3AF] leading-snug"
          title={trustMetaTitle || undefined}
        >
          {trustMeta}
        </p>
      ) : null}
    </div>
  );
}
