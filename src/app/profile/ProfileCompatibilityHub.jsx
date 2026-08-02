import { KundaliMilanSection } from '../kundali/KundaliMilanSection';
import { ProfileTrustCallout } from './ProfileTrustCallout';
import {
  TRUST_KUNDALI_MILAN_PLAIN,
  TRUST_KUNDALI_DETAILS_PLAIN,
} from './profileTrustCopy';
import { formatBirthPlaceDisplay } from './ProfileCandidateDetailsCard';

/**
 * Profile insights hub — Kundali Milan (and own-profile birth details).
 */
export function ProfileCompatibilityHub({
  isOwnProfile = false,
  profile,
  kundali,
  kundaliLoading,
  kundaliError,
  onOpenBirthChart,
  InfoRow,
  fmt,
  cleanText,
}) {
  return (
    <div className="flex flex-col gap-4">
      {!isOwnProfile ? (
        <>
          <ProfileTrustCallout variant="cultural">
            {TRUST_KUNDALI_MILAN_PLAIN}
          </ProfileTrustCallout>
          <KundaliMilanSection
            kundali={kundali}
            loading={kundaliLoading}
            error={kundaliError}
            embedded
            compactTableDefault
            onOpenBirthChart={onOpenBirthChart}
          />
        </>
      ) : (
        <>
          <ProfileTrustCallout variant="cultural">
            {TRUST_KUNDALI_DETAILS_PLAIN}
          </ProfileTrustCallout>
          {InfoRow && fmt && cleanText ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-4">
              <InfoRow
                label="Date of Birth"
                value={profile?.candidateDateOfBirth ? new Date(profile.candidateDateOfBirth).toLocaleDateString() : null}
              />
              <InfoRow label="Birth Time" value={cleanText(profile?.birthTime)} />
              <InfoRow label="Birth Place" value={formatBirthPlaceDisplay(profile?.birthPlace)} />
              <InfoRow label="Birth Name" value={cleanText(profile?.birthName)} />
              <InfoRow label="Gotra" value={fmt(profile?.gotra, profile?.gotraOther)} />
              <InfoRow label="Kuldevi" value={fmt(profile?.kuldevi, null)} />
            </div>
          ) : null}
          {onOpenBirthChart ? (
            <button
              type="button"
              onClick={onOpenBirthChart}
              className="w-full min-h-[44px] rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-4 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
            >
              Open full birth chart section →
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
