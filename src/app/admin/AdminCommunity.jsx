import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link2, Network, Plus, Trash2, UserPlus, Users, Download } from 'lucide-react';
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
  getCommunityCrmMetrics,
  listCommunityManagerTeam,
  addCommunityManagerTeamMember,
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
      const [m, n, metricsData] = await Promise.all([
        listCommunityManagers(),
        listCommunityNetworks(),
        getCommunityCrmMetrics(),
      ]);
      setManagers(Array.isArray(m) ? m : []);
      setNetworks(Array.isArray(n) ? n : []);
      setMetrics(metricsData || null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load community admin data');
    } finally {
      setLoading(false);
    }
  }, []);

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
        description="Provision community organizations, org staff, partner networks, and inspect referrals."
        actions={<AdminRefreshButton onClick={loadAll} loading={loading} />}
      />
      <AdminError message={error} />

      {metrics ? (
        <AdminCard className="mb-6 p-5">
          <h2 className="mb-3 font-semibold">Partner health</h2>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-[#F8F9FB] p-3 dark:bg-[#1c1f2e]">
              <p className="text-[10px] uppercase text-[#94A3B8]">Ready to match</p>
              <p className="text-xl font-bold">{metrics.readyToMatch ?? 0}</p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] p-3 dark:bg-[#1c1f2e]">
              <p className="text-[10px] uppercase text-[#94A3B8]">Intros connected</p>
              <p className="text-xl font-bold">{metrics.intros?.CONNECTED ?? 0}</p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] p-3 dark:bg-[#1c1f2e]">
              <p className="text-[10px] uppercase text-[#94A3B8]">Adopts approved</p>
              <p className="text-xl font-bold">{metrics.adopts?.APPROVED ?? 0}</p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] p-3 dark:bg-[#1c1f2e]">
              <p className="text-[10px] uppercase text-[#94A3B8]">Intros shared</p>
              <p className="text-xl font-bold">{metrics.intros?.SHARED ?? 0}</p>
            </div>
          </div>
        </AdminCard>
      ) : null}

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <AdminCard className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" />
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
            <UserPlus className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" />
            <h2 className="font-semibold">Add community org staff</h2>
          </div>
          <p className="mb-3 text-xs text-[#6B7280]">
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
            <div className="mt-4 border-t border-[#E5E7EB] pt-3 dark:border-[#1f2335]">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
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
                  <li className="text-sm text-[#6B7280]">No additional org members yet.</li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </AdminCard>
      </div>

      <AdminCard className="mb-6 overflow-hidden">
        <div className="border-b border-[#E5E7EB] px-5 py-4 dark:border-[#1f2335]">
          <h2 className="font-semibold">Community managers</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#F8F9FB] text-xs uppercase text-[#6B7280] dark:bg-[#1c1f2e]">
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
                <tr key={m.id} className="border-t border-[#F3F4F6] dark:border-[#1f2335]">
                  <td className="px-4 py-3 font-medium">{m.groupName}</td>
                  <td className="px-4 py-3">
                    <div>{m.fullName}</div>
                    <div className="text-xs text-[#94A3B8]">{m.email}</div>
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
          <Network className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" />
          <h2 className="font-semibold">Shared networks</h2>
        </div>
        <p className="mb-3 text-xs text-[#6B7280]">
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
            <div key={n.id} className="rounded-xl border border-[#E5E7EB] p-4 dark:border-[#2d3148]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="font-semibold">{n.name}</p>
                <AdminBadge tone={n.isActive ? 'green' : 'red'}>{n.isActive ? 'Active' : 'Inactive'}</AdminBadge>
              </div>
              <div className="mb-3 flex flex-wrap gap-2">
                {(n.members || []).map((m) => (
                  <span
                    key={m.membershipId || m.id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B142812] px-2.5 py-1 text-xs font-medium dark:bg-[#E8D5A320]"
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
                  className="h-9 rounded-lg border border-[#E5E7EB] bg-transparent px-2 text-sm dark:border-[#3d4260]"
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
          {networks.length === 0 ? <p className="text-sm text-[#6B7280]">No networks yet.</p> : null}
        </div>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-5 py-4 dark:border-[#1f2335] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#6B1428] dark:text-[#E8D5A3]" />
            <h2 className="font-semibold">All referrals</h2>
            {referralsLoading ? <span className="text-xs text-[#6B7280]">Loading…</span> : null}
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
            <thead className="bg-[#F8F9FB] text-xs uppercase text-[#6B7280] dark:bg-[#1c1f2e]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Brought by</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">City</th>
                <th className="px-4 py-3">Signed up</th>
              </tr>
            </thead>
            <tbody>
              {referrals.map((r) => (
                <tr key={r.userId} className="border-t border-[#F3F4F6] dark:border-[#1f2335]">
                  <td className="px-4 py-3 font-medium">{r.fullName}</td>
                  <td className="px-4 py-3">{r.originManager?.groupName || '—'}</td>
                  <td className="px-4 py-3 text-xs">{r.crmStatus || 'NEW'}</td>
                  <td className="px-4 py-3">{r.currentCity || '—'}</td>
                  <td className="px-4 py-3 text-xs text-[#94A3B8]">{formatAdminDate(r.createdAt)}</td>
                </tr>
              ))}
              {!referralsLoading && referrals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#94A3B8]">No community referrals yet</td>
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
