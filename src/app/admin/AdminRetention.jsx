import { useCallback, useEffect, useState } from 'react';
import { listVerificationRetention } from '../../services/adminService';
import {
  AdminBadge,
  AdminCard,
  AdminEmpty,
  AdminError,
  AdminPageHeader,
  AdminRefreshButton,
  AdminSelect,
  AdminStat,
  formatAdminDate,
} from './adminUi';

function formatBytes(bytes) {
  if (!Number.isFinite(Number(bytes))) return '—';
  return `${(Number(bytes) / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminRetentionScreen() {
  const [view, setView] = useState('DUE');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ dueCount: 0, purgedCount: 0, pendingUploadCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listVerificationRetention({ view });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setSummary(data?.summary || { dueCount: 0, purgedCount: 0, pendingUploadCount: 0 });
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load retention queue');
    } finally {
      setLoading(false);
    }
  }, [view]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <AdminPageHeader
        title="KYC retention"
        description="Aadhaar documents due for purge (7-day post-decision retention), expired uploads, and already purged files."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AdminStat label="Due within 7 days" value={summary.dueCount} tone="amber" />
        <AdminStat label="Already purged" value={summary.purgedCount} tone="green" />
        <AdminStat label="Pending upload expired" value={summary.pendingUploadCount} />
      </div>

      <AdminCard className="mb-4 p-4">
        <AdminSelect label="View" value={view} onChange={(e) => setView(e.target.value)}>
          <option value="DUE">Due for purge (next 7 days)</option>
          <option value="PURGED">Purged</option>
          <option value="PENDING_UPLOAD">Pending upload / expired drafts</option>
          <option value="ALL">All non-queue docs</option>
        </AdminSelect>
      </AdminCard>

      <div className="space-y-3">
        {!loading && items.length === 0 ? (
          <AdminEmpty title="Nothing in this view" body="Retention cron keeps this queue moving automatically." />
        ) : null}
        {items.map((doc) => (
          <AdminCard key={doc.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge
                tone={doc.status === 'PURGED' ? 'green' : doc.status === 'EXPIRED' ? 'amber' : 'neutral'}
              >
                {doc.status}
              </AdminBadge>
              <h3 className="font-semibold">{doc.profile?.candidateFullName || 'Candidate'}</h3>
            </div>
            <div className="mt-2 grid gap-1 text-sm text-[#6B7280] sm:grid-cols-2">
              <p>File: {doc.originalFileName}</p>
              <p>{doc.mimeType} · {formatBytes(doc.byteSize)}</p>
              <p>Submitted: {formatAdminDate(doc.submittedAt)}</p>
              <p>Reviewed: {formatAdminDate(doc.reviewedAt)}</p>
              <p>Delete after: {formatAdminDate(doc.deleteAfter)}</p>
              <p>Purged at: {formatAdminDate(doc.purgedAt)}</p>
              <p>Profile status: {doc.profile?.verificationStatus || '—'}</p>
              <p className="truncate">Doc id: {doc.id}</p>
            </div>
          </AdminCard>
        ))}
      </div>
    </div>
  );
}
