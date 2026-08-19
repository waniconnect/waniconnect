import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Ban, CheckCircle2, ChevronDown, Copy, Download, Eye,
  ExternalLink, Flag, Monitor, PauseCircle, Save, Shield,
  Smartphone, Trash2, User, X, XCircle,
} from 'lucide-react';
import {
  listAdminUsers,
  getAdminUserDetail,
  getAdminUserStats,
  exportAdminUsersCsv,
  banAdminUser,
  unbanAdminUser,
  flagAdminUser,
  unflagAdminUser,
  deleteAdminUser,
  patchAdminUserNotes,
  suspendAdminUser,
  unsuspendAdminUser,
  patchAdminUserCrm,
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
  return <AdminBadge tone={map[status] || 'neutral'}>{status.replace(/_/g, ' ')}</AdminBadge>;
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
      {copied
        ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        : <Copy className="h-3.5 w-3.5" />}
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

// ─── Avatar ────────────────────────────────────────────────────────────────────

function UserAvatar({ user, size = 'md' }) {
  const dim = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm';
  const photo = user?.candidateProfile?.photos?.[0];
  const src = photo?.thumbUrl || photo?.url;
  const initials = (user?.fullName || '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={user?.fullName}
        className={`${dim} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return (
    <span className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full bg-[#6B142818] font-bold text-[#6B1428]`}>
      {initials}
    </span>
  );
}

// ─── Stats bar ─────────────────────────────────────────────────────────────────

function StatsBar({ stats, onQuickFilter }) {
  if (!stats) return null;
  const items = [
    { key: 'total',   label: 'Total',        value: stats.total,    filter: null },
    { key: 'active',  label: 'Active',        value: stats.active,   filter: { status: 'ACTIVE' },  tone: 'green' },
    { key: 'banned',  label: 'Banned',        value: stats.banned,   filter: { status: 'BANNED' },  tone: 'red' },
    { key: 'flagged', label: 'Flagged',       value: stats.flagged,  filter: { status: 'FLAGGED' }, tone: 'amber' },
    { key: 'today',   label: 'New today',     value: stats.newToday, filter: { joinedIn: 'today' }, tone: 'blue' },
    { key: 'week',    label: 'New this week', value: stats.newWeek,  filter: { joinedIn: 'week' },  tone: 'blue' },
    { key: 'male',    label: 'Male',          value: stats.male,     filter: { gender: 'male' } },
    { key: 'female',  label: 'Female',        value: stats.female,   filter: { gender: 'female' } },
  ];

  const toneClass = {
    green:  'text-emerald-700 dark:text-emerald-300',
    red:    'text-red-600 dark:text-red-400',
    amber:  'text-amber-700 dark:text-amber-300',
    blue:   'text-sky-600 dark:text-sky-400',
    default:'text-[#1A1A1A] dark:text-foreground',
  };

  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
      {items.map(({ key, label, value, filter, tone }) => (
        <button
          key={key}
          type="button"
          onClick={() => filter && onQuickFilter(filter)}
          className={`rounded-2xl border border-[#E5E7EB] bg-white px-3 py-3 text-left transition-colors dark:border-card dark:bg-background ${
            filter ? 'hover:border-[#6B142850] hover:bg-[#FDF8F3] dark:hover:bg-card cursor-pointer' : 'cursor-default'
          }`}
        >
          <p className={`text-xl font-bold tabular-nums ${toneClass[tone || 'default']}`}>{value ?? '—'}</p>
          <p className="mt-0.5 text-xs text-[#6B7280]">{label}</p>
        </button>
      ))}
    </div>
  );
}

// ─── Column visibility dropdown ────────────────────────────────────────────────

const ALL_COLUMNS = [
  { key: 'avatar',        label: 'Avatar' },
  { key: 'user',          label: 'User' },
  { key: 'role',          label: 'Role' },
  { key: 'status',        label: 'Status' },
  { key: 'verification',  label: 'Verification' },
  { key: 'gender',        label: 'Gender' },
  { key: 'joined',        label: 'Joined' },
  { key: 'lastSeen',      label: 'Last seen' },
  { key: 'actions',       label: 'Actions' },
];

const DEFAULT_VISIBLE = new Set(ALL_COLUMNS.map((c) => c.key));

