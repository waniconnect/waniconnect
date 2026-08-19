import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Ban, CheckCircle2, Copy, Eye, EyeOff, PauseCircle, Shield, User, X,
} from 'lucide-react';
import {
  listStaffDirectory,
  getAdminUserDetail,
  getStaffActivity,
  createStaffUser,
  patchAdminUserNotes,
  banAdminUser,
  unbanAdminUser,
  flagAdminUser,
  unflagAdminUser,
  resetStaffPassword,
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
  AdminTextarea,
  formatAdminDate,
  userStatusMeta,
} from './adminUi';
import { relativeStaffTime, scoreStaffPassword } from './staffAccess';

const DRAWER_TABS = ['Account', 'Activity', 'Actions'];

const ROLE_GUIDE = [
  {
    role: 'Staff',
    tone: 'maroon',
    summary: 'Operational signup help. Cannot open the admin console.',
    can: [
      'Bulk Step-1 signup without sending OTP — phone/email stay unverified until the member logs in with OTP',
      'Look up members by name, email, or phone',
      'See full profile contacts and photos when assisting',
      'Have reports or bugs assigned to them',
    ],
    cannot: [
      'Ban, flag, or delete accounts',
      'Sign in at /admin',
      'Change platform settings or audit other staff',
    ],
  },
  {
    role: 'Admin',
    tone: 'gold',
    summary: 'Full console. Sensitive actions are written to the audit log.',
    can: [
      'Manage users, staff access, moderation, and verifications',
      'Review metrics, invites, audit logs, and community CRM',
      'Reset staff passwords and revoke staff access',
    ],
    cannot: [
      'This role is not a public member login',
    ],
  },
  {
    role: 'Community manager',
    tone: 'muted',
    summary: 'Org CRM only. Managed under Community CRM, not this page.',
    can: [
      'Run match workspace and pipeline for their organization',
      'View referred profiles they brought in',
    ],
    cannot: [
      'Use staff bulk signup or the admin console',
    ],
  },
];

