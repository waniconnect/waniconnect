import { useCallback, useEffect, useState } from 'react';
import {
  Ban, CheckCircle2, Copy, Download, ExternalLink, Flag, Shield,
  Trash2, User, X, XCircle,
} from 'lucide-react';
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

// ─── helpers ──────────────────────────────────────────────────────────────────

function relativeTime(value) {
  if (!value) return '—';
  const ms = Date.now() - new Date(value).getTime();
  if (Number.isNaN(ms) || ms < 0) return '—';
  const mins = Math.floor(ms / 60_000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

function verificationBadge(status) {
  if (!status) return null;
  const map = {
    APPROVED: 'green',
    PENDING_REVIEW: 'amber',
    SUBMITTED: 'blue',
    REJECTED: 'red',
    ON_HOLD: 'amber',
  };
  return <AdminBadge tone={map[status] || 'neutral'}>{status.replace('_', ' ')}</AdminBadge>;
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  const copy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button
      type="button"
      onClick={copy}
      title={`Copy ${value}`}
      className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded text-[#9CA3AF] transition-colors hover:text-[#6B1428]"
    >
      {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function DrawerField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[#6B7280]">{label}</p>
      <div className="mt-0.5 text-sm font-medium text-[#1A1A1A] dark:text-foreground">{children || '—'}</div>
    </div>
  );
}

// ─── Tabbed drawer ─────────────────────────────────────────────────────────────

const DRAWER_TABS = ['Account', 'Profile', 'Safety'];

function UserDetailDrawer({ userId, onClose, onBanned, onFlagged }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Account');
  const [busyId, setBusyId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      setDetail(await getAdminUserDetail(userId));
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load user');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setTab('Account');
    setDetail(null);
    load();
  }, [load, userId]);

  const runAction = async () => {
    if (!confirmAction) return;
    setBusyId(confirmAction.type);
    try {
      if (confirmAction.type === 'ban') await banAdminUser(userId);
      if (confirmAction.type === 'unban') await unbanAdminUser(userId);
      if (confirmAction.type === 'flag') await flagAdminUser(userId);
      if (confirmAction.type === 'unflag') await unflagAdminUser(userId);
      if (confirmAction.type === 'delete') {
        await deleteAdminUser(userId);
        onClose();
      }
      setConfirmAction(null);
      await load();
      if (onBanned) onBanned();
      if (onFlagged) onFlagged();
    } catch (e) {
      setError(e?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  if (!userId) return null;

  const status = detail ? userStatusMeta(detail) : null;
  const profile = detail?.candidateProfile;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E5E7EB] bg-white shadow-xl dark:border-card dark:bg-background"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex shrink-0 items-start justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-card">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold">{detail?.fullName || 'User detail'}</h2>
            <div className="mt-0.5 flex items-center gap-1 text-xs text-[#6B7280]">
              <span className="truncate font-mono">{detail?.id || userId}</span>
              <CopyButton value={detail?.id || userId} />
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="ml-3 shrink-0 rounded-lg p-1.5 hover:bg-[#F3F4F6] dark:hover:bg-card"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* badges */}
        {detail ? (
          <div className="flex shrink-0 flex-wrap gap-2 border-b border-[#E5E7EB] px-5 py-3 dark:border-card">
            <AdminBadge>{detail.role}</AdminBadge>
            {status ? <AdminBadge tone={status.tone}>{status.label}</AdminBadge> : null}
            {verificationBadge(profile?.verificationStatus)}
            {profile?.username ? (
              <AdminBadge tone="blue">@{profile.username}</AdminBadge>
            ) : null}
          </div>
        ) : null}

        {/* tabs */}
        <div className="flex shrink-0 gap-1 border-b border-[#E5E7EB] px-4 dark:border-card">
          {DRAWER_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors ${
                tab === t
                  ? 'border-[#6B1428] text-[#6B1428]'
                  : 'border-transparent text-[#6B7280] hover:text-[#1A1A1A] dark:hover:text-foreground'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? <p className="text-sm text-[#6B7280]">Loading…</p> : null}
          <AdminError message={error} />

          {detail && tab === 'Account' && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <DrawerField label="Email">
                  <span className="flex items-center gap-1 break-all">
                    {detail.email || '—'}
                    <CopyButton value={detail.email} />
                  </span>
                </DrawerField>
                <DrawerField label="Phone">
                  <span className="flex items-center gap-1">
                    {detail.phone || '—'}
                    <CopyButton value={detail.phone} />
                  </span>
                </DrawerField>
                <DrawerField label="Email verified">
                  {detail.emailVerified
                    ? <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Yes</span>
                    : <span className="flex items-center gap-1 text-red-600"><XCircle className="h-3.5 w-3.5" /> No</span>}
                </DrawerField>
                <DrawerField label="Phone verified">
                  {detail.phoneVerified
                    ? <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Yes</span>
                    : <span className="flex items-center gap-1 text-red-600"><XCircle className="h-3.5 w-3.5" /> No</span>}
                </DrawerField>
                <DrawerField label="Gender">{detail.gender || '—'}</DrawerField>
                <DrawerField label="Date of birth">
                  {detail.dateOfBirth ? new Date(detail.dateOfBirth).toLocaleDateString('en-IN') : '—'}
                </DrawerField>
                <DrawerField label="Joined">{formatAdminDate(detail.createdAt)}</DrawerField>
                <DrawerField label="Last seen">
                  {detail.lastSeenAt
                    ? <span title={formatAdminDate(detail.lastSeenAt)}>{relativeTime(detail.lastSeenAt)}</span>
                    : '—'}
                </DrawerField>
                <DrawerField label="CRM status">{detail.crmStatus || '—'}</DrawerField>
                <DrawerField label="Brought by">
                  {detail.referredByManager?.groupName || '—'}
                </DrawerField>
                {detail.contactVerificationDeadline ? (
                  <DrawerField label="Verify by">
                    {formatAdminDate(detail.contactVerificationDeadline)}
                  </DrawerField>
                ) : null}
                {detail.verificationHeldAt ? (
                  <DrawerField label="Account held at">
                    {formatAdminDate(detail.verificationHeldAt)}
                  </DrawerField>
                ) : null}
              </div>
            </div>
          )}

          {detail && tab === 'Profile' && (
            <div className="space-y-5 text-sm">
              {profile ? (
                <div className="rounded-2xl border border-[#E5E7EB] p-4 dark:border-card">
                  <div className="flex items-start gap-3">
                    {profile.photos?.[0]?.url ? (
                      <img
                        src={profile.photos[0].url}
                        alt={profile.candidateFullName}
                        className="h-14 w-14 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F3F4F6] dark:bg-card">
                        <User className="h-6 w-6 text-[#9CA3AF]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{profile.candidateFullName || '—'}</p>
                      <p className="text-xs text-[#6B7280]">{profile.profileFor} · {profile.community || '—'}</p>
                      {profile.username ? (
                        <p className="mt-1 text-xs text-[#6B1428] font-medium">@{profile.username}{!profile.usernameSearchable ? ' · hidden' : ''}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                    <DrawerField label="City">{profile.currentCity || '—'}</DrawerField>
                    <DrawerField label="Marital status">{profile.maritalStatus || '—'}</DrawerField>
                    <DrawerField label="Verification">{verificationBadge(profile.verificationStatus) || '—'}</DrawerField>
                    <DrawerField label="Submitted">{formatAdminDate(profile.verificationSubmittedAt)}</DrawerField>
                    {profile.verificationReviewedAt ? (
                      <DrawerField label="Reviewed">{formatAdminDate(profile.verificationReviewedAt)}</DrawerField>
                    ) : null}
                    {profile.candidateEmail ? (
                      <DrawerField label="Candidate email">
                        <span className="flex items-center gap-1 break-all">
                          {profile.candidateEmail}
                          <CopyButton value={profile.candidateEmail} />
                        </span>
                      </DrawerField>
                    ) : null}
                    {profile.candidatePhone ? (
                      <DrawerField label="Candidate phone">
                        <span className="flex items-center gap-1">
                          {profile.candidatePhone}
                          <CopyButton value={profile.candidatePhone} />
                        </span>
                      </DrawerField>
                    ) : null}
                  </div>
                  {profile.verificationDecisionReason ? (
                    <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      Reason: {profile.verificationDecisionReason}
                    </p>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-[#6B7280]">No candidate profile.</p>
              )}

              {detail.createdProfiles?.length ? (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">
                    Profiles created ({detail.createdProfiles.length})
                  </h3>
                  <ul className="space-y-2">
                    {detail.createdProfiles.map((p) => (
                      <li key={p.id} className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2 dark:border-card">
                        <div>
                          <p className="text-sm font-medium">{p.candidateFullName || p.id}</p>
                          <p className="text-xs text-[#6B7280]">{p.profileFor} · {formatAdminDate(p.createdAt)}</p>
                        </div>
                        {verificationBadge(p.verificationStatus)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}

          {detail && tab === 'Safety' && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E5E7EB] p-3 text-center dark:border-card">
                  <p className="text-2xl font-bold tabular-nums text-red-700">{detail._count?.profileReports ?? 0}</p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">Reports</p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] p-3 text-center dark:border-card">
                  <p className="text-2xl font-bold tabular-nums text-amber-700">{detail._count?.chatAbuseSignals ?? 0}</p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">Abuse signals</p>
                </div>
              </div>

              {/* actions */}
              <div className="flex flex-wrap gap-2">
                {detail.isBanned ? (
                  <AdminButton variant="secondary" className="h-8 text-xs" loading={busyId === 'unban'}
                    onClick={() => setConfirmAction({ type: 'unban', label: 'Unban this user?' })}>
                    Unban
                  </AdminButton>
                ) : (
                  <AdminButton variant="danger" className="h-8 text-xs" loading={busyId === 'ban'}
                    onClick={() => setConfirmAction({ type: 'ban', label: 'Ban this user?' })}>
                    <Ban className="h-3.5 w-3.5" /> Ban
                  </AdminButton>
                )}
                {detail.isActive && !detail.isBanned ? (
                  <AdminButton variant="secondary" className="h-8 text-xs" loading={busyId === 'flag'}
                    onClick={() => setConfirmAction({ type: 'flag', label: 'Flag this user?' })}>
                    <Flag className="h-3.5 w-3.5" /> Flag
                  </AdminButton>
                ) : !detail.isBanned ? (
                  <AdminButton variant="secondary" className="h-8 text-xs" loading={busyId === 'unflag'}
                    onClick={() => setConfirmAction({ type: 'unflag', label: 'Unflag this user?' })}>
                    Unflag
                  </AdminButton>
                ) : null}
                {detail.role !== 'ADMIN' ? (
                  <AdminButton variant="danger" className="h-8 text-xs" loading={busyId === 'delete'}
                    onClick={() => setConfirmAction({ type: 'delete', label: 'Delete this user permanently?' })}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </AdminButton>
                ) : null}
              </div>

              {detail.recentReports?.length ? (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">
                    Recent reports
                  </h3>
                  <ul className="space-y-2">
                    {detail.recentReports.map((r) => (
                      <li key={r.id} className="rounded-xl border border-[#E5E7EB] px-3 py-2 dark:border-card">
                        <p className="font-medium">{r.reason}</p>
                        <p className="text-xs text-[#6B7280]">
                          {r.targetProfile?.candidateFullName || '—'} ·{' '}
                          {r.isResolved
                            ? <span className="text-emerald-600">Resolved</span>
                            : <span className="text-red-600">Open</span>}{' '}
                          · {formatAdminDate(r.createdAt)}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {detail.recentAudit?.length ? (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">
                    Admin actions
                  </h3>
                  <ul className="space-y-1">
                    {detail.recentAudit.map((a) => (
                      <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs dark:border-card">
                        <span className="font-medium">{a.action}</span>
                        <span className="shrink-0 text-[#9CA3AF]">{relativeTime(a.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <ConfirmActionModal
          open={Boolean(confirmAction)}
          title={confirmAction?.label || 'Confirm action'}
          message="This action will be logged in the audit trail."
          variant={['ban', 'delete'].includes(confirmAction?.type) ? 'danger' : 'default'}
          loading={Boolean(busyId)}
          onCancel={() => setConfirmAction(null)}
          onConfirm={runAction}
        />
      </aside>
    </div>
  );
}

// ─── Sort header cell ──────────────────────────────────────────────────────────

function SortTh({ label, field, current, onSort }) {
  const active = current === field;
  return (
    <th className="px-4 py-3 font-semibold">
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`flex items-center gap-1 text-xs uppercase tracking-wide transition-colors hover:text-[#6B1428] ${
          active ? 'text-[#6B1428]' : 'text-[#6B7280]'
        }`}
      >
        {label}
        <span className="tabular-nums">{active ? '↓' : ''}</span>
      </button>
    </th>
  );
}

// ─── main screen ───────────────────────────────────────────────────────────────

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
  const [verificationStatusFilter, setVerificationStatusFilter] = useState('ALL');
  const [lastSeenFilter, setLastSeenFilter] = useState('ALL');
  const [orderBy, setOrderBy] = useState('newest');

  const [busyId, setBusyId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [detailUserId, setDetailUserId] = useState('');
  const [exporting, setExporting] = useState(false);

  const lastSeenParam = lastSeenFilter === 'ALL' ? undefined
    : lastSeenFilter === 'inactive30' ? 'inactive30'
    : lastSeenFilter;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminUsers({
        search: search || undefined,
        role: roleFilter,
        status: statusFilter,
        verified: verifiedFilter,
        verificationStatus: verificationStatusFilter === 'ALL' ? undefined : verificationStatusFilter,
        lastSeen: lastSeenParam,
        orderBy,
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
  }, [search, roleFilter, statusFilter, verifiedFilter, verificationStatusFilter, lastSeenParam, orderBy, page, pageSize]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const h = setTimeout(() => { setPage(1); setSearch(query.trim()); }, 300);
    return () => clearTimeout(h);
  }, [query]);

  useEffect(() => { setPage(1); }, [roleFilter, statusFilter, verifiedFilter, verificationStatusFilter, lastSeenFilter, orderBy]);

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

  const toggleSort = (field) => setOrderBy((prev) => (prev === field ? 'newest' : field));

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div>
      <AdminPageHeader
        title="Users"
        description="Search, filter, and manage accounts. Click a row for full detail."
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

      {/* filters */}
      <AdminCard className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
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
          <AdminSelect label="Profile verification" value={verificationStatusFilter} onChange={(e) => setVerificationStatusFilter(e.target.value)}>
            <option value="ALL">Any</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="REJECTED">Rejected</option>
            <option value="ON_HOLD">On hold</option>
            <option value="NONE">None / no profile</option>
          </AdminSelect>
          <AdminSelect label="Last seen" value={lastSeenFilter} onChange={(e) => setLastSeenFilter(e.target.value)}>
            <option value="ALL">Any time</option>
            <option value="1">Today</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="inactive30">Inactive 30+ days</option>
          </AdminSelect>
        </div>
      </AdminCard>

      {/* table */}
      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FB] dark:border-card dark:bg-card">
              <tr>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">User</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Role</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Status</th>
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Verification</th>
                <SortTh label="Joined" field="newest" current={orderBy} onSort={() => setOrderBy((p) => p === 'newest' ? 'oldest' : 'newest')} />
                <SortTh label="Last seen" field="lastSeen" current={orderBy} onSort={toggleSort} />
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const status = userStatusMeta(user);
                const busy = busyId === user.id;
                const vs = user.candidateProfile?.verificationStatus;
                return (
                  <tr
                    key={user.id}
                    className="cursor-pointer border-b border-[#F3F4F6] hover:bg-[#FDFAF8] dark:border-card dark:hover:bg-card"
                    onClick={() => setDetailUserId(user.id)}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold">{user.fullName || '—'}</p>
                      <p className="text-xs text-[#6B7280]">{user.email || user.phone || user.id}</p>
                      {user.candidateProfile?.username ? (
                        <p className="text-xs text-[#6B1428]">@{user.candidateProfile.username}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <AdminBadge>{user.role}</AdminBadge>
                    </td>
                    <td className="px-4 py-3">
                      <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                    </td>
                    <td className="px-4 py-3">
                      {vs ? verificationBadge(vs) : <span className="text-xs text-[#9CA3AF]">—</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B7280]" title={formatAdminDate(user.createdAt)}>
                      {relativeTime(user.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B7280]" title={formatAdminDate(user.lastSeenAt)}>
                      {relativeTime(user.lastSeenAt)}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {user.isBanned ? (
                          <AdminButton variant="secondary" className="h-7 px-2 text-xs" disabled={busy}
                            onClick={() => setConfirmAction({ type: 'unban', user })}>
                            Unban
                          </AdminButton>
                        ) : (
                          <AdminButton variant="danger" className="h-7 px-2 text-xs" disabled={busy}
                            onClick={() => setConfirmAction({ type: 'ban', user })}>
                            <Ban className="h-3 w-3" /> Ban
                          </AdminButton>
                        )}
                        {user.isActive ? (
                          <AdminButton variant="secondary" className="h-7 px-2 text-xs" disabled={busy}
                            onClick={() => setConfirmAction({ type: 'flag', user })}>
                            <Flag className="h-3 w-3" />
                          </AdminButton>
                        ) : !user.isBanned ? (
                          <AdminButton variant="secondary" className="h-7 px-2 text-xs" disabled={busy}
                            onClick={() => setConfirmAction({ type: 'unflag', user })}>
                            <Shield className="h-3 w-3" />
                          </AdminButton>
                        ) : null}
                        <AdminButton variant="danger" className="h-7 px-2 text-xs" disabled={busy || user.role === 'ADMIN'}
                          onClick={() => setConfirmAction({ type: 'delete', user })}>
                          <Trash2 className="h-3 w-3" />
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
          onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          noun="users"
        />
      </AdminCard>

      <UserDetailDrawer
        userId={detailUserId}
        onClose={() => setDetailUserId('')}
        onBanned={load}
        onFlagged={load}
      />

      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title={
          confirmAction?.type === 'delete' ? 'Delete user permanently?'
          : confirmAction?.type === 'ban' ? 'Ban this user?'
          : confirmAction?.type === 'flag' ? 'Flag this user?'
          : 'Confirm action'
        }
        message={
          confirmAction
            ? `${confirmAction.user?.fullName || confirmAction.user?.email || confirmAction.user?.id} will be affected. This is logged in the audit trail.`
            : ''
        }
        variant={['delete', 'ban'].includes(confirmAction?.type) ? 'danger' : 'default'}
        loading={Boolean(busyId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runAction}
      />
    </div>
  );
}
