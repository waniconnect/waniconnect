import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import toast from 'react-hot-toast';
import {
  Users,
  UserPlus,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageCircle,
  Building2,
  AlertTriangle,
  Download,
} from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { useCommunityLayout } from './communityLayoutContext';
import {
  getCommunityReferrals,
  getCommunityDashboard,
  getNetworkPeers,
} from '../../services/communityService';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { CommunityFilterSheet } from './CommunityFilterSheet';
import { CommunityReferralCard } from './CommunityReferralCard';
import { CommunityMobileStickyBar } from './CommunityMobileStickyBar';
import { CommunityEmptyState } from './CommunityEmptyState';
import { CommunityReferralsListSkeleton } from './CommunitySkeletons';
import { CommunityAddReferralSheet } from './CommunityAddReferralSheet';
import {
  loadCommunityFilterPresets,
  upsertCommunityFilterPreset,
  deleteCommunityFilterPreset,
} from './communityFilterPresets';
import { lifecycleLabel } from './communityPartnerLifecycle';
import {
  CompletionBar,
  GenderBadge,
  CommunityTag,
  ProfileCompleteIcon,
  formatPartnerDate,
  whatsappShareUrl,
  downloadCsv,
  PROFILE_BUCKET_PARAMS,
  PROFILE_BUCKET_LABELS,
} from './communityPartnerUi';

const PAGE_SIZE = 15;
const FILTER_TRIGGER_CLASS = 'h-9 !py-0 !px-3 text-sm';

