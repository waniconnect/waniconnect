import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  Users,
  UserPlus,
  BarChart3,
  AlertTriangle,
  Search,
  Copy,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageCircle,
  Download,
  QrCode,
  X,
  Filter,
  Mars,
  Venus,
  CheckCircle2,
  Link2,
  RefreshCw,
  Building2,
} from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { useCommunityLayout } from './communityLayoutContext';
import {
  getCommunityDashboard,
  getCommunityReferrals,
  getReferralLink,
  getNetworkPeers,
  getCommunityTeam,
  listIntros,
  createIntro,
} from '../../services/communityService';
import {
  MARITAL_STATUS_OPTIONS,
  COMMUNITY_OPTIONS,
} from '../../config/constants';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { CommunityFilterSheet } from './CommunityFilterSheet';
import { CommunityReferralCard } from './CommunityReferralCard';
import { CommunityMobileStickyBar } from './CommunityMobileStickyBar';
import { CommunityEmptyState } from './CommunityEmptyState';
import {
  CommunityDashboardStatsSkeleton,
  CommunityReferralsListSkeleton,
} from './CommunitySkeletons';
import { CommunityAddReferralSheet } from './CommunityAddReferralSheet';
import {
  loadCommunityFilterPresets,
  upsertCommunityFilterPreset,
  deleteCommunityFilterPreset,
} from './communityFilterPresets';

const PAGE_SIZE = 10;
const BRAND = 'var(--brand)';
const GOLD = 'hsl(var(--accent-foreground))';
function StatCard({ icon: Icon, label, value, color, sub }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${color}18`, color }}
        >
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground font-medium truncate">{label}</p>
          <p className="text-2xl font-bold mt-0.5 text-foreground tabular-nums">{value ?? '—'}</p>
          {sub ? <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p> : null}
        </div>
      </div>
    </div>
  );
}

function CompletionBar({ percent }) {
  const p = Math.min(100, Math.max(0, percent ?? 0));
  const color = p < 40 ? 'hsl(var(--destructive))' : p < 80 ? 'hsl(var(--chart-4))' : 'hsl(var(--chart-2))';
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${p}%`, backgroundColor: color }}
        />
      </div>
      <span className="text-xs font-medium tabular-nums w-9 text-right" style={{ color }}>
        {Math.round(p)}%
      </span>
    </div>
  );
}

function GenderBadge({ gender }) {
  if (!gender) return null;
  const isMale = gender === 'Male';
  return (
    <span
      className={`inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold leading-none ${
        isMale
          ? 'bg-brand/10 text-brand dark:bg-brand-muted/20 dark:text-brand-muted'
          : 'bg-pink-100 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300'
      }`}
    >
      {isMale ? 'M' : 'F'}
    </span>
  );
}

function CommunityTag({ community }) {
  if (!community) return null;
  return (
    <span className="inline-block px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium border border-primary/20 truncate max-w-[140px]">
      {community}
    </span>
  );
}

function referralJoinUrl(slug) {
  if (!slug) return '';
  return `${window.location.origin}/join/${slug}`;
}

