import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Activity,
  FileCheck2,
  Heart,
  MessagesSquare,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';
import { getPlatformMetrics, getReportAnalytics } from '../../services/adminService';
import {
  AdminBadge,
  AdminCard,
  AdminError,
  AdminPageHeader,
  AdminRefreshButton,
  AdminStat,
  formatAdminDate,
} from './adminUi';

export function AdminMetricsScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [metrics, setMetrics] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [m, a] = await Promise.all([getPlatformMetrics(), getReportAnalytics()]);
      setMetrics(m);
      setAnalytics(a);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const funnel = metrics?.verificationFunnel || {};

  return (
    <div>
      <AdminPageHeader
        title="Platform metrics"
        description="Signups, matching engagement, verification funnel, and safety queues."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Users total" value={metrics?.users?.total ?? '—'} icon={Users} onClick={() => navigate('/admin/users')} />
        <AdminStat label="Signups 7d" value={metrics?.users?.last7d ?? '—'} icon={UserPlus} tone="green" />
        <AdminStat label="Signups 30d" value={metrics?.users?.last30d ?? '—'} icon={UserPlus} tone="blue" />
        <AdminStat label="Profiles" value={metrics?.profiles?.total ?? '—'} icon={Activity} />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Interests 7d" value={metrics?.engagement7d?.interests ?? '—'} icon={Heart} tone="amber" />
        <AdminStat label="Likes 7d" value={metrics?.engagement7d?.likes ?? '—'} icon={Heart} tone="green" />
        <AdminStat label="Chats started 7d" value={metrics?.engagement7d?.chatsStarted ?? '—'} icon={MessagesSquare} />
        <AdminStat label="Blocks 30d" value={metrics?.blocks?.last30d ?? '—'} icon={ShieldAlert} tone="red" />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <AdminCard className="p-5">
          <h2 className="font-semibold">Verification funnel</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {Object.entries(funnel).map(([status, count]) => (
              <li key={status} className="flex items-center justify-between">
                <span>{status}</span>
                <AdminBadge>{count}</AdminBadge>
              </li>
            ))}
            {!Object.keys(funnel).length ? <li className="text-[#6B7280]">No profile verification data.</li> : null}
          </ul>
        </AdminCard>

        <AdminCard className="p-5">
          <h2 className="font-semibold">Open queues</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex justify-between">
              <button type="button" className="text-left hover:underline" onClick={() => navigate('/admin/moderation')}>
                Open profile reports
              </button>
              <AdminBadge tone="red">{metrics?.queues?.openReports ?? 0}</AdminBadge>
            </li>
            <li className="flex justify-between">
              <button type="button" className="text-left hover:underline" onClick={() => navigate('/admin/moderation')}>
                Flagged chat messages
              </button>
              <AdminBadge tone="amber">{metrics?.queues?.openFlaggedMessages ?? 0}</AdminBadge>
            </li>
            <li className="flex justify-between">
              <button type="button" className="text-left hover:underline" onClick={() => navigate('/admin/verifications')}>
                Pending Aadhaar reviews
              </button>
              <AdminBadge><FileCheck2 className="mr-1 inline h-3 w-3" />{metrics?.queues?.pendingVerifications ?? 0}</AdminBadge>
            </li>
            <li className="flex justify-between">
              <button type="button" className="text-left hover:underline" onClick={() => navigate('/admin/invites')}>
                Pending invites
              </button>
              <AdminBadge>{metrics?.queues?.invitesPending ?? 0}</AdminBadge>
            </li>
            <li className="flex justify-between text-[#6B7280]">
              <span>Invites accepted (30d)</span>
              <span>{metrics?.invites?.accepted30d ?? 0}</span>
            </li>
          </ul>
          <p className="mt-4 text-xs text-[#94A3B8]">
            Generated {formatAdminDate(metrics?.generatedAt)}
          </p>
        </AdminCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard className="p-5">
          <h2 className="font-semibold">Highest-risk profiles (by reports)</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {(analytics?.topReportedProfiles || []).slice(0, 5).map((row) => (
              <li key={row.profileId} className="flex justify-between gap-2">
                <span>{row.profile?.candidateFullName || row.profileId}</span>
                <AdminBadge tone="red">{row.reportCount} reports</AdminBadge>
              </li>
            ))}
          </ul>
        </AdminCard>
        <AdminCard className="p-5">
          <h2 className="font-semibold">Oldest open reports</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {(analytics?.oldestOpenReports || []).slice(0, 5).map((row) => (
              <li key={row.id}>
                {row.targetProfile?.candidateFullName || 'Profile'} — {row.reason}
                <span className="block text-xs text-[#6B7280]">{formatAdminDate(row.createdAt)}</span>
              </li>
            ))}
          </ul>
        </AdminCard>
      </div>
    </div>
  );
}
