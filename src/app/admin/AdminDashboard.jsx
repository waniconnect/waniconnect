import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { RefreshCw, Users, UserCheck, UserX, ShieldAlert, ScrollText, MessagesSquare, Ban, Flag, Trash2 } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar, NavbarUtils } from '../common/navbar';
import { useAuthContext } from '../../context/AuthContext';
import {
  listAdminUsers,
  banAdminUser,
  unbanAdminUser,
  flagAdminUser,
  unflagAdminUser,
  deleteAdminUser,
  deleteAdminProfile,
  getAdminAuditLogs,
  getAdminFlaggedMessages,
  getAdminProfileReports,
  resolveAdminProfileReport,
  reviewAdminFlaggedMessage,
  hideAdminFlaggedMessage,
} from '../../services/adminService';
import { ConfirmActionModal } from './ConfirmActionModal';

const USER_PAGE_SIZE = 8;
const MOD_PAGE_SIZE = 5;

function formatDateTime(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getUserStatusMeta(user) {
  if (user?.isBanned) {
    return {
      label: 'Banned',
      detail: 'Access blocked',
      badgeClass: 'bg-red-100 text-red-700',
    };
  }

  if (user?.isActive) {
    return {
      label: 'Active',
      detail: 'Normal access',
      badgeClass: 'bg-emerald-100 text-emerald-700',
    };
  }

  return {
    label: 'Flagged',
    detail: 'Review required',
    badgeClass: 'bg-amber-100 text-amber-700',
  };
}

export function AdminDashboardScreen() {
  const navigate = useNavigate();
  const { logout } = useAuthContext();
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [profileReports, setProfileReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [modPage, setModPage] = useState(1);
  const [busyUserId, setBusyUserId] = useState('');
  const [busyMessageId, setBusyMessageId] = useState('');
  const [busyReportId, setBusyReportId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [usersRes, logsRes, flaggedRes, profileReportsRes] = await Promise.all([
        listAdminUsers(),
        getAdminAuditLogs(),
        getAdminFlaggedMessages(),
        getAdminProfileReports(),
      ]);
      setUsers(Array.isArray(usersRes) ? usersRes : []);
      setAuditLogs(Array.isArray(logsRes) ? logsRes : []);
      setFlaggedMessages(Array.isArray(flaggedRes) ? flaggedRes : []);
      setProfileReports(Array.isArray(profileReportsRes) ? profileReportsRes : []);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Unable to load admin dashboard';
      setError(typeof msg === 'string' ? msg : 'Unable to load admin dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((item) => item?.isActive && !item?.isBanned).length;
    const bannedUsers = users.filter((item) => item?.isBanned).length;
    const flaggedUsers = users.filter((item) => !item?.isActive && !item?.isBanned).length;
    return [
      { label: 'Total Users', value: totalUsers, icon: Users, accent: 'text-[#6C5CE7] bg-[#6C5CE715]' },
      { label: 'Active Users', value: activeUsers, icon: UserCheck, accent: 'text-emerald-600 bg-emerald-100' },
      { label: 'Banned Users', value: bannedUsers, icon: UserX, accent: 'text-red-600 bg-red-100' },
      { label: 'Flagged Users', value: flaggedUsers, icon: ShieldAlert, accent: 'text-amber-600 bg-amber-100' },
      { label: 'Flagged Messages', value: flaggedMessages.length, icon: MessagesSquare, accent: 'text-orange-600 bg-orange-100' },
      { label: 'Reported Profiles', value: profileReports.length, icon: ShieldAlert, accent: 'text-rose-600 bg-rose-100' },
      { label: 'Audit Events (100)', value: auditLogs.length, icon: ScrollText, accent: 'text-sky-600 bg-sky-100' },
    ];
  }, [users, auditLogs, flaggedMessages, profileReports]);

  const recentFlagged = flaggedMessages.slice(0, 5);
  const recentLogs = auditLogs.slice(0, 5);
  const recentReports = profileReports.slice(0, 5);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((item) => {
      const name = item?.fullName || '';
      const email = item?.email || '';
      const phone = item?.phone || '';
      const role = item?.role || '';
      return [name, email, phone, role].some((field) => String(field).toLowerCase().includes(q));
    });
  }, [users, userQuery]);

  const usersTotalPages = Math.max(1, Math.ceil(filteredUsers.length / USER_PAGE_SIZE));
  const pagedUsers = useMemo(() => {
    const start = (usersPage - 1) * USER_PAGE_SIZE;
    return filteredUsers.slice(start, start + USER_PAGE_SIZE);
  }, [filteredUsers, usersPage]);

  const moderationTotalPages = Math.max(1, Math.ceil(recentFlagged.length / MOD_PAGE_SIZE));
  const pagedModeration = useMemo(() => {
    const start = (modPage - 1) * MOD_PAGE_SIZE;
    return recentFlagged.slice(start, start + MOD_PAGE_SIZE);
  }, [recentFlagged, modPage]);

  useEffect(() => {
    setUsersPage(1);
  }, [userQuery]);

  useEffect(() => {
    if (usersPage > usersTotalPages) setUsersPage(usersTotalPages);
  }, [usersPage, usersTotalPages]);

  useEffect(() => {
    if (modPage > moderationTotalPages) setModPage(moderationTotalPages);
  }, [modPage, moderationTotalPages]);

  const openActionConfirm = (config) => {
    setConfirmAction(config);
  };

  const runConfirmedAction = async () => {
    if (!confirmAction?.run) return;
    try {
      if (confirmAction.kind === 'user') {
        setBusyUserId(confirmAction.targetId);
      }
      if (confirmAction.kind === 'message') {
        setBusyMessageId(confirmAction.targetId);
      }
      await confirmAction.run(confirmAction.targetId);
      setConfirmAction(null);
      await loadData();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Action failed';
      setError(typeof msg === 'string' ? msg : 'Action failed');
    } finally {
      setBusyUserId('');
      setBusyMessageId('');
    }
  };

  const resolveReport = async (reportId) => {
    try {
      setBusyReportId(reportId);
      await resolveAdminProfileReport(reportId);
      await loadData();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Unable to resolve report';
      setError(typeof msg === 'string' ? msg : 'Unable to resolve report');
    } finally {
      setBusyReportId('');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="h-screen bg-[#F8F9FB] dark:bg-[#0f111a] text-[#1A1A1A] dark:text-[#e8e9f3] overflow-hidden">
      <div className="hidden lg:flex h-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <main className="flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="max-w-7xl mx-auto space-y-5">
              <header className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-5 sm:p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-[#8b8fa8]">Admin Console</p>
                    <h1 className="mt-1 text-2xl sm:text-3xl font-bold">Dashboard</h1>
                    <p className="mt-2 text-sm text-[#6B7280] dark:text-[#8b8fa8]">System health, moderation visibility, and audit activity in one place.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/admin/community')}
                      className="h-9 px-3 rounded-xl border border-[#6B1428] text-[#6B1428] dark:border-[#E8D5A3] dark:text-[#E8D5A3] text-sm font-medium hover:bg-[#6B142812] dark:hover:bg-[#E8D5A320]"
                    >
                      Community CRM
                    </button>
                    <button
                      onClick={loadData}
                      disabled={loading}
                      className="h-9 px-3 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-[#141726] disabled:opacity-60 inline-flex items-center gap-2"
                    >
                      <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                    <button
                      onClick={handleLogout}
                      className="h-9 px-3 rounded-xl border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50"
                    >
                      Logout
                    </button>
                    <NavbarUtils />
                  </div>
                </div>
              </header>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
              )}

              <section className="grid grid-cols-2 xl:grid-cols-3 gap-4">
                {stats.map((item) => (
                  <div key={item.label} className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-[0.12em]">{item.label}</p>
                        <p className="mt-2 text-2xl font-bold">{item.value}</p>
                      </div>
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.accent}`}>
                        <item.icon className="w-5 h-5" />
                      </span>
                    </div>
                  </div>
                ))}
              </section>

              <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 sm:p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold">Flagged Messages</h2>
                  </div>
                  <div className="space-y-2">
                    {recentFlagged.length === 0 && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">No flagged messages found.</p>}
                    {pagedModeration.map((item) => {
                      const messageId = item?.flaggedMessage?.id;
                      const busy = busyMessageId === messageId;
                      return (
                      <div key={item.eventId} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                        <p className="text-sm font-semibold">{item?.sender?.name || 'Unknown Sender'}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mt-1">{item?.flaggedMessage?.previewText || 'No preview available'}</p>
                        <p className="text-[11px] text-[#9CA3AF] mt-2">{item?.eventType || 'FLAGGED'} • {formatDateTime(item?.createdAt)}</p>
                        <div className="mt-2 flex gap-2">
                          <button
                            onClick={() => openActionConfirm({
                              kind: 'message',
                              targetId: messageId,
                              title: 'Resolve flagged message?',
                              message: 'This clears moderation state and keeps audit history.',
                              confirmLabel: 'Resolve',
                              variant: 'default',
                              run: reviewAdminFlaggedMessage,
                            })}
                            disabled={!messageId || busy}
                            className="h-7 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60"
                          >
                            Resolve
                          </button>
                          <button
                            onClick={() => openActionConfirm({
                              kind: 'message',
                              targetId: messageId,
                              title: 'Hide this message?',
                              message: 'This will hide the message from chat participants.',
                              confirmLabel: 'Hide',
                              variant: 'danger',
                              run: hideAdminFlaggedMessage,
                            })}
                            disabled={!messageId || busy}
                            className="h-7 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-60"
                          >
                            Hide
                          </button>
                        </div>
                      </div>
                    );})}

                    {recentFlagged.length > MOD_PAGE_SIZE && (
                      <div className="pt-1 flex items-center justify-between">
                        <button
                          onClick={() => setModPage((p) => Math.max(1, p - 1))}
                          disabled={modPage === 1}
                          className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                        >
                          Prev
                        </button>
                        <span className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Page {modPage} / {moderationTotalPages}</span>
                        <button
                          onClick={() => setModPage((p) => Math.min(moderationTotalPages, p + 1))}
                          disabled={modPage === moderationTotalPages}
                          className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 sm:p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold">Recent Audit Events</h2>
                  </div>
                  <div className="space-y-2">
                    {recentLogs.length === 0 && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">No audit logs found.</p>}
                    {recentLogs.map((item) => (
                      <div key={item.id} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                        <p className="text-sm font-semibold">{item.action || 'Action'}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mt-1">{item.entityType || 'Entity'} • {item.entityId || 'N/A'}</p>
                        <p className="text-[11px] text-[#9CA3AF] mt-2">{item?.actorUser?.fullName || item?.actorUser?.email || 'Unknown actor'} • {formatDateTime(item.createdAt)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 sm:p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-lg font-semibold">Reported Profiles</h2>
                </div>
                <div className="space-y-2">
                  {recentReports.length === 0 && <p className="text-sm text-[#6B7280] dark:text-[#8b8fa8]">No pending profile reports found.</p>}
                  {recentReports.map((item) => {
                    const targetUserId = item?.moderationTargetUser?.id || '';
                    const targetProfileId = item?.targetProfile?.id || '';
                    const busy = busyReportId === item.id;
                    return (
                      <div key={item.id} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                        <p className="text-sm font-semibold">{item?.targetProfile?.candidateFullName || 'Unknown profile'}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mt-1">Reason: {item?.reason || 'No reason provided'}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mt-1">Reporter Email: {item?.reporterEmail || 'N/A'}</p>
                        <p className="text-[11px] text-[#9CA3AF] mt-1">Reported by: {item?.reporterUser?.fullName || item?.reporterUser?.email || 'Unknown'} • {formatDateTime(item?.createdAt)}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            onClick={() => resolveReport(item.id)}
                            disabled={busy}
                            className="h-7 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60"
                          >
                            Resolve
                          </button>
                          <button
                            onClick={() => openActionConfirm({
                              kind: 'user',
                              targetId: targetUserId,
                              title: 'Flag reported user?',
                              message: 'This marks the account for review and deactivates it.',
                              confirmLabel: 'Flag User',
                              variant: 'default',
                              run: flagAdminUser,
                            })}
                            disabled={!targetUserId || busy}
                            className="h-7 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60"
                          >
                            Flag User
                          </button>
                          <button
                            onClick={() => openActionConfirm({
                              kind: 'user',
                              targetId: targetUserId,
                              title: 'Ban reported user?',
                              message: 'This disables account access for this user.',
                              confirmLabel: 'Ban User',
                              variant: 'danger',
                              run: banAdminUser,
                            })}
                            disabled={!targetUserId || busy}
                            className="h-7 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-60"
                          >
                            Ban User
                          </button>
                          <button
                            onClick={() => openActionConfirm({
                              kind: 'profile',
                              targetId: targetProfileId,
                              title: 'Delete reported profile?',
                              message: 'This removes the profile permanently.',
                              confirmLabel: 'Delete Profile',
                              variant: 'danger',
                              run: deleteAdminProfile,
                            })}
                            disabled={!targetProfileId || busy}
                            className="h-7 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-60"
                          >
                            Delete Profile
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 sm:p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                  <h2 className="text-lg font-semibold">User Control</h2>
                  <input
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Search user by name/email/phone/role"
                    className="w-full sm:w-72 h-10 rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] bg-[#F8F9FB] dark:bg-[#141726] px-3 text-sm outline-none focus:ring-2 focus:ring-[#6C5CE7]/30"
                  />
                </div>

                <div className="overflow-x-auto rounded-xl border border-[#E5E7EB] dark:border-[#2d3148]">
                  <table className="w-full min-w-[980px] text-sm">
                    <thead>
                      <tr className="bg-[#F8F9FB] dark:bg-[#141726] text-left text-[#6B7280] dark:text-[#8b8fa8]">
                        <th className="px-4 py-3 font-semibold">Name</th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">Contact</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedUsers.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-[#6B7280] dark:text-[#8b8fa8]">No users found.</td>
                        </tr>
                      )}

                      {pagedUsers.map((item) => {
                        const busy = busyUserId === item.id;
                        const statusMeta = getUserStatusMeta(item);
                        return (
                          <tr key={item.id} className="border-t border-[#E5E7EB] dark:border-[#2d3148]">
                            <td className="px-4 py-3">
                              <p className="font-semibold">{item.fullName || 'Unnamed User'}</p>
                              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{item.id}</p>
                            </td>
                            <td className="px-4 py-3">{item.role || 'UNKNOWN'}</td>
                            <td className="px-4 py-3">
                              <p>{item.email || '—'}</p>
                              <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">{item.phone || 'No phone'}</p>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusMeta.badgeClass}`}>{statusMeta.label}</span>
                              <p className="text-[11px] text-[#6B7280] dark:text-[#8b8fa8] mt-1">{statusMeta.detail}</p>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  onClick={() => openActionConfirm(item.isBanned
                                    ? {
                                        kind: 'user',
                                        targetId: item.id,
                                        title: 'Undo ban for this user?',
                                        message: 'This will restore account access and mark the user active.',
                                        confirmLabel: 'Unban User',
                                        variant: 'default',
                                        run: unbanAdminUser,
                                      }
                                    : {
                                        kind: 'user',
                                        targetId: item.id,
                                        title: 'Ban user?',
                                        message: 'This will disable account access for this user.',
                                        confirmLabel: 'Ban User',
                                        variant: 'danger',
                                        run: banAdminUser,
                                      })}
                                  disabled={busy}
                                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60 inline-flex items-center gap-1"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  {item.isBanned ? 'Unban' : 'Ban'}
                                </button>
                                <button
                                  onClick={() => openActionConfirm(!item.isBanned && !item.isActive
                                    ? {
                                        kind: 'user',
                                        targetId: item.id,
                                        title: 'Undo flag for this user?',
                                        message: 'This will reactivate the flagged user account.',
                                        confirmLabel: 'Unflag User',
                                        variant: 'default',
                                        run: unflagAdminUser,
                                      }
                                    : {
                                        kind: 'user',
                                        targetId: item.id,
                                        title: 'Flag user?',
                                        message: 'This will mark user for admin review and deactivate account status.',
                                        confirmLabel: 'Flag User',
                                        variant: 'default',
                                        run: flagAdminUser,
                                      })}
                                  disabled={busy}
                                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-60 inline-flex items-center gap-1"
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                  {!item.isBanned && !item.isActive ? 'Unflag' : 'Flag'}
                                </button>
                                <button
                                  onClick={() => openActionConfirm({
                                    kind: 'user',
                                    targetId: item.id,
                                    title: 'Delete user permanently?',
                                    message: 'This action is irreversible and will remove this user account.',
                                    confirmLabel: 'Delete User',
                                    variant: 'danger',
                                    run: deleteAdminUser,
                                  })}
                                  disabled={busy}
                                  className="h-8 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-60 inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {filteredUsers.length > USER_PAGE_SIZE && (
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">
                      Showing {(usersPage - 1) * USER_PAGE_SIZE + 1} to {Math.min(usersPage * USER_PAGE_SIZE, filteredUsers.length)} of {filteredUsers.length}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                        disabled={usersPage === 1}
                        className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                      >
                        Prev
                      </button>
                      <span className="text-xs text-[#6B7280] dark:text-[#8b8fa8]">Page {usersPage} / {usersTotalPages}</span>
                      <button
                        onClick={() => setUsersPage((p) => Math.min(usersTotalPages, p + 1))}
                        disabled={usersPage === usersTotalPages}
                        className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] dark:border-[#2d3148] text-xs font-medium disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </main>
        </div>
      </div>

      <div className="lg:hidden h-full flex flex-col">
        <main className="flex-1 overflow-y-auto p-4 pb-24 space-y-4">
          <header className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#6B7280] dark:text-[#8b8fa8]">Admin Console</p>
                <h1 className="text-xl font-bold mt-1">Dashboard</h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleLogout}
                  className="h-9 px-3 rounded-xl border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50"
                >
                  Logout
                </button>
                <NavbarUtils />
              </div>
            </div>
          </header>

          <section className="grid grid-cols-2 gap-3">
            {stats.map((item) => (
              <div key={item.label} className="bg-white dark:bg-[#1c1f2e] rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                <p className="text-[11px] text-[#6B7280] dark:text-[#8b8fa8] uppercase tracking-[0.1em]">{item.label}</p>
                <p className="mt-1 text-lg font-semibold">{item.value}</p>
              </div>
            ))}
          </section>

          <section className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E5E7EB] dark:border-[#2d3148] p-4 shadow-sm">
            <h2 className="text-base font-semibold mb-2">User Control</h2>
            <div className="space-y-2">
              {users.slice(0, 6).map((item) => {
                const statusMeta = getUserStatusMeta(item);
                return (
                  <div key={item.id} className="rounded-xl border border-[#E5E7EB] dark:border-[#2d3148] p-3">
                    <p className="font-semibold text-sm">{item.fullName || 'Unnamed User'}</p>
                    <p className="text-xs text-[#6B7280] dark:text-[#8b8fa8] mt-1">{item.role || 'UNKNOWN'} • {item.email || 'No email'}</p>
                    <div className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusMeta.badgeClass}`}>
                      {statusMeta.label}
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8b8fa8] mt-1">{statusMeta.detail}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
        <AppNavbar />
      </div>

      <ConfirmActionModal
        open={!!confirmAction}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
        variant={confirmAction?.variant || 'default'}
        loading={!!busyUserId || !!busyMessageId}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runConfirmedAction}
      />
    </div>
  );
}
