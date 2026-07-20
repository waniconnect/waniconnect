import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  bulkDecideProfileVerifications,
  decideProfileVerification,
  exportProfileVerificationsCsv,
  getPendingProfileVerifications,
  getProfileVerificationViewUrl,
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
  AdminTextarea,
  formatAdminDate,
} from './adminUi';

const REJECT_TEMPLATES = [
  'Aadhaar is not clearly masked. Please re-upload with only last 4 digits visible.',
  'Document is blurry or cropped. Upload a clearer full-page scan or photo.',
  'Name on Aadhaar does not match the profile name. Re-upload the correct document.',
  'Wrong document type. Please upload a masked Aadhaar card (PDF/JPG/PNG).',
];

const HOLD_TEMPLATES = [
  'Awaiting clarification from member before a final decision.',
  'Document needs a second review — temporarily on hold.',
];

function formatBytes(bytes) {
  if (!Number.isFinite(Number(bytes))) return '';
  return `${(Number(bytes) / (1024 * 1024)).toFixed(2)} MB`;
}

function ageLabel(submittedAt) {
  if (!submittedAt) return '';
  const ms = Date.now() - new Date(submittedAt).getTime();
  if (Number.isNaN(ms) || ms < 0) return '';
  const hours = Math.floor(ms / (60 * 60 * 1000));
  if (hours < 24) return `${hours}h waiting`;
  const days = Math.floor(hours / 24);
  return `${days}d waiting`;
}