function initialsFor(name) {
  return String(name || '?')
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  const copy = (event) => {
    event?.stopPropagation?.();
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
      className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded text-[#9CA3AF] hover:text-[#6B1428]"
    >
      {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function StaffAvatar({ name, size = 'md' }) {
  const dim = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-10 w-10 text-sm';
  return (
    <span className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-[#6B142818] font-bold text-[#6B1428]`}>
      {initialsFor(name)}
    </span>
  );
}

function DrawerField({ label, children }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-[#6B7280]">{label}</p>
      <div className="mt-0.5 text-sm font-medium">{children || '—'}</div>
    </div>
  );
}

function PasswordMeter({ password }) {
  const strength = scoreStaffPassword(password);
  const width = `${Math.max(8, strength.score * 20)}%`;
  const bar = {
    neutral: 'bg-[#D1D5DB]',
    red: 'bg-red-500',
    amber: 'bg-amber-500',
    green: 'bg-emerald-600',
  }[strength.tone] || 'bg-[#D1D5DB]';
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#E8DDD4] dark:bg-muted">
        <div className={`h-full rounded-full transition-all ${bar}`} style={{ width }} />
      </div>
      <p className="mt-1 text-[11px] font-semibold text-muted-foreground">{strength.label}</p>
    </div>
  );
}

function CredentialsModal({ open, title, credentials, onClose }) {
  const [showPassword, setShowPassword] = useState(true);
  if (!open || !credentials) return null;
  const loginUrl = `${window.location.origin}/staff/login`;
  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl border border-[#E8DDD4] bg-[#FDF8F3] p-5 shadow-xl dark:border-border dark:bg-card">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Copy these now. The password will not be shown again.
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-white dark:hover:bg-muted" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Name</dt>
            <dd className="font-medium">{credentials.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Email</dt>
            <dd className="flex items-center font-medium">{credentials.email || '—'}<CopyButton value={credentials.email} /></dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Phone</dt>
            <dd className="flex items-center font-medium">{credentials.phone || '—'}<CopyButton value={credentials.phone} /></dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Temporary password</dt>
            <dd className="mt-1 flex items-center gap-2">
              <code className="flex-1 rounded-xl border border-[#E8DDD4] bg-white px-3 py-2 font-mono text-sm dark:border-border dark:bg-background">
                {showPassword ? credentials.password : '••••••••••••'}
              </code>
              <button type="button" onClick={() => setShowPassword((value) => !value)} className="text-[#6B1428]">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
              <CopyButton value={credentials.password} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Staff login</dt>
            <dd className="flex items-center break-all font-medium">{loginUrl}<CopyButton value={loginUrl} /></dd>
          </div>
        </dl>
        <div className="mt-5 flex justify-end">
          <AdminButton onClick={onClose}>Done</AdminButton>
        </div>
      </div>
    </div>
  );
}

function StaffDetailDrawer({ userId, onClose, onRefresh }) {
  const [detail, setDetail] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Account');
  const [busyId, setBusyId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [notes, setNotes] = useState('');
  const [resetCredentials, setResetCredentials] = useState(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError('');
    try {
      const [user, staffActivity] = await Promise.all([
        getAdminUserDetail(userId),
        getStaffActivity(userId),
      ]);
      setDetail(user);
      setNotes(user?.adminNotes || '');
      setActivity(staffActivity);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load staff member');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setTab('Account');
    setDetail(null);
    setActivity(null);
    load();
  }, [load, userId]);

  const runAction = async () => {
    if (!confirmAction) return;
    setBusyId(confirmAction.type);
    try {
      if (confirmAction.type === 'ban') await banAdminUser(userId);
      if (confirmAction.type === 'unban') await unbanAdminUser(userId);
      if (confirmAction.type === 'suspend') await flagAdminUser(userId);
      if (confirmAction.type === 'restore') await unflagAdminUser(userId);
      if (confirmAction.type === 'reset') {
        const result = await resetStaffPassword(userId);
        setResetCredentials({
          fullName: result.fullName || detail?.fullName,
          email: result.email || detail?.email,
          phone: result.phone || detail?.phone,
          password: result.temporaryPassword,
        });
      }
      setConfirmAction(null);
      await load();
      onRefresh?.();
    } catch (err) {
      setError(err?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const saveNotes = async () => {
    setBusyId('notes');
    try {
      await patchAdminUserNotes(userId, notes);
      toast.success('Note saved');
      onRefresh?.();
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not save note');
    } finally {
      setBusyId('');
    }
  };

  if (!userId) return null;
  const status = detail ? userStatusMeta(detail) : null;

  return (
    <>
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E5E7EB] bg-white shadow-xl dark:border-card dark:bg-background"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-card">
          <div className="flex min-w-0 items-center gap-3">
            <StaffAvatar name={detail?.fullName} />
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{detail?.fullName || 'Staff detail'}</h2>
              <p className="truncate text-xs text-muted-foreground">{detail?.email || detail?.phone || userId}</p>
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 hover:bg-[#F3F4F6] dark:hover:bg-card">
            <X className="h-5 w-5" />
          </button>
        </div>

        {detail ? (
          <div className="flex shrink-0 flex-wrap gap-2 border-b border-[#E5E7EB] px-5 py-3 dark:border-card">
            <AdminBadge>STAFF</AdminBadge>
            {status ? <AdminBadge tone={status.tone}>{status.label}</AdminBadge> : null}
          </div>
        ) : null}

        <div className="flex shrink-0 gap-1 border-b border-[#E5E7EB] px-4 dark:border-card">
          {DRAWER_TABS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold ${
                tab === item
                  ? 'border-[#6B1428] text-[#6B1428]'
                  : 'border-transparent text-[#6B7280] hover:text-[#1A1A1A]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
          <AdminError message={error} />

          {detail && tab === 'Account' ? (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <DrawerField label="Email">
                  <span className="flex items-center break-all">{detail.email || '—'}<CopyButton value={detail.email} /></span>
                </DrawerField>
                <DrawerField label="Phone">
                  <span className="flex items-center">{detail.phone || '—'}<CopyButton value={detail.phone} /></span>
                </DrawerField>
                <DrawerField label="Joined">{formatAdminDate(detail.createdAt)}</DrawerField>
                <DrawerField label="Last seen">
                  {detail.lastSeenAt
                    ? <span title={formatAdminDate(detail.lastSeenAt)}>{relativeStaffTime(detail.lastSeenAt)}</span>
                    : 'Never'}
                </DrawerField>
              </div>
              <AdminTextarea
                label="Internal note / department"
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
              <AdminButton variant="secondary" loading={busyId === 'notes'} onClick={saveNotes}>
                Save note
              </AdminButton>
            </div>
          ) : null}

          {detail && tab === 'Activity' ? (
            <div className="space-y-5 text-sm">
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Bulk batches</h3>
                {activity?.batches?.length ? activity.batches.map((batch) => (
                  <div key={batch.id} className="mb-2 rounded-xl border border-[#E8DDD4] px-3 py-2 dark:border-border">
                    <p className="font-medium">{formatAdminDate(batch.createdAt)}</p>
                    <p className="text-xs text-muted-foreground">
                      {batch.total} rows · {batch.created} created · {batch.failed} failed
                    </p>
                  </div>
                )) : <p className="text-muted-foreground">No bulk batches logged yet.</p>}
              </section>
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Assigned reports</h3>
                {activity?.assignedReports?.length ? activity.assignedReports.map((report) => (
                  <div key={report.id} className="mb-2 rounded-xl border border-[#E8DDD4] px-3 py-2 dark:border-border">
                    <p className="font-medium">{report.reason}</p>
                    <p className="text-xs text-muted-foreground">
                      {report.targetProfile?.candidateFullName || '—'} · {report.isResolved ? 'Resolved' : 'Open'}
                    </p>
                  </div>
                )) : <p className="text-muted-foreground">No reports assigned.</p>}
              </section>
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Assigned bugs</h3>
                {activity?.assignedBugs?.length ? activity.assignedBugs.map((bug) => (
                  <div key={bug.id} className="mb-2 rounded-xl border border-[#E8DDD4] px-3 py-2 dark:border-border">
                    <p className="font-medium line-clamp-2">{bug.description}</p>
                    <p className="text-xs text-muted-foreground">{bug.status} · {formatAdminDate(bug.createdAt)}</p>
                  </div>
                )) : <p className="text-muted-foreground">No bugs assigned.</p>}
              </section>
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Admin actions on this account</h3>
                {activity?.auditAgainst?.length ? activity.auditAgainst.map((item) => (
                  <div key={item.id} className="mb-2 flex items-start justify-between gap-3 rounded-xl border border-[#E8DDD4] px-3 py-2 text-xs dark:border-border">
                    <div>
                      <p className="font-medium">{item.action}</p>
                      {item.actorUser ? (
                        <p className="text-muted-foreground">by {item.actorUser.fullName || item.actorUser.email}</p>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-muted-foreground">{relativeStaffTime(item.createdAt)}</span>
                  </div>
                )) : <p className="text-muted-foreground">No admin actions recorded.</p>}
              </section>
            </div>
          ) : null}

          {detail && tab === 'Actions' ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                These change this staff login only. They do not delete member profiles they created.
              </p>
              <AdminButton
                className="w-full"
                loading={busyId === 'reset'}
                onClick={() => setConfirmAction({
                  type: 'reset',
                  title: 'Reset staff password?',
                  message: 'A new temporary password will be shown once. Their current sessions will be signed out.',
                  confirmLabel: 'Reset password',
                })}
              >
                Reset password
              </AdminButton>
              {detail.isBanned ? (
                <AdminButton
                  variant="secondary"
                  className="w-full"
                  loading={busyId === 'unban'}
                  onClick={() => setConfirmAction({
                    type: 'unban',
                    title: 'Unban this staff account?',
                    message: 'They will be able to sign in to the staff workspace again.',
                    confirmLabel: 'Unban',
                  })}
                >
                  Unban
                </AdminButton>
              ) : (
                <AdminButton
                  variant="danger"
                  className="w-full"
                  loading={busyId === 'ban'}
                  onClick={() => setConfirmAction({
                    type: 'ban',
                    title: 'Ban this staff account?',
                    message: 'They will be signed out and cannot use the staff workspace until unbanned.',
                    confirmLabel: 'Ban staff',
                    variant: 'danger',
                  })}
                >
                  <Ban className="h-4 w-4" /> Ban
                </AdminButton>
              )}
              {!detail.isBanned && detail.isActive ? (
                <AdminButton
                  variant="secondary"
                  className="w-full"
                  loading={busyId === 'suspend'}
                  onClick={() => setConfirmAction({
                    type: 'suspend',
                    title: 'Suspend staff access?',
                    message: 'Marks the account flagged/inactive. They cannot sign in until restored.',
                    confirmLabel: 'Suspend',
                  })}
                >
                  <PauseCircle className="h-4 w-4" /> Suspend
                </AdminButton>
              ) : null}
              {!detail.isBanned && !detail.isActive ? (
                <AdminButton
                  variant="secondary"
                  className="w-full"
                  loading={busyId === 'restore'}
                  onClick={() => setConfirmAction({
                    type: 'restore',
                    title: 'Restore staff access?',
                    message: 'Clears the flagged/inactive state so they can sign in again.',
                    confirmLabel: 'Restore',
                  })}
                >
                  Restore access
                </AdminButton>
              ) : null}
            </div>
          ) : null}
        </div>
      </aside>
    </div>

      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmLabel={confirmAction?.confirmLabel}
        variant={confirmAction?.variant || 'default'}
        loading={Boolean(busyId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runAction}
      />
      <CredentialsModal
        open={Boolean(resetCredentials)}
        title="Share new credentials"
        credentials={resetCredentials}
        onClose={() => setResetCredentials(null)}
      />
    </>
  );
}

export function AdminStaffScreen() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    adminNotes: '',
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listStaffDirectory();
      setUsers(Array.isArray(data?.items) ? data.items : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load staff directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onCreate = async (event) => {
    event.preventDefault();
    if (!form.fullName.trim() || !form.password.trim()) {
      setError('Full name and password are required.');
      return;
    }
    if (!form.email.trim() && !form.phone.trim()) {
      setError('Provide an email or phone for the staff account.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const created = await createStaffUser({
        fullName: form.fullName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        password: form.password,
        adminNotes: form.adminNotes.trim() || undefined,
      });
      setCreatedCredentials({
        fullName: created?.user?.fullName || form.fullName.trim(),
        email: created?.user?.email || form.email.trim(),
        phone: created?.user?.phone || form.phone.trim(),
        password: form.password,
      });
      setForm({ fullName: '', email: '', phone: '', password: '', adminNotes: '' });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not create staff account');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Staff & access"
        description="Provision STAFF accounts, see what they have done, and revoke access. Community managers are managed under Community CRM."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <div className="grid gap-4 lg:grid-cols-3">
        {ROLE_GUIDE.map((item) => (
          <AdminCard key={item.role} className="p-4">
            <div className="flex items-center gap-2">
              {item.role === 'Admin' ? <Shield className="h-4 w-4 text-[#6B1428]" /> : <User className="h-4 w-4 text-[#6B1428]" />}
              <h2 className="font-semibold">{item.role}</h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{item.summary}</p>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B1428]">Can</p>
            <ul className="mt-1 space-y-1 text-xs text-[#4B5563] dark:text-muted-foreground">
              {item.can.map((line) => <li key={line}>• {line}</li>)}
            </ul>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Cannot</p>
            <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
              {item.cannot.map((line) => <li key={line}>• {line}</li>)}
            </ul>
          </AdminCard>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <AdminCard className="p-5">
          <h2 className="font-semibold">Create staff user</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            The temporary password is shown once after create so you can share it securely.
          </p>
          <form className="mt-4 space-y-3" onSubmit={onCreate}>
            <AdminInput
              label="Full name"
              required
              value={form.fullName}
              onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))}
            />
            <AdminInput
              label="Email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
            />
            <AdminInput
              label="Phone"
              value={form.phone}
              onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
            />
            <div>
              <AdminInput
                label="Temporary password"
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              />
              <div className="mt-2">
                <PasswordMeter password={form.password} />
              </div>
            </div>
            <AdminTextarea
              label="Note / department (optional)"
              rows={3}
              value={form.adminNotes}
              onChange={(event) => setForm((prev) => ({ ...prev, adminNotes: event.target.value }))}
            />
            <AdminButton type="submit" loading={saving} className="w-full">
              Create staff account
            </AdminButton>
          </form>
        </AdminCard>

        <AdminCard className="overflow-hidden">
          <div className="border-b border-[#E5E7EB] px-5 py-4 dark:border-card">
            <h2 className="font-semibold">Staff directory ({users.length})</h2>
            <p className="text-xs text-muted-foreground">Click a row for account, activity, and actions.</p>
          </div>
          <ul className="divide-y divide-[#F3F4F6] dark:divide-card">
            {users.map((user) => {
              const status = userStatusMeta(user);
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(user.id)}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-[#FDF8F3] dark:hover:bg-muted"
                  >
                    <StaffAvatar name={user.fullName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold">{user.fullName}</p>
                        <span
                          className={`h-2 w-2 rounded-full ${user.activeSessionCount > 0 ? 'bg-emerald-500' : 'bg-[#D1D5DB]'}`}
                          title={user.activeSessionCount > 0 ? `${user.activeSessionCount} active session(s)` : 'No active session'}
                        />
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{user.email || user.phone || '—'}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Last seen {relativeStaffTime(user.lastSeenAt)} · {user.createdProfilesCount || 0} profiles created
                      </p>
                    </div>
                    <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                  </button>
                </li>
              );
            })}
            {!loading && users.length === 0 ? (
              <li className="px-5 py-8 text-center text-sm text-muted-foreground">No staff accounts yet.</li>
            ) : null}
          </ul>
        </AdminCard>
      </div>

      {selectedId ? (
        <StaffDetailDrawer
          userId={selectedId}
          onClose={() => setSelectedId('')}
          onRefresh={load}
        />
      ) : null}
      <CredentialsModal
        open={Boolean(createdCredentials)}
        title="Share staff credentials"
        credentials={createdCredentials}
        onClose={() => setCreatedCredentials(null)}
      />
    </div>
  );
}
