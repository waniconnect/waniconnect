import { useCallback, useEffect, useState } from 'react';
import { Ban, Download, Flag, Trash2, X } from 'lucide-react';
import {
  listAdminUsers,
  getAdminUserDetail,
  exportAdminUsersCsv,
  banAdminUser,
  unbanAdminUser,
  flagAdminUser,
  unflagAdminUser,
  deleteAdminUser,
} from '../../services/adminService';
import { ConfirmActionModal } from './ConfirmActionModal';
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
  userStatusMeta,
} from './adminUi';

function UserDetailDrawer({ userId, onClose, onChanged }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getAdminUserDetail(userId);
        if (!cancelled) setDetail(data);
      } catch (e) {
        if (!cancelled) setError(e?.response?.data?.message || 'Unable to load user');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!userId) return null;

  const status = detail ? userStatusMeta(detail) : null;
  const profile = detail?.candidateProfile;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto border-l border-[#E5E7EB] bg-white shadow-xl dark:border-[#1f2335] dark:bg-[#141722]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-[#1f2335]">
          <div>
            <h2 className="text-lg font-bold">{detail?.fullName || 'User detail'}</h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">{detail?.id}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 hover:bg-[#F3F4F6] dark:hover:bg-[#1c1f2e]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-5 py-4 text-sm">
          {loading ? <p className="text-[#6B7280]">Loading…</p> : null}
          <AdminError message={error} />
          {detail ? (
            <>
              <div className="flex flex-wrap gap-2">
                <AdminBadge>{detail.role}</AdminBadge>
                {status ? <AdminBadge tone={status.tone}>{status.label}</AdminBadge> : null}
                {profile?.verificationStatus ? (
                  <AdminBadge tone={profile.verificationStatus === 'APPROVED' ? 'green' : 'amber'}>
                    {profile.verificationStatus}
                  </AdminBadge>
                ) : null}
              </div>

              <section className="grid gap-2 sm:grid-cols-2">
                <p><span className="text-[#6B7280]">Email</span><br />{detail.email || '—'}</p>
                <p><span className="text-[#6B7280]">Phone</span><br />{detail.phone || '—'}</p>
                <p><span className="text-[#6B7280]">Email verified</span><br />{detail.emailVerified ? 'Yes' : 'No'}</p>
                <p><span className="text-[#6B7280]">Phone verified</span><br />{detail.phoneVerified ? 'Yes' : 'No'}</p>
                <p><span className="text-[#6B7280]">Joined</span><br />{formatAdminDate(detail.createdAt)}</p>
                <p><span className="text-[#6B7280]">Last seen</span><br />{formatAdminDate(detail.lastSeenAt)}</p>
                <p><span className="text-[#6B7280]">Brought by</span><br />{detail.referredByManager?.groupName || '—'}</p>
                <p><span className="text-[#6B7280]">CRM status</span><br />{detail.crmStatus || '—'}</p>
              </section>

              {profile ? (
                <section>
                  <h3 className="mb-2 font-semibold">Candidate profile</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <p><span className="text-[#6B7280]">Name</span><br />{profile.candidateFullName || '—'}</p>
                    <p><span className="text-[#6B7280]">City</span><br />{profile.currentCity || '—'}</p>
                    <p><span className="text-[#6B7280]">Community</span><br />{profile.community || '—'}</p>
                    <p><span className="text-[#6B7280]">Submitted</span><br />{formatAdminDate(profile.verificationSubmittedAt)}</p>
                  </div>
                  {profile.verificationDecisionReason ? (
                    <p className="mt-2 text-[#6B7280]">Reason: {profile.verificationDecisionReason}</p>
                  ) : null}
                </section>
              ) : null}

              {detail.createdProfiles?.length ? (
                <section>
                  <h3 className="mb-2 font-semibold">Created profiles</h3>
                  <ul className="space-y-1 text-[#374151] dark:text-[#c8cade]">
                    {detail.createdProfiles.map((p) => (
                      <li key={p.id}>{p.candidateFullName || p.id} · {p.verificationStatus}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {detail.recentReports?.length ? (
                <section>
                  <h3 className="mb-2 font-semibold">Recent reports</h3>
                  <ul className="space-y-2">
                    {detail.recentReports.map((r) => (
                      <li key={r.id} className="rounded-lg border border-[#E5E7EB] px-3 py-2 dark:border-[#2d3148]">
                        <p>{r.reason}</p>
                        <p className="text-xs text-[#6B7280]">{r.isResolved ? 'Resolved' : 'Open'} · {formatAdminDate(r.createdAt)}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {detail.recentAudit?.length ? (
                <section>
                  <h3 className="mb-2 font-semibold">Related audit</h3>
                  <ul className="space-y-1 text-xs text-[#6B7280]">
                    {detail.recentAudit.map((a) => (
                      <li key={a.id}>{a.action} · {formatAdminDate(a.createdAt)}</li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <p className="text-xs text-[#94A3B8]">
                Reports: {detail._count?.profileReports ?? 0} · Abuse signals: {detail._count?.chatAbuseSignals ?? 0}
              </p>
              {onChanged ? null : null}
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export function AdminUsersScreen() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [verifiedFilter, setVerifiedFilter] = useState('ALL');
  const [busyId, setBusyId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [detailUserId, setDetailUserId] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminUsers({
        search: search || undefined,
        role: roleFilter,
        status: statusFilter,
        verified: verifiedFilter,
        page,
        pageSize,
      });
      setUsers(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
      setPageCount(Number(data?.pageCount) || 1);
      if (data?.page && data.page !== page) setPage(data.page);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, verifiedFilter, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handle = setTimeout(() => {
      setPage(1);
      setSearch(query.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [roleFilter, statusFilter, verifiedFilter]);

  const runAction = async () => {
    if (!confirmAction) return;
    const { type, user } = confirmAction;
    setBusyId(user.id);
    setError('');
    try {
      if (type === 'ban') await banAdminUser(user.id);
      if (type === 'unban') await unbanAdminUser(user.id);
      if (type === 'flag') await flagAdminUser(user.id);
      if (type === 'unflag') await unflagAdminUser(user.id);
      if (type === 'delete') await deleteAdminUser(user.id);
      setConfirmAction(null);
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const onExport = async () => {
    setExporting(true);
    try {
      await exportAdminUsersCsv({
        search: search || undefined,
        role: roleFilter,
        status: statusFilter,
        verified: verifiedFilter,
      });
    } catch (e) {
      setError(e?.response?.data?.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div>
      <AdminPageHeader
        title="Users"
        description="Search, filter, ban, flag, or remove accounts. Click a row for full detail."
        actions={(
          <>
            <AdminButton variant="secondary" disabled={exporting} onClick={onExport}>
              <Download className="h-4 w-4" /> Export CSV
            </AdminButton>
            <AdminRefreshButton onClick={load} loading={loading} />
          </>
        )}
      />
      <AdminError message={error} />

      <AdminCard className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminInput
            label="Search"
            placeholder="Name, email, phone, id…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <AdminSelect label="Role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="ALL">All roles</option>
            <option value="CANDIDATE">Candidate</option>
            <option value="CREATOR">Creator</option>
            <option value="STAFF">Staff</option>
            <option value="COMMUNITY_MANAGER">Community manager</option>
            <option value="ADMIN">Admin</option>
          </AdminSelect>
          <AdminSelect label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="BANNED">Banned</option>
            <option value="FLAGGED">Flagged</option>
          </AdminSelect>
          <AdminSelect label="Contact verified" value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)}>
            <option value="ALL">Any</option>
            <option value="YES">Email + phone verified</option>
            <option value="NO">Missing verification</option>
          </AdminSelect>
        </div>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FB] text-xs uppercase tracking-wide text-[#6B7280] dark:border-[#1f2335] dark:bg-[#1c1f2e]">
              <tr>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Verification</th>
                <th className="px-4 py-3 font-semibold">Joined</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const status = userStatusMeta(user);
                const busy = busyId === user.id;
                return (
                  <tr
                    key={user.id}
                    className="cursor-pointer border-b border-[#F3F4F6] hover:bg-[#F8F9FB] dark:border-[#1f2335] dark:hover:bg-[#1c1f2e]"
                    onClick={() => setDetailUserId(user.id)}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold">{user.fullName || '—'}</p>
                      <p className="text-xs text-[#6B7280]">{user.email || user.phone || user.id}</p>
                    </td>
                    <td className="px-4 py-3">
                      <AdminBadge>{user.role}</AdminBadge>
                    </td>
                    <td className="px-4 py-3">
                      <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B7280]">
                      {user.candidateProfile?.verificationStatus || '—'}
                    </td>
                    <td className="px-4 py-3 text-[#6B7280]">{formatAdminDate(user.createdAt)}</td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {user.isBanned ? (
                          <AdminButton
                            variant="secondary"
                            className="h-8 px-2 text-xs"
                            disabled={busy}
                            onClick={() => setConfirmAction({ type: 'unban', user })}
                          >
                            Unban
                          </AdminButton>
                        ) : (
                          <AdminButton
                            variant="danger"
                            className="h-8 px-2 text-xs"
                            disabled={busy}
                            onClick={() => setConfirmAction({ type: 'ban', user })}
                          >
                            <Ban className="h-3.5 w-3.5" /> Ban
                          </AdminButton>
                        )}
                        {user.isActive ? (
                          <AdminButton
                            variant="secondary"
                            className="h-8 px-2 text-xs"
                            disabled={busy}
                            onClick={() => setConfirmAction({ type: 'flag', user })}
                          >
                            <Flag className="h-3.5 w-3.5" /> Flag
                          </AdminButton>
                        ) : !user.isBanned ? (
                          <AdminButton
                            variant="secondary"
                            className="h-8 px-2 text-xs"
                            disabled={busy}
                            onClick={() => setConfirmAction({ type: 'unflag', user })}
                          >
                            Unflag
                          </AdminButton>
                        ) : null}
                        <AdminButton
                          variant="danger"
                          className="h-8 px-2 text-xs"
                          disabled={busy || user.role === 'ADMIN'}
                          onClick={() => setConfirmAction({ type: 'delete', user })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </AdminButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!loading && users.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-[#6B7280]">No users match this filter.</p>
        ) : null}
        <AdminTablePagination
          page={page}
          pageCount={pageCount}
          pageSize={pageSize}
          total={total}
          from={from}
          to={to}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          noun="users"
        />
      </AdminCard>

      <UserDetailDrawer userId={detailUserId} onClose={() => setDetailUserId('')} />

      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'delete'
            ? 'Delete user permanently?'
            : confirmAction?.type === 'ban'
              ? 'Ban this user?'
              : confirmAction?.type === 'flag'
                ? 'Flag this user?'
                : 'Confirm action'
        }
        message={
          confirmAction
            ? `${confirmAction.user.fullName || confirmAction.user.email || confirmAction.user.id} will be ${confirmAction.type}ed.`
            : ''
        }
        variant={confirmAction?.type === 'delete' || confirmAction?.type === 'ban' ? 'danger' : 'default'}
        loading={Boolean(busyId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runAction}
      />
    </div>
  );
}
