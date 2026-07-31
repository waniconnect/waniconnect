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
 * Compact PWA identity block: name + age + verification, match %, presence, work.
 */
export function ProfileCompactIdentityHeader({
  fullName,
  age = null,
  occupationTitle = null,
  companyName = null,
  companyLogoUrl = null,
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
  const showCompanyLogo = Boolean(
    companyLogoUrl
    && companyName
    && !/logo\.dev/i.test(String(companyLogoUrl)),
  );

  return (
    <div className="flex flex-col gap-2.5" data-profile-story-shell="identity-header">
      <div className="flex items-center gap-2 min-w-0">
        <h2 className="text-[1.65rem] font-bold text-foreground leading-tight truncate min-w-0">
          {fullName}
          {age != null ? (
            <>
              {', '}
              <span className="tabular-nums">{age}</span>
            </>
          ) : null}
        </h2>
        <StatAction
          onClick={onVerificationClick}
          ariaLabel={verified ? 'Verified. View details' : 'Not verified. View details'}
          className="flex-shrink-0 self-center"
        >
          {verified ? (
            <BadgeCheck
              className="w-[2.50rem] h-[2.50rem] text-white fill-[#22C55E]"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : (
            <ShieldAlert
              className="w-[2.50rem] h-[2.50rem] text-white fill-[#EF4444]"
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
        </StatAction>
      </div>

      <div className="flex flex-wrap items-center gap-3 min-h-[36px]">
        {showCompatibility && typeof compatibilityPercent === 'number' ? (
          <StatAction
            onClick={onCompatibilityClick}
            ariaLabel={`${Math.round(compatibilityPercent)} percent compatible. View details`}
            className="text-[#C4A052] dark:text-[#D4B062]"
          >
            <span className="text-[1.2rem] font-bold tabular-nums tracking-tight">
              {Math.round(compatibilityPercent)}% Compatible
            </span>
          </StatAction>
        ) : null}

        {showPresence ? (
          <PresenceChip
            className={
              online
                ? 'bg-[#22C55E14] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC] border border-[#22C55E]/25'
                : 'bg-[#F7EFE6] text-[#6B7280] dark:bg-elevated dark:text-muted-foreground border border-[#E8DDD4] dark:border-border'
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

      {occupationTitle || companyName ? (
        <p className="text-[16px] font-medium text-foreground leading-snug flex items-center gap-2 min-w-0">
          {showCompanyLogo ? (
            <img
              src={companyLogoUrl}
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px] flex-shrink-0 rounded object-contain bg-white border border-[#E8DDD4] dark:border-border"
            />
          ) : null}
          <span className="truncate min-w-0">
            {[occupationTitle, companyName].filter(Boolean).join(' · ')}
          </span>
        </p>
      ) : null}

      {workLocation ? (
        <p className="text-[15px] text-[#4B5563] dark:text-muted-foreground leading-snug flex items-start gap-1.5">
          <MapPin className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>{workLocation}</span>
        </p>
      ) : null}

      {trustMeta ? (
        <p
          className="text-xs text-[#9CA3AF] leading-relaxed"
          title={trustMetaTitle || trustMeta}
        >
          {trustMeta}
        </p>
      ) : null}
    </div>
  );
}
