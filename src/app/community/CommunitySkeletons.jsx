import { Skeleton } from '../components/ui/skeleton';

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
        </div>
      </div>
    </div>
  );
}

export function CommunityDashboardStatsSkeleton() {
  return (
    <div
      className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading dashboard stats"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CommunityReferralCardSkeleton() {
  return (
    <div className="p-4 space-y-3 border-b border-border last:border-b-0" aria-hidden="true">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Skeleton className="h-5 w-32 max-w-[60%]" />
          <Skeleton className="h-5 w-5 rounded" />
        </div>
        <div className="flex gap-1.5 shrink-0">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-9 w-16 rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-3 w-full max-w-[240px]" />
      <Skeleton className="h-2 w-full rounded-full" />
    </div>
  );
}

export function CommunityReferralsListSkeleton({ count = 4 }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" aria-label="Loading referrals">
      {Array.from({ length: count }, (_, i) => (
        <CommunityReferralCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CommunityPipelineSkeleton() {
  return (
    <div
      className="flex gap-3 overflow-x-auto pb-2"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading pipeline"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="min-w-[220px] flex-1 max-w-sm rounded-2xl border border-border bg-card p-3 space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-6" />
          </div>
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function CommunityMatchCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-2" aria-hidden="true">
      <div className="flex justify-between gap-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-8" />
      </div>
      <Skeleton className="h-3 w-full max-w-[200px]" />
      <Skeleton className="h-3 w-full max-w-[160px]" />
    </div>
  );
}

export function CommunityMatchGridSkeleton({ count = 6 }) {
  return (
    <div
      className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading match profiles"
    >
      {Array.from({ length: count }, (_, i) => (
        <CommunityMatchCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CommunityProfileSkeleton() {
  return (
    <div
      className="w-full max-w-5xl mx-auto space-y-5"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading profile"
    >
      <div className="flex justify-end gap-2">
        <Skeleton className="h-9 w-24 rounded-xl" />
        <Skeleton className="h-9 w-36 rounded-xl" />
      </div>
      <div className="bg-card rounded-2xl border border-border p-5">
        <div className="flex items-center gap-4">
          <Skeleton className="w-20 h-20 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-48 max-w-full" />
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <Skeleton className="h-11 w-full rounded-none" />
        <div className="p-5 grid sm:grid-cols-2 gap-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </div>
    </div>
  );
}
