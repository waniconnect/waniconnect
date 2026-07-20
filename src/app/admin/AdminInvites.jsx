import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  expireAdminInvite,
  extendAdminInvite,
  listAdminInvites,
  resendAdminInvite,
} from '../../services/adminService';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminInput,
  AdminPageHeader,
  AdminRefreshButton,
  AdminSelect,
  AdminTablePagination,
  formatAdminDate,
} from './adminUi';

export function AdminInvitesScreen() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pageCount, setPageCount] = useState(1);
  const [status, setStatus] = useState('PENDING');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listAdminInvites({
        status,
        search: search || undefined,
        page,
        pageSize,
      });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
      setPageCount(Number(data?.pageCount) || 1);
      if (data?.page && data.page !== page) setPage(data.page);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load invites');
    } finally {
      setLoading(false);
    }
  }, [status, search, page, pageSize]);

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
  }, [status]);

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const run = async (inviteId, action) => {
    setBusyId(inviteId);
    setError('');
    try {
      if (action === 'expire') await expireAdminInvite(inviteId);
      if (action === 'extend') await extendAdminInvite(inviteId, 7);
      if (action === 'resend') await resendAdminInvite(inviteId);
      toast.success(action === 'resend' ? 'Invite email resent' : action === 'extend' ? 'Invite extended 7 days' : 'Invite expired');
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Invites"
        description="Oversee creator profile invites — expire stale ones, extend deadlines, or resend email."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <AdminCard className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminInput
            label="Search"
            placeholder="Email, phone, name, token…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <AdminSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="PENDING">Pending</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="EXPIRED">Expired</option>
            <option value="ALL">All</option>
          </AdminSelect>
        </div>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#F8F9FB] text-xs uppercase text-[#6B7280] dark:bg-[#1c1f2e]">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Sender</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Expires</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((inv) => (
                <tr key={inv.id} className="border-t border-[#F3F4F6] dark:border-[#1f2335]">
                  <td className="px-4 py-3">
                    <p className="font-medium">{inv.profile?.candidateFullName || '—'}</p>
                    <p className="text-xs text-[#6B7280]">{inv.inviteEmail || inv.invitePhone || '—'}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {inv.sender?.fullName || '—'}
                    <br />
                    {inv.sender?.email || ''}
                  </td>
                  <td className="px-4 py-3">
                    <AdminBadge
                      tone={inv.status === 'ACCEPTED' ? 'green' : inv.status === 'EXPIRED' ? 'amber' : 'blue'}
                    >
                      {inv.status}
                    </AdminBadge>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6B7280]">
                    {formatAdminDate(inv.expiresAt)}
                    {inv.acceptedAt ? (
                      <span className="block">Accepted {formatAdminDate(inv.acceptedAt)}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {inv.status === 'PENDING' ? (
                        <>
                          <AdminButton
                            variant="secondary"
                            className="h-8 px-2 text-xs"
                            disabled={busyId === inv.id}
                            onClick={() => run(inv.id, 'resend')}
                          >
                            Resend
                          </AdminButton>
                          <AdminButton
                            variant="secondary"
                            className="h-8 px-2 text-xs"
                            disabled={busyId === inv.id}
                            onClick={() => run(inv.id, 'extend')}
                          >
                            +7 days
                          </AdminButton>
                          <AdminButton
                            variant="danger"
                            className="h-8 px-2 text-xs"
                            disabled={busyId === inv.id}
                            onClick={() => run(inv.id, 'expire')}
                          >
                            Expire
                          </AdminButton>
                        </>
                      ) : inv.status === 'EXPIRED' ? (
                        <AdminButton
                          variant="secondary"
                          className="h-8 px-2 text-xs"
                          disabled={busyId === inv.id}
                          onClick={() => run(inv.id, 'extend')}
                        >
                          Reactivate +7d
                        </AdminButton>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && items.length === 0 ? (
          <AdminEmpty title="No invites" body="Try another status filter." />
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
          noun="invites"
        />
      </AdminCard>
    </div>
  );
}