export function AdminVerificationsScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('PENDING_REVIEW');
  const [sort, setSort] = useState('oldest');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [reasonPanelId, setReasonPanelId] = useState('');
  const [reasonMode, setReasonMode] = useState('REJECTED');
  const [reason, setReason] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getPendingProfileVerifications({
        status,
        sort,
        search: search || undefined,
      });
      setItems(Array.isArray(result) ? result : []);
      setSelected(new Set());
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Unable to load verification queue.');
    } finally {
      setLoading(false);
    }
  }, [status, sort, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handle = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(handle);
  }, [query]);

  const viewDocument = async (id) => {
    setBusyId(id);
    setError('');
    try {
      const result = await getProfileVerificationViewUrl(id);
      window.open(result.viewUrl, '_blank', 'noopener,noreferrer');
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Unable to open verification document.');
    } finally {
      setBusyId('');
    }
  };

  const decide = async (id, decision, decisionReason) => {
    if ((decision === 'REJECTED' || decision === 'ON_HOLD') && !decisionReason?.trim()) {
      setError(`Enter a ${decision === 'ON_HOLD' ? 'hold' : 'rejection'} reason first.`);
      return;
    }
    setBusyId(id);
    setError('');
    try {
      await decideProfileVerification(id, decision, decisionReason?.trim() || undefined);
      setReasonPanelId('');
      setReason('');
      toast.success(decision === 'APPROVED' ? 'Approved' : decision === 'ON_HOLD' ? 'Put on hold' : 'Rejected');
      await load();
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Unable to save the verification decision.');
    } finally {
      setBusyId('');
    }
  };

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === items.length) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(items.map((item) => item.id)));
  };

  const runBulk = async (decision) => {
    const ids = [...selected];
    if (!ids.length) return;
    if ((decision === 'REJECTED' || decision === 'ON_HOLD') && !reason.trim()) {
      setError(`Enter a shared ${decision === 'ON_HOLD' ? 'hold' : 'rejection'} reason for bulk action.`);
      return;
    }
    setBulkBusy(true);
    setError('');
    try {
      const result = await bulkDecideProfileVerifications(ids, decision, reason.trim() || undefined);
      toast.success(`Bulk done: ${result.succeeded} succeeded, ${result.failed} failed`);
      setReason('');
      await load();
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Bulk decision failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const onExport = async () => {
    setExporting(true);
    try {
      await exportProfileVerificationsCsv({ status });
    } catch (e) {
      setError(e?.response?.data?.message || 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const templates = reasonMode === 'ON_HOLD' ? HOLD_TEMPLATES : REJECT_TEMPLATES;
  const actionable = status === 'PENDING_REVIEW' || status === 'ON_HOLD' || status === 'QUEUE';

  return (
    <div>
      <AdminPageHeader
        title="Profile verifications"
        description="Review masked Aadhaar uploads. Filter, hold, bulk-decide, and export. Views and decisions are audited."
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
            placeholder="Name, email, phone, file…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <AdminSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="PENDING_REVIEW">Queue (pending)</option>
            <option value="ON_HOLD">On hold</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All decisions</option>
          </AdminSelect>
          <AdminSelect label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="oldest">Oldest first (SLA)</option>
            <option value="newest">Newest first</option>
          </AdminSelect>
        </div>
      </AdminCard>

      {actionable && items.length > 0 ? (
        <AdminCard className="mb-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-sm">
                <input type="checkbox" checked={selected.size === items.length && items.length > 0} onChange={toggleSelectAll} />
                Select all on page ({selected.size})
              </label>
              <AdminButton
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={bulkBusy || selected.size === 0}
                onClick={() => runBulk('APPROVED')}
              >
                Bulk approve
              </AdminButton>
              <AdminButton
                variant="danger"
                disabled={bulkBusy || selected.size === 0}
                onClick={() => {
                  setReasonMode('REJECTED');
                  runBulk('REJECTED');
                }}
              >
                Bulk reject
              </AdminButton>
              <AdminButton
                variant="secondary"
                disabled={bulkBusy || selected.size === 0}
                onClick={() => {
                  setReasonMode('ON_HOLD');
                  runBulk('ON_HOLD');
                }}
              >
                Bulk hold
              </AdminButton>
            </div>
            <div className="w-full lg:max-w-md">
              <AdminTextarea
                label="Shared reason (reject / hold)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Used for bulk reject or hold"
              />
            </div>
          </div>
        </AdminCard>
      ) : null}

      <div className="space-y-3">
        {!loading && items.length === 0 ? (
          <AdminEmpty
            title="No verifications in this view"
            body="Try another status filter, or wait for new Aadhaar uploads."
          />
        ) : null}

        {items.map((item) => {
          const busy = busyId === item.id;
          const panelOpen = reasonPanelId === item.id;
          const profileStatus = item.profile?.verificationStatus;
          const waiting = ageLabel(item.submittedAt);
          return (
            <AdminCard key={item.id} className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {actionable ? (
                      <input
                        type="checkbox"
                        checked={selected.has(item.id)}
                        onChange={() => toggleSelect(item.id)}
                      />
                    ) : null}
                    <FileCheck2 className="h-5 w-5 text-[#6B1428] dark:text-[#E8D5A3]" />
                    <h2 className="font-semibold">{item.profile?.candidateFullName || 'Candidate'}</h2>
                    <AdminBadge tone={profileStatus === 'ON_HOLD' ? 'amber' : profileStatus === 'APPROVED' ? 'green' : 'neutral'}>
                      {profileStatus || item.status}
                    </AdminBadge>
                    {waiting ? <span className="text-xs text-[#94A3B8]">{waiting}</span> : null}
                  </div>
                  <div className="mt-2 grid gap-x-6 gap-y-1 text-sm text-[#6B7280] sm:grid-cols-2">
                    <p>Contact: {item.profile?.candidateEmail || item.profile?.candidatePhone || '—'}</p>
                    <p>Profile for: {item.profile?.profileFor || '—'}</p>
                    <p>Creator: {item.profile?.createdByUser?.fullName || '—'}</p>
                    <p>Submitted: {formatAdminDate(item.submittedAt)}</p>
                    <p className="truncate">File: {item.originalFileName}</p>
                    <p>{item.mimeType} · {formatBytes(item.byteSize)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <AdminButton variant="secondary" disabled={busy} onClick={() => viewDocument(item.id)}>
                    <ExternalLink className="h-4 w-4" />
                    View
                  </AdminButton>
                  {item.status === 'PENDING_REVIEW' ? (
                    <>
                      <AdminButton
                        disabled={busy}
                        onClick={() => decide(item.id, 'APPROVED')}
                        className="bg-emerald-600 hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Approve
                      </AdminButton>
                      <AdminButton
                        variant="secondary"
                        disabled={busy}
                        onClick={() => {
                          setReasonPanelId(panelOpen && reasonMode === 'ON_HOLD' ? '' : item.id);
                          setReasonMode('ON_HOLD');
                          setReason('');
                        }}
                      >
                        <PauseCircle className="h-4 w-4" />
                        Hold
                      </AdminButton>
                      <AdminButton
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                          setReasonPanelId(panelOpen && reasonMode === 'REJECTED' ? '' : item.id);
                          setReasonMode('REJECTED');
                          setReason('');
                        }}
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </AdminButton>
                    </>
                  ) : null}
                </div>
              </div>

              {panelOpen ? (
                <div className={`mt-4 rounded-xl border p-3 ${reasonMode === 'ON_HOLD' ? 'border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20' : 'border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-950/20'}`}>
                  <div className="mb-2 flex flex-wrap gap-2">
                    {templates.map((template) => (
                      <button
                        key={template}
                        type="button"
                        title={template}
                        className="max-w-full truncate rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs hover:bg-[#F8F9FB] dark:border-[#2d3148] dark:bg-[#1c1f2e]"
                        onClick={() => setReason(template)}
                      >
                        {template.slice(0, 42)}{template.length > 42 ? '…' : ''}
                      </button>
                    ))}
                  </div>
                  <AdminTextarea
                    label={reasonMode === 'ON_HOLD' ? 'Hold reason' : 'Rejection reason'}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    maxLength={500}
                    rows={3}
                    placeholder={reasonMode === 'ON_HOLD' ? 'Why is this on hold?' : 'Tell the member what must be corrected.'}
                  />
                  <AdminButton
                    variant={reasonMode === 'ON_HOLD' ? 'secondary' : 'danger'}
                    className="mt-2"
                    disabled={busy || !reason.trim()}
                    onClick={() => decide(item.id, reasonMode, reason)}
                  >
                    Confirm {reasonMode === 'ON_HOLD' ? 'hold' : 'rejection'}
                  </AdminButton>
                </div>
              ) : null}
            </AdminCard>
          );
        })}
      </div>
    </div>
  );
}
