import { MATCH_LIST_PHOTO_CLASS } from './matchProfileDisplay';

const shellBorder = 'border-[#E8DDD4] dark:border-[#2d3148]';
const surface = 'bg-white dark:bg-[#1c1f2e]';
const innerWell = 'bg-[#FDF8F3] dark:bg-[#252a3f]';

const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-[#2d3148]';
const boneSoft = 'animate-pulse bg-[#F0E7DE] dark:bg-[#252a3f]';

function Bone({ className = '' }) {
  return <div className={`${bone} ${className}`} aria-hidden="true" />;
}

function SoftBone({ className = '' }) {
  return <div className={`${boneSoft} ${className}`} aria-hidden="true" />;
}

/**
 * Mirrors MatchListRow — portrait photo, identity lines, action row.
 */
export function MatchListRowSkeleton() {
  return (
    <div
      className={`rounded-2xl border ${shellBorder} ${surface} p-4 space-y-4`}
      aria-hidden="true"
    >
      <div className="flex items-start gap-4">
        <Bone className={`${MATCH_LIST_PHOTO_CLASS} rounded-2xl shrink-0`} />
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <div className="flex items-center gap-2">
            <Bone className="h-7 w-[62%] max-w-[220px] rounded-lg" />
            <Bone className="h-7 w-7 rounded-full shrink-0" />
          </div>
          <Bone className="h-4 w-[75%] max-w-[260px] rounded-md" />
          <div className="flex items-center gap-1.5">
            <Bone className="h-4 w-4 rounded shrink-0" />
            <Bone className="h-4 w-[68%] max-w-[240px] rounded-md" />
          </div>
          <div className="flex items-center gap-1.5">
            <Bone className="h-4 w-4 rounded shrink-0" />
            <Bone className="h-4 w-[42%] max-w-[140px] rounded-md" />
          </div>
          <div className="flex items-center gap-1.5">
            <Bone className="h-2.5 w-2.5 rounded-full shrink-0" />
            <Bone className="h-4 w-20 rounded-md" />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <Bone className="h-12 w-12 rounded-full shrink-0" />
        <Bone className="h-12 w-12 rounded-full shrink-0" />
        <div className="flex items-center gap-2.5 flex-1 min-w-0 justify-end">
          <Bone className="h-12 flex-1 max-w-[7rem] rounded-full" />
          <Bone className="h-12 flex-1 max-w-[7rem] rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function MatchesListSkeleton({ count = 3 }) {
  return (
    <div
      className="space-y-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading matches"
    >
      {Array.from({ length: count }, (_, index) => (
        <MatchListRowSkeleton key={index} />
      ))}
    </div>
  );
}

function SectionTitleSkeleton() {
  return (
    <div className="flex items-center justify-between gap-2 px-0.5 mb-2.5">
      <Bone className="h-4 w-36 rounded-md" />
      <Bone className="h-3.5 w-14 rounded-md" />
    </div>
  );
}

function AttentionCardSkeleton() {
  return (
    <div className={`rounded-2xl border ${shellBorder} ${surface} p-4 flex items-center gap-4`}>
      <Bone className={`${MATCH_LIST_PHOTO_CLASS} rounded-2xl shrink-0`} />
      <div className="min-w-0 flex-1 space-y-2">
        <Bone className="h-6 w-[70%] max-w-[200px] rounded-lg" />
        <Bone className="h-4 w-[55%] max-w-[160px] rounded-md" />
      </div>
      <div className="flex flex-col gap-2 shrink-0">
        <Bone className="h-10 w-24 rounded-full" />
        <Bone className="h-10 w-24 rounded-full" />
      </div>
    </div>
  );
}

function ActivityRowSkeleton() {
  return (
    <div className="flex items-start gap-3 py-3">
      <Bone className="w-9 h-9 rounded-full shrink-0" />
      <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
        <Bone className="h-4 w-[88%] max-w-[280px] rounded-md" />
        <Bone className="h-3 w-16 rounded-md" />
      </div>
    </div>
  );
}

/**
 * Overview tab — hero, attention cards, recent activity.
 */
export function MatchesOverviewSkeleton() {
  return (
    <div
      className="space-y-5"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading matches overview"
    >
      <section className={`rounded-2xl border ${shellBorder} overflow-hidden ${innerWell}`}>
        <div className="flex items-stretch min-h-[132px]">
          <Bone className="w-[38%] max-w-[140px] shrink-0 rounded-none" />
          <div className="flex-1 min-w-0 px-4 py-4 flex flex-col justify-center gap-2">
            <Bone className="h-4 w-[78%] max-w-[220px] rounded-md" />
            <Bone className="h-3 w-full max-w-[260px] rounded-md" />
            <Bone className="h-3 w-[85%] max-w-[200px] rounded-md" />
            <Bone className="h-9 w-28 rounded-full mt-1" />
          </div>
        </div>
      </section>

      <section className={`rounded-2xl border ${shellBorder} ${surface} px-3.5 py-3 flex gap-3`}>
        <Bone className="w-9 h-9 rounded-full shrink-0" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Bone className="h-3.5 w-32 rounded-md" />
          <Bone className="h-3 w-full max-w-[240px] rounded-md" />
        </div>
      </section>

      <section>
        <SectionTitleSkeleton />
        <div className="space-y-2.5">
          <AttentionCardSkeleton />
          <AttentionCardSkeleton />
        </div>
      </section>

      <section>
        <SectionTitleSkeleton />
        <div className={`rounded-2xl border ${shellBorder} ${surface} px-3.5 py-1 divide-y divide-[#F0E7DE] dark:divide-[#2d3148]`}>
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
          <ActivityRowSkeleton />
        </div>
      </section>
    </div>
  );
}

export function MatchesStatusLineSkeleton() {
  return (
    <span
      className="inline-block h-3 w-28 rounded-md bg-[#E8DDD4] dark:bg-[#2d3148] animate-pulse"
      aria-hidden="true"
    />
  );
}
