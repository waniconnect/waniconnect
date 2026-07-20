import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { exportAdminAuditLogsCsv, getAdminAuditLogs } from '../../services/adminService';
import {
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

export function AdminAuditLogsScreen() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('ALL');
  const [action, setAction] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminAuditLogs({
        search: search || undefined,
        action: action.trim() || undefined,
        entityType: entityType === 'ALL' ? undefined : entityType,
        page,
        pageSize,
      });
      setLogs(Array.isArray(data?.items) ? data.items : []);
      setTotal(Number(data?.total) || 0);
      setPageCount(Number(data?.pageCount) || 1);
      if (data?.page && data.page !== page) setPage(data.page);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [search, action, entityType, page, pageSize]);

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
  }, [entityType, action]);

  const onExport = async () => {
    setExporting(true);
    try {
      await exportAdminAuditLogsCsv({
        search: search || undefined,
        action: action.trim() || undefined,
        entityType: entityType === 'ALL' ? undefined : entityType,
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
        title="Audit log"
        description="Filter staff activity by entity, action, or actor. Export CSV for compliance reviews."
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AdminInput
            label="Search"
            placeholder="Action, actor, entity id…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <AdminSelect label="Entity type" value={entityType} onChange={(e) => setEntityType(e.target.value)}>
            <option value="ALL">All entities</option>
            <option value="USER">USER</option>
            <option value="PROFILE_VERIFICATION">PROFILE_VERIFICATION</option>
            <option value="PROFILE_REPORT">PROFILE_REPORT</option>
            <option value="CHAT_MESSAGE">CHAT_MESSAGE</option>
            <option value="CHAT_CONVERSATION">CHAT_CONVERSATION</option>
          </AdminSelect>
          <AdminInput
            label="Action contains"
            placeholder="e.g. verification_approved"
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
        </div>
      </AdminCard>

      {logs.length === 0 && !loading ? (
        <AdminEmpty title="No matching events" body="Try clearing filters or wait for admin activity." />
      ) : (
        <AdminCard className="overflow-hidden">
          <ul className="divide-y divide-[#F3F4F6] dark:divide-[#1f2335]">
            {logs.map((log) => {
              const reason = log.metadataJson?.reason || log.reason || log.decisionReason;
              return (
                <li key={log.id} className="px-4 py-3 sm:px-5">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="font-semibold">{log.action || 'ACTION'}</p>
                      <p className="mt-0.5 text-sm text-[#6B7280]">
                        {log.entityType || 'Entity'}
                        {log.entityId ? ` · ${log.entityId}` : ''}
                      </p>
                      {reason ? <p className="mt-1 text-sm">{reason}</p> : null}
                    </div>
                    <div className="text-left text-xs text-[#6B7280] sm:text-right">
                      <p>{log.actorUser?.fullName || 'System'}</p>
                      <p>{log.actorUser?.role || ''}</p>
                      <p>{formatAdminDate(log.createdAt)}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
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
            noun="events"
          />
        </AdminCard>
      )}
    </div>
  );
}
