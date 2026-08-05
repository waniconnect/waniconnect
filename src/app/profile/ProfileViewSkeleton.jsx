/**
 * Layout-shaped skeleton for Profile View — matches compact PWA (no static header)
 * and desktop web chrome.
 */
import { PROFILE_PWA_TAB_NAV_HEIGHT } from './profilePwaChrome';

const pulse = 'animate-pulse bg-[#E8DDD4] dark:bg-elevated';
const frostCircle =
  'w-12 h-12 rounded-full bg-black/25 backdrop-blur-md animate-pulse flex-shrink-0';

function CompactProfileSkeleton({ showTabBar = false, isOwnPreview = false }) {
  const scrollBottom = showTabBar
    ? `calc(${PROFILE_PWA_TAB_NAV_HEIGHT} + env(safe-area-inset-bottom) + 0.75rem)`
    : 'max(8.5rem, calc(6.5rem + env(safe-area-inset-bottom)))';

  return (
    <div className="flex min-h-[100dvh] max-h-[100dvh] overflow-hidden bg-[#F7F3EE] dark:bg-background">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div
          className="flex-1 overflow-y-auto overscroll-y-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          style={{ paddingBottom: scrollBottom }}
          aria-hidden="true"
        >
          {/* Full-bleed photo hero (chrome lives on the image — no top app header) */}
          <div className="relative" style={{ aspectRatio: '3 / 3.85' }}>
            <div className={`absolute inset-0 ${pulse}`} />
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/40 via-black/15 to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
              <div className="flex items-center gap-2">
                <div className={frostCircle} />
              </div>
              <div className="flex items-center gap-2.5">
                <div className={frostCircle} />
                {isOwnPreview ? null : <div className={frostCircle} />}
              </div>
            </div>
          </div>

          {/* Overlapping identity / glance sheet */}
          <div className="relative z-[1] -mt-10 mx-0 rounded-t-[28px] rounded-b-[28px] bg-white dark:bg-card shadow-[0_-12px_40px_rgba(0,0,0,0.12)] px-5 pt-6 pb-8 flex flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`h-7 flex-1 max-w-[14rem] rounded-md ${pulse}`} />
                <div className={`w-5 h-5 rounded-full flex-shrink-0 ${pulse}`} />
              </div>
              <div className={`h-7 w-36 rounded-full ${pulse}`} />
              <div className={`h-4 w-48 rounded ${pulse}`} />
              <div className={`h-4 w-40 rounded ${pulse}`} />
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#E8DDD4] dark:divide-border border-t border-[#E8DDD4] dark:border-border pt-4 text-center">
              {[0, 1, 2].map((i) => (
                <div key={i} className="px-2 flex flex-col items-center gap-1.5 py-1">
                  <div className={`h-5 w-14 rounded ${pulse}`} />
                  <div className={`h-3 w-10 rounded ${pulse}`} />
                </div>
              ))}
            </div>

            <div className={`h-28 rounded-2xl ${pulse}`} />
            <div className={`h-40 rounded-2xl ${pulse}`} />
            <div className={`h-52 rounded-2xl ${pulse}`} />
          </div>
        </div>
      </div>

      {/* FAB placeholders when viewing someone else (preview uses tab bar instead) */}
      {!showTabBar ? (
        <div
          className="fixed inset-x-0 z-30 px-4 pointer-events-none flex justify-end"
          style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="flex flex-col items-center gap-3">
            <div className={`w-16 h-16 rounded-full ${pulse}`} />
            <div className={`w-14 h-14 rounded-full ${pulse}`} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function DesktopProfileSkeleton() {
  return (
    <div className="flex min-h-[100dvh] bg-[#F7F3EE] dark:bg-background">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="min-h-[57px] shrink-0 border-b border-[#E8DDD4] dark:border-border bg-card px-4 sm:px-6 flex items-center gap-3 pt-[env(safe-area-inset-top)]">
          <div className={`w-9 h-9 rounded-full ${pulse}`} />
          <div className={`h-4 w-40 rounded ${pulse}`} />
        </div>
        <div className="flex-1 p-3 sm:p-6 pb-[max(8rem,calc(6.5rem+env(safe-area-inset-bottom)))]">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
            <div className="lg:col-span-2 flex flex-col gap-4">
              <div className={`rounded-none sm:rounded-2xl -mx-3 sm:mx-0 ${pulse}`} style={{ aspectRatio: '3/4' }} />
              <div className={`h-24 rounded-2xl border border-[#E8DDD4] dark:border-border bg-card ${pulse}`} />
              <div className={`h-40 rounded-2xl border border-[#E8DDD4] dark:border-border bg-card ${pulse}`} />
            </div>
            <div className="lg:col-span-3 flex flex-col gap-4">
              <div className={`h-28 rounded-2xl border border-[#E8DDD4] dark:border-border bg-card ${pulse}`} />
              <div className={`h-48 rounded-2xl border border-[#E8DDD4] dark:border-border bg-card ${pulse}`} />
              <div className={`h-64 rounded-2xl border border-[#E8DDD4] dark:border-border bg-card ${pulse}`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * @param {object} props
 * @param {boolean} [props.compact] — PWA / compact layout (no static top header)
 * @param {boolean} [props.showTabBar] — own profile preview: room for AppNavbar
 * @param {boolean} [props.isOwnPreview] — own preview chrome (edit/settings vs back/shortlist)
 */
export function ProfileViewSkeleton({
  compact = true,
  showTabBar = false,
  isOwnPreview = false,
}) {
  if (compact) {
    return (
      <CompactProfileSkeleton
        showTabBar={showTabBar}
        isOwnPreview={isOwnPreview || showTabBar}
      />
    );
  }
  return <DesktopProfileSkeleton />;
}
