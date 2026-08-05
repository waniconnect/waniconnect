import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Minus, User, X } from 'lucide-react';
import { OwnProfileFillCue } from './OwnProfileFillCue';
import { buildLifestyleHobbyMatches } from './compatibility';
import { sectionDomId } from './profileViewLayout';
import { PROFILE_SECTION_TITLE_CLASS, PROFILE_SECTION_CARD_CLASS, PROFILE_SHEET_SECTION_CLASS } from './profileTypography';
import { buildLifestyleFactRows } from './ProfileCandidateDetailsCard';
import { profileValueLabel } from './profileValueLabel';

function cleanText(value) {
  const text = String(value ?? '').trim();
  return text || null;
}

function possessivePronoun(gender, t) {
  const g = String(gender || '').trim().toLowerCase();
  if (g === 'female' || g === 'f') return t('profileView.preferences.pronounHer');
  if (g === 'male' || g === 'm') return t('profileView.preferences.pronounHis');
  return t('profileView.preferences.pronounTheir');
}

function StatusIcon({ status, t }) {
  if (status === 'match') {
    return (
      <span
        className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-white"
        aria-label={t('profileView.preferences.matchAria')}
      >
        <Check className="h-4 w-4" strokeWidth={2.75} aria-hidden="true" />
      </span>
    );
  }
  if (status === 'info' || status === 'unknown') {
    return (
      <span
        className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center text-[#9CA3AF]"
        aria-label={t('profileView.preferences.notComparedAria')}
      >
        <Minus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
      </span>
    );
  }
  return (
    <span
      className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 border-[#D1D5DB] dark:border-border"
      aria-label={t('profileView.preferences.notMatchAria')}
    >
      <X className="h-3.5 w-3.5 text-[#9CA3AF]" strokeWidth={2.5} aria-hidden="true" />
    </span>
  );
}

function AvatarRing({ src, alt, className = '' }) {
  return (
    <div
      className={`relative h-[4.75rem] w-[4.75rem] sm:h-[5.25rem] sm:w-[5.25rem] rounded-full bg-white dark:bg-[#1A1A1A] p-[3px] shadow-[0_2px_10px_rgba(0,0,0,0.08)] ${className}`.trim()}
    >
      <div className="h-full w-full rounded-full overflow-hidden bg-[#F3EDE6] dark:bg-[#2A2226] border border-[#E8DDD4] dark:border-border">
        {src ? (
          <img src={src} alt={alt || ''} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[#9CA3AF]">
            <User className="w-8 h-8" aria-hidden="true" strokeWidth={1.75} />
          </span>
        )}
      </div>
    </div>
  );
}

/** Shaadi-style: preference label/value left, match status right. */
function PreferenceRow({ label, value, status, showStatus = true, t }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5 border-b border-[#E8DDD4] dark:border-border last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF] mb-0.5">
          {label}
        </p>
        <p className="text-[1.05rem] font-semibold text-foreground leading-snug break-words">
          {value || '—'}
        </p>
      </div>
      {showStatus ? (
        <div className="flex-shrink-0 w-10 flex justify-center">
          <StatusIcon status={status} t={t} />
        </div>
      ) : null}
    </div>
  );
}

function PreferenceList({ rows, emptyHint, emptyAction = null, showStatus = true, t }) {
  if (!rows?.length) {
    if (emptyAction) {
      return (
        <div className="py-2">
          <OwnProfileFillCue hint={emptyHint || t('profileView.preferences.notFilledYet')} onEdit={emptyAction} />
        </div>
      );
    }
    return <p className="text-sm text-muted-foreground py-3">{emptyHint}</p>;
  }
  return (
    <div>
      {rows.map((row) => (
        <PreferenceRow
          key={row.id}
          label={row.label}
          value={row.value}
          status={row.status}
          showStatus={showStatus && row.status !== 'info'}
          t={t}
        />
      ))}
    </div>
  );
}

function PillTabs({ active, onChange, tabs }) {
  return (
    <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
      {tabs.map((tab) => {
        const selected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`flex-shrink-0 min-h-[36px] px-3 rounded-full text-sm font-semibold transition-colors ${
              selected
                ? 'bg-[#6B1428] dark:bg-[#E8D5A3] text-white dark:text-[#6B1428]'
                : 'bg-[#F7EFE6] dark:bg-muted text-[#374151] dark:text-muted-foreground border border-[#E8DDD4] dark:border-border'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

function fitSummaryLine(summary, pronoun, t) {
  if (!summary?.total) return null;
  const { matched, total, fitDirection } = summary;
  if (fitDirection === 'theirs') {
    return t('profileView.preferences.meetTheirs', { matched, total, pronoun });
  }
  if (fitDirection === 'yours') {
    return t('profileView.preferences.meetYours', { matched, total });
  }
  return t('profileView.preferences.matchedFraction', { matched, total });
}

function onlyMatches(rows) {
  return (rows || []).filter((r) => r?.status === 'match');
}

function localizePreferenceRow(row, t) {
  if (!row) return row;
  const valueGroup = row.valueGroup || row.group || null;
  const localizedValue = valueGroup
    ? profileValueLabel(t, valueGroup, row.value)
    : (row.id?.startsWith('ls-')
      ? profileValueLabel(t, row.id.replace('ls-', ''), row.value)
      : row.id?.startsWith('hobby')
        ? profileValueLabel(t, 'hobby', row.value)
        : profileValueLabel(t, 'expectation', row.value));
  return {
    ...row,
    value: localizedValue || row.value,
  };
}

/**
 * Preferences & lifestyle — Profile fit, Looking for, Lifestyle, Hobbies.
 * When browsing: show only matching rows (prefs + shared lifestyle/hobbies).
 */
export function ProfilePreferenceMatchSection({
  matchData,
  profile = null,
  viewerProfile = null,
  isOwnProfile = false,
  firstName = null,
  gender = null,
  profilePhotoUrl = null,
  viewerPhotoUrl = null,
  showLifestyleInterests = true,
  onEditPartner = null,
  onEditLifestyle = null,
  className = '',
  flush = false,
}) {
  const { t } = useTranslation();
  const {
    summary,
    alignmentRows,
    expectationRows,
    expectationCompare,
    statedRows,
  } = matchData || {};

  const browsing = !isOwnProfile && Boolean(summary?.hasViewer || viewerProfile);
  const sharedLifestyle = browsing
    ? buildLifestyleHobbyMatches(viewerProfile, profile)
    : { lifestyleRows: [], hobbyRows: [] };

  const ownLifestyleRows = showLifestyleInterests ? buildLifestyleFactRows(profile, t) : [];
  const ownHobbyLabels = showLifestyleInterests && Array.isArray(profile?.hobbies)
    ? profile.hobbies.filter(Boolean)
    : [];

  const lifestyleRows = (browsing
    ? (showLifestyleInterests ? sharedLifestyle.lifestyleRows : [])
    : ownLifestyleRows
  ).map((row) => localizePreferenceRow(row, t));
  const hobbyRows = (browsing
    ? (showLifestyleInterests ? sharedLifestyle.hobbyRows : [])
    : ownHobbyLabels.map((h, i) => ({
      id: `hobby-own-${i}`,
      label: t('profileView.preferences.hobbyLabel'),
      value: h,
      status: 'info',
    }))
  ).map((row) => localizePreferenceRow({ ...row, label: row.label || t('profileView.preferences.hobbyLabel') }, t));

  const prefRows = (browsing ? onlyMatches(alignmentRows) : (alignmentRows || [])).map((r) => localizePreferenceRow(r, t));
  const expRowsRaw = (expectationRows?.length
    ? expectationRows
    : (statedRows || []).filter((r) => r.id !== 'pref-notes')
  ).map((r) => ({
    id: r.id,
    label: r.label,
    value: r.value ?? r.yours ?? r.label,
    status: r.status || 'info',
  }));
  const expRows = (browsing ? onlyMatches(expRowsRaw) : expRowsRaw).map((r) => localizePreferenceRow(r, t));

  const showPrefCompare = isOwnProfile || Boolean(summary?.hasViewer);
  const showPillBar = showPrefCompare
    || lifestyleRows.length > 0
    || hobbyRows.length > 0
    || (isOwnProfile && showLifestyleInterests)
    || (browsing && showLifestyleInterests);

  const defaultPill = showPrefCompare
    ? 'alignment'
    : (lifestyleRows.length ? 'lifestyle' : (hobbyRows.length ? 'hobbies' : 'alignment'));
  const [activePill, setActivePill] = useState(defaultPill);

  const displayName = cleanText(firstName) || t('profileView.preferences.pronounTheir');
  const pronoun = possessivePronoun(gender, t);
  const sectionTitle = t('profileView.preferences.title');
  const meetLine = !isOwnProfile ? fitSummaryLine(summary, pronoun, t) : null;

  const pillTabs = [
    ...(showPrefCompare
      ? [
          { id: 'alignment', label: t('profileView.preferences.preferences') },
          { id: 'expectations', label: t('profileView.preferences.lookingFor') },
        ]
      : []),
    ...(showLifestyleInterests
      ? [
          { id: 'lifestyle', label: t('profileView.preferences.lifestyle') },
          { id: 'hobbies', label: t('profileView.preferences.hobbies') },
        ]
      : []),
  ];

  const pillTitles = {
    alignment: t('profileView.preferences.preferences'),
    expectations: t('profileView.preferences.lookingFor'),
    lifestyle: t('profileView.preferences.lifestyle'),
    hobbies: t('profileView.preferences.hobbies'),
  };

  const safeActivePill = pillTabs.some((t) => t.id === activePill)
    ? activePill
    : (pillTabs[0]?.id || 'lifestyle');

  // Browse mode: always show Match column (prefs + shared lifestyle/hobbies).
  const showMatchColumn = browsing;

  const alignmentPanel = (
    <PreferenceList
      rows={prefRows}
      showStatus={showMatchColumn}
      emptyHint={
        isOwnProfile
          ? t('profileView.preferences.emptySetLookingFor')
          : browsing
            ? t('profileView.preferences.emptyNoMatchingPrefs')
            : t('profileView.preferences.emptyNoPartnerCriteria')
      }
      emptyAction={isOwnProfile ? onEditPartner : null}
      t={t}
    />
  );

  const expectationsPanel = (
    <div>
      <PreferenceList
        rows={expRows}
        showStatus={showMatchColumn}
        emptyHint={
          isOwnProfile
            ? t('profileView.preferences.emptyAddLookingFor')
            : browsing
              ? t('profileView.preferences.emptyNoSharedPrefs')
              : t('profileView.preferences.emptyNoStatedPrefs')
        }
        emptyAction={isOwnProfile ? onEditPartner : null}
        t={t}
      />
      {!browsing && expectationCompare?.notesTheirs ? (
        <p className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap">
          {expectationCompare.notesTheirs}
        </p>
      ) : null}
    </div>
  );

  const lifestylePanel = (
    <PreferenceList
      rows={lifestyleRows}
      showStatus={showMatchColumn}
      emptyHint={
        isOwnProfile
          ? t('profileView.preferences.emptyAddLifestyle')
          : browsing
            ? t('profileView.preferences.emptyNoSharedLifestyle')
            : t('profileView.preferences.emptyNoLifestyle')
      }
      emptyAction={isOwnProfile ? onEditLifestyle : null}
      t={t}
    />
  );

  const hobbiesPanel = (
    <PreferenceList
      rows={hobbyRows}
      showStatus={showMatchColumn}
      emptyHint={
        isOwnProfile
          ? t('profileView.preferences.emptyAddHobbies')
          : browsing
            ? t('profileView.preferences.emptyNoSharedHobbies')
            : t('profileView.preferences.emptyNoHobbies')
      }
      emptyAction={isOwnProfile ? onEditLifestyle : null}
      t={t}
    />
  );

  const leftPhoto = profilePhotoUrl;
  const rightPhoto = isOwnProfile ? profilePhotoUrl : viewerPhotoUrl;

  const panel =
    safeActivePill === 'expectations' ? expectationsPanel
      : safeActivePill === 'lifestyle' ? lifestylePanel
        : safeActivePill === 'hobbies' ? hobbiesPanel
          : alignmentPanel;

  return (
    <section
      id={sectionDomId('preferences')}
      data-profile-section="preferences"
      data-profile-story-shell="preferences"
      className={`${flush ? PROFILE_SHEET_SECTION_CLASS : PROFILE_SECTION_CARD_CLASS} ${className}`.trim()}
    >
      <div className="flex flex-col items-center text-center mb-5">
        <div className="relative flex items-center justify-center h-[5.5rem] sm:h-[6rem] mb-4" aria-hidden={!leftPhoto && !rightPhoto}>
          <AvatarRing
            src={leftPhoto}
            alt={displayName}
            className="relative z-[1] -mr-3"
          />
          <AvatarRing
            src={rightPhoto}
            alt={isOwnProfile ? displayName : t('profileView.preferences.youAlt')}
            className="relative z-[2] -ml-3"
          />
        </div>

        <h2 className={`${PROFILE_SECTION_TITLE_CLASS} max-w-[20rem]`}>
          {sectionTitle}
        </h2>
        {meetLine ? (
          <p className="mt-1.5 text-sm font-medium text-[#6B5344] dark:text-muted-foreground">
            {meetLine}
          </p>
        ) : null}
        {!isOwnProfile && !summary?.hasViewer ? (
          <p className="mt-1.5 text-sm font-medium text-[#6B5344] dark:text-muted-foreground">
            {t('profileView.preferences.completeProfileHint')}
          </p>
        ) : null}
      </div>

      {showPillBar ? (
        <div className="flex flex-col gap-3">
          <PillTabs
            active={safeActivePill}
            onChange={setActivePill}
            tabs={pillTabs}
          />

          <div className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-white/70 dark:bg-[#141414] px-4 pt-3 pb-1">
            <div className="flex items-end justify-between gap-3 pb-2 border-b border-[#E8DDD4] dark:border-border">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9CA3AF]">
                {pillTitles[safeActivePill] || t('profileView.preferences.lifestyle')}
              </p>
              {showMatchColumn ? (
                <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#9CA3AF] text-center w-10">
                  {t('profileView.preferences.match')}
                </p>
              ) : null}
            </div>
            {panel}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function ProfilePreferenceMatchTeaser({ summary, onJump }) {
  const { t } = useTranslation();
  const headline = fitSummaryLine(summary, t('profileView.preferences.pronounTheir'), t);
  const exp = summary?.expectationTotal > 0
    ? t('profileView.preferences.lookingForFraction', {
      matched: summary.expectationMatched || 0,
      total: summary.expectationTotal,
    })
    : null;

  if (!summary?.hasViewer || (!headline && !exp)) {
    return (
      <article className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-4">
        <p className={`${PROFILE_SECTION_TITLE_CLASS} mb-3`}>{t('profileView.preferences.teaserTitle')}</p>
        <p className="text-sm font-medium text-muted-foreground">{t('profileView.preferences.teaserSetPrefs')}</p>
        {onJump ? (
          <button type="button" onClick={onJump} className="mt-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
            {t('profileView.preferences.teaserViewPrefs')}
          </button>
        ) : null}
      </article>
    );
  }

  return (
    <article className="rounded-2xl border border-[#E8DDD4] dark:border-border bg-[#FDF8F3] dark:bg-muted p-4">
      <p className={`${PROFILE_SECTION_TITLE_CLASS} mb-3`}>{t('profileView.preferences.teaserTitle')}</p>
      <p className="text-lg font-semibold text-foreground leading-snug">
        {headline || exp}
      </p>
      {headline && exp ? (
        <p className="mt-1 text-sm text-muted-foreground">{exp}</p>
      ) : null}
      {onJump ? (
        <button type="button" onClick={onJump} className="mt-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
          {t('profileView.preferences.teaserSeeDetails')}
        </button>
      ) : null}
    </article>
  );
}