function ColumnToggle({ visible, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const toggle = (key) => {
    const next = new Set(visible);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    // always keep 'user' and 'actions'
    next.add('user');
    next.add('actions');
    onChange(next);
  };

  return (
    <div className="relative" ref={ref}>
      <AdminButton variant="secondary" onClick={() => setOpen((o) => !o)}>
        <Eye className="h-4 w-4" /> Columns <ChevronDown className="h-3.5 w-3.5" />
      </AdminButton>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-1 min-w-[180px] rounded-2xl border border-[#E5E7EB] bg-white p-2 shadow-xl dark:border-card dark:bg-background">
          {ALL_COLUMNS.map(({ key, label }) => (
            <label key={key} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 hover:bg-[#F8F9FB] dark:hover:bg-card">
              <input
                type="checkbox"
                checked={visible.has(key)}
                disabled={key === 'user' || key === 'actions'}
                onChange={() => toggle(key)}
                className="h-3.5 w-3.5 accent-[#6B1428]"
              />
              <span className="text-sm">{label}</span>
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ─── Bulk action bar ───────────────────────────────────────────────────────────

function BulkBar({ selected, onBan, onFlag, onExport, onClear, loading }) {
  if (selected.size === 0) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl border border-[#6B142830] bg-[#FDF8F3] px-4 py-2.5 dark:border-card dark:bg-card">
      <span className="text-sm font-semibold text-[#6B1428]">{selected.size} selected</span>
      <div className="flex flex-wrap gap-2">
        <AdminButton variant="danger" className="h-8 text-xs" loading={loading === 'ban'} onClick={onBan}>
          <Ban className="h-3.5 w-3.5" /> Ban all
        </AdminButton>
        <AdminButton variant="secondary" className="h-8 text-xs" loading={loading === 'flag'} onClick={onFlag}>
          <Flag className="h-3.5 w-3.5" /> Flag all
        </AdminButton>
        <AdminButton variant="secondary" className="h-8 text-xs" onClick={onExport}>
          <Download className="h-3.5 w-3.5" /> Export selected
        </AdminButton>
      </div>
      <button type="button" onClick={onClear} className="ml-auto text-xs text-[#6B7280] hover:text-[#1A1A1A]">
        Clear
      </button>
    </div>
  );
}

// ─── Tabbed drawer ─────────────────────────────────────────────────────────────

// ─── Skeleton loader ───────────────────────────────────────────────────────────

function SkeletonRow({ cols }) {
  return (
    <tr className="border-b border-[#F3F4F6] dark:border-card">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 w-full animate-pulse rounded bg-[#F3F4F6] dark:bg-card" />
          {i === 0 ? <div className="mt-1.5 h-3 w-2/3 animate-pulse rounded bg-[#F3F4F6] dark:bg-card" /> : null}
        </td>
      ))}
    </tr>
  );
}

// ─── CRM status inline editor ──────────────────────────────────────────────────

const CRM_OPTIONS = [
  { value: 'NEW',                label: 'New' },
  { value: 'CONTACTED',          label: 'Contacted' },
  { value: 'PROFILE_IN_PROGRESS',label: 'Profile in progress' },
  { value: 'READY_TO_MATCH',     label: 'Ready to match' },
  { value: 'ON_HOLD',            label: 'On hold' },
  { value: 'CLOSED',             label: 'Closed' },
];

const CRM_TONES = {
  NEW:                 'neutral',
  CONTACTED:           'blue',
  PROFILE_IN_PROGRESS: 'amber',
  READY_TO_MATCH:      'green',
  ON_HOLD:             'amber',
  CLOSED:              'red',
};

function CrmEditor({ userId, initialStatus, onSaved }) {
  const [status, setStatus] = useState(initialStatus || 'NEW');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async (val) => {
    setStatus(val);
    setSaving(true);
    try {
      await patchAdminUserCrm(userId, val);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
      onSaved?.(val);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <select
        value={status}
        disabled={saving}
        onChange={(e) => save(e.target.value)}
        className="h-8 rounded-lg border border-[#E5E7EB] bg-white px-2 text-xs font-medium outline-none ring-[#6B1428]/30 focus:ring-2 dark:border-border dark:bg-card disabled:opacity-60"
      >
        {CRM_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {saved ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : null}
    </div>
  );
}

// ─── Suspend control ───────────────────────────────────────────────────────────

function SuspendControl({ userId, currentDeadline, onSaved }) {
  const [days, setDays] = useState('7');
  const [busy, setBusy] = useState(false);
  const isActive = currentDeadline && new Date(currentDeadline) > new Date();

  const apply = async () => {
    setBusy(true);
    try {
      if (isActive) {
        await unsuspendAdminUser(userId);
        onSaved?.(null);
      } else {
        await suspendAdminUser(userId, Number(days) || 7);
        onSaved?.(new Date(Date.now() + (Number(days) || 7) * 86400000).toISOString());
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 dark:border-amber-900/40 dark:bg-amber-950/20">
      <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-1.5">
        <PauseCircle className="inline h-3.5 w-3.5 mr-1" />
        Account hold
      </p>
      {isActive ? (
        <p className="text-xs text-amber-700 mb-2">
          Held until <span className="font-semibold">{formatAdminDate(currentDeadline)}</span>
        </p>
      ) : (
        <div className="flex items-center gap-2 mb-2">
          <label className="text-xs text-amber-700">Hold for</label>
          <select
            value={days}
            onChange={(e) => setDays(e.target.value)}
            className="h-7 rounded-lg border border-amber-200 bg-white px-2 text-xs dark:border-amber-800 dark:bg-card"
          >
            {[1, 3, 7, 14, 30].map((d) => (
              <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>
            ))}
          </select>
        </div>
      )}
      <AdminButton
        variant={isActive ? 'secondary' : 'danger'}
        className="h-7 text-xs"
        loading={busy}
        onClick={apply}
      >
        {isActive ? 'Lift hold' : 'Apply hold'}
      </AdminButton>
    </div>
  );
}

const DRAWER_TABS = ['Account', 'Profile', 'Safety', 'Activity'];

// ─── Profile completion meter ──────────────────────────────────────────────────

function completionScore(profile) {
  if (!profile) return 0;
  const checks = [
    profile.candidateFullName,
    profile.candidateEmail || profile.candidatePhone,
    profile.currentCity,
    profile.community,
    profile.maritalStatus,
    profile.profileFor,
    profile.verificationStatus === 'APPROVED',
    profile.photos?.length > 0,
    profile.username,
  ];
  const filled = checks.filter(Boolean).length;
  return Math.round((filled / checks.length) * 100);
}

function ProfileCompletionMeter({ profile }) {
  const pct = completionScore(profile);
  const tone = pct >= 80 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-[#6B7280]">Profile completion</span>
        <span className="text-xs font-bold text-[#1A1A1A] dark:text-foreground">{pct}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-[#F3F4F6] dark:bg-card">
        <div
          className={`h-2 rounded-full transition-all ${tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── Admin notes editor ────────────────────────────────────────────────────────

function AdminNotesEditor({ userId, initialNotes, onSaved }) {
  const [notes, setNotes] = useState(initialNotes || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await patchAdminUserNotes(userId, notes);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onSaved?.(notes);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-[#6B7280]">Admin notes</span>
        <span className="text-xs text-[#9CA3AF]">Private — not visible to users</span>
      </div>
      <textarea
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Add a private note about this account…"
        className="w-full resize-none rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none ring-[#6B1428]/30 focus:ring-2 dark:border-border dark:bg-card"
      />
      <div className="mt-1.5 flex items-center justify-end gap-2">
        {saved ? <span className="text-xs text-emerald-600 flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Saved</span> : null}
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#6B1428] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#5A1020] disabled:opacity-50"
        >
          <Save className="h-3 w-3" />
          {saving ? 'Saving…' : 'Save note'}
        </button>
      </div>
    </div>
  );
}

// ─── Session row ───────────────────────────────────────────────────────────────

function parseDevice(userAgent) {
  if (!userAgent) return { icon: Monitor, label: 'Unknown device' };
  const ua = userAgent.toLowerCase();
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return { icon: Smartphone, label: userAgent.slice(0, 60) };
  }
  return { icon: Monitor, label: userAgent.slice(0, 60) };
}

function SessionRow({ session }) {
  const { icon: DeviceIcon, label } = parseDevice(session.userAgent);
  const isActive = !session.revokedAt && new Date(session.expiresAt) > new Date();
  return (
    <li className="flex items-start gap-3 rounded-xl border border-[#E5E7EB] px-3 py-2.5 dark:border-card">
      <DeviceIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-[#1A1A1A] dark:text-foreground">{label || 'Unknown'}</p>
        <p className="text-xs text-[#6B7280]">
          {session.ipAddress || 'IP unknown'} · Last seen {relativeTime(session.lastSeenAt)}
        </p>
        <p className="text-xs text-[#9CA3AF]">
          Started {relativeTime(session.createdAt)} · {session.label || ''}
        </p>
      </div>
      <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
        isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-[#F3F4F6] text-[#9CA3AF]'
      }`}>
        {isActive ? 'Active' : session.revokedAt ? 'Revoked' : 'Expired'}
      </span>
    </li>
  );
}

// ─── Quick-jump links ──────────────────────────────────────────────────────────

function QuickLinks({ detail }) {
  const profileId = detail?.candidateProfile?.id;
  const links = [
    profileId && { label: 'View profile', href: `/profile/${profileId}` },
    profileId && { label: 'Profile reports', href: `/admin/moderation?profile=${profileId}` },
    { label: 'User reports', href: `/admin/moderation?user=${detail.id}` },
    { label: 'Audit log', href: `/admin/audit?user=${detail.id}` },
  ].filter(Boolean);

  if (!links.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {links.map(({ label, href }) => (
        <a
          key={href}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#1A1A1A] transition-colors hover:border-[#6B142850] hover:bg-[#FDF8F3] dark:border-card dark:bg-background dark:text-foreground"
        >
          {label} <ExternalLink className="h-3 w-3 text-[#9CA3AF]" />
        </a>
      ))}
    </div>
  );
}

function UserDetailDrawer({ userId, onClose, onRefresh }) {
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
        onRefresh?.();
        return;
      }
      setConfirmAction(null);
      await load();
      onRefresh?.();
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E5E7EB] bg-white shadow-xl dark:border-card dark:bg-background"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex shrink-0 items-start justify-between border-b border-[#E5E7EB] px-5 py-4 dark:border-card">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {detail ? <UserAvatar user={detail} /> : null}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{detail?.fullName || 'User detail'}</h2>
              <div className="mt-0.5 flex items-center gap-1 text-xs text-[#6B7280]">
                <span className="truncate font-mono">{detail?.id || userId}</span>
                <CopyButton value={detail?.id || userId} />
              </div>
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

        {/* badges row */}
        {detail ? (
          <div className="flex shrink-0 flex-wrap gap-2 border-b border-[#E5E7EB] px-5 py-3 dark:border-card">
            <AdminBadge>{detail.role}</AdminBadge>
            {status ? <AdminBadge tone={status.tone}>{status.label}</AdminBadge> : null}
            {verificationBadge(profile?.verificationStatus)}
            {profile?.username ? <AdminBadge tone="blue">@{profile.username}</AdminBadge> : null}
            {detail.gender ? <AdminBadge>{detail.gender}</AdminBadge> : null}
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
              <QuickLinks detail={detail} />
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <DrawerField label="Email">
                  <span className="flex items-center gap-1 break-all">
                    {detail.email || '—'}<CopyButton value={detail.email} />
                  </span>
                </DrawerField>
                <DrawerField label="Phone">
                  <span className="flex items-center gap-1">
                    {detail.phone || '—'}<CopyButton value={detail.phone} />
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
                <div className="col-span-2">
                  <p className="text-xs text-[#6B7280] mb-1">CRM status</p>
                  <CrmEditor
                    userId={detail.id}
                    initialStatus={detail.crmStatus}
                    onSaved={(val) => setDetail((d) => d ? { ...d, crmStatus: val } : d)}
                  />
                </div>
                <DrawerField label="Brought by">{detail.referredByManager?.groupName || '—'}</DrawerField>
                {detail.referredByManager?.slug ? (
                  <DrawerField label="Referral slug">/join/{detail.referredByManager.slug}</DrawerField>
                ) : null}
                {detail.attributionLineage?.length ? (
                  <div className="col-span-2">
                    <p className="text-xs text-[#6B7280] mb-1">Attribution lineage</p>
                    <ul className="space-y-1.5 text-sm">
                      {detail.attributionLineage.map((entry) => (
                        <li key={entry.id} className="rounded-lg border border-[#E5E7EB] dark:border-border px-3 py-2">
                          <p className="font-medium capitalize">
                            {(entry.eventType || '').replace(/_/g, ' ').toLowerCase()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {entry.communityManager?.groupName || '—'}
                            {entry.referralSlug ? ` · ${entry.referralSlug}` : ''}
                            {entry.createdAt ? ` · ${new Date(entry.createdAt).toLocaleString('en-IN')}` : ''}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {detail.contactVerificationDeadline ? (
                  <DrawerField label="Verify by">{formatAdminDate(detail.contactVerificationDeadline)}</DrawerField>
                ) : null}
                {detail.verificationHeldAt ? (
                  <DrawerField label="Account held at">{formatAdminDate(detail.verificationHeldAt)}</DrawerField>
                ) : null}
              </div>
              <AdminNotesEditor
                userId={detail.id}
                initialNotes={detail.adminNotes}
              />
            </div>
          )}

          {detail && tab === 'Profile' && (
            <div className="space-y-5 text-sm">
              <ProfileCompletionMeter profile={profile} />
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
                        <p className="mt-1 text-xs text-[#6B1428] font-medium">
                          @{profile.username}{!profile.usernameSearchable ? ' · hidden' : ''}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                    <DrawerField label="City">{profile.currentCity || '—'}</DrawerField>
                    <DrawerField label="Marital status">{profile.maritalStatus || '—'}</DrawerField>
                    <DrawerField label="Candidate gender">{profile.candidateGender || '—'}</DrawerField>
                    <DrawerField label="Verification">{verificationBadge(profile.verificationStatus) || '—'}</DrawerField>
                    <DrawerField label="Submitted">{formatAdminDate(profile.verificationSubmittedAt)}</DrawerField>
                    {profile.verificationReviewedAt ? (
                      <DrawerField label="Reviewed">{formatAdminDate(profile.verificationReviewedAt)}</DrawerField>
                    ) : null}
                    {profile.candidateEmail ? (
                      <DrawerField label="Candidate email">
                        <span className="flex items-center gap-1 break-all">
                          {profile.candidateEmail}<CopyButton value={profile.candidateEmail} />
                        </span>
                      </DrawerField>
                    ) : null}
                    {profile.candidatePhone ? (
                      <DrawerField label="Candidate phone">
                        <span className="flex items-center gap-1">
                          {profile.candidatePhone}<CopyButton value={profile.candidatePhone} />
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

              {/* Creator role — profiles they manage */}
              {detail.createdProfiles?.length ? (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">
                    Profiles managed as creator ({detail.createdProfiles.length})
                  </h3>
                  <ul className="space-y-2">
                    {detail.createdProfiles.map((p) => (
                      <li key={p.id} className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2 dark:border-card">
                        <div>
                          <p className="text-sm font-medium">{p.candidateFullName || p.id}</p>
                          <p className="text-xs text-[#6B7280]">{p.profileFor} · {formatAdminDate(p.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {verificationBadge(p.verificationStatus)}
                          <a
                            href={`/profile/${p.id}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-[#9CA3AF] hover:text-[#6B1428]"
                            title="Open profile"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Candidate role — who created their profile */}
              {detail.role === 'CANDIDATE' && profile && !detail.createdProfiles?.length ? (
                <div className="rounded-xl border border-[#E5E7EB] px-3 py-2.5 dark:border-card">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#6B7280] mb-1">Relationship</p>
                  <p className="text-sm">
                    This candidate owns their own profile
                    {profile.profileFor ? ` (${profile.profileFor})` : ''}.
                  </p>
                </div>
              ) : null}
            </div>
          )}

          {detail && tab === 'Safety' && (
            <div className="space-y-5 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#E5E7EB] p-3 text-center dark:border-card">
                  <p className="text-2xl font-bold tabular-nums text-red-700">{detail._count?.profileReports ?? 0}</p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">Reports filed</p>
                </div>
                <div className="rounded-xl border border-[#E5E7EB] p-3 text-center dark:border-card">
                  <p className="text-2xl font-bold tabular-nums text-amber-700">{detail._count?.chatAbuseSignals ?? 0}</p>
                  <p className="mt-0.5 text-xs text-[#6B7280]">Abuse signals</p>
                </div>
              </div>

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

              <SuspendControl
                userId={detail.id}
                currentDeadline={detail.contactVerificationDeadline}
                onSaved={(deadline) => setDetail((d) => d ? { ...d, contactVerificationDeadline: deadline } : d)}
              />

              {detail.recentReports?.length ? (
                <div>
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">Recent reports</h3>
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
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">Admin actions</h3>
                  <ul className="space-y-1">
                    {detail.recentAudit.map((a) => (
                      <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-[#E5E7EB] px-3 py-2 text-xs dark:border-card">
                        <div>
                          <span className="font-medium">{a.action}</span>
                          {a.actorUser ? (
                            <span className="ml-1 text-[#9CA3AF]">by {a.actorUser.fullName || a.actorUser.email}</span>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-[#9CA3AF]">{relativeTime(a.createdAt)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}

          {detail && tab === 'Activity' && (
            <div className="space-y-5 text-sm">
              {/* Session list */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#6B7280]">
                    Login sessions ({detail.recentSessions?.length ?? 0})
                  </h3>
                </div>
                {detail.recentSessions?.length ? (
                  <ul className="space-y-2">
                    {detail.recentSessions.map((s) => (
                      <SessionRow key={s.id} session={s} />
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-[#6B7280]">No sessions recorded.</p>
                )}
              </div>

              {/* Timeline summary */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#6B7280]">Account timeline</h3>
                <ul className="space-y-1.5">
                  {[
                    { label: 'Account created', date: detail.createdAt },
                    { label: 'Email verified', date: detail.emailVerifiedAt },
                    { label: 'Verification held', date: detail.verificationHeldAt },
                    { label: 'Profile submitted', date: profile?.verificationSubmittedAt },
                    { label: 'Profile reviewed', date: profile?.verificationReviewedAt },
                    { label: 'Last seen', date: detail.lastSeenAt },
                  ]
                    .filter((e) => e.date)
                    .sort((a, b) => new Date(a.date) - new Date(b.date))
                    .map(({ label, date }) => (
                      <li key={label} className="flex items-start gap-3 rounded-lg px-3 py-1.5 odd:bg-[#F8F9FB] dark:odd:bg-card">
                        <span className="min-w-[130px] text-xs text-[#6B7280]">{label}</span>
                        <span className="text-xs font-medium">{formatAdminDate(date)}</span>
                      </li>
                    ))}
                </ul>
              </div>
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

// ─── Sort header ───────────────────────────────────────────────────────────────

function SortTh({ label, field, current, onSort, className = '' }) {
  const active = current === field;
  return (
    <th className={`px-4 py-3 font-semibold ${className}`}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`flex items-center gap-1 text-xs uppercase tracking-wide transition-colors hover:text-[#6B1428] ${
          active ? 'text-[#6B1428]' : 'text-[#6B7280]'
        }`}
      >
        {label}
        {active ? <span className="text-[10px]">↓</span> : null}
      </button>
    </th>
  );
}

// ─── Main screen ───────────────────────────────────────────────────────────────

export function AdminUsersScreen() {
  const [searchParams, setSearchParams] = useSearchParams();

  const sp = (key, def) => searchParams.get(key) || def;

  // server state
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(() => Number(sp('page', '1')));
  const [pageSize, setPageSize] = useState(() => Number(sp('pageSize', '25')));
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);

  // filters — initialised from URL
  const [query, setQuery]                       = useState(sp('q', ''));
  const [search, setSearch]                     = useState(sp('q', ''));
  const [roleFilter, setRoleFilter]             = useState(sp('role', 'ALL'));
  const [statusFilter, setStatusFilter]         = useState(sp('status', 'ALL'));
  const [verifiedFilter, setVerifiedFilter]     = useState(sp('verified', 'ALL'));
  const [vsFilter, setVsFilter]                 = useState(sp('vs', 'ALL'));
  const [lastSeenFilter, setLastSeenFilter]     = useState(sp('lastSeen', 'ALL'));
  const [genderFilter, setGenderFilter]         = useState(sp('gender', 'ALL'));
  const [joinedInFilter, setJoinedInFilter]     = useState(sp('joinedIn', 'ALL'));
  const [orderBy, setOrderBy]                   = useState(sp('orderBy', 'newest'));

  // ui
  const [selected, setSelected]         = useState(new Set());
  const [bulkLoading, setBulkLoading]   = useState('');
  const [visibleCols, setVisibleCols]   = useState(DEFAULT_VISIBLE);
  const [detailUserId, setDetailUserId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [rowBusyId, setRowBusyId]       = useState('');
  const [exporting, setExporting]       = useState(false);

  const lastSeenParam = lastSeenFilter === 'ALL' ? undefined
    : lastSeenFilter === 'inactive30' ? 'inactive30'
    : lastSeenFilter;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, statsData] = await Promise.all([
        listAdminUsers({
          search: search || undefined,
          role: roleFilter,
          status: statusFilter,
          verified: verifiedFilter,
          verificationStatus: vsFilter === 'ALL' ? undefined : vsFilter,
          lastSeen: lastSeenParam,
          gender: genderFilter === 'ALL' ? undefined : genderFilter,
          joinedIn: joinedInFilter === 'ALL' ? undefined : joinedInFilter,
          orderBy,
          page,
          pageSize,
        }),
        getAdminUserStats(),
      ]);
      setUsers(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
      setPageCount(Number(data?.pageCount) || 1);
      if (data?.page && data.page !== page) setPage(data.page);
      setStats(statsData);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, verifiedFilter, vsFilter, lastSeenParam, genderFilter, joinedInFilter, orderBy, page, pageSize]);

  useEffect(() => { load(); }, [load]);

  // debounced search
  useEffect(() => {
    const h = setTimeout(() => { setPage(1); setSearch(query.trim()); }, 300);
    return () => clearTimeout(h);
  }, [query]);

  // reset page on filter change
  useEffect(() => { setPage(1); setSelected(new Set()); },
    [roleFilter, statusFilter, verifiedFilter, vsFilter, lastSeenFilter, genderFilter, joinedInFilter, orderBy]);

  // quick-filter from stats bar
  const onQuickFilter = useCallback((filters) => {
    if (filters.status !== undefined) setStatusFilter(filters.status || 'ALL');
    if (filters.gender !== undefined) setGenderFilter(filters.gender || 'ALL');
    if (filters.joinedIn !== undefined) setJoinedInFilter(filters.joinedIn || 'ALL');
    setPage(1);
  }, []);

  // row selection
  const allPageIds = users.map((u) => u.id);
  const allPageSelected = allPageIds.length > 0 && allPageIds.every((id) => selected.has(id));
  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allPageSelected) allPageIds.forEach((id) => next.delete(id));
      else allPageIds.forEach((id) => next.add(id));
      return next;
    });
  };
  const toggleRow = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // bulk actions
  const bulkBan = async () => {
    setBulkLoading('ban');
    try {
      await Promise.all([...selected].map((id) => banAdminUser(id)));
      setSelected(new Set());
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Bulk ban failed');
    } finally {
      setBulkLoading('');
    }
  };
  const bulkFlag = async () => {
    setBulkLoading('flag');
    try {
      await Promise.all([...selected].map((id) => flagAdminUser(id)));
      setSelected(new Set());
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Bulk flag failed');
    } finally {
      setBulkLoading('');
    }
  };
  const bulkExport = async () => {
    const ids = [...selected].join(',');
    setExporting(true);
    try {
      await exportAdminUsersCsv({ ids });
    } catch (e) {
      setError(e?.response?.data?.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  // row actions
  const runRowAction = async () => {
    if (!confirmAction) return;
    const { type, user } = confirmAction;
    setRowBusyId(user.id);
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
      setRowBusyId('');
    }
  };

  const toggleSort = (field) => setOrderBy((prev) => (prev === field ? 'newest' : field));

  // sync filters → URL (debounced 300ms)
  useEffect(() => {
    const t = setTimeout(() => {
      const params = {};
      if (search) params.q = search;
      if (roleFilter !== 'ALL') params.role = roleFilter;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (verifiedFilter !== 'ALL') params.verified = verifiedFilter;
      if (vsFilter !== 'ALL') params.vs = vsFilter;
      if (lastSeenFilter !== 'ALL') params.lastSeen = lastSeenFilter;
      if (genderFilter !== 'ALL') params.gender = genderFilter;
      if (joinedInFilter !== 'ALL') params.joinedIn = joinedInFilter;
      if (orderBy !== 'newest') params.orderBy = orderBy;
      if (page > 1) params.page = String(page);
      if (pageSize !== 25) params.pageSize = String(pageSize);
      setSearchParams(params, { replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [search, roleFilter, statusFilter, verifiedFilter, vsFilter, lastSeenFilter, genderFilter, joinedInFilter, orderBy, page, pageSize, setSearchParams]);

  // keyboard navigation: arrow up/down through table rows, Enter open, Escape close
  const tableRef = useRef(null);
  const [focusedIdx, setFocusedIdx] = useState(-1);

  useEffect(() => {
    const handler = (e) => {
      if (detailUserId) {
        if (e.key === 'Escape') { setDetailUserId(''); setFocusedIdx(-1); }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIdx((i) => Math.min(i + 1, users.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && focusedIdx >= 0 && users[focusedIdx]) {
        setDetailUserId(users[focusedIdx].id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [detailUserId, focusedIdx, users]);

  const col = (key) => visibleCols.has(key);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div>
      <AdminPageHeader
        title="Users"
        description="Search, filter, and manage accounts. Click a row for full detail."
        actions={(
          <>
            <ColumnToggle visible={visibleCols} onChange={setVisibleCols} />
            <AdminButton variant="secondary" disabled={exporting} onClick={() => exportAdminUsersCsv({
              search: search || undefined,
              role: roleFilter !== 'ALL' ? roleFilter : undefined,
              status: statusFilter !== 'ALL' ? statusFilter : undefined,
              verified: verifiedFilter !== 'ALL' ? verifiedFilter : undefined,
              verificationStatus: vsFilter !== 'ALL' ? vsFilter : undefined,
              gender: genderFilter !== 'ALL' ? genderFilter : undefined,
              joinedIn: joinedInFilter !== 'ALL' ? joinedInFilter : undefined,
              lastSeen: lastSeenFilter !== 'ALL' ? lastSeenFilter : undefined,
              orderBy,
            })}>
              <Download className="h-4 w-4" /> Export CSV
            </AdminButton>
            <AdminRefreshButton onClick={load} loading={loading} />
          </>
        )}
      />
      <AdminError message={error} />

      <StatsBar stats={stats} onQuickFilter={onQuickFilter} />

      {/* filters */}
      <AdminCard className="mb-4 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#6B7280]">Filters</span>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#9CA3AF] lg:block">↑↓ navigate · Enter open · Esc close</span>
            <button
              type="button"
              onClick={() => {
                setQuery(''); setSearch('');
                setRoleFilter('ALL'); setStatusFilter('ALL'); setVerifiedFilter('ALL');
                setVsFilter('ALL'); setLastSeenFilter('ALL'); setGenderFilter('ALL');
                setJoinedInFilter('ALL'); setOrderBy('newest'); setPage(1);
              }}
              className="text-xs text-[#6B7280] hover:text-[#6B1428]"
            >
              Reset all
            </button>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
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
          <AdminSelect label="Gender" value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
            <option value="ALL">Any gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </AdminSelect>
          <AdminSelect label="Contact verified" value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)}>
            <option value="ALL">Any</option>
            <option value="YES">Email + phone verified</option>
            <option value="NO">Missing verification</option>
          </AdminSelect>
          <AdminSelect label="Profile verification" value={vsFilter} onChange={(e) => setVsFilter(e.target.value)}>
            <option value="ALL">Any</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING_REVIEW">Pending review</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="REJECTED">Rejected</option>
            <option value="ON_HOLD">On hold</option>
            <option value="NONE">None / no profile</option>
          </AdminSelect>
          <AdminSelect label="Joined in" value={joinedInFilter} onChange={(e) => setJoinedInFilter(e.target.value)}>
            <option value="ALL">Any time</option>
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
            <option value="quarter">Last 90 days</option>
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

      <BulkBar
        selected={selected}
        loading={bulkLoading}
        onBan={bulkBan}
        onFlag={bulkFlag}
        onExport={bulkExport}
        onClear={() => setSelected(new Set())}
      />

      {/* table */}
      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#E5E7EB] bg-[#F8F9FB] dark:border-card dark:bg-card">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={toggleAll}
                    className="h-3.5 w-3.5 accent-[#6B1428]"
                  />
                </th>
                {col('avatar') && <th className="w-10 px-4 py-3" />}
                <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">User</th>
                {col('role') && <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Role</th>}
                {col('status') && <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Status</th>}
                {col('verification') && <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Verification</th>}
                {col('gender') && <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Gender</th>}
                {col('joined') && <SortTh label="Joined" field="newest" current={orderBy} onSort={() => setOrderBy((p) => p === 'newest' ? 'oldest' : 'newest')} />}
                {col('lastSeen') && <SortTh label="Last seen" field="lastSeen" current={orderBy} onSort={toggleSort} />}
                {col('actions') && <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Actions</th>}
              </tr>
            </thead>
            <tbody ref={tableRef}>
              {loading && users.length === 0
                ? Array.from({ length: 8 }).map((_, i) => (
                    <SkeletonRow key={i} cols={Object.values(visibleCols).length + 2} />
                  ))
                : null}
              {users.map((user, idx) => {
                const status = userStatusMeta(user);
                const vs = user.candidateProfile?.verificationStatus;
                const gender = (user.gender || user.candidateProfile?.candidateGender || '');
                const isSelected = selected.has(user.id);
                const busy = rowBusyId === user.id;
                return (
                  <tr
                    key={user.id}
                    tabIndex={0}
                    onFocus={() => setFocusedIdx(idx)}
                    className={`cursor-pointer border-b border-[#F3F4F6] outline-none transition-colors hover:bg-[#FDFAF8] dark:border-card dark:hover:bg-card ${
                      isSelected ? 'bg-[#FDF8F3] dark:bg-card/60' : ''
                    } ${focusedIdx === idx ? 'ring-2 ring-inset ring-[#6B142830]' : ''}`}
                    onClick={() => setDetailUserId(user.id)}
                  >
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleRow(user.id)}
                        className="h-3.5 w-3.5 accent-[#6B1428]"
                      />
                    </td>
                    {col('avatar') && (
                      <td className="px-4 py-3">
                        <UserAvatar user={user} size="sm" />
                      </td>
                    )}
                    <td className="px-4 py-3">
                      <p className="font-semibold">{user.fullName || '—'}</p>
                      <p className="text-xs text-[#6B7280]">{user.email || user.phone || user.id}</p>
                      {user.candidateProfile?.username ? (
                        <p className="text-xs text-[#6B1428]">@{user.candidateProfile.username}</p>
                      ) : null}
                    </td>
                    {col('role') && (
                      <td className="px-4 py-3">
                        <AdminBadge>{user.role}</AdminBadge>
                      </td>
                    )}
                    {col('status') && (
                      <td className="px-4 py-3">
                        <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                      </td>
                    )}
                    {col('verification') && (
                      <td className="px-4 py-3">
                        {vs ? verificationBadge(vs) : <span className="text-xs text-[#9CA3AF]">—</span>}
                      </td>
                    )}
                    {col('gender') && (
                      <td className="px-4 py-3 text-xs capitalize text-[#6B7280]">
                        {gender || '—'}
                      </td>
                    )}
                    {col('joined') && (
                      <td className="px-4 py-3 text-xs text-[#6B7280]" title={formatAdminDate(user.createdAt)}>
                        {relativeTime(user.createdAt)}
                      </td>
                    )}
                    {col('lastSeen') && (
                      <td className="px-4 py-3 text-xs text-[#6B7280]" title={formatAdminDate(user.lastSeenAt)}>
                        {relativeTime(user.lastSeenAt)}
                      </td>
                    )}
                    {col('actions') && (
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
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!loading && users.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12">
            <User className="h-10 w-10 text-[#D1D5DB]" />
            <p className="text-sm font-semibold text-[#6B7280]">No users match this filter</p>
            <p className="text-xs text-[#9CA3AF]">Try adjusting the search or clearing a filter.</p>
            <button
              type="button"
              onClick={() => {
                setQuery(''); setSearch('');
                setRoleFilter('ALL'); setStatusFilter('ALL'); setVerifiedFilter('ALL');
                setVsFilter('ALL'); setLastSeenFilter('ALL'); setGenderFilter('ALL');
                setJoinedInFilter('ALL'); setOrderBy('newest'); setPage(1);
              }}
              className="mt-1 text-xs font-semibold text-[#6B1428] hover:underline"
            >
              Clear all filters
            </button>
          </div>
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
        onRefresh={load}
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
            ? `${confirmAction.user?.fullName || confirmAction.user?.email || confirmAction.user?.id} will be affected. Logged in audit trail.`
            : ''
        }
        variant={['delete', 'ban'].includes(confirmAction?.type) ? 'danger' : 'default'}
        loading={Boolean(rowBusyId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runRowAction}
      />
    </div>
  );
}
