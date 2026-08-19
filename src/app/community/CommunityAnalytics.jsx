import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  BarChart3,
  TrendingUp,
  Users,
  AlertTriangle,
  Clock,
  RefreshCw,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import { getCommunityAnalytics } from '../../services/communityService';
import { useCommunityLayout } from './communityLayoutContext';
import { CommunityEmptyState } from './CommunityEmptyState';
import { CommunityDashboardStatsSkeleton } from './CommunitySkeletons';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';

const CRM_LABELS = {
  NEW: 'New',
  CONTACTED: 'Contacted',
  PROFILE_IN_PROGRESS: 'In progress',
  READY_TO_MATCH: 'Ready',
  ON_HOLD: 'On hold',
  CLOSED: 'Closed',
};

const SOURCE_LABELS = {
  SIGNUP_REF: 'Referral link signup',
  CRM_MANUAL: 'CRM manual add',
  JOIN_LINK: 'Link visit',
};

function StatCard({ icon: Icon, label, value, sub, color = 'var(--brand)' }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}18`, color }}
        >
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground font-medium">{label}</p>
          <p className="text-2xl font-bold tabular-nums mt-0.5">{value ?? '—'}</p>
          {sub ? <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p> : null}
        </div>
      </div>
    </div>
  );
}

function BucketBar({ label, value, total, color }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums">{value} ({pct}%)</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function CommunityAnalyticsScreen() {
  const navigate = useNavigate();
  const { online, features } = useCommunityLayout();
  const [days, setDays] = useState('30');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(() => {
    if (features?.analytics === false) return Promise.resolve();
    setLoading(true);
    setLoadError(false);
    return getCommunityAnalytics({ days: Number(days) })
      .then(setData)
      .catch(() => {
        setLoadError(true);
        toast.error('Failed to load analytics');
      })
      .finally(() => setLoading(false));
  }, [days, features?.analytics]);

  useEffect(() => {
    load();
  }, [load]);

  const bucketTotal = useMemo(() => {
    if (!data?.completionBuckets) return 0;
    const b = data.completionBuckets;
    return (b.low || 0) + (b.medium || 0) + (b.high || 0) + (b.unknown || 0);
  }, [data]);

  const crmEntries = useMemo(() => {
    if (!data?.crmStatusCounts) return [];
    return Object.entries(data.crmStatusCounts).sort((a, b) => b[1] - a[1]);
  }, [data]);

  if (features && features.analytics === false) {
    return <Navigate to="/community" replace />;
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 pb-24 lg:pb-8 text-foreground">
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold inline-flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Community performance
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Partner-specific metrics for {data?.groupName || 'your community'} — profile funnel, interests, and introductions.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger className="h-10 w-[130px] text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <button
            type="button"
            onClick={load}
            className="h-10 w-10 rounded-xl border border-border inline-flex items-center justify-center hover:bg-muted/40"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {loading && !data ? (
        <CommunityDashboardStatsSkeleton />
      ) : loadError ? (
        <CommunityEmptyState
          icon={AlertTriangle}
          title="Could not load analytics"
          description={online ? 'Tap retry to reload.' : 'You appear to be offline.'}
          actionLabel="Retry"
          onAction={load}
          offline={!online}
        />
      ) : data ? (
        <>
          {data.partnerPerformance && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <StatCard icon={Users} label="Profiles contributed" value={data.partnerPerformance.profilesContributed} color="var(--brand)" />
                <StatCard icon={UserCheck} label="Active" value={data.partnerPerformance.active} color="hsl(var(--chart-2))" />
                <StatCard icon={TrendingUp} label="Profiles viewed" value={data.partnerPerformance.profileViews} color="hsl(var(--chart-4))" />
                <StatCard icon={Heart} label="Successful matches" value={data.partnerPerformance.successfulMatches} color="hsl(var(--chart-5))" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <StatCard icon={Heart} label="Interests received" value={data.partnerPerformance.interestsReceived} />
                <StatCard icon={Heart} label="Interests sent" value={data.partnerPerformance.interestsSent} />
                <StatCard icon={UserCheck} label="Verified" value={data.partnerPerformance.verified} />
                <StatCard icon={Clock} label="Introductions" value={data.partnerPerformance.introductions} />
              </div>
              {data.partnerPerformance.profileFunnel?.length > 0 && (
                <section className="rounded-2xl border bg-card p-5 shadow-sm">
                  <h2 className="text-sm font-semibold mb-4">Profile funnel</h2>
                  <div className="space-y-3">
                    {data.partnerPerformance.profileFunnel.map((step, i, arr) => (
                      <div key={step.stage}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{step.stage}</span>
                          <span className="font-bold tabular-nums">{step.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{
                              width: `${arr[0]?.count ? Math.round((step.count / arr[0].count) * 100) : 0}%`,
                            }}
                          />
                        </div>
                        {i < arr.length - 1 && (
                          <p className="text-center text-muted-foreground text-xs py-0.5">↓</p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {(data.alerts?.staleNewCount > 0
            || data.alerts?.overdueAssignments > 0
            || data.alerts?.lowCompletionCount > 0) && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30 p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <h2 className="text-sm font-semibold">Needs attention</h2>
              </div>
              <div className="flex flex-wrap gap-2 text-xs mb-3">
                {data.alerts.staleNewCount > 0 && (
                  <span className="px-2 py-1 rounded-lg bg-card border border-border">
                    {data.alerts.staleNewCount} still NEW (&gt;7 days)
                  </span>
                )}
                {data.alerts.overdueAssignments > 0 && (
                  <span className="px-2 py-1 rounded-lg bg-card border border-border">
                    {data.alerts.overdueAssignments} overdue assignments
                  </span>
                )}
                {data.alerts.unassigned > 0 && (
                  <span className="px-2 py-1 rounded-lg bg-card border border-border">
                    {data.alerts.unassigned} unassigned
                  </span>
                )}
                {data.alerts.lowCompletionCount > 0 && (
                  <span className="px-2 py-1 rounded-lg bg-card border border-border">
                    {data.alerts.lowCompletionCount} under 40% complete
                  </span>
                )}
              </div>
              {data.alerts.items?.length > 0 && (
                <ul className="space-y-1.5">
                  {data.alerts.items.map((item) => (
                    <li key={`${item.kind}-${item.userId}`}>
                      <button
                        type="button"
                        disabled={!item.profileId}
                        onClick={() => item.profileId && navigate(`/community/profile/${item.profileId}`)}
                        className="w-full text-left flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm hover:bg-muted/40 disabled:opacity-60"
                      >
                        <span className="truncate">
                          {item.fullName || 'Referral'}
                          {item.kind === 'stale_new'
                            ? ` · ${item.daysSinceSignup}d in NEW`
                            : ` · ${item.completion}% complete`}
                        </span>
                        <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard
              icon={TrendingUp}
              label="Link visits"
              value={data.funnel?.linkVisits ?? 0}
              sub={`Last ${data.windowDays} days`}
            />
            <StatCard
              icon={Users}
              label="Signups complete"
              value={data.funnel?.signupsComplete ?? 0}
              sub={data.funnel?.conversionPct != null
                ? `${data.funnel.conversionPct}% conversion`
                : 'No link visits yet'}
              color="hsl(var(--chart-2))"
            />
            <StatCard
              icon={Clock}
              label="Avg. time to contacted"
              value={data.sla?.avgHoursToContacted != null
                ? `${data.sla.avgHoursToContacted}h`
                : '—'}
              sub={data.sla?.contactedCount
                ? `${data.sla.contactedCount} moved to Contacted`
                : 'No status moves yet'}
              color="hsl(var(--chart-4))"
            />
            <StatCard
              icon={UserCheck}
              label="Assignments overdue"
              value={data.assignments?.overdue ?? 0}
              sub={`${data.assignments?.dueSoon ?? 0} due this week`}
              color="hsl(var(--destructive))"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold mb-4">Profile completion quality</h2>
              <div className="space-y-3">
                <BucketBar
                  label="Under 40%"
                  value={data.completionBuckets?.low ?? 0}
                  total={bucketTotal}
                  color="hsl(var(--destructive))"
                />
                <BucketBar
                  label="40–79%"
                  value={data.completionBuckets?.medium ?? 0}
                  total={bucketTotal}
                  color="hsl(var(--chart-4))"
                />
                <BucketBar
                  label="80%+"
                  value={data.completionBuckets?.high ?? 0}
                  total={bucketTotal}
                  color="hsl(var(--chart-2))"
                />
                {(data.completionBuckets?.unknown ?? 0) > 0 && (
                  <BucketBar
                    label="No profile yet"
                    value={data.completionBuckets.unknown}
                    total={bucketTotal}
                    color="hsl(var(--muted-foreground))"
                  />
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold mb-4">CRM pipeline mix</h2>
              <div className="space-y-2">
                {crmEntries.length === 0 && (
                  <p className="text-sm text-muted-foreground">No referrals yet</p>
                )}
                {crmEntries.map(([status, count]) => {
                  const pct = data.totalReferrals > 0
                    ? Math.round((count / data.totalReferrals) * 100)
                    : 0;
                  return (
                    <div key={status} className="flex items-center justify-between text-sm">
                      <span>{CRM_LABELS[status] || status.replace(/_/g, ' ')}</span>
                      <span className="font-semibold tabular-nums text-muted-foreground">
                        {count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => navigate('/community/pipeline')}
                className="mt-4 text-xs font-semibold text-primary inline-flex items-center gap-1"
              >
                Open pipeline board
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </section>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold mb-3">Signup source (window)</h2>
              {(data.sourceCounts || []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No attributed signups in this window</p>
              ) : (
                <ul className="space-y-2">
                  {data.sourceCounts.map((row) => (
                    <li key={row.source} className="flex items-center justify-between text-sm">
                      <span>{SOURCE_LABELS[row.source] || row.source}</span>
                      <span className="font-semibold tabular-nums">{row.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold mb-3">Signup cohort by month</h2>
              {(data.cohortByMonth || []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No referrals yet</p>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto">
                  {data.cohortByMonth.map((row) => (
                    <li key={row.month} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {row.month.replace('-', ' · ')}
                      </span>
                      <span className="font-semibold tabular-nums">{row.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}

export default CommunityAnalyticsScreen;
