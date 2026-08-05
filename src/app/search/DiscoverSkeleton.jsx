import { useTranslation } from 'react-i18next';

const bone = 'animate-pulse bg-[#E8DDD4] dark:bg-elevated';
const boneSoft = 'animate-pulse bg-[#F0E7DE] dark:bg-muted';

function Bone({ className = '' }) {
  return <div className={`${bone} ${className}`} aria-hidden="true" />;
}

function SoftBone({ className = '' }) {
  return <div className={`${boneSoft} ${className}`} aria-hidden="true" />;
}

/**
 * Single Discover glance card placeholder — mirrors DiscoverGlanceCard feed layout.
 */
export function DiscoverGlanceSkeleton() {
  return (
    <article
      data-discover-glance="skeleton"
      className="relative w-full h-full shrink-0 flex flex-col overflow-hidden bg-background px-4 pt-2 pb-1.5"
      aria-hidden="true"
    >
      <div className="relative w-full flex-1 min-h-[160px] overflow-hidden rounded-[22px] shadow-[0_10px_32px_rgba(74,13,28,0.06)] dark:shadow-[0_10px_32px_rgba(0,0,0,0.28)]">
        <Bone className="absolute inset-0 rounded-[22px]" />
        <SoftBone className="absolute top-3 left-3 h-7 w-14 rounded-full" />
        <SoftBone className="absolute bottom-3 left-3 h-7 w-24 rounded-full" />
        <SoftBone className="absolute bottom-3 right-3 h-7 w-12 rounded-full" />
      </div>

      <div className="shrink-0 mt-2.5 space-y-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bone className="h-8 w-[58%] max-w-[240px] rounded-lg" />
          <Bone className="h-8 w-8 rounded-full shrink-0" />
        </div>
        <div className="flex items-center gap-2">
          <Bone className="h-4 w-4 rounded shrink-0" />
          <Bone className="h-4 w-[72%] max-w-[280px] rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Bone className="h-4 w-4 rounded shrink-0" />
          <Bone className="h-4 w-[48%] max-w-[180px] rounded-md" />
        </div>
      </div>

      <div className="shrink-0 mt-2 flex items-center justify-between gap-3">
        <Bone className="h-11 w-11 sm:h-12 sm:w-12 rounded-full shrink-0" />
        <div className="flex items-center gap-2.5 min-w-0 flex-1 justify-end">
          <Bone className="h-11 w-11 sm:h-12 sm:w-12 rounded-full shrink-0" />
          <Bone className="h-11 sm:h-12 flex-1 max-w-[220px] rounded-full" />
        </div>
      </div>
    </article>
  );
}

/**
 * Full Discover feed loading state for Search.jsx snap pane.
 */
export function DiscoverFeedSkeleton({ isCompact = false, snapPaneHeight = 0 }) {
  const { t } = useTranslation();
  return (
    <div
      className={`mx-auto w-full shrink-0 snap-start snap-always ${isCompact ? '' : 'max-w-[520px]'}`}
      style={{ height: snapPaneHeight > 0 ? snapPaneHeight : '100%' }}
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={t('discover.loadingProfiles')}
    >
      <DiscoverGlanceSkeleton />
    </div>
  );
}
