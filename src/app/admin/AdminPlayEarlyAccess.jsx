import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  listAdminPlayEarlyAccess,
  updateAdminPlayEarlyAccess,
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

const STATUS_TONES = {
  PENDING: 'amber',
  INVITED: 'green',
  DECLINED: 'neutral',
};

export function AdminPlayEarlyAccessScreen() {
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
      const data = await listAdminPlayEarlyAccess({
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
      setError(e?.response?.data?.message || 'Unable to load Play early-access requests');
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

  const setStatusFor = async (id, nextStatus) => {
    setBusyId(id);
    setError('');
    try {
      await updateAdminPlayEarlyAccess(id, { status: nextStatus });
      toast.success(
        nextStatus === 'INVITED'
          ? 'Marked as invited'
          : nextStatus === 'DECLINED'
            ? 'Marked as declined'
            : 'Marked as pending',
      );
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Update failed');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Play early access"
        description="Emails requesting exclusive Google Play closed-testing invites. Invite them from Play Console, then mark status here."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <AdminCard className="mb-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <AdminInput
            label="Search"
            placeholder="Email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <AdminSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="PENDING">Pending</option>
            <option value="INVITED">Invited</option>
            <option value="DECLINED">Declined</option>
            <option value="ALL">All</option>
          </AdminSelect>
        </div>
      </AdminCard>

      <AdminCard className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#F8F9FB] text-xs uppercase text-[#6B7280] dark:bg-card">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => (
                <tr key={row.id} className="border-t border-[#F3F4F6] dark:border-card">
                  <td className="px-4 py-3">
                    <p className="font-medium break-all">{row.email}</p>
                    {row.invitedAt ? (
                      <p className="text-xs text-[#6B7280]">Invited {formatAdminDate(row.invitedAt)}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <AdminBadge tone={STATUS_TONES[row.status] || 'neutral'}>{row.status}</AdminBadge>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#6B7280]">{formatAdminDate(row.createdAt)}</td>
                  <td className="px-4 py-3 text-xs text-[#6B7280]">{row.source || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {row.status !== 'INVITED' ? (
                        <AdminButton
                          variant="secondary"
                          className="h-8 px-2 text-xs"
                          disabled={busyId === row.id}
                          onClick={() => setStatusFor(row.id, 'INVITED')}
                        >
                          Mark invited
                        </AdminButton>
                      ) : null}
                      {row.status !== 'DECLINED' ? (
                        <AdminButton
                          variant="danger"
                          className="h-8 px-2 text-xs"
                          disabled={busyId === row.id}
                          onClick={() => setStatusFor(row.id, 'DECLINED')}
                        >
                          Decline
                        </AdminButton>
                      ) : null}
                      {row.status !== 'PENDING' ? (
                        <AdminButton
                          variant="secondary"
                          className="h-8 px-2 text-xs"
                          disabled={busyId === row.id}
                          onClick={() => setStatusFor(row.id, 'PENDING')}
                        >
                          Reopen
                        </AdminButton>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && items.length === 0 ? (
          <AdminEmpty title="No requests" body="Try another status filter or wait for landing-page submissions." />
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
          noun="requests"
        />
      </AdminCard>
    </div>
  );
}
