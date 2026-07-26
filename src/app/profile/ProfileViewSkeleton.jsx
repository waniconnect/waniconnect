/**
 * Layout-shaped skeleton for Profile View (Phase 2 PWA feel).
 */
export function ProfileViewSkeleton() {
  return (
    <div className="flex min-h-[100dvh] bg-[#F8F9FB] dark:bg-[#141726]">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-[57px] shrink-0 border-b border-[#E5E7EB] dark:border-[#2d3148] bg-white dark:bg-[#1c1f2e] px-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#F3F4F6] dark:bg-[#2d3148] animate-pulse" />
          <div className="h-4 w-40 rounded bg-[#F3F4F6] dark:bg-[#2d3148] animate-pulse" />
        </div>
        <div className="flex-1 p-3 sm:p-6 pb-[max(5.5rem,calc(4.5rem+env(safe-area-inset-bottom)))]">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div
                className="rounded-none sm:-mx-0 -mx-3 sm:rounded-2xl bg-[#E5E7EB] dark:bg-[#2d3148] animate-pulse"
                style={{ aspectRatio: '3/4' }}
              />
              <div className="h-24 rounded-2xl bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] animate-pulse" />
              <div className="h-40 rounded-2xl bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] animate-pulse" />
            </div>
            <div className="lg:col-span-3 flex flex-col gap-4">
              <div className="h-28 rounded-2xl bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] animate-pulse" />
              <div className="h-48 rounded-2xl bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] animate-pulse" />
              <div className="h-64 rounded-2xl bg-white dark:bg-[#1c1f2e] border border-[#E5E7EB] dark:border-[#2d3148] animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
