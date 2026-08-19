import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link2, Network, Plus, Trash2, UserPlus, Users, Download, BarChart3, Shield, Activity } from 'lucide-react';
import {
  listCommunityManagers,
  createCommunityManager,
  listCommunityNetworks,
  createCommunityNetwork,
  addCommunityNetworkMember,
  removeCommunityNetworkMember,
  listAllCommunityReferrals,
  exportCommunityReferralsCsv,
  deactivateCommunityManager,
  getCommunityOversight,
  getAdminCommunityCrmFeatures,
  listCommunityManagerTeam,
  addCommunityManagerTeamMember,
  reassignCommunityReferral,
  patchAdminUserCrm,
} from '../../services/adminService';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminError,
  AdminInput,
  AdminPageHeader,
  AdminRefreshButton,
  AdminSelect,
  AdminTablePagination,
  formatAdminDate,
} from './adminUi';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const CRM_STATUSES = [
  'NEW',
  'CONTACTED',
  'PROFILE_IN_PROGRESS',
  'READY_TO_MATCH',
  'ON_HOLD',
  'CLOSED',
];

const SOURCE_LABELS = {
  SIGNUP_REF: 'Referral link',
  CRM_MANUAL: 'CRM manual',
  JOIN_LINK: 'Link visit',
};

