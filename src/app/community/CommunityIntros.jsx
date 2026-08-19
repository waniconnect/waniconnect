import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import { Heart, Eye, RefreshCw } from 'lucide-react';
import { listIntros } from '../../services/communityService';
import { CommunityEmptyState } from './CommunityEmptyState';
import { GenderBadge, formatPartnerDate } from './communityPartnerUi';

const STATUS_LABELS = {
  PENDING: 'Pending',
  SHARED: 'Awaiting response',
  CONNECTED: 'Successful match',
  DECLINED: 'Declined',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
};

export function CommunityIntrosScreen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const statusFilter = searchParams.get('status');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    listIntros()
      .then((data) => setItems(data.items || []))
      .catch(() => toast.error('Failed to load introductions'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (statusFilter === 'connected') {
      return items.filter((i) => i.status === 'CONNECTED');
    }
    return items;
  }, [items, statusFilter]);

  return (
    <div className="w-full space-y-4 text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">
            {statusFilter === 'connected' ? 'Successful matches' : 'Introductions'}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Partner-controlled introductions — contact disclosed only when both sides approve.
          </p>
        </div>
        <button type="button" onClick={load} className="h-9 px-3 rounded-xl border text-sm inline-flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </header>

      {loading ? (
        <p className="text-sm text-muted-foreground py-8 text-center">Loading introductions…</p>
      ) : filtered.length === 0 ? (
        <CommunityEmptyState
          icon={Heart}
          title="No introductions yet"
          description="Find suggested matches and request introductions from Matchmaking."
          actionLabel="Suggested matches"
          onAction={() => navigate('/community/match')}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((intro) => (
            <article key={intro.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {STATUS_LABELS[intro.status] || intro.status}
                </span>
                <span className="text-xs text-muted-foreground">{formatPartnerDate(intro.createdAt)}</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-border p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Your candidate</p>
                  <p className="font-semibold flex items-center gap-2">
                    {intro.profileA?.candidateFullName || 'Profile A'}
                    <GenderBadge gender={intro.profileA?.candidateGender} />
                  </p>
                  <p className="text-xs text-muted-foreground">{intro.profileA?.currentCity || '—'}</p>
                  {intro.profileA?.id && (
                    <button type="button" onClick={() => navigate(`/community/profile/${intro.profileA.id}`)} className="mt-2 text-xs font-semibold text-primary inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> View
                    </button>
                  )}
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Potential match</p>
                  <p className="font-semibold flex items-center gap-2">
                    {intro.profileB?.candidateFullName || 'Profile B'}
                    <GenderBadge gender={intro.profileB?.candidateGender} />
                  </p>
                  <p className="text-xs text-muted-foreground">{intro.profileB?.currentCity || '—'}</p>
                  {intro.profileB?.id && (
                    <button type="button" onClick={() => navigate(`/community/profile/${intro.profileB.id}`)} className="mt-2 text-xs font-semibold text-primary inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" /> View
                    </button>
                  )}
                </div>
              </div>
              {intro.note && <p className="text-xs text-muted-foreground mt-3 border-t pt-3">{intro.note}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
