/**
 * Layout-shaped skeleton for Profile View (Phase 2 PWA feel).
 */
import { PROFILE_PWA_TAB_NAV_HEIGHT } from './profilePwaChrome';

export function ProfileViewSkeleton({ showTabBar = false }) {
  const scrollBottom = showTabBar
    ? `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom) + 0.75rem)`
    : 'max(5.5rem, calc(4.5rem + env(safe-area-inset-bottom)))';

  return (
    <div className="flex min-h-[100dvh] bg-[#FDF8F3] dark:bg-[#141726]">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-[57px] shrink-0 border-b border-[#E8DDD4] dark:border-[#2d3148] bg-[#FDF8F3] dark:bg-[#1c1f2e] px-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#F7EFE6] dark:bg-[#2d3148] animate-pulse" />
          <div className="h-4 w-40 rounded bg-[#F7EFE6] dark:bg-[#2d3148] animate-pulse" />
        </div>
        <div
          className="flex-1 p-3 sm:p-6"
          style={{ paddingBottom: scrollBottom }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div
                className="rounded-none sm:-mx-0 -mx-3 sm:rounded-2xl bg-[#E8DDD4] dark:bg-[#2d3148] animate-pulse"
                style={{ aspectRatio: '3/4' }}
              />
              <div className="h-24 rounded-2xl bg-[#FDF8F3] dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] animate-pulse" />
              <div className="h-40 rounded-2xl bg-[#FDF8F3] dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] animate-pulse" />
            </div>
            <div className="lg:col-span-3 flex flex-col gap-4">
              <div className="h-28 rounded-2xl bg-[#FDF8F3] dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] animate-pulse" />
              <div className="h-48 rounded-2xl bg-[#FDF8F3] dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] animate-pulse" />
              <div className="h-64 rounded-2xl bg-[#FDF8F3] dark:bg-[#1c1f2e] border border-[#E8DDD4] dark:border-[#2d3148] animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