export function CommunityProfilesScreen() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuthContext();
  const { groupName, online, features } = useCommunityLayout();

  const bucket = searchParams.get('bucket') || '';
  const bucketParams = PROFILE_BUCKET_PARAMS[bucket] || {};

  const [stats, setStats] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [totalReferrals, setTotalReferrals] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [completionFilter, setCompletionFilter] = useState(bucketParams.completionFilter || 'all');
  const [crmStatusFilter, setCrmStatusFilter] = useState(bucketParams.crmStatus || '');
  const [genderFilter, setGenderFilter] = useState('');
  const [maritalFilter, setMaritalFilter] = useState('');
  const [communityFilter, setCommunityFilter] = useState('');
  const [scope, setScope] = useState('mine');
  const [originManagerId, setOriginManagerId] = useState('');
  const [peers, setPeers] = useState([]);
  const [loadingReferrals, setLoadingReferrals] = useState(true);
  const [referralsError, setReferralsError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showAddReferral, setShowAddReferral] = useState(searchParams.get('action') === 'add');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [savedPresets, setSavedPresets] = useState([]);

  useEffect(() => {
    if (bucketParams.completionFilter) setCompletionFilter(bucketParams.completionFilter);
    if (bucketParams.crmStatus) setCrmStatusFilter(bucketParams.crmStatus);
    setPage(1);
  }, [bucket]);

  useEffect(() => {
    if (searchParams.get('action') === 'add') setShowAddReferral(true);
  }, [searchParams]);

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
  }, [debouncedSearch, completionFilter, crmStatusFilter, genderFilter, maritalFilter, communityFilter, scope, originManagerId]);

  useEffect(() => {
    getCommunityDashboard().then(setStats).catch(() => {});
    getNetworkPeers().then((d) => setPeers(d.peers || [])).catch(() => {});
  }, []);

  const fetchReferrals = useCallback(() => {
    setLoadingReferrals(true);
    setReferralsError(false);
    const params = { page, limit: PAGE_SIZE, scope };
    if (debouncedSearch) params.search = debouncedSearch;
    if (completionFilter !== 'all') params.completionFilter = completionFilter;
    if (crmStatusFilter) params.crmStatus = crmStatusFilter;
    if (genderFilter) params.gender = genderFilter;
    if (maritalFilter) params.maritalStatus = maritalFilter;
    if (communityFilter) params.community = communityFilter;
    if (originManagerId) params.originManagerId = originManagerId;

    getCommunityReferrals(params)
      .then((data) => {
        setReferrals(data.items || []);
        setTotalReferrals(data.total ?? 0);
      })
      .catch(() => {
        setReferralsError(true);
        toast.error('Failed to load profiles');
      })
      .finally(() => setLoadingReferrals(false));
  }, [page, debouncedSearch, completionFilter, crmStatusFilter, genderFilter, maritalFilter, communityFilter, scope, originManagerId]);

  useEffect(() => { fetchReferrals(); }, [fetchReferrals]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalReferrals / PAGE_SIZE)),
    [totalReferrals],
  );

  const nudgeMember = (ref) => {
    if (ref.contactHidden || !ref.isOwnReferral) {
      toast.error('Contact hidden for network profiles.');
      return;
    }
    const name = ref.fullName || 'there';
    const completion = Math.round(ref.completion ?? 0);
    const text = `Hi ${name}, your profile is ${completion}% complete on Wani Connect. Please finish remaining details: ${window.location.origin}/profile`;
    window.open(whatsappShareUrl(text, ref.phone), '_blank', 'noopener,noreferrer');
  };

  const activeFilterCount = [genderFilter, maritalFilter, communityFilter, crmStatusFilter].filter(Boolean).length
    + (completionFilter !== 'all' ? 1 : 0);

  const pageTitle = bucket ? PROFILE_BUCKET_LABELS[bucket] || 'Profiles' : 'All profiles';

  return (
    <div className="w-full space-y-4 text-foreground pb-24 lg:pb-0">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{pageTitle}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Search by name, phone, or email · {totalReferrals} profiles
          </p>
        </div>
        <div className="flex gap-2">
          {features?.manualAdd !== false && (
            <button
              type="button"
              onClick={() => setShowAddReferral(true)}
              className="h-10 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              Add profile
            </button>
          )}
        </div>
      </header>

      <section className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {['mine', 'network', 'all'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setScope(s); setOriginManagerId(''); }}
                className={`h-9 px-3 rounded-xl text-xs font-semibold capitalize ${
                  scope === s ? 'bg-primary text-primary-foreground' : 'border border-border text-muted-foreground'
                }`}
              >
                {s === 'mine' ? 'My community' : s}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFilterSheetOpen(true)}
              className="md:hidden ml-auto h-9 px-3 rounded-xl border border-border text-xs font-semibold inline-flex items-center gap-1"
            >
              <Filter className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, email…"
              className="w-full h-11 rounded-xl border border-border bg-muted/40 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="hidden md:flex flex-wrap gap-2">
            <Select value={genderFilter || '__all__'} onValueChange={(v) => setGenderFilter(v === '__all__' ? '' : v)}>
              <SelectTrigger className={`w-[130px] ${FILTER_TRIGGER_CLASS}`}><SelectValue placeholder="Gender" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All genders</SelectItem>
                <SelectItem value="Male">Male</SelectItem>
                <SelectItem value="Female">Female</SelectItem>
              </SelectContent>
            </Select>
            <Select value={completionFilter} onValueChange={setCompletionFilter}>
              <SelectTrigger className={`w-[160px] ${FILTER_TRIGGER_CLASS}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All completion</SelectItem>
                <SelectItem value="complete">Complete (≥80%)</SelectItem>
                <SelectItem value="incomplete">Incomplete (&lt;80%)</SelectItem>
              </SelectContent>
            </Select>
            <Select value={crmStatusFilter || '__all__'} onValueChange={(v) => setCrmStatusFilter(v === '__all__' ? '' : v)}>
              <SelectTrigger className={`w-[170px] ${FILTER_TRIGGER_CLASS}`}><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All statuses</SelectItem>
                {['NEW', 'CONTACTED', 'PROFILE_IN_PROGRESS', 'READY_TO_MATCH', 'ON_HOLD', 'CLOSED'].map((s) => (
                  <SelectItem key={s} value={s}>{s.replace(/_/g, ' ')}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {activeFilterCount > 0 && (
              <button type="button" onClick={() => {
                setGenderFilter(''); setMaritalFilter(''); setCommunityFilter('');
                setCompletionFilter('all'); setCrmStatusFilter(''); setOriginManagerId('');
                setSearchParams({});
              }} className="text-xs text-primary font-medium px-2">
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 text-muted-foreground">
                <th className="text-left font-semibold px-5 py-3">Name</th>
                <th className="text-left font-semibold px-5 py-3">Source</th>
                <th className="text-left font-semibold px-5 py-3">Contact</th>
                <th className="text-left font-semibold px-5 py-3">Age</th>
                <th className="text-left font-semibold px-5 py-3">Education</th>
                <th className="text-left font-semibold px-5 py-3">Occupation</th>
                <th className="text-left font-semibold px-5 py-3">Lifecycle</th>
                <th className="text-left font-semibold px-5 py-3">Status</th>
                <th className="text-left font-semibold px-5 py-3">Added</th>
                <th className="text-left font-semibold px-5 py-3">Completion</th>
                <th className="text-center font-semibold px-5 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loadingReferrals ? (
                <tr><td colSpan={11} className="px-5 py-10 text-center text-muted-foreground">Loading…</td></tr>
              ) : referrals.length === 0 ? (
                <tr><td colSpan={11} className="px-5 py-10 text-center text-muted-foreground">No profiles found.</td></tr>
              ) : (
                referrals.map((ref) => {
                  const completion = ref.completion ?? 0;
                  return (
                    <tr key={ref.userId || ref.profileId} className="hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{ref.fullName || '—'}</span>
                          <GenderBadge gender={ref.gender} />
                          <ProfileCompleteIcon completion={completion} />
                        </div>
                        {ref.currentCity && <p className="text-[11px] text-muted-foreground">{ref.currentCity}</p>}
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                          <Building2 className="w-3 h-3" />
                          {ref.originManager?.groupName || groupName || stats?.groupName}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        {ref.contactHidden ? (
                          <span className="text-xs italic text-muted-foreground">Hidden</span>
                        ) : (
                          <>
                            <p>{ref.phone || '—'}</p>
                            <p className="text-xs text-muted-foreground">{ref.email || ''}</p>
                          </>
                        )}
                      </td>
                      <td className="px-5 py-3 text-muted-foreground tabular-nums">{ref.age ?? '—'}</td>
                      <td className="px-5 py-3 text-xs max-w-[140px] truncate">{ref.education || '—'}</td>
                      <td className="px-5 py-3 text-xs max-w-[120px] truncate">{ref.occupation || '—'}</td>
                      <td className="px-5 py-3">
                        <span className="text-[11px] font-medium">{lifecycleLabel(ref.lifecycleStage)}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-[11px] font-medium text-muted-foreground">{(ref.crmStatus || 'NEW').replace(/_/g, ' ')}</span>
                        <div className="mt-1"><CommunityTag community={ref.community} /></div>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{formatPartnerDate(ref.createdAt)}</td>
                      <td className="px-5 py-3"><CompletionBar percent={completion} /></td>
                      <td className="px-5 py-3">
                        <div className="flex justify-center gap-1">
                          <button type="button" onClick={() => navigate(`/community/profile/${ref.profileId || ref.userId}`)} className="h-8 px-2 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {ref.isOwnReferral && (
                            <button type="button" onClick={() => nudgeMember(ref)} className="h-8 px-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs">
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

        <div className="md:hidden divide-y divide-border">
          {loadingReferrals ? (
            <CommunityReferralsListSkeleton count={4} />
          ) : referralsError ? (
            <CommunityEmptyState icon={AlertTriangle} title="Could not load" actionLabel="Retry" onAction={fetchReferrals} />
          ) : referrals.length === 0 ? (
            <CommunityEmptyState icon={Users} title="No profiles yet" description="Share your invite link or add profiles manually." />
          ) : (
            referrals.map((ref) => (
              <CommunityReferralCard
                key={ref.profileId || ref.userId}
                referral={ref}
                groupName={groupName || stats?.groupName}
                onView={(r) => navigate(`/community/profile/${r.profileId || r.userId}`)}
                onNudge={nudgeMember}
                formatDate={formatPartnerDate}
              />
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
            <div className="flex gap-1">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="w-8 h-8 rounded-lg border disabled:opacity-40"><ChevronLeft className="w-4 h-4 mx-auto" /></button>
              <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="w-8 h-8 rounded-lg border disabled:opacity-40"><ChevronRight className="w-4 h-4 mx-auto" /></button>
            </div>
          </div>
        )}
      </section>

      <CommunityMobileStickyBar>
        {features?.manualAdd !== false && (
          <button
            type="button"
            onClick={() => setShowAddReferral(true)}
            className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            Add profile
          </button>
        )}
        <button
          type="button"
          disabled={exporting}
          onClick={async () => {
            setExporting(true);
            try {
              const data = await getCommunityReferrals({ page: 1, limit: 500, scope });
              const items = data.items || [];
              downloadCsv('waniconnect-profiles.csv', [
                ['Name', 'Phone', 'Email', 'City', 'Status', 'Completion'],
                ...items.map((r) => [r.fullName, r.phone, r.email, r.currentCity, r.crmStatus, r.completion]),
              ]);
              toast.success(`Exported ${items.length} profiles`);
            } catch { toast.error('Export failed'); }
            finally { setExporting(false); }
          }}
          className="h-11 px-4 rounded-xl border border-border text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </CommunityMobileStickyBar>

      <CommunityAddReferralSheet
        open={showAddReferral}
        onOpenChange={(open) => {
          setShowAddReferral(open);
          if (!open && searchParams.get('action')) {
            searchParams.delete('action');
            setSearchParams(searchParams, { replace: true });
          }
        }}
        onSuccess={() => { fetchReferrals(); setShowAddReferral(false); }}
      />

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
        onClear={() => {
          setGenderFilter('');
          setMaritalFilter('');
          setCommunityFilter('');
          setCompletionFilter('all');
          setCrmStatusFilter('');
          setOriginManagerId('');
          setSearchParams({});
        }}
        savedPresets={savedPresets}
        onSavePreset={(name) => {
          if (!user?.id) return;
          upsertCommunityFilterPreset(user.id, name, {
            scope, genderFilter, maritalFilter, communityFilter, completionFilter, originManagerId, search: debouncedSearch,
          });
          setSavedPresets(loadCommunityFilterPresets(user.id));
        }}
        onDeletePreset={(id) => user?.id && setSavedPresets(deleteCommunityFilterPreset(user.id, id))}
        onApplyPreset={(filters) => {
          if (!filters) return;
          setScope(filters.scope || 'mine');
          setGenderFilter(filters.genderFilter || '');
          setMaritalFilter(filters.maritalFilter || '');
          setCommunityFilter(filters.communityFilter || '');
          setCompletionFilter(filters.completionFilter || 'all');
          setOriginManagerId(filters.originManagerId || '');
          if (filters.search != null) setSearch(filters.search);
        }}
      />
    </div>
  );
}