function whatsappShareUrl(text, phone) {
  const encoded = encodeURIComponent(text);
  if (phone) {
    const digits = String(phone).replace(/\D/g, '');
    const withCc = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${withCc}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

function downloadCsv(filename, rows) {
  const escape = (v) => {
    const s = v == null ? '' : String(v);
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const FILTER_TRIGGER_CLASS = 'h-9 !py-0 !px-3 text-sm';

export function CommunityDashboardScreen() {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const { groupName, refreshCommunityMeta, online, features } = useCommunityLayout();

  const [stats, setStats] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [totalReferrals, setTotalReferrals] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [completionFilter, setCompletionFilter] = useState('all');
  const [genderFilter, setGenderFilter] = useState('');
  const [maritalFilter, setMaritalFilter] = useState('');
  const [communityFilter, setCommunityFilter] = useState('');
  const [scope, setScope] = useState('mine');
  const [originManagerId, setOriginManagerId] = useState('');
  const [peers, setPeers] = useState([]);
  const [team, setTeam] = useState(null);
  const [intros, setIntros] = useState([]);
  const [introA, setIntroA] = useState('');
  const [introB, setIntroB] = useState('');
  const [referralSlug, setReferralSlug] = useState('');
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingReferrals, setLoadingReferrals] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [showAddReferral, setShowAddReferral] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [statsError, setStatsError] = useState(false);
  const [referralsError, setReferralsError] = useState(false);
  const [savedPresets, setSavedPresets] = useState([]);

  const joinUrl = useMemo(() => referralJoinUrl(referralSlug), [referralSlug]);

  useEffect(() => {
    if (!user?.id) return;
    setSavedPresets(loadCommunityFilterPresets(user.id));
  }, [user?.id]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, completionFilter, genderFilter, maritalFilter, communityFilter, scope, originManagerId]);

  const loadStats = useCallback(() => {
    setLoadingStats(true);
    setStatsError(false);
    return getCommunityDashboard()
      .then((data) => setStats(data))
      .catch(() => {
        setStatsError(true);
        toast.error('Failed to load dashboard stats');
      })
      .finally(() => setLoadingStats(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadStats().then(() => { if (cancelled) return; });
    getReferralLink()
      .then((data) => { if (!cancelled) setReferralSlug(data.slug || ''); })
      .catch(() => {});
    getNetworkPeers()
      .then((data) => { if (!cancelled) setPeers(data.peers || []); })
      .catch(() => {});
    getCommunityTeam()
      .then((data) => { if (!cancelled) setTeam(data); })
      .catch(() => {});
    listIntros()
      .then((data) => { if (!cancelled) setIntros(data.items || []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [loadStats]);

  const fetchReferrals = useCallback(() => {
    setLoadingReferrals(true);
    setReferralsError(false);
    const params = { page, limit: PAGE_SIZE, scope };
    if (debouncedSearch) params.search = debouncedSearch;
    if (completionFilter !== 'all') params.completionFilter = completionFilter;
    if (genderFilter) params.gender = genderFilter;
    if (maritalFilter) params.maritalStatus = maritalFilter;
    if (communityFilter) params.community = communityFilter;
    if (originManagerId) params.originManagerId = originManagerId;

    getCommunityReferrals(params)
      .then((data) => {
        setReferrals(data.items || data.referrals || data.data || []);
        setTotalReferrals(data.total ?? 0);
      })
      .catch(() => {
        setReferralsError(true);
        toast.error('Failed to load referrals');
      })
      .finally(() => setLoadingReferrals(false));
  }, [page, debouncedSearch, completionFilter, genderFilter, maritalFilter, communityFilter, scope, originManagerId]);

  useEffect(() => { fetchReferrals(); }, [fetchReferrals]);

  useEffect(() => {
    if (!showQr) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowQr(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQr]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalReferrals / PAGE_SIZE)),
    [totalReferrals],
  );

  const copyReferralLink = async () => {
    if (!joinUrl) {
      toast.error('Referral link not available');
      return;
    }
    try {
      await navigator.clipboard.writeText(joinUrl);
      toast.success('Referral link copied!');
    } catch {
      toast.error('Failed to copy link');
    }
  };

  const shareOnWhatsApp = () => {
    if (!joinUrl) {
      toast.error('Referral link not available');
      return;
    }
    const group = stats?.groupName || 'our community';
    const text = `Namaste! Join WaniConnect through ${group}.\n\nCreate your matrimonial profile here:\n${joinUrl}`;
    window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer');
  };

  const nudgeMember = (ref) => {
    if (ref.contactHidden || !ref.isOwnReferral) {
      toast.error('Contact is hidden for network profiles. Only the originating community can nudge by phone.');
      return;
    }
    const name = ref.fullName || ref.name || 'there';
    const completion = Math.round(ref.profileCompletion ?? ref.completion ?? 0);
    const text = `Hi ${name}, this is your community manager from ${stats?.groupName || 'WaniConnect'}. Your profile is ${completion}% complete. Please finish the remaining details so we can help you find better matches: ${window.location.origin}/profile`;
    if (!ref.phone) {
      window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer');
      return;
    }
    window.open(whatsappShareUrl(text, ref.phone), '_blank', 'noopener,noreferrer');
  };

  const exportReferralsCsv = async () => {
    setExporting(true);
    try {
      const params = { page: 1, limit: 500 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (completionFilter !== 'all') params.completionFilter = completionFilter;
      if (genderFilter) params.gender = genderFilter;
      if (maritalFilter) params.maritalStatus = maritalFilter;
      if (communityFilter) params.community = communityFilter;

      const data = await getCommunityReferrals(params);
      const items = data.items || data.referrals || data.data || [];
      const rows = [
        ['Name', 'Gender', 'Phone', 'Email', 'Community', 'City', 'Marital Status', 'Completion %', 'Signup Date'],
        ...items.map((r) => [
          r.fullName || r.name || '',
          r.gender || '',
          r.phone || '',
          r.email || '',
          r.community || '',
          r.currentCity || '',
          r.maritalStatus || '',
          Math.round(r.profileCompletion ?? r.completion ?? 0),
          r.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : '',
        ]),
      ];
      const stamp = new Date().toISOString().slice(0, 10);
      downloadCsv(`waniconnect-referrals-${stamp}.csv`, rows);
      toast.success(`Exported ${items.length} referral${items.length === 1 ? '' : 's'}`);
    } catch {
      toast.error('Failed to export referrals');
    } finally {
      setExporting(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
      });
    } catch {
      return '—';
    }
  };

  const activeFilterCount = [genderFilter, maritalFilter, communityFilter].filter(Boolean).length
    + (completionFilter !== 'all' ? 1 : 0);

  const needsAttention = stats?.needsAttention || [];
  const qrSrc = joinUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(joinUrl)}`
    : '';

  const clearFilters = () => {
    setGenderFilter('');
    setMaritalFilter('');
    setCommunityFilter('');
    setCompletionFilter('all');
    setOriginManagerId('');
  };

  const currentFilterSnapshot = () => ({
    scope,
    genderFilter,
    maritalFilter,
    communityFilter,
    completionFilter,
    originManagerId,
    search: debouncedSearch,
  });

  const applyFiltersFromPreset = (filters) => {
    if (!filters) return;
    setScope(filters.scope || 'mine');
    setGenderFilter(filters.genderFilter || '');
    setMaritalFilter(filters.maritalFilter || '');
    setCommunityFilter(filters.communityFilter || '');
    setCompletionFilter(filters.completionFilter || 'all');
    setOriginManagerId(filters.originManagerId || '');
    if (filters.search != null) setSearch(filters.search);
    setFilterSheetOpen(false);
  };

  const handleSaveFilterPreset = (name) => {
    if (!user?.id) {
      toast.error('Sign in to save filter presets');
      return;
    }
    const entry = upsertCommunityFilterPreset(user.id, name, currentFilterSnapshot());
    setSavedPresets(loadCommunityFilterPresets(user.id));
    toast.success(`Saved “${entry.name}”`);
  };

  const handleDeleteFilterPreset = (id) => {
    if (!user?.id) return;
    setSavedPresets(deleteCommunityFilterPreset(user.id, id));
  };

  const viewReferral = (ref) => {
    navigate(`/community/profile/${ref.profileId || ref.id}`);
  };

  const referralsEmptyMessage = debouncedSearch || activeFilterCount > 0
    ? 'No matching referrals found.'
    : scope === 'network'
      ? 'No network profiles yet. Ask platform admin to add your community to a shared network.'
      : 'No referrals yet. Share your link or QR code to get started.';

  return (
    <div className="w-full space-y-5 text-foreground">
        <header className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-[0.16em] text-primary uppercase">
                {groupName || stats?.groupName || 'Community'}
              </p>
              <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
                Your referrals stay attributed forever. Network view shows partner communities — contact hidden unless adopted.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                loadStats();
                fetchReferrals();
                refreshCommunityMeta();
              }}
              className="h-10 px-3 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:bg-muted/40 inline-flex items-center gap-2 transition-colors shrink-0"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loadingStats || loadingReferrals ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        {/* Referral toolkit */}
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <Link2 className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Your referral link</h2>
              </div>
              <p className="text-xs text-muted-foreground mb-2">
                Share this link so new members join under your community. Profiles created here count as your referrals.
              </p>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2.5">
                <p className="flex-1 text-sm text-foreground truncate font-medium">
                  {joinUrl || 'Loading referral link…'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {features?.manualAdd !== false && (
              <button
                type="button"
                onClick={() => setShowAddReferral(true)}
                className="h-10 px-4 rounded-xl border border-primary/30 bg-primary/5 text-primary text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <UserPlus className="w-4 h-4" />
                Add member
              </button>
              )}
              <button
                type="button"
                onClick={copyReferralLink}
                disabled={!joinUrl}
                className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <Copy className="w-4 h-4" />
                Copy link
              </button>
              <button
                type="button"
                onClick={shareOnWhatsApp}
                disabled={!joinUrl}
                className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setShowQr(true)}
                disabled={!joinUrl}
                className="h-10 px-4 rounded-xl border border-border text-sm font-semibold text-primary hover:bg-muted/40 inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <QrCode className="w-4 h-4" />
                QR code
              </button>
              <button
                type="button"
                onClick={exportReferralsCsv}
                disabled={exporting}
                className="h-10 px-4 rounded-xl border border-border text-sm font-semibold text-muted-foreground hover:bg-muted/40 inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <Download className={`w-4 h-4 ${exporting ? 'animate-pulse' : ''}`} />
                Export CSV
              </button>
            </div>
          </div>
        </section>

        {/* Team + intros */}
        <div className="grid lg:grid-cols-2 gap-3">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold mb-2">Team seats</h2>
            <p className="text-xs text-muted-foreground mb-3">
              Org role: {team?.orgRole || '…'} · Owner + staff share this CRM
            </p>
            <ul className="space-y-1.5 text-sm">
              {team?.owner && (
                <li className="flex justify-between gap-2">
                  <span>{team.owner.fullName || 'Owner'} <span className="text-[10px] text-primary">ADMIN</span></span>
                  <span className="text-xs text-muted-foreground truncate">{team.owner.email}</span>
                </li>
              )}
              {(team?.members || []).filter((m) => m.isActive !== false).map((m) => (
                <li key={m.id} className="flex justify-between gap-2">
                  <span>{m.fullName} <span className="text-[10px] text-muted-foreground">{m.role}</span></span>
                  <span className="text-xs text-muted-foreground truncate">{m.email}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold mb-2">Arrange intro</h2>
            <p className="text-xs text-muted-foreground mb-3">Paste two profile IDs from Network/All view to arrange an introduction.</p>
            <div className="flex flex-col gap-2">
              <input
                className="h-9 rounded-lg border border-border bg-transparent px-3 text-sm"
                placeholder="Profile A id"
                value={introA}
                onChange={(e) => setIntroA(e.target.value)}
              />
              <input
                className="h-9 rounded-lg border border-border bg-transparent px-3 text-sm"
                placeholder="Profile B id"
                value={introB}
                onChange={(e) => setIntroB(e.target.value)}
              />
              <button
                type="button"
                className="h-9 rounded-lg bg-primary text-primary-foreground text-sm font-semibold"
                onClick={async () => {
                  try {
                    await createIntro({ profileAId: introA.trim(), profileBId: introB.trim() });
                    toast.success('Intro arranged');
                    setIntroA('');
                    setIntroB('');
                    const data = await listIntros();
                    setIntros(data.items || []);
                  } catch (err) {
                    toast.error(err?.response?.data?.message || 'Failed to create intro');
                  }
                }}
              >
                Create intro
              </button>
              <p className="text-[11px] text-muted-foreground">{intros.length} recent intros in network</p>
            </div>
          </section>
        </div>

        {/* Stats */}
        {loadingStats ? (
          <CommunityDashboardStatsSkeleton />
        ) : statsError ? (
          <CommunityEmptyState
            icon={AlertTriangle}
            title="Could not load dashboard stats"
            description={online ? 'Something went wrong while loading your overview.' : 'You appear to be offline. Reconnect and try again.'}
            actionLabel="Retry"
            onAction={loadStats}
            offline={!online}
          />
        ) : (
        <>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard
            icon={Users}
            label="Total referrals"
            value={loadingStats ? '…' : (stats?.totalReferrals ?? 0)}
            color={BRAND}
          />
          <StatCard
            icon={UserPlus}
            label="This month"
            value={loadingStats ? '…' : (stats?.referralsThisMonth ?? 0)}
            color="hsl(var(--chart-2))"
          />
          <StatCard
            icon={BarChart3}
            label="Avg completion"
            value={loadingStats ? '…' : `${Math.round(stats?.avgCompletion ?? 0)}%`}
            color={GOLD}
            sub={
              loadingStats
                ? undefined
                : `${stats?.completeCount ?? 0} complete · ${stats?.incompleteCount ?? 0} need work`
            }
          />
          <StatCard
            icon={AlertTriangle}
            label="Need attention"
            value={loadingStats ? '…' : (stats?.incompleteCount ?? needsAttention.length)}
            color="hsl(var(--destructive))"
            sub="Profiles under 80% complete"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatCard
            icon={Mars}
            label="Male profiles"
            value={loadingStats ? '…' : (stats?.maleCount ?? 0)}
            color="hsl(var(--chart-2))"
          />
          <StatCard
            icon={Venus}
            label="Female profiles"
            value={loadingStats ? '…' : (stats?.femaleCount ?? 0)}
            color="hsl(var(--chart-5))"
          />
        </div>

        {stats?.alerts && (
          stats.alerts.staleNewCount > 0
          || stats.alerts.overdueAssignments > 0
          || stats.alerts.lowCompletionCount > 0
        ) && (
          <section className="rounded-2xl border border-amber-200/80 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold inline-flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                {stats.alerts.staleNewCount > 0 && `${stats.alerts.staleNewCount} stale NEW · `}
                {stats.alerts.overdueAssignments > 0 && `${stats.alerts.overdueAssignments} overdue · `}
                {stats.alerts.unassigned > 0 && `${stats.alerts.unassigned} unassigned`}
              </p>
              {stats.funnelThisMonth && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  This month: {stats.funnelThisMonth.linkVisits} link visits → {stats.funnelThisMonth.signupsComplete} signups
                  {stats.funnelThisMonth.conversionPct != null
                    ? ` (${stats.funnelThisMonth.conversionPct}%)`
                    : ''}
                </p>
              )}
            </div>
            {features?.analytics !== false && (
            <button
              type="button"
              onClick={() => navigate('/community/analytics')}
              className="h-9 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              View analytics
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            )}
          </section>
        )}
        </>
        )}

        {/* Needs attention */}
        {!loadingStats && needsAttention.length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <h2 className="text-sm font-semibold text-amber-900">Profiles that need a nudge</h2>
                </div>
                <p className="text-xs text-amber-800/80 mt-1">
                  Incomplete profiles convert poorly. Remind members to finish biodata.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCompletionFilter('incomplete');
                  setPage(1);
                }}
                className="text-xs font-semibold text-amber-900 hover:underline shrink-0"
              >
                View all incomplete
              </button>
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
              {needsAttention.map((u) => (
                <div
                  key={u.userId || u.profileId}
                  className="rounded-xl border border-amber-200/80 bg-white p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <p className="text-sm font-semibold truncate">{u.fullName || '—'}</p>
                    <GenderBadge gender={u.gender} />
                  </div>
                  <CompletionBar percent={u.completion ?? 0} />
                  <div className="flex gap-1.5 mt-auto">
                    <button
                      type="button"
                      onClick={() => navigate(`/community/profile/${u.profileId}`)}
                      className="flex-1 h-8 rounded-lg text-xs font-semibold bg-primary/10 text-primary hover:bg-primary/20 inline-flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </button>
                    {u.isOwnReferral ? (
                      <button
                        type="button"
                        onClick={() => nudgeMember(u)}
                        className="flex-1 h-8 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 inline-flex items-center justify-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Nudge
                      </button>
                    ) : (
                      <span className="flex-1 h-8 rounded-lg text-[11px] font-medium text-muted-foreground bg-muted/60 inline-flex items-center justify-center">
                        Contact hidden
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Referrals table */}
        <section id="referrals" className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden scroll-mt-4">
          <div className="p-4 sm:p-5 border-b border-border">
            <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 sm:-mx-5 px-4 sm:px-5 py-2 mb-2 bg-card/95 backdrop-blur-md border-b border-border lg:static lg:mx-0 lg:px-0 lg:py-0 lg:mb-3 lg:bg-transparent lg:backdrop-blur-none lg:border-b-0">
              <div className="flex flex-wrap items-center gap-2">
                {['mine', 'network', 'all'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setScope(s); setOriginManagerId(''); }}
                    className={`h-10 px-3 rounded-xl text-xs font-semibold capitalize transition-colors ${
                      scope === s
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    {s === 'mine' ? 'My referrals' : s === 'network' ? 'Network' : 'All'}
                  </button>
                ))}
                <span className="text-xs text-muted-foreground ml-auto tabular-nums">
                  {totalReferrals} total
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold">Referrals</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddReferral(true)}
                className="hidden sm:inline-flex h-10 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                className="md:hidden h-10 px-3 rounded-xl border border-border text-xs font-semibold text-primary inline-flex items-center gap-1.5"
              >
                <Filter className="w-3.5 h-3.5" />
                Filters
                {activeFilterCount > 0 ? (
                  <span className="min-w-[1.25rem] h-5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] inline-flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                ) : null}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, phone, or email…"
                  className="w-full h-11 rounded-xl border border-border bg-muted/40 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                />
              </div>
            </div>

            <div className="hidden md:flex flex-wrap items-center gap-2 mt-3">
              {(scope === 'network' || scope === 'all') && peers.length > 0 && (
                <Select
                  value={originManagerId || '__all__'}
                  onValueChange={(v) => setOriginManagerId(v === '__all__' ? '' : v)}
                >
                  <SelectTrigger className={`w-[200px] ${FILTER_TRIGGER_CLASS}`}>
                    <SelectValue placeholder="Brought by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">All communities</SelectItem>
                    {peers.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.groupName}{p.isSelf ? ' (you)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <Select value={genderFilter || '__all__'} onValueChange={(v) => setGenderFilter(v === '__all__' ? '' : v)}>
                <SelectTrigger className={`w-[140px] ${FILTER_TRIGGER_CLASS}`}>
                  <SelectValue placeholder="All genders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All genders</SelectItem>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                </SelectContent>
              </Select>

              <Select value={maritalFilter || '__all__'} onValueChange={(v) => setMaritalFilter(v === '__all__' ? '' : v)}>
                <SelectTrigger className={`w-[170px] ${FILTER_TRIGGER_CLASS}`}>
                  <SelectValue placeholder="Marital status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All marital status</SelectItem>
                  {MARITAL_STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={communityFilter || '__all__'} onValueChange={(v) => setCommunityFilter(v === '__all__' ? '' : v)}>
                <SelectTrigger className={`w-[180px] ${FILTER_TRIGGER_CLASS}`}>
                  <SelectValue placeholder="Community" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">All communities</SelectItem>
                  {COMMUNITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={completionFilter} onValueChange={setCompletionFilter}>
                <SelectTrigger className={`w-[170px] ${FILTER_TRIGGER_CLASS}`}>
                  <SelectValue placeholder="Completion" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All profiles</SelectItem>
                  <SelectItem value="complete">Complete (≥80%)</SelectItem>
                  <SelectItem value="incomplete">Incomplete (&lt;80%)</SelectItem>
                </SelectContent>
              </Select>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-9 px-3 rounded-xl text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                >
                  Clear filters ({activeFilterCount})
                </button>
              )}
            </div>
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 text-muted-foreground">
                  <th className="text-left font-semibold px-5 py-3">Name</th>
                  <th className="text-left font-semibold px-5 py-3">Brought by</th>
                  <th className="text-left font-semibold px-5 py-3">Contact</th>
                  <th className="text-left font-semibold px-5 py-3">Status</th>
                  <th className="text-left font-semibold px-5 py-3">Signup</th>
                  <th className="text-left font-semibold px-5 py-3">Completion</th>
                  <th className="text-center font-semibold px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loadingReferrals ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                      Loading referrals…
                    </td>
                  </tr>
                ) : referrals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                      {debouncedSearch || activeFilterCount > 0
                        ? 'No matching referrals found.'
                        : scope === 'network'
                          ? 'No network profiles yet. Ask platform admin to add your community to a shared network.'
                          : 'No referrals yet. Share your link or QR code to get started.'}
                    </td>
                  </tr>
                ) : (
                  referrals.map((ref) => {
                    const completion = ref.profileCompletion ?? ref.completion ?? 0;
                    return (
                      <tr key={ref.id || ref.profileId || ref.userId} className="hover:bg-muted/40 transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{ref.fullName || ref.name || '—'}</span>
                            <GenderBadge gender={ref.gender} />
                            {completion >= 80 && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" title="Complete profile" />
                            )}
                          </div>
                          {ref.maritalStatus && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">{ref.maritalStatus}</p>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                            <Building2 className="w-3 h-3" />
                            {ref.originManager?.groupName || (ref.isOwnReferral ? stats?.groupName : '—')}
                          </span>
                          {ref.currentCity && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">{ref.currentCity}</p>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {ref.contactHidden ? (
                            <p className="text-xs text-muted-foreground italic">Hidden (network)</p>
                          ) : (
                            <>
                              <p className="text-muted-foreground">{ref.phone || '—'}</p>
                              <p className="text-xs text-muted-foreground">{ref.email || '—'}</p>
                            </>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {(ref.crmStatus || 'NEW').replace(/_/g, ' ')}
                          </span>
                          <div className="mt-1"><CommunityTag community={ref.community} /></div>
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">{formatDate(ref.createdAt || ref.signupDate)}</td>
                        <td className="px-5 py-3">
                          <CompletionBar percent={completion} />
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/community/profile/${ref.profileId || ref.id}`)}
                              className="h-8 px-2.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold hover:opacity-90 inline-flex items-center gap-1 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View
                            </button>
                            {ref.isOwnReferral && (
                              <button
                                type="button"
                                onClick={() => nudgeMember(ref)}
                                className="h-8 px-2.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 inline-flex items-center gap-1 transition-colors"
                                title="WhatsApp nudge"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-border">
            {loadingReferrals ? (
              <CommunityReferralsListSkeleton count={4} />
            ) : referralsError ? (
              <CommunityEmptyState
                icon={AlertTriangle}
                title="Could not load referrals"
                description={online ? 'Tap retry to reload your referral list.' : 'You appear to be offline.'}
                actionLabel="Retry"
                onAction={fetchReferrals}
                offline={!online}
              />
            ) : referrals.length === 0 ? (
              <CommunityEmptyState
                icon={Users}
                title="No referrals yet"
                description={referralsEmptyMessage}
              />
            ) : (
              referrals.map((ref) => (
                <CommunityReferralCard
                  key={ref.id || ref.profileId}
                  referral={ref}
                  groupName={stats?.groupName || groupName}
                  onView={viewReferral}
                  onNudge={nudgeMember}
                  formatDate={formatDate}
                />
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Page {page} of {totalPages} · {totalReferrals} total
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="w-8 h-8 rounded-lg border border-border flex items-center justify-center disabled:opacity-40 hover:bg-muted/40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="w-8 h-8 rounded-lg border border-border flex items-center justify-center disabled:opacity-40 hover:bg-muted/40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </section>

      {/* QR modal */}
      {showQr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          onClick={() => setShowQr(false)}
          role="presentation"
        >
          <div
            className="bg-card rounded-2xl border border-border shadow-xl p-6 w-full max-w-sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="community-referral-qr-title"
            aria-describedby="community-referral-qr-desc"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 id="community-referral-qr-title" className="text-base font-semibold text-foreground">Scan to join</h3>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="w-8 h-8 rounded-lg hover:bg-muted inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p id="community-referral-qr-desc" className="text-xs text-muted-foreground mb-4">
              Print this QR for events, WhatsApp status, or community notice boards.
            </p>
            <div className="flex justify-center p-4 rounded-xl bg-muted/40 border border-border">
              {qrSrc ? (
                <img src={qrSrc} alt="Referral QR code" className="w-[220px] h-[220px]" />
              ) : null}
            </div>
            <p className="text-[11px] text-muted-foreground mt-3 break-all text-center">{joinUrl}</p>
            <button
              type="button"
              onClick={copyReferralLink}
              className="mt-4 w-full h-10 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
            >
              Copy link
            </button>
          </div>
        </div>
      )}

      <CommunityFilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        scope={scope}
        peers={peers}
        originManagerId={originManagerId}
        setOriginManagerId={setOriginManagerId}
        genderFilter={genderFilter}
        setGenderFilter={setGenderFilter}
        maritalFilter={maritalFilter}
        setMaritalFilter={setMaritalFilter}
        communityFilter={communityFilter}
        setCommunityFilter={setCommunityFilter}
        completionFilter={completionFilter}
        setCompletionFilter={setCompletionFilter}
        activeFilterCount={activeFilterCount}
        onClear={clearFilters}
        savedPresets={savedPresets}
        onSavePreset={handleSaveFilterPreset}
        onApplyPreset={applyFiltersFromPreset}
        onDeletePreset={handleDeleteFilterPreset}
      />

      {features?.manualAdd !== false && (
      <CommunityAddReferralSheet
        open={showAddReferral}
        onClose={() => setShowAddReferral(false)}
        groupName={stats?.groupName}
        onCreated={() => {
          fetchReferrals();
          loadStats();
        }}
      />
      )}

      {features?.manualAdd !== false && (
      <CommunityMobileStickyBar>
        <button
          type="button"
          onClick={() => setShowAddReferral(true)}
          className="h-11 w-11 rounded-xl border border-primary/30 bg-primary/5 text-primary inline-flex items-center justify-center"
          aria-label="Add referral"
        >
          <UserPlus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={copyReferralLink}
          disabled={!joinUrl}
          className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Copy className="w-4 h-4" />
          Copy link
        </button>
        <button
          type="button"
          onClick={shareOnWhatsApp}
          disabled={!joinUrl}
          className="h-11 w-11 rounded-xl bg-emerald-600 text-white inline-flex items-center justify-center disabled:opacity-50"
          aria-label="Share on WhatsApp"
        >
          <MessageCircle className="w-4 h-4" />
        </button>
      </CommunityMobileStickyBar>
      )}
    </div>
  );
}
