/**
 * Fixed action bar above the mobile bottom nav (community CRM).
 */
export function CommunityMobileStickyBar({ children }) {
  if (!children) return null;

  return (
    <div className="lg:hidden fixed inset-x-0 z-30 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] px-3 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-lg rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-lg px-2 py-2 flex items-center gap-2">
        {children}
      </div>
    </div>
  );
}
