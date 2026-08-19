import { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Search } from 'lucide-react';
import { searchStaffUsers } from '../../services/staffService';
import {
  AdminBadge,
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminInput,
  AdminPageHeader,
  AdminTablePagination,
  formatAdminDate,
  userStatusMeta,
} from '../admin/adminUi';

function relativeTime(value) {
  if (!value) return 'Never';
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
  if (!status) return <AdminBadge>No profile</AdminBadge>;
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
  const copy = (event) => {
    event.stopPropagation();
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

export function StaffUserLookupScreen() {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      setPage(1);
      setSearch(query.trim());
    }, 300);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (search.length < 2) {
        setItems([]);
        setTotal(0);
        setPageCount(1);
        setError('');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const data = await searchStaffUsers({ search, page, pageSize });
        if (cancelled) return;
        setItems(Array.isArray(data?.items) ? data.items : []);
        setTotal(Number(data?.total) || 0);
        setPageCount(Number(data?.pageCount) || 1);
        if (data?.page && data.page !== page) setPage(data.page);
      } catch (err) {
        if (cancelled) return;
        setError(err?.response?.data?.message || 'Unable to search users');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [search, page, pageSize]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="User Lookup"
        description="Search by name, email, or phone before creating a bulk signup. Contacts are visible; you cannot ban, flag, or delete accounts."
      />

      <AdminCard className="p-5">
        <AdminInput
          label="Search"
          placeholder="Name, email, or phone"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <p className="mt-2 text-xs text-muted-foreground">Enter at least 2 characters.</p>
      </AdminCard>

      <AdminError message={error} />

      {search.length < 2 ? (
        <AdminEmpty
          title="Search to look someone up"
          body="Use this before bulk signup to check whether a phone or email is already registered."
        />
      ) : (
        <AdminCard>
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3 dark:border-card">
            <p className="text-sm font-semibold">
              {loading ? 'Searching…' : `${total} result${total === 1 ? '' : 's'}`}
            </p>
            <Search className="h-4 w-4 text-muted-foreground" />
          </div>
          {items.length === 0 && !loading ? (
            <div className="px-4 py-10">
              <AdminEmpty title="No matches" body="This person may not be registered yet." />
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] dark:divide-card">
              {items.map((user) => {
                const status = userStatusMeta(user);
                const open = expandedId === user.id;
                const displayName = user.fullName || user.candidateProfile?.candidateFullName || 'Unnamed';
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : user.id)}
                      className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-[#FDF8F3] dark:hover:bg-muted"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{displayName}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {user.email || 'No email'} · {user.phone || 'No phone'}
                        </p>
                      </div>
                      <div className="flex flex-shrink-0 flex-col items-end gap-1">
                        <AdminBadge tone={status.tone}>{status.label}</AdminBadge>
                        <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{user.role}</span>
                      </div>
                    </button>
                    {open ? (
                      <div className="grid gap-3 bg-[#FDF8F3] px-4 py-3 text-sm dark:bg-background sm:grid-cols-2">
                        <p>
                          <span className="text-xs text-muted-foreground">Email</span>
                          <span className="mt-0.5 flex items-center font-medium">
                            {user.email || '—'}
                            <CopyButton value={user.email} />
                          </span>
                        </p>
                        <p>
                          <span className="text-xs text-muted-foreground">Phone</span>
                          <span className="mt-0.5 flex items-center font-medium">
                            {user.phone || '—'}
                            <CopyButton value={user.phone} />
                          </span>
                        </p>
                        <p>
                          <span className="text-xs text-muted-foreground">Joined</span>
                          <span className="mt-0.5 block font-medium">{formatAdminDate(user.createdAt)}</span>
                        </p>
                        <p>
                          <span className="text-xs text-muted-foreground">Last seen</span>
                          <span className="mt-0.5 block font-medium">{relativeTime(user.lastSeenAt)}</span>
                        </p>
                        <p>
                          <span className="text-xs text-muted-foreground">Profile verification</span>
                          <span className="mt-1 block">{verificationBadge(user.candidateProfile?.verificationStatus)}</span>
                        </p>
                        <p>
                          <span className="text-xs text-muted-foreground">Username</span>
                          <span className="mt-0.5 block font-medium">{user.candidateProfile?.username || '—'}</span>
                        </p>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <AdminTablePagination
            page={page}
            pageCount={pageCount}
            pageSize={pageSize}
            total={total}
            from={total === 0 ? 0 : (page - 1) * pageSize + 1}
            to={Math.min(page * pageSize, total)}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            noun="users"
          />
        </AdminCard>
      )}
    </div>
  );
}
