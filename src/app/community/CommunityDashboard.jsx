import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  Users,
  UserPlus,
  Heart,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useCommunityLayout } from './communityLayoutContext';
import { getCommunityDashboard } from '../../services/communityService';
import { CommunityEmptyState } from './CommunityEmptyState';
import { CommunityDashboardStatsSkeleton } from './CommunitySkeletons';
import { StatCard, BRAND } from './communityPartnerUi';
import { COMMUNITY_PARTNER_ROLE_LABEL } from './communityPartnerNav';

export function CommunityDashboardScreen() {
  const navigate = useNavigate();
  const { groupName, refreshCommunityMeta, online, features } = useCommunityLayout();
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState(false);

  const loadStats = useCallback(() => {
    setLoadingStats(true);
    setStatsError(false);
    return getCommunityDashboard()
      .then((data) => setStats(data))
      .catch(() => {
        setStatsError(true);
        toast.error('Failed to load dashboard');
      })
      .finally(() => setLoadingStats(false));
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const communityName = groupName || stats?.groupName || 'Your community';
  const impact = stats?.communityImpact;
  const buckets = stats?.profileBuckets;
  const atGlance = stats?.atGlance;
  const needsAction = stats?.needsAction || [];

  const profileBucketCards = [
    { key: 'new', label: 'New profiles', href: '/community/profiles?bucket=pending' },
    { key: 'needsInfo', label: 'Needs information', href: '/community/profiles?bucket=pending' },
    { key: 'incomplete', label: 'Incomplete', href: '/community/profiles?bucket=incomplete' },
    { key: 'pendingVerification', label: 'Pending verification', href: '/community/profiles?bucket=active' },
    { key: 'active', label: 'Active', href: '/community/profiles?bucket=active' },
    { key: 'inactive', label: 'Inactive', href: '/community/profiles' },
    { key: 'matched', label: 'Matched', href: '/community/profiles?bucket=matched' },
  ];

  return (
    <div className="w-full space-y-5 text-foreground">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.18em] text-primary uppercase">
              Community Partner CRM
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mt-1 truncate">
              {communityName}
            </h1>
            <p className="text-sm text-muted-foreground mt-2 max-w-2xl">
              Your community&apos;s matrimonial profiles on Wani Connect.
              {stats?.managerName ? (
                <> Managed by {stats.managerName} ({COMMUNITY_PARTNER_ROLE_LABEL}).</>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              loadStats();
              refreshCommunityMeta();
            }}
            className="h-10 px-3 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:bg-muted/40 inline-flex items-center gap-2 transition-colors shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${loadingStats ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {loadingStats ? (
        <CommunityDashboardStatsSkeleton />
      ) : statsError ? (
        <CommunityEmptyState
          icon={AlertTriangle}
          title="Could not load dashboard"
          description={online ? 'Something went wrong.' : 'You appear to be offline.'}
          actionLabel="Retry"
          onAction={loadStats}
          offline={!online}
        />
      ) : (
        <>
          <section className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 to-card p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="text-base font-semibold">Community impact</h2>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <StatCard
                icon={Users}
                label="Profiles brought to Wani Connect"
                value={impact?.profilesContributed ?? stats?.totalReferrals ?? 0}
                color={BRAND}
                sub="People discoverable beyond your WhatsApp group"
              />
              <StatCard
                icon={Heart}
                label="Introductions facilitated"
                value={impact?.introductionsFacilitated ?? 0}
                color="hsl(var(--chart-2))"
              />
              <StatCard
                icon={UserPlus}
                label="Successful matches"
                value={impact?.successfulMatches ?? 0}
                color="hsl(var(--chart-4))"
              />
            </div>
          </section>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <StatCard
              icon={Users}
              label="Total profiles"
              value={atGlance?.totalProfiles ?? stats?.totalReferrals ?? 0}
              color={BRAND}
              onClick={() => navigate('/community/profiles')}
            />
            <StatCard
              icon={Heart}
              label="Active profiles"
              value={atGlance?.activeProfiles ?? buckets?.active ?? 0}
              color="hsl(var(--chart-2))"
              onClick={() => navigate('/community/profiles?bucket=active')}
            />
            <StatCard
              icon={UserPlus}
              label="New this month"
              value={atGlance?.newThisMonth ?? stats?.referralsThisMonth ?? 0}
              color="hsl(var(--chart-4))"
            />
            <StatCard
              icon={AlertTriangle}
              label="Pending action"
              value={atGlance?.pendingAction ?? buckets?.pendingAction ?? 0}
              color="hsl(var(--destructive))"
              onClick={() => navigate('/community/follow-ups')}
            />
            <StatCard
              icon={Heart}
              label="Successful matches"
              value={atGlance?.successfulMatches ?? impact?.successfulMatches ?? 0}
              color="hsl(var(--chart-5))"
              onClick={() => navigate('/community/intros?status=connected')}
            />
          </div>

          {needsAction.length > 0 && (
            <section className="rounded-2xl border border-amber-200/80 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 p-5 shadow-sm">
              <h2 className="text-sm font-semibold mb-1">Needs your attention</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Action items to keep your community moving forward.
              </p>
              <div className="space-y-2">
                {needsAction.map((item) => (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="w-full flex items-center gap-3 rounded-xl border border-amber-200/60 bg-card p-3 text-left hover:border-primary/30 transition-colors"
                  >
                    <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary text-sm font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                      {item.count}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.description}</p>
                    </div>
                    <span className="text-xs font-semibold text-primary shrink-0 inline-flex items-center gap-0.5">
                      {item.actionLabel}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-semibold">Your profiles</h2>
              <button
                type="button"
                onClick={() => navigate('/community/profiles')}
                className="text-xs font-semibold text-primary hover:underline"
              >
                View all
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {profileBucketCards.map(({ key, label, href }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => navigate(href)}
                  className="rounded-xl border border-border p-3 text-left hover:border-primary/30 hover:bg-primary/5 transition-colors"
                >
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-xl font-bold tabular-nums mt-0.5">
                    {buckets?.[key] ?? 0}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {features?.analytics !== false && (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1">
                <h2 className="text-sm font-semibold">Community performance</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Profile funnel, interests, and partner-specific metrics.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/community/analytics')}
                className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                Open analytics
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </section>
          )}
        </>
      )}
    </div>
  );
}
