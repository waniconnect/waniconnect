import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Network,
  Plus,
  Trash2,
  Users,
  Link2,
  RefreshCw,
} from 'lucide-react';
import {
  listCommunityManagers,
  createCommunityManager,
  listCommunityNetworks,
  createCommunityNetwork,
  addCommunityNetworkMember,
  removeCommunityNetworkMember,
  listAllCommunityReferrals,
  deactivateCommunityManager,
  getCommunityCrmMetrics,
} from '../../services/adminService';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminCommunityScreen() {
  const navigate = useNavigate();
  const [managers, setManagers] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creatingCm, setCreatingCm] = useState(false);
  const [creatingNetwork, setCreatingNetwork] = useState(false);

  const [cmForm, setCmForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    groupName: '',
    slug: '',
    description: '',
  });
  const [networkName, setNetworkName] = useState('');
  const [addMember, setAddMember] = useState({}); // networkId -> managerId

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [m, n, r, metricsData] = await Promise.all([
        listCommunityManagers(),
        listCommunityNetworks(),
        listAllCommunityReferrals({ limit: 100 }),
        getCommunityCrmMetrics(),
      ]);
      setManagers(Array.isArray(m) ? m : []);
      setNetworks(Array.isArray(n) ? n : []);
      setReferrals(r?.items || []);
      setMetrics(metricsData || null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load community admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const unusedManagersFor = useMemo(() => {
    return (network) => {
      const memberIds = new Set((network.members || []).map((x) => x.id));
      return managers.filter((m) => m.isActive !== false && !memberIds.has(m.id));
    };
  }, [managers]);

  const onCreateCm = async (e) => {
    e.preventDefault();
    setCreatingCm(true);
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
      toast.error(err?.response?.data?.message || 'Failed to create manager');
    } finally {
      setCreatingCm(false);
    }
  };

  const onCreateNetwork = async (e) => {
    e.preventDefault();
    if (!networkName.trim()) return;
    setCreatingNetwork(true);
    try {
      await createCommunityNetwork({ name: networkName.trim() });
      toast.success('Network created — add community managers to enable cross-visibility');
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
    <div className="min-h-screen bg-[#FDF8F3] dark:bg-[#0f1117] text-[#1A1A1A] dark:text-[#E8EAED] p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="h-9 px-3 rounded-xl border border-[#E8DFD4] dark:border-[#2a2e3d] bg-white dark:bg-[#1c1f2e] text-sm inline-flex items-center gap-1.5 mb-3"
            >
              <ArrowLeft className="w-4 h-4" />
              Admin home
            </button>
            <h1 className="text-2xl font-bold">Community CRM admin</h1>
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
              Create community orgs, put them in a shared network so managers can see each other&apos;s referrals, and inspect all attributions.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="h-10 px-4 rounded-xl bg-[#6B1428] text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Metrics */}
        {metrics && (
          <section className="rounded-2xl border border-[#E8DFD4] dark:border-[#2a2e3d] bg-white dark:bg-[#1c1f2e] p-5">
            <h2 className="font-semibold mb-3">Partner health (V3)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="rounded-xl bg-[#FDF8F3] dark:bg-[#141824] p-3">
                <p className="text-[10px] uppercase text-[#94A3B8]">Ready to match</p>
                <p className="text-xl font-bold">{metrics.readyToMatch ?? 0}</p>
              </div>
              <div className="rounded-xl bg-[#FDF8F3] dark:bg-[#141824] p-3">
                <p className="text-[10px] uppercase text-[#94A3B8]">Intros connected</p>
                <p className="text-xl font-bold">{metrics.intros?.CONNECTED ?? 0}</p>
              </div>
              <div className="rounded-xl bg-[#FDF8F3] dark:bg-[#141824] p-3">
                <p className="text-[10px] uppercase text-[#94A3B8]">Adopts approved</p>
                <p className="text-xl font-bold">{metrics.adopts?.APPROVED ?? 0}</p>
              </div>
              <div className="rounded-xl bg-[#FDF8F3] dark:bg-[#141824] p-3">
                <p className="text-[10px] uppercase text-[#94A3B8]">Intros shared</p>
                <p className="text-xl font-bold">{metrics.intros?.SHARED ?? 0}</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[#64748B]">
                    <th className="py-2 pr-3">Community</th>
                    <th className="py-2 pr-3">Total</th>
                    <th className="py-2 pr-3">This month</th>
                    <th className="py-2">Networks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#2a2e3d]">
                  {(metrics.communities || []).map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 pr-3 font-medium">{c.groupName}</td>
                      <td className="py-2 pr-3">{c.totalReferrals}</td>
                      <td className="py-2 pr-3">{c.referralsThisMonth}</td>
                      <td className="py-2">{c.networkCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Create CM */}
        <section className="rounded-2xl border border-[#E8DFD4] dark:border-[#2a2e3d] bg-white dark:bg-[#1c1f2e] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3]" />
            <h2 className="font-semibold">Add community manager</h2>
          </div>
          <form onSubmit={onCreateCm} className="grid sm:grid-cols-2 gap-3">
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Full name"
              value={cmForm.fullName}
              onChange={(e) => setCmForm((p) => ({ ...p, fullName: e.target.value }))}
              required
            />
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Email"
              type="email"
              value={cmForm.email}
              onChange={(e) => setCmForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Phone"
              value={cmForm.phone}
              onChange={(e) => setCmForm((p) => ({ ...p, phone: e.target.value }))}
            />
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Password (min 8)"
              type="password"
              value={cmForm.password}
              onChange={(e) => setCmForm((p) => ({ ...p, password: e.target.value }))}
              required
              minLength={8}
            />
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Group name (e.g. VivaahSanskruti)"
              value={cmForm.groupName}
              onChange={(e) =>
                setCmForm((p) => ({
                  ...p,
                  groupName: e.target.value,
                  slug: p.slug || slugify(e.target.value),
                }))
              }
              required
            />
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Slug (join link)"
              value={cmForm.slug}
              onChange={(e) => setCmForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
              required
            />
            <input
              className="h-10 rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm sm:col-span-2"
              placeholder="Description (optional)"
              value={cmForm.description}
              onChange={(e) => setCmForm((p) => ({ ...p, description: e.target.value }))}
            />
            <button
              type="submit"
              disabled={creatingCm}
              className="h-10 rounded-xl bg-[#6B1428] text-white text-sm font-semibold sm:col-span-2 disabled:opacity-60"
            >
              {creatingCm ? 'Creating…' : 'Create manager'}
            </button>
          </form>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#64748B]">
                  <th className="py-2 pr-3">Group</th>
                  <th className="py-2 pr-3">Login</th>
                  <th className="py-2 pr-3">Slug</th>
                  <th className="py-2 pr-3">Referrals</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#2a2e3d]">
                {managers.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 pr-3 font-medium">{m.groupName}</td>
                    <td className="py-2 pr-3">
                      <div>{m.fullName}</div>
                      <div className="text-xs text-[#94A3B8]">{m.email}</div>
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs">/join/{m.slug}</td>
                    <td className="py-2 pr-3">{m.referralCount ?? 0}</td>
                    <td className="py-2">
                      {m.isActive !== false && (
                        <button
                          type="button"
                          className="text-xs text-red-600 font-medium"
                          onClick={async () => {
                            if (!window.confirm(`Deactivate ${m.groupName}?`)) return;
                            await deactivateCommunityManager(m.id);
                            toast.success('Deactivated');
                            loadAll();
                          }}
                        >
                          Deactivate
                        </button>
                      )}
                      {m.isActive === false && (
                        <span className="text-xs text-[#94A3B8]">Inactive</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Networks */}
        <section className="rounded-2xl border border-[#E8DFD4] dark:border-[#2a2e3d] bg-white dark:bg-[#1c1f2e] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Network className="w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3]" />
            <h2 className="font-semibold">Shared networks</h2>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mb-3">
            Managers in the same network can browse each other&apos;s referrals (contact hidden). Attribution never moves.
          </p>
          <form onSubmit={onCreateNetwork} className="flex flex-wrap gap-2 mb-4">
            <input
              className="h-10 flex-1 min-w-[200px] rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 text-sm"
              placeholder="Network name (e.g. Maharashtra Partners)"
              value={networkName}
              onChange={(e) => setNetworkName(e.target.value)}
            />
            <button
              type="submit"
              disabled={creatingNetwork}
              className="h-10 px-4 rounded-xl bg-[#6B1428] text-white text-sm font-semibold inline-flex items-center gap-1 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              Create network
            </button>
          </form>

          <div className="space-y-3">
            {networks.length === 0 && (
              <p className="text-sm text-[#94A3B8]">No networks yet. Create one and add VivaahSanskruti, ChaitanyaDeep, etc.</p>
            )}
            {networks.map((n) => (
              <div key={n.id} className="rounded-xl border border-[#E8DFD4] dark:border-[#2a2e3d] p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <p className="font-semibold">{n.name}</p>
                    {n.description && <p className="text-xs text-[#94A3B8]">{n.description}</p>}
                  </div>
                  <span className={`text-[10px] font-bold uppercase ${n.isActive ? 'text-emerald-600' : 'text-red-500'}`}>
                    {n.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mb-3">
                  {(n.members || []).map((m) => (
                    <span
                      key={m.membershipId || m.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#6B142812] dark:bg-[#E8D5A320] text-xs font-medium"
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
                        <Trash2 className="w-3 h-3 text-red-500" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    className="h-9 rounded-lg border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-2 text-sm"
                    value={addMember[n.id] || ''}
                    onChange={(e) => setAddMember((p) => ({ ...p, [n.id]: e.target.value }))}
                  >
                    <option value="">Add manager…</option>
                    {unusedManagersFor(n).map((m) => (
                      <option key={m.id} value={m.id}>{m.groupName}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onAddMember(n.id)}
                    className="h-9 px-3 rounded-lg border border-[#6B1428] text-[#6B1428] dark:border-[#E8D5A3] dark:text-[#E8D5A3] text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* God view */}
        <section className="rounded-2xl border border-[#E8DFD4] dark:border-[#2a2e3d] bg-white dark:bg-[#1c1f2e] p-5">
          <div className="flex items-center gap-2 mb-3">
            <Link2 className="w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3]" />
            <h2 className="font-semibold">All referrals (super view)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[#64748B]">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Brought by</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">City</th>
                  <th className="py-2">Signed up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#2a2e3d]">
                {referrals.map((r) => (
                  <tr key={r.userId}>
                    <td className="py-2 pr-3 font-medium">{r.fullName}</td>
                    <td className="py-2 pr-3">{r.originManager?.groupName || '—'}</td>
                    <td className="py-2 pr-3 text-xs">{r.crmStatus || 'NEW'}</td>
                    <td className="py-2 pr-3">{r.currentCity || '—'}</td>
                    <td className="py-2 text-xs text-[#94A3B8]">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                  </tr>
                ))}
                {referrals.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#94A3B8]">No community referrals yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
