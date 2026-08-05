import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BadgeCheck, Info, MapPin, ShieldAlert } from 'lucide-react';
import { SingleLineFitText } from '../components/SingleLineFitText';
import {
  buildCompactTrustMetaLine,
  formatCompactPresenceLabel,
} from './profileViewModel';
import { PROFILE_SECTION_TITLE_CLASS } from './profileTypography';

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
 * Compact PWA identity block: name + age + verification, presence, work.
 */
export function ProfileCompactIdentityHeader({
  fullName,
  age = null,
  occupationTitle = null,
  companyName = null,
  companyLogoUrl = null,
  workLocation = null,
  verified = false,
  showVerificationBadge = true,
  online = false,
  lastSeenAt = null,
  showPresence = false,
  profileManagement = null,
  managedByCommunity = null,
  trustMetaTitle = null,
  onVerificationClick,
}) {
  const { t } = useTranslation();
  const [mgmtHintOpen, setMgmtHintOpen] = useState(false);
  const presenceText = formatCompactPresenceLabel({ online, lastSeenAt }, t);
  const trustMeta = buildCompactTrustMetaLine({ profileManagement, managedByCommunity }, t);
  const mgmtHint = String(
    trustMetaTitle
    || profileManagement?.title
    || '',
  ).trim();
  const showCompanyLogo = Boolean(
    companyLogoUrl
    && companyName
    && !/logo\.dev/i.test(String(companyLogoUrl)),
  );

  return (
    <div className="flex flex-col gap-2.5" data-profile-story-shell="identity-header">
      <div className="inline-flex items-center gap-1.5 max-w-full min-w-0">
        <SingleLineFitText
          as="h2"
          className={`min-w-0 ${PROFILE_SECTION_TITLE_CLASS}`}
          minFontPx={14}
        >
          {fullName}
          {age != null ? (
            <>
              {', '}
              <span className="tabular-nums">{age}</span>
            </>
          ) : null}
        </SingleLineFitText>
        {showVerificationBadge ? (
        <StatAction
          onClick={onVerificationClick}
          ariaLabel={verified ? t('profileView.verification.verifiedAria') : t('profileView.verification.notVerifiedAria')}
          className="flex-shrink-0 self-center"
        >
          {verified ? (
            <BadgeCheck
              className="w-[1.35em] h-[1.35em] text-white fill-[#22C55E]"
              strokeWidth={2}
              aria-hidden="true"
            />
          ) : (
            <ShieldAlert
              className="w-[1.35em] h-[1.35em] text-white fill-[#EF4444]"
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
        </StatAction>
        ) : null}
      </div>

      {trustMeta || (showPresence && presenceText) ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2 min-h-[36px]">
            {trustMeta ? (
              <span className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-[#E8DDD4] dark:border-border bg-[#F7EFE6] dark:bg-elevated pl-3 pr-1.5 py-1 text-sm font-medium text-[#374151] dark:text-foreground leading-none">
                <span className="truncate pl-0.5 pr-0.5">{trustMeta}</span>
                {mgmtHint ? (
                  <button
                    type="button"
                    onClick={() => setMgmtHintOpen((open) => !open)}
                    className={`inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full transition-colors ${
                      mgmtHintOpen
                        ? 'bg-[#6B142812] text-[#6B1428] dark:bg-[#E8D5A325] dark:text-[#E8D5A3]'
                        : 'text-[#6B7280] dark:text-muted-foreground hover:bg-[#E8DDD4]/60 dark:hover:bg-muted'
                    }`}
                    aria-expanded={mgmtHintOpen}
                    aria-label={t('profileView.verification.aboutManagement')}
                    title={mgmtHint}
                  >
                    <Info className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden />
                  </button>
                ) : null}
              </span>
            ) : null}
            {showPresence && presenceText ? (
              <PresenceChip
                className={
                  online
                    ? 'bg-[#22C55E14] text-[#166534] dark:bg-[#163227] dark:text-[#86EFAC] border border-[#22C55E]/25'
                    : 'bg-[#F7EFE6] text-[#6B7280] dark:bg-elevated dark:text-muted-foreground border border-[#E8DDD4] dark:border-border'
                }
                ariaLabel={online ? t('profileView.presence.activeNowAria') : t('profileView.presence.lastActive', { time: presenceText })}
              >
                <span
                  className={`w-2 h-2 rounded-full flex-shrink-0 ${online ? 'bg-[#22C55E]' : 'bg-[#9CA3AF]'}`}
                  aria-hidden="true"
                />
                {presenceText}
              </PresenceChip>
            ) : null}
          </div>
          {trustMeta && mgmtHint && mgmtHintOpen ? (
            <p
              className="text-[13px] leading-snug text-[#6B7280] dark:text-muted-foreground pl-1 pr-2"
              role="note"
            >
              {mgmtHint}
            </p>
          ) : null}
        </div>
      ) : null}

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
          <SingleLineFitText
            as="span"
            className="min-w-0 flex-1 text-[16px] font-medium leading-snug"
            minFontPx={11}
          >
            {[occupationTitle, companyName].filter(Boolean).join(' · ')}
          </SingleLineFitText>
        </p>
      ) : null}

      {workLocation ? (
        <p className="text-[15px] text-[#4B5563] dark:text-muted-foreground leading-snug flex items-center gap-1.5 min-w-0">
          <MapPin className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <SingleLineFitText
            as="span"
            className="min-w-0 flex-1 text-[15px] leading-snug"
            minFontPx={10}
            title={workLocation}
          >
            {workLocation}
          </SingleLineFitText>
        </p>
      ) : null}
    </div>
  );
}
