import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { getStaffBulkHistory } from '../../services/staffService';
import {
  AdminBadge,
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminPageHeader,
  AdminRefreshButton,
  AdminTablePagination,
  formatAdminDate,
} from '../admin/adminUi';

function batchSummary(item) {
  const meta = item?.metadataJson || {};
  const after = item?.afterJson || {};
  return {
    total: Number(meta.total ?? after.total) || 0,
    created: Number(meta.created ?? after.created) || 0,
    failed: Number(meta.failed ?? after.failed) || 0,
    rows: Array.isArray(after.rows) ? after.rows : [],
  };
}

export function StaffHistoryScreen() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStaffBulkHistory({ page, pageSize });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
      setPageCount(Number(data?.pageCount) || 1);
      if (data?.page && data.page !== page) setPage(data.page);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load submission history');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Submission History"
        description="Bulk batches you submitted. Earlier submissions from before this log existed will not appear."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />

      <AdminError message={error} />

      {loading && items.length === 0 ? (
        <AdminCard className="p-8 text-center text-sm text-muted-foreground">Loading history…</AdminCard>
      ) : items.length === 0 ? (
        <AdminEmpty
          title="No batches yet"
          body="Submit a bulk signup and it will show up here with created and failed counts."
        />
      ) : (
        <AdminCard>
          <ul className="divide-y divide-[#E5E7EB] dark:divide-card">
            {items.map((item) => {
              const summary = batchSummary(item);
              const open = openId === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : item.id)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[#FDF8F3] dark:hover:bg-muted"
                  >
                    {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{formatAdminDate(item.createdAt)}</p>
                      <p className="text-xs text-muted-foreground">{summary.total} row{summary.total === 1 ? '' : 's'} submitted</p>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-2">
                      <AdminBadge tone="green">{summary.created} created</AdminBadge>
                      <AdminBadge tone={summary.failed ? 'red' : 'neutral'}>{summary.failed} failed</AdminBadge>
                    </div>
                  </button>
                  {open ? (
                    <div className="space-y-2 bg-[#FDF8F3] px-4 py-3 dark:bg-background">
                      {summary.rows.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No row details stored for this batch.</p>
                      ) : summary.rows.map((row) => (
                        <div key={`${item.id}-${row.index}`} className="rounded-xl border border-[#E8DDD4] bg-white p-3 text-sm dark:border-border dark:bg-card">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium">Row {Number(row.index) + 1} · {row.profileFor || 'Unknown flow'}</p>
                            <AdminBadge tone={row.status === 'created' ? 'green' : 'red'}>{row.status}</AdminBadge>
                          </div>
                          <p className="mt-1 text-muted-foreground">
                            {row.candidateName || row.candidateEmail || row.candidatePhone || row.creatorName || 'No name stored'}
                          </p>
                          {row.status === 'created' ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {row.profileId ? `Profile ${row.profileId}` : 'Created'}
                            </p>
                          ) : (
                            <p className="mt-1 text-xs text-red-700">{row.error || 'Failed'}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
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
            noun="batches"
          />
        </AdminCard>
      )}
    </div>
  );
}
