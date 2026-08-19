import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  ClipboardList,
  ChevronRight,
  MessageCircle,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useCommunityLayout } from './communityLayoutContext';
import { getCommunityDashboard } from '../../services/communityService';
import { CommunityEmptyState } from './CommunityEmptyState';
import { whatsappShareUrl } from './communityPartnerUi';

export function CommunityFollowUpsScreen() {
  const navigate = useNavigate();
  const { groupName, online } = useCommunityLayout();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    getCommunityDashboard()
      .then(setStats)
      .catch(() => {
        setError(true);
        toast.error('Failed to load follow-ups');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const needsAction = stats?.needsAction || [];
  const alertItems = stats?.alerts?.items || [];
  const needsAttention = stats?.needsAttention || [];

  const nudgeProfile = (item) => {
    const name = item.fullName || 'there';
    const text = `Hi ${name}, this is from ${groupName || stats?.groupName || 'Wani Connect'}. Please complete your profile so we can help with matchmaking: ${window.location.origin}/profile`;
    window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return <p className="text-sm text-muted-foreground py-12 text-center">Loading follow-ups…</p>;
  }

  if (error) {
    return (
      <CommunityEmptyState
        icon={AlertTriangle}
        title="Could not load follow-ups"
        actionLabel="Retry"
        onAction={load}
        offline={!online}
      />
    );
  }

  const hasItems = needsAction.length > 0 || alertItems.length > 0 || needsAttention.length > 0;

  return (
    <div className="w-full space-y-5 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Follow-ups</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Today&apos;s manual matchmaking tasks.</p>
        </div>
        <button type="button" onClick={load} className="h-9 px-3 rounded-xl border text-sm inline-flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      {!hasItems ? (
        <CommunityEmptyState
          icon={ClipboardList}
          title="All caught up"
          description="No pending follow-ups right now. Check back when new profiles or introductions need attention."
          actionLabel="View profiles"
          onAction={() => navigate('/community/profiles')}
        />
      ) : (
        <>
          {needsAction.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Needs your attention</h2>
              {needsAction.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="w-full flex items-center gap-3 rounded-xl border bg-card p-4 text-left hover:border-primary/30"
                >
                  <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary font-bold text-sm inline-flex items-center justify-center">
                    {item.count}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-primary shrink-0" />
                </button>
              ))}
            </section>
          )}

          {needsAttention.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Profiles to nudge</h2>
              {needsAttention.map((u) => (
                <div key={u.userId || u.profileId} className="rounded-xl border bg-card p-4 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{u.fullName || 'Member'}</p>
                    <p className="text-xs text-muted-foreground">{Math.round(u.completion ?? 0)}% complete</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => navigate(`/community/profile/${u.profileId}`)} className="h-8 px-3 rounded-lg border text-xs font-semibold">View</button>
                    <button type="button" onClick={() => nudgeProfile(u)} className="h-8 px-3 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" /> Contact
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}

          {alertItems.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-semibold">Alerts</h2>
              {alertItems.map((item) => (
                <div key={`${item.kind}-${item.userId}`} className="rounded-xl border border-amber-200/60 bg-amber-50/40 dark:bg-amber-950/20 p-4 text-sm">
                  <p className="font-medium">{item.fullName || 'Member'}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.kind === 'stale_new'
                      ? `New signup ${item.daysSinceSignup} days ago — not contacted yet`
                      : `Low completion (${item.completion}%)`}
                  </p>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
