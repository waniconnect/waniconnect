import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Users,
  UserCheck,
  UserX,
  ShieldAlert,
  MessagesSquare,
  FileCheck2,
  ScrollText,
  Network,
  ArrowRight,
  Bug,
} from 'lucide-react';
import {
  getAdminUserStats,
  getAdminAuditLogs,
  getAdminFlaggedMessages,
  getAdminProfileReports,
  getAdminBugReports,
  getPendingProfileVerifications,
  listCommunityManagers,
} from '../../services/adminService';
import {
  AdminCard,
  AdminError,
  AdminPageHeader,
  AdminRefreshButton,
  AdminStat,
  formatAdminDate,
} from './adminUi';

export function AdminDashboardScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ total: 0, active: 0, banned: 0, flagged: 0, staff: 0 });
  const [auditLogs, setAuditLogs] = useState([]);
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [profileReports, setProfileReports] = useState([]);
  const [bugReports, setBugReports] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [managers, setManagers] = useState([]);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [userStats, logs, flagged, reports, bugs, pending, cms] = await Promise.all([
        getAdminUserStats(),
        getAdminAuditLogs({ page: 1, pageSize: 6 }),
        getAdminFlaggedMessages(),
        getAdminProfileReports(),
        getAdminBugReports({ status: 'OPEN' }),
        getPendingProfileVerifications({ status: 'PENDING_REVIEW' }),
        listCommunityManagers(),
      ]);
      setStats(userStats || { total: 0, active: 0, banned: 0, flagged: 0, staff: 0 });
      setAuditLogs(Array.isArray(logs?.items) ? logs.items : Array.isArray(logs) ? logs : []);
      setFlaggedMessages(Array.isArray(flagged) ? flagged : []);
      setProfileReports(Array.isArray(reports) ? reports : []);
      setBugReports(Array.isArray(bugs) ? bugs : []);
      setVerifications(Array.isArray(pending) ? pending : []);
      setManagers(Array.isArray(cms) ? cms : []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Unable to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const queues = [
    {
      title: 'Profile verifications',
      count: verifications.length,
      hint: 'Masked Aadhaar awaiting review',
      to: '/admin/verifications',
      icon: FileCheck2,
    },
    {
      title: 'Chat moderation',
      count: flaggedMessages.length,
      hint: 'Flagged messages needing action',
      to: '/admin/moderation',
      icon: MessagesSquare,
    },
    {
      title: 'Profile reports',
      count: profileReports.length,
      hint: 'Member-reported profiles',
      to: '/admin/moderation',
      icon: ShieldAlert,
    },
    {
      title: 'Bug reports',
      count: bugReports.length,
      hint: 'In-app problems & screenshots',
      to: '/admin/bug-reports',
      icon: Bug,
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        description="Operational overview. Open a queue to take action — this page stays light on purpose."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-5">
        <AdminStat label="Total users" value={stats.total} icon={Users} onClick={() => navigate('/admin/users')} />
        <AdminStat label="Active" value={stats.active} icon={UserCheck} tone="green" onClick={() => navigate('/admin/users')} />
        <AdminStat label="Banned" value={stats.banned} icon={UserX} tone="red" onClick={() => navigate('/admin/users')} />
        <AdminStat label="Flagged" value={stats.flagged} icon={ShieldAlert} tone="amber" onClick={() => navigate('/admin/users')} />
        <AdminStat label="Staff accounts" value={stats.staff} icon={Users} tone="blue" onClick={() => navigate('/admin/staff')} />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        {queues.map((q) => (
          <button
            key={q.title}
            type="button"
            onClick={() => navigate(q.to)}
            className="rounded-2xl border border-[#E5E7EB] bg-white p-5 text-left shadow-sm transition-colors hover:border-[#6B142850] dark:border-card dark:bg-background"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{q.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{q.hint}</p>
              </div>
              <q.icon className="h-5 w-5 text-[#6B1428] dark:text-[#E8D5A3]" />
            </div>
            <div className="mt-4 flex items-end justify-between">
              <p className="text-3xl font-bold tabular-nums">{q.count}</p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
                Open <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Recent audit activity</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/audit')}
              className="text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
            >
              View all
            </button>
          </div>
          <ul className="space-y-3">
            {auditLogs.slice(0, 6).map((log) => (
              <li key={log.id} className="border-b border-[#F3F4F6] pb-3 last:border-0 dark:border-card">
                <p className="text-sm font-medium">{log.action || log.entityType || 'Event'}</p>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  {log.actorUser?.fullName || 'System'} · {formatAdminDate(log.createdAt)}
                </p>
              </li>
            ))}
            {!loading && auditLogs.length === 0 ? (
              <li className="text-sm text-[#6B7280]">No audit events yet.</li>
            ) : null}
          </ul>
        </AdminCard>

        <AdminCard className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Community partners</h2>
            <button
              type="button"
              onClick={() => navigate('/admin/community')}
              className="text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
            >
              Manage CRM
            </button>
          </div>
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-[#F8F9FB] px-4 py-3 dark:bg-card">
            <Network className="h-5 w-5 text-[#6B1428] dark:text-[#E8D5A3]" />
            <div>
              <p className="text-sm font-semibold">{managers.filter((m) => m.isActive !== false).length} active managers</p>
              <p className="text-xs text-[#6B7280]">Create managers, networks, and org staff from Community CRM.</p>
            </div>
          </div>
          <ul className="space-y-2">
            {managers.slice(0, 5).map((m) => (
              <li key={m.id} className="flex items-center justify-between text-sm">
                <span className="font-medium">{m.groupName || m.fullName}</span>
                <span className="text-xs text-[#6B7280]">{m.referralCount || 0} referrals</span>
              </li>
            ))}
            {!loading && managers.length === 0 ? (
              <li className="text-sm text-[#6B7280]">No community managers yet.</li>
            ) : null}
          </ul>
        </AdminCard>
      </div>

      <AdminCard className="mt-4 p-4">
        <div className="flex items-start gap-3">
          <ScrollText className="mt-0.5 h-5 w-5 shrink-0 text-[#6B1428] dark:text-[#E8D5A3]" />
          <div className="text-sm text-[#4B5563] dark:text-muted-foreground">
            <p className="font-semibold text-foreground">Admin notifications</p>
            <p className="mt-1">
              Matching push/inbox notifications are for candidates. Your operational alerts live in
              Verifications, Moderation, and Audit — those queues are the source of truth.
            </p>
          </div>
        </div>
      </AdminCard>
    </div>
  );
}
