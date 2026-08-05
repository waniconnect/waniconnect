import { useTranslation } from 'react-i18next';
import { KundaliMilanSection } from '../kundali/KundaliMilanSection';
import { ProfileTrustCallout } from './ProfileTrustCallout';
import { trustKundaliDetailsPlain, trustKundaliMilanPlain } from './profileTrustCopy';
import { formatBirthPlaceDisplay } from './ProfileCandidateDetailsCard';
import { profileValueLabel } from './profileValueLabel';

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
  const { t } = useTranslation();

  const formatGotra = (value, other) => {
    if (fmt) return fmt(value, other);
    const raw = value === 'Other' ? other : value;
    return profileValueLabel(t, 'gotra', raw) || cleanText?.(raw);
  };

  return (
    <div className="flex flex-col gap-4">
      {!isOwnProfile ? (
        <>
          <ProfileTrustCallout variant="cultural">
            {trustKundaliMilanPlain(t)}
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
            {trustKundaliDetailsPlain(t)}
          </ProfileTrustCallout>
          {InfoRow && fmt && cleanText ? (
            <div className="grid grid-cols-2 gap-x-5 gap-y-4">
              <InfoRow
                label={t('profileView.compatibility.dateOfBirth')}
                value={profile?.candidateDateOfBirth ? new Date(profile.candidateDateOfBirth).toLocaleDateString() : null}
              />
              <InfoRow label={t('profileView.compatibility.birthTime')} value={cleanText(profile?.birthTime)} />
              <InfoRow label={t('profileView.compatibility.birthPlace')} value={formatBirthPlaceDisplay(profile?.birthPlace)} />
              <InfoRow label={t('profileView.compatibility.birthName')} value={cleanText(profile?.birthName)} />
              <InfoRow label={t('profileView.compatibility.gotra')} value={formatGotra(profile?.gotra, profile?.gotraOther)} />
              <InfoRow label={t('profileView.compatibility.kuldevi')} value={cleanText(profile?.kuldevi)} />
            </div>
          ) : null}
          {onOpenBirthChart ? (
            <button
              type="button"
              onClick={onOpenBirthChart}
              className="w-full min-h-[44px] rounded-xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted px-4 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
            >
              {t('profileView.compatibility.openBirthChart')}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