export function AdminCommunityScreen() {
  const [managers, setManagers] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [referralTotal, setReferralTotal] = useState(0);
  const [referralPage, setReferralPage] = useState(1);
  const [referralPageSize, setReferralPageSize] = useState(25);
  const [referralQuery, setReferralQuery] = useState('');
  const [referralSearch, setReferralSearch] = useState('');
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [exportingReferrals, setExportingReferrals] = useState(false);
  const [metrics, setMetrics] = useState(null);
  const [crmFeatures, setCrmFeatures] = useState(null);
  const [oversightDays, setOversightDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creatingCm, setCreatingCm] = useState(false);
  const [creatingNetwork, setCreatingNetwork] = useState(false);
  const [selectedCmId, setSelectedCmId] = useState('');
  const [team, setTeam] = useState([]);
  const [teamLoading, setTeamLoading] = useState(false);
  const [creatingTeam, setCreatingTeam] = useState(false);

  const [cmForm, setCmForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    groupName: '',
    slug: '',
    description: '',
  });
  const [teamForm, setTeamForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF',
  });
  const [networkName, setNetworkName] = useState('');
  const [addMember, setAddMember] = useState({});

  const loadReferrals = useCallback(async () => {
    setReferralsLoading(true);
    try {
      const r = await listAllCommunityReferrals({
        search: referralSearch || undefined,
        page: referralPage,
        pageSize: referralPageSize,
      });
      setReferrals(r?.items || []);
      setReferralTotal(Number(r?.total) || 0);
      const serverPage = Number(r?.page) || 1;
      if (serverPage !== referralPage) setReferralPage(serverPage);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load referrals');
    } finally {
      setReferralsLoading(false);
    }
  }, [referralPage, referralPageSize, referralSearch]);

  const loadShell = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const flags = await getAdminCommunityCrmFeatures().catch(() => null);
      setCrmFeatures(flags);
      const oversightEnabled = flags?.adminOversight !== false;

      const requests = [
        listCommunityManagers(),
        listCommunityNetworks(),
      ];
      if (oversightEnabled) {
        requests.push(getCommunityOversight({ days: oversightDays }));
      }

      const results = await Promise.all(requests);
      setManagers(Array.isArray(results[0]) ? results[0] : []);
      setNetworks(Array.isArray(results[1]) ? results[1] : []);
      setMetrics(oversightEnabled ? (results[2] || null) : null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load community admin data');
    } finally {
      setLoading(false);
    }
  }, [oversightDays]);

  const loadAll = useCallback(async () => {
    await Promise.all([loadShell(), loadReferrals()]);
  }, [loadShell, loadReferrals]);

  useEffect(() => {
    loadShell();
  }, [loadShell]);

  useEffect(() => {
    loadReferrals();
  }, [loadReferrals]);

  const referralPageCount = Math.max(1, Math.ceil(referralTotal / referralPageSize) || 1);
  const referralFrom = referralTotal === 0 ? 0 : (referralPage - 1) * referralPageSize + 1;
  const referralTo = Math.min(referralPage * referralPageSize, referralTotal);

  useEffect(() => {
    const handle = setTimeout(() => {
      setReferralPage(1);
      setReferralSearch(referralQuery.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [referralQuery]);

  useEffect(() => {
    if (!selectedCmId) {
      setTeam([]);
      return;
    }
    let cancelled = false;
    setTeamLoading(true);
    listCommunityManagerTeam(selectedCmId)
      .then((result) => {
        if (!cancelled) setTeam(Array.isArray(result?.members) ? result.members : Array.isArray(result) ? result : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setTeam([]);
          toast.error(err?.response?.data?.message || 'Could not load team');
        }
      })
      .finally(() => {
        if (!cancelled) setTeamLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCmId]);

  const unusedManagersFor = useMemo(() => {
    return (network) => {
      const memberIds = new Set((network.members || []).map((x) => x.id));
      return managers.filter((m) => m.isActive !== false && !memberIds.has(m.id));
    };
  }, [managers]);

  const onCreateCm = async (e) => {
    e.preventDefault();
    setCreatingCm(true);
    setError('');
    try {
      const payload = {
        ...cmForm,
        slug: cmForm.slug || slugify(cmForm.groupName),
      };
      await createCommunityManager(payload);
      toast.success('Community manager created');
      setCmForm({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        groupName: '',
        slug: '',
        description: '',
      });
      await loadAll();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create manager');
    } finally {
      setCreatingCm(false);
    }
  };

  const onCreateTeam = async (e) => {
    e.preventDefault();
    if (!selectedCmId) {
      setError('Select a community organization first.');
      return;
    }
    setCreatingTeam(true);
    setError('');
    try {
      await addCommunityManagerTeamMember(selectedCmId, teamForm);
      toast.success('Org staff account created');
      setTeamForm({ fullName: '', email: '', phone: '', password: '', role: 'STAFF' });
      const result = await listCommunityManagerTeam(selectedCmId);
      setTeam(Array.isArray(result?.members) ? result.members : Array.isArray(result) ? result : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create org staff');
    } finally {
      setCreatingTeam(false);
    }
  };

  const onCreateNetwork = async (e) => {
    e.preventDefault();
    if (!networkName.trim()) return;
    setCreatingNetwork(true);
    try {
      await createCommunityNetwork({ name: networkName.trim() });
      toast.success('Network created');
      setNetworkName('');
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to create network');
    } finally {
      setCreatingNetwork(false);
    }
  };

  const onAddMember = async (networkId) => {
    const communityManagerId = addMember[networkId];
    if (!communityManagerId) {
      toast.error('Select a community manager');
      return;
    }
    try {
      await addCommunityNetworkMember(networkId, communityManagerId);
      toast.success('Added to network');
      setAddMember((prev) => ({ ...prev, [networkId]: '' }));
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add member');
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Community CRM"
        description="Platform oversight, partner health, governance queues, and global referral controls."
        actions={(
          <div className="flex items-center gap-2">
            <AdminSelect
              label=""
              value={String(oversightDays)}
              onChange={(e) => setOversightDays(Number(e.target.value))}
              className="h-10 w-32"
            >
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
            </AdminSelect>
            <AdminRefreshButton onClick={loadAll} loading={loading} />
          </div>
        )}
      />
      <AdminError message={error} />

      {crmFeatures?.adminOversight === false && (
        <AdminCard className="mb-6 p-4 text-sm text-muted-foreground">
          Platform oversight panel is temporarily disabled via COMMUNITY_CRM_ADMIN_OVERSIGHT_ENABLED.
        </AdminCard>
      )}

      {metrics ? (
        <>
        <AdminCard className="mb-6 p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Platform oversight</h2>
            <AdminBadge>{metrics.windowDays || oversightDays}d window</AdminBadge>
          </div>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            <div className="rounded-xl bg-muted/40 p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Link visits</p>
              <p className="text-xl font-bold">{metrics.funnel?.linkVisits ?? 0}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Signups</p>
              <p className="text-xl font-bold">{metrics.funnel?.signupsComplete ?? 0}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Conversion</p>
              <p className="text-xl font-bold">
                {metrics.funnel?.conversionPct != null ? `${metrics.funnel.conversionPct}%` : '—'}
              </p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Ready to match</p>
              <p className="text-xl font-bold">{metrics.readyToMatch ?? 0}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Pending adopts</p>
              <p className="text-xl font-bold">{metrics.governance?.pendingAdoptCount ?? 0}</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Pending intros</p>
              <p className="text-xl font-bold">{metrics.governance?.pendingIntroCount ?? 0}</p>
            </div>
          </div>

          {(metrics.communities || []).length > 0 && (
            <div className="mb-4 overflow-x-auto">
              <table className="min-w-full text-left text-xs">
                <thead className="text-muted-foreground uppercase">
                  <tr>
                    <th className="py-2 pr-3">Community</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2 pr-3">This month</th>
                    <th className="py-2 pr-3">Visits</th>
                    <th className="py-2 pr-3">Signups</th>
                    <th className="py-2 pr-3">Conv.</th>
                    <th className="py-2 pr-3">Stale NEW</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.communities.map((c) => (
                    <tr key={c.id} className="border-t border-border">
                      <td className="py-2 pr-3 font-medium">{c.groupName}</td>
                      <td className="py-2 pr-3">{c.totalReferrals ?? 0}</td>
                      <td className="py-2 pr-3">{c.referralsThisMonth ?? 0}</td>
                      <td className="py-2 pr-3">{c.linkVisits ?? 0}</td>
                      <td className="py-2 pr-3">{c.signupsInWindow ?? 0}</td>
                      <td className="py-2 pr-3">
                        {c.conversionPct != null ? `${c.conversionPct}%` : '—'}
                      </td>
                      <td className="py-2 pr-3">
                        {(c.staleNew ?? 0) > 0 ? (
                          <AdminBadge tone="amber">{c.staleNew}</AdminBadge>
                        ) : '0'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {(metrics.sourceCounts || []).length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {metrics.sourceCounts.map((row) => (
                <span key={row.source} className="rounded-lg bg-muted/50 px-2.5 py-1 text-xs">
                  {SOURCE_LABELS[row.source] || row.source}: <strong>{row.count}</strong>
                </span>
              ))}
            </div>
          )}
        </AdminCard>

        {(metrics.governance?.pendingAdopts || []).length > 0 && (
          <AdminCard className="mb-6 p-5">
            <div className="mb-3 flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <h2 className="font-semibold">Governance queue — pending adopt requests</h2>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">
              Network managers requesting visibility into another community&apos;s referral. Read-only for admin; communities resolve among themselves.
            </p>
            <ul className="space-y-2 max-h-56 overflow-y-auto text-sm">
              {metrics.governance.pendingAdopts.map((row) => (
                <li key={row.id} className="rounded-lg border border-border px-3 py-2">
                  <p className="font-medium">{row.candidateName || 'Profile'}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.requestingManager?.groupName} requested adopt
                    {row.originManager ? ` · origin: ${row.originManager}` : ''}
                    {' · '}
                    {formatAdminDate(row.requestedAt)}
                  </p>
                </li>
              ))}
            </ul>
          </AdminCard>
        )}

        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <AdminCard className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <h2 className="font-semibold">Attribution activity</h2>
            </div>
            <ul className="space-y-1.5 max-h-64 overflow-y-auto text-xs">
              {(metrics.recentAttribution || []).map((log) => (
                <li key={log.id} className="border-b border-border/60 pb-1.5">
                  <span className="font-medium capitalize">
                    {(log.eventType || '').replace(/_/g, ' ').toLowerCase()}
                  </span>
                  {' · '}
                  {log.communityManager?.groupName || '—'}
                  {log.user?.fullName ? ` · ${log.user.fullName}` : ''}
                  <div className="text-muted-foreground">{formatAdminDate(log.createdAt)}</div>
                </li>
              ))}
              {(metrics.recentAttribution || []).length === 0 && (
                <li className="text-muted-foreground">No attribution events in this window.</li>
              )}
            </ul>
          </AdminCard>

          <AdminCard className="p-5">
            <div className="mb-3 flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <h2 className="font-semibold">Community CRM audit trail</h2>
            </div>
            <ul className="space-y-1.5 max-h-64 overflow-y-auto text-xs">
              {(metrics.recentCrmAudits || []).map((log) => (
                <li key={log.id} className="border-b border-border/60 pb-1.5">
                  <span className="font-medium">{log.action}</span>
                  {' · '}
                  {log.communityManager?.groupName || '—'}
                  {log.actor?.fullName ? ` · ${log.actor.fullName}` : ''}
                  <div className="text-muted-foreground">{formatAdminDate(log.createdAt)}</div>
                </li>
              ))}
              {(metrics.recentCrmAudits || []).length === 0 && (
                <li className="text-muted-foreground">No CRM audit events yet.</li>
              )}
            </ul>
          </AdminCard>
        </div>
        </>
      ) : null}

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <AdminCard className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Add community manager</h2>
          </div>
          <form onSubmit={onCreateCm} className="grid gap-3 sm:grid-cols-2">
            <AdminInput label="Full name" required value={cmForm.fullName} onChange={(e) => setCmForm((p) => ({ ...p, fullName: e.target.value }))} />
            <AdminInput label="Email" type="email" required value={cmForm.email} onChange={(e) => setCmForm((p) => ({ ...p, email: e.target.value }))} />
            <AdminInput label="Phone" value={cmForm.phone} onChange={(e) => setCmForm((p) => ({ ...p, phone: e.target.value }))} />
            <AdminInput label="Password" type="password" required minLength={8} value={cmForm.password} onChange={(e) => setCmForm((p) => ({ ...p, password: e.target.value }))} />
            <AdminInput
              label="Group name"
              required
              value={cmForm.groupName}
              onChange={(e) =>
                setCmForm((p) => ({
                  ...p,
                  groupName: e.target.value,
                  slug: p.slug || slugify(e.target.value),
                }))
              }
            />
            <AdminInput label="Slug" required value={cmForm.slug} onChange={(e) => setCmForm((p) => ({ ...p, slug: slugify(e.target.value) }))} />
            <div className="sm:col-span-2">
              <AdminInput label="Description" value={cmForm.description} onChange={(e) => setCmForm((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <AdminButton type="submit" loading={creatingCm} className="sm:col-span-2">
              Create manager
            </AdminButton>
          </form>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Add community org staff</h2>
          </div>
          <p className="mb-3 text-xs text-muted-foreground">
            Creates a COMMUNITY_MANAGER login attached to an existing organization as ADMIN or STAFF.
          </p>
          <AdminSelect
            label="Organization"
            value={selectedCmId}
            onChange={(e) => setSelectedCmId(e.target.value)}
          >
            <option value="">Select community…</option>
            {managers.filter((m) => m.isActive !== false).map((m) => (
              <option key={m.id} value={m.id}>{m.groupName} — {m.fullName}</option>
            ))}
          </AdminSelect>
          <form onSubmit={onCreateTeam} className="mt-3 grid gap-3 sm:grid-cols-2">
            <AdminInput label="Full name" required value={teamForm.fullName} onChange={(e) => setTeamForm((p) => ({ ...p, fullName: e.target.value }))} />
            <AdminInput label="Email" type="email" required value={teamForm.email} onChange={(e) => setTeamForm((p) => ({ ...p, email: e.target.value }))} />
            <AdminInput label="Phone" value={teamForm.phone} onChange={(e) => setTeamForm((p) => ({ ...p, phone: e.target.value }))} />
            <AdminSelect label="Org role" value={teamForm.role} onChange={(e) => setTeamForm((p) => ({ ...p, role: e.target.value }))}>
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admin</option>
            </AdminSelect>
            <div className="sm:col-span-2">
              <AdminInput label="Password" type="password" required minLength={8} value={teamForm.password} onChange={(e) => setTeamForm((p) => ({ ...p, password: e.target.value }))} />
            </div>
            <AdminButton type="submit" loading={creatingTeam} className="sm:col-span-2" disabled={!selectedCmId}>
              Create org staff
            </AdminButton>
          </form>
          {selectedCmId ? (
            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Team {teamLoading ? '…' : `(${team.length})`}
              </p>
              <ul className="space-y-2">
                {team.map((member) => (
                  <li key={member.id} className="flex items-center justify-between text-sm">
                    <span>{member.fullName || member.email}</span>
                    <AdminBadge>{member.role || 'STAFF'}</AdminBadge>
                  </li>
                ))}
                {!teamLoading && team.length === 0 ? (
                  <li className="text-sm text-muted-foreground">No additional org members yet.</li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </AdminCard>
      </div>

      <AdminCard className="mb-6 overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">Community managers</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Login</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Referrals</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {managers.map((m) => (
                <tr key={m.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{m.groupName}</td>
                  <td className="px-4 py-3">
                    <div>{m.fullName}</div>
                    <div className="text-xs text-muted-foreground">{m.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">/join/{m.slug}</td>
                  <td className="px-4 py-3">{m.referralCount ?? 0}</td>
                  <td className="px-4 py-3">
                    <AdminBadge tone={m.isActive === false ? 'red' : 'green'}>
                      {m.isActive === false ? 'Inactive' : 'Active'}
                    </AdminBadge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {m.isActive !== false ? (
                      <AdminButton
                        variant="danger"
                        className="h-8 text-xs"
                        onClick={async () => {
                          if (!window.confirm(`Deactivate ${m.groupName}?`)) return;
                          await deactivateCommunityManager(m.id);
                          toast.success('Deactivated');
                          loadAll();
                        }}
                      >
                        Deactivate
                      </AdminButton>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      <AdminCard className="mb-6 p-5">
        <div className="mb-3 flex items-center gap-2">
          <Network className="h-4 w-4 text-primary" />
          <h2 className="font-semibold">Shared networks</h2>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">
          Managers in the same network can browse each other&apos;s referrals (contacts stay private).
        </p>
        <form onSubmit={onCreateNetwork} className="mb-4 flex flex-wrap gap-2">
          <div className="min-w-[220px] flex-1">
            <AdminInput
              placeholder="Network name"
              value={networkName}
              onChange={(e) => setNetworkName(e.target.value)}
            />
          </div>
          <AdminButton type="submit" loading={creatingNetwork}>
            <Plus className="h-4 w-4" />
            Create network
          </AdminButton>
        </form>
        <div className="space-y-3">
          {networks.map((n) => (
            <div key={n.id} className="rounded-xl border border-border p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-semibold">{n.name}</p>
                <AdminBadge tone={n.isActive ? 'green' : 'red'}>{n.isActive ? 'Active' : 'Inactive'}</AdminBadge>
              </div>
              <div className="mb-3 flex flex-wrap gap-2">
                {(n.members || []).map((m) => (
                  <span
                    key={m.membershipId || m.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-medium"
                  >
                    {m.groupName}
                    <button
                      type="button"
                      title="Remove"
                      onClick={async () => {
                        await removeCommunityNetworkMember(n.id, m.id);
                        toast.success('Removed');
                        loadAll();
                      }}
                    >
                      <Trash2 className="h-3 w-3 text-red-500" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  className="h-9 rounded-lg border border-border bg-transparent px-2 text-sm"
                  value={addMember[n.id] || ''}
                  onChange={(e) => setAddMember((p) => ({ ...p, [n.id]: e.target.value }))}
                >
                  <option value="">Add manager…</option>
                  {unusedManagersFor(n).map((m) => (
                    <option key={m.id} value={m.id}>{m.groupName}</option>
                  ))}
                </select>
                <AdminButton variant="secondary" className="h-9" onClick={() => onAddMember(n.id)}>
                  Add
                </AdminButton>
              </div>
            </div>
          ))}
          {networks.length === 0 ? <p className="text-sm text-muted-foreground">No networks yet.</p> : null}
        </div>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">All referrals</h2>
            {referralsLoading ? <span className="text-xs text-muted-foreground">Loading…</span> : null}
          </div>
          <div className="flex w-full flex-col gap-2 sm:max-w-md sm:flex-row sm:items-center">
            <AdminInput
              placeholder="Search name, email, phone…"
              value={referralQuery}
              onChange={(e) => setReferralQuery(e.target.value)}
            />
            <AdminButton
              variant="secondary"
              className="h-11 shrink-0"
              disabled={exportingReferrals}
              onClick={async () => {
                setExportingReferrals(true);
                try {
                  await exportCommunityReferralsCsv({ search: referralSearch || undefined });
                } catch (err) {
                  toast.error(err?.response?.data?.message || 'Export failed');
                } finally {
                  setExportingReferrals(false);
                }
              }}
            >
              <Download className="h-4 w-4" /> CSV
            </AdminButton>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Brought by</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Signed up</th>
                <th className="px-4 py-3">Admin controls</th>
              </tr>
            </thead>
            <tbody>
              {referrals.map((r) => (
                <tr key={r.userId} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{r.fullName}</td>
                  <td className="px-4 py-3">{r.originManager?.groupName || '—'}</td>
                  <td className="px-4 py-3">
                    <select
                      className="h-8 rounded-lg border border-border bg-transparent px-2 text-xs"
                      value={r.crmStatus || 'NEW'}
                      onChange={async (e) => {
                        try {
                          await patchAdminUserCrm(r.userId, e.target.value);
                          toast.success('CRM status updated (admin override)');
                          loadReferrals();
                        } catch (err) {
                          toast.error(err?.response?.data?.message || 'Update failed');
                        }
                      }}
                    >
                      {CRM_STATUSES.map((s) => (
                        <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">{r.currentCity || '—'}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatAdminDate(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    {crmFeatures?.adminReassign !== false ? (
                    <select
                      className="h-8 max-w-[160px] rounded-lg border border-border bg-transparent px-2 text-xs"
                      value={r.originManager?.id || ''}
                      onChange={async (e) => {
                        const nextId = e.target.value;
                        if (!nextId || nextId === r.originManager?.id) return;
                        if (!window.confirm(`Reassign ${r.fullName} to selected community?`)) {
                          e.target.value = r.originManager?.id || '';
                          return;
                        }
                        try {
                          await reassignCommunityReferral(r.userId, nextId);
                          toast.success('Referral reassigned');
                          loadReferrals();
                          loadShell();
                        } catch (err) {
                          toast.error(err?.response?.data?.message || 'Reassign failed');
                          e.target.value = r.originManager?.id || '';
                        }
                      }}
                    >
                      <option value="">Reassign…</option>
                      {managers.filter((m) => m.isActive !== false).map((m) => (
                        <option key={m.id} value={m.id}>{m.groupName}</option>
                      ))}
                    </select>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {!referralsLoading && referrals.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No community referrals yet</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <AdminTablePagination
          page={referralPage}
          pageCount={referralPageCount}
          pageSize={referralPageSize}
          total={referralTotal}
          from={referralFrom}
          to={referralTo}
          onPageChange={setReferralPage}
          onPageSizeChange={(size) => {
            setReferralPageSize(size);
            setReferralPage(1);
          }}
          noun="referrals"
        />
      </AdminCard>
    </div>
  );
}
