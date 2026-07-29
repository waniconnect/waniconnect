import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { KundaliMilanSection } from '../kundali/KundaliMilanSection';
import { BloodCompatibilitySection } from '../blood/BloodCompatibilitySection';
import { ProfileTrustCallout } from './ProfileTrustCallout';
import {
  TRUST_COMPATIBILITY_PLAIN,
  TRUST_KUNDALI_MILAN_PLAIN,
  TRUST_KUNDALI_DETAILS_PLAIN,
  TRUST_RH_PLAIN,
} from './profileTrustCopy';
import { compatibilityBandLabel } from './compatibility';

const HUB_TABS_VIEWER = [
  { id: 'match', label: 'Match' },
  { id: 'kundali', label: 'Kundali' },
  { id: 'health', label: 'Blood' },
];

const HUB_TABS_OWN = [
  { id: 'kundali', label: 'Kundali' },
  { id: 'health', label: 'Blood' },
];

function HubTabBar({ tabs, active, onChange }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">
      {tabs.map((tab) => {
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`flex-shrink-0 min-h-[36px] px-3 rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B1428] ${
              selected
                ? 'bg-[#6B1428] dark:bg-[#E8D5A3] text-white dark:text-[#6B1428]'
                : 'bg-[#F7EFE6] dark:bg-[#252a3f] text-[#374151] dark:text-[#b8bcd0] border border-[#E8DDD4] dark:border-[#2d3148]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function MatchOverview({
  myProfile,
  compatibility,
  compatibilityResult,
}) {
  if (!myProfile) {
    return (
      <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8]">
        Complete your own profile to see how well you match with this person.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ProfileTrustCallout variant="info">
        {TRUST_COMPATIBILITY_PLAIN}
      </ProfileTrustCallout>
      <div className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7EFE6] dark:bg-[#252a3f] px-4 py-3.5 text-center">
        <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8] mb-1">Overall match</p>
        <p className="text-3xl font-semibold text-[#4A0D1C] dark:text-[#e8e9f3] tabular-nums">
          {compatibility != null ? `${compatibility}% Compatible` : '—'}
        </p>
        <p className="text-xs text-[#9CA3AF] mt-1">
          {compatibility != null
            ? `${compatibilityBandLabel(compatibility)} · based on ${compatibilityResult.evaluatedCount} of ${compatibilityResult.totalCount} factors`
            : 'Not enough shared details to compare yet.'}
        </p>
      </div>

      <div className="flex flex-col gap-3.5">
        {compatibilityResult.dimensions.map((item) => {
          const known = item.score != null;
          const barColor = item.status === 'strong'
            ? '#22C55E'
            : item.status === 'moderate'
              ? '#F59E0B'
              : item.status === 'low'
                ? '#EF4444'
                : '#D1D5DB';
          return (
            <div key={item.key}>
              <div className="flex justify-between mb-1.5 gap-3">
                <span className="text-sm text-[#7A5C20] dark:text-[#8b8fa8]">{item.label}</span>
                <span className="text-sm font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
                  {known ? `${item.score}%` : 'N/A'}
                </span>
              </div>
              <div className="h-2 bg-[#F7EFE6] dark:bg-[#2d3148] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${known ? item.score : 0}%`, background: barColor }}
                />
              </div>
              {item.detail && item.key !== 'preferences' ? (
                <p className="text-xs text-[#9CA3AF] mt-1 leading-relaxed">{item.detail}</p>
              ) : null}
            </div>
          );
        })}
      </div>

      <p className="text-[10px] text-[#9CA3AF] leading-relaxed">
        Indicative only, based on details both of you filled in. Factors left blank on
        either profile are marked N/A and excluded from the score. This is not a
        guarantee of marriage compatibility.
      </p>
    </div>
  );
}

function BloodStatusBlock({
  bloodGroup,
  healthBadge,
  myBloodGroup,
  myGender,
  theirBloodGroup,
  theirGender,
}) {
  const [advisoryOpen, setAdvisoryOpen] = useState(false);
  const statusLabel = healthBadge?.level === 'good'
    ? 'Compatible'
    : healthBadge?.label || 'Needs blood data';

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#F7EFE6] dark:bg-[#252a3f] px-4 py-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF] mb-2">
          Blood Group
        </p>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-2xl font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] tabular-nums">
            {bloodGroup || '—'}
          </p>
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${healthBadge?.bg || ''} ${healthBadge?.text || ''}`}>
            {statusLabel}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setAdvisoryOpen((v) => !v)}
          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
          aria-expanded={advisoryOpen}
        >
          {advisoryOpen ? 'Hide advisory' : 'View advisory'}
          <ChevronDown className={`w-4 h-4 transition-transform ${advisoryOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {advisoryOpen ? (
        <div className="flex flex-col gap-4">
          <ProfileTrustCallout variant="medical">
            {TRUST_RH_PLAIN}
          </ProfileTrustCallout>
          <BloodCompatibilitySection
            myBloodGroup={myBloodGroup}
            myGender={myGender}
            theirBloodGroup={theirBloodGroup}
            theirGender={theirGender}
            embedded
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Single Compatibility hub — Match %, Preferences, Kundali Milan, Blood/Rh.
 */
export function ProfileCompatibilityHub({
  activeTab = 'match',
  onTabChange,
  isOwnProfile = false,
  myProfile,
  profile,
  compatibility,
  compatibilityResult,
  kundali,
  kundaliLoading,
  kundaliError,
  healthBadge,
  onOpenBirthChart,
  InfoRow,
  fmt,
  cleanText,
}) {
  const tabs = isOwnProfile ? HUB_TABS_OWN : HUB_TABS_VIEWER;
  const safeTab = tabs.some((t) => t.id === activeTab) ? activeTab : tabs[0].id;

  return (
    <div className="flex flex-col gap-4">
      <HubTabBar tabs={tabs} active={safeTab} onChange={onTabChange} />

      {safeTab === 'match' ? (
        <MatchOverview
          myProfile={myProfile}
          compatibility={compatibility}
          compatibilityResult={compatibilityResult}
        />
      ) : null}

      {safeTab === 'kundali' ? (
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
                  <InfoRow label="Birth Place" value={cleanText(profile?.birthPlace)} />
                  <InfoRow label="Birth Name" value={cleanText(profile?.birthName)} />
                  <InfoRow label="Gotra" value={fmt(profile?.gotra, profile?.gotraOther)} />
                  <InfoRow label="Kuldevi" value={fmt(profile?.kuldevi, null)} />
                </div>
              ) : null}
              {onOpenBirthChart ? (
                <button
                  type="button"
                  onClick={onOpenBirthChart}
                  className="w-full min-h-[44px] rounded-xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] px-4 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
                >
                  Open full birth chart section →
                </button>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {safeTab === 'health' ? (
        <BloodStatusBlock
          bloodGroup={cleanText?.(profile?.bloodGroup) || profile?.bloodGroup}
          healthBadge={healthBadge}
          myBloodGroup={myProfile?.bloodGroup}
          myGender={myProfile?.candidateGender}
          theirBloodGroup={profile?.bloodGroup}
          theirGender={profile?.candidateGender}
        />
      ) : null}
    </div>
  );
}
