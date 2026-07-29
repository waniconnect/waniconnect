import { useState } from 'react';
import { Check, X } from 'lucide-react';

function StatusIcon({ status }) {
  if (status === 'match') {
    return (
      <span
        className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 border-[#6B1428] dark:border-[#E8D5A3]"
        aria-label="Match"
      >
        <Check className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" strokeWidth={2.75} aria-hidden="true" />
      </span>
    );
  }
  if (status === 'info') {
    return null;
  }
  return (
    <span
      className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 border-[#D1D5DB] dark:border-[#4b5168]"
      aria-label="Not a match"
    >
      <X className="h-3.5 w-3.5 text-[#9CA3AF]" strokeWidth={2.5} aria-hidden="true" />
    </span>
  );
}

/** Shaadi-style: label + preference value on left, ✔/✖ on right. */
function PreferenceRow({ label, value, status, showStatus = true }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3 border-b border-[#E8DDD4] dark:border-[#2d3148] last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-[#9CA3AF] mb-0.5">{label}</p>
        <p className="text-base font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug break-words">
          {value || '—'}
        </p>
      </div>
      {showStatus ? <StatusIcon status={status} /> : null}
    </div>
  );
}

function PreferenceList({ rows, emptyHint, showStatus = true }) {
  if (!rows?.length) {
    return <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] py-2">{emptyHint}</p>;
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
        />
      ))}
    </div>
  );
}

function PillTabs({ active, onChange, alignmentSummary, expectationSummary }) {
  const tabs = [
    { id: 'alignment', label: 'Profile Fit', hint: alignmentSummary },
    { id: 'expectations', label: 'Looking for', hint: expectationSummary },
  ];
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
                : 'bg-[#F7EFE6] dark:bg-[#252a3f] text-[#374151] dark:text-[#b8bcd0] border border-[#E8DDD4] dark:border-[#2d3148]'
            }`}
          >
            {tab.label}
            {tab.hint ? <span className="ml-1.5 opacity-80 tabular-nums">{tab.hint}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function fitSummaryLine(summary) {
  if (!summary?.total) return null;
  const { matched, total, fitDirection } = summary;
  if (fitDirection === 'theirs') {
    return `You match ${matched}/${total} of their preferences`;
  }
  if (fitDirection === 'yours') {
    return `They match ${matched}/${total} of your preferences`;
  }
  return `${matched}/${total} matched`;
}

/**
 * Preferences sheet — Shaadi-style preference checklist.
 */
export function ProfilePreferenceMatchSection({
  matchData,
  isOwnProfile = false,
}) {
  const [activePill, setActivePill] = useState('alignment');
  const {
    summary,
    alignmentRows,
    expectationRows,
    expectationCompare,
    statedRows,
  } = matchData || {};

  const expRows = (expectationRows?.length
    ? expectationRows
    : (statedRows || []).filter((r) => r.id !== 'pref-notes')
  ).map((r) => ({
    id: r.id,
    label: r.label,
    value: r.value ?? r.yours ?? r.label,
    status: r.status || 'info',
  }));

  if (!isOwnProfile && !summary?.hasViewer) {
    return (
      <p className="text-sm text-[#7A5C20] dark:text-[#8b8fa8]">
        Complete your own profile to see Preferences against this person.
      </p>
    );
  }

  const alignHint = summary?.total > 0 ? `${summary.matched}/${summary.total}` : '';
  const expHint = summary?.expectationTotal > 0
    ? `${summary.expectationMatched || 0}/${summary.expectationTotal}`
    : '';
  const headline = !isOwnProfile ? fitSummaryLine(summary) : null;

  const alignmentPanel = (
    <PreferenceList
      rows={alignmentRows}
      showStatus={!isOwnProfile}
      emptyHint={
        isOwnProfile
          ? 'Set Profile Fit criteria in Edit Profile.'
          : 'No partner preference criteria set yet.'
      }
    />
  );

  const expectationsPanel = (
    <div>
      <PreferenceList
        rows={expRows}
        showStatus={!isOwnProfile}
        emptyHint="No stated preferences yet."
      />
      {expectationCompare?.notesTheirs ? (
        <p className="mt-2 text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-pre-wrap">
          {expectationCompare.notesTheirs}
        </p>
      ) : null}
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      {headline ? (
        <p className="text-center text-base font-semibold text-[#374151] dark:text-[#e8e9f3] leading-snug">
          {headline}
        </p>
      ) : null}

      <PillTabs
        active={activePill}
        onChange={setActivePill}
        alignmentSummary={alignHint}
        expectationSummary={expHint}
      />

      <div className="rounded-xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#1c1f2e] px-4">
        {activePill === 'alignment' ? alignmentPanel : expectationsPanel}
      </div>
    </div>
  );
}

export function ProfilePreferenceMatchTeaser({ summary, onJump }) {
  const headline = fitSummaryLine(summary);
  const exp = summary?.expectationTotal > 0
    ? `${summary.expectationMatched || 0}/${summary.expectationTotal} looking for`
    : null;

  if (!summary?.hasViewer || (!headline && !exp)) {
    return (
      <article className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-1">Preferences</p>
        <p className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">Set preferences to see fit.</p>
        {onJump ? (
          <button type="button" onClick={onJump} className="mt-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
            View preferences
          </button>
        ) : null}
      </article>
    );
  }

  return (
    <article className="rounded-2xl border border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#252a3f] p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-1">Preferences</p>
      <p className="text-lg font-semibold text-[#1A1A1A] dark:text-[#e8e9f3] leading-snug">
        {headline || exp}
      </p>
      {headline && exp ? (
        <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF]">{exp}</p>
      ) : null}
      {onJump ? (
        <button type="button" onClick={onJump} className="mt-2 text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
          See preference details
        </button>
      ) : null}
    </article>
  );
}
