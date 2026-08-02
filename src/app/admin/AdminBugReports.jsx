import { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Image as ImageIcon, X } from 'lucide-react';
import {
  getAdminBugReports,
  listModerationStaff,
  resolveAdminBugReport,
  updateAdminBugReport,
} from '../../services/adminService';
import {
  BUG_REPORT_CATEGORIES,
  BUG_REPORT_PAGE_AREAS,
} from '../../services/bugReportService';
import { ConfirmActionModal } from './ConfirmActionModal';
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

const STATUS_LABELS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const STATUS_TONES = {
  OPEN: 'amber',
  IN_PROGRESS: 'blue',
  RESOLVED: 'green',
  CLOSED: 'neutral',
};

function labelFor(list, value) {
  return list.find((item) => item.value === value)?.label || value || '—';
}

function PhotoLightbox({ url, onClose }) {
  if (!url) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <button
        type="button"
        className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
        onClick={onClose}
        aria-label="Close"
      >
        <X className="h-5 w-5" />
      </button>
      <img
        src={url}
        alt="Bug report attachment"
        className="max-h-[90vh] max-w-[95vw] rounded-xl object-contain shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      />
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-6 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-[#1A1A1A]"
        onClick={(e) => e.stopPropagation()}
      >
        <ExternalLink className="h-4 w-4" />
        Open full size
      </a>
    </div>
  );
}

export function AdminBugReportsScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reports, setReports] = useState([]);
  const [staff, setStaff] = useState([]);
  const [status, setStatus] = useState('OPEN');
  const [category, setCategory] = useState('ALL');
  const [assignedFilter, setAssignedFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notesById, setNotesById] = useState({});
  const [confirmAction, setConfirmAction] = useState(null);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [expandedId, setExpandedId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, staffList] = await Promise.all([
        getAdminBugReports({
          status,
          category: category === 'ALL' ? undefined : category,
          assignedTo: assignedFilter === 'ALL' ? undefined : assignedFilter,
          search: search || undefined,
        }),
        listModerationStaff(),
      ]);
      setReports(Array.isArray(list) ? list : []);
      setStaff(Array.isArray(staffList) ? staffList : []);
      const notes = {};
      (Array.isArray(list) ? list : []).forEach((r) => {
        notes[r.id] = r.adminNotes || '';
      });
      setNotesById(notes);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load bug reports');
    } finally {
      setLoading(false);
    }
  }, [status, category, assignedFilter, search]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const handle = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(handle);
  }, [query]);

  const openCount = useMemo(
    () => reports.filter((r) => r.status === 'OPEN' || r.status === 'IN_PROGRESS').length,
    [reports],
  );

  const runConfirm = async () => {
    if (!confirmAction) return;
    setBusyId(confirmAction.id);
    try {
      if (confirmAction.type === 'resolve') {
        await resolveAdminBugReport(confirmAction.id, {
          adminNotes: notesById[confirmAction.id] || undefined,
          status: confirmAction.status || 'RESOLVED',
        });
      }
      setConfirmAction(null);
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const saveNotes = async (reportId) => {
    setBusyId(reportId);
    try {
      await updateAdminBugReport(reportId, { adminNotes: notesById[reportId] || '' });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Could not save notes');
    } finally {
      setBusyId('');
    }
  };

  const assign = async (reportId, assignedToUserId) => {
    setBusyId(reportId);
    try {
      await updateAdminBugReport(reportId, {
        assignedToUserId: assignedToUserId || null,
      });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Could not update assignee');
    } finally {
      setBusyId('');
    }
  };

  const setReportStatus = async (reportId, nextStatus) => {
    setBusyId(reportId);
    try {
      await updateAdminBugReport(reportId, {
        status: nextStatus,
        adminNotes: notesById[reportId] || undefined,
      });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Could not update status');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Bug reports"
        description="Problems submitted from Settings → Report a problem, including screenshots from members."
        actions={<AdminRefreshButton onClick={() => void load()} loading={loading} />}
      />

      <AdminCard className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AdminSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="OPEN">Open + in progress</option>
            <option value="OPEN_ONLY">Open only</option>
            <option value="IN_PROGRESS">In progress only</option>
            <option value="RESOLVED">Resolved + closed</option>
            <option value="ALL">All statuses</option>
          </AdminSelect>
          <AdminSelect label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="ALL">All categories</option>
            {BUG_REPORT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </AdminSelect>
          <AdminSelect label="Assignee" value={assignedFilter} onChange={(e) => setAssignedFilter(e.target.value)}>
            <option value="ALL">Anyone</option>
            <option value="unassigned">Unassigned</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.fullName || s.email || s.id}</option>
            ))}
          </AdminSelect>
          <AdminInput
            label="Search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Description, name, email…"
          />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Showing {reports.length} report{reports.length === 1 ? '' : 's'}
          {status === 'OPEN' ? ` · ${openCount} still active in this view` : ''}
        </p>
      </AdminCard>

      {error ? <AdminError message={error} /> : null}

      {loading && !reports.length ? (
        <AdminCard className="p-8 text-center text-sm text-muted-foreground">Loading bug reports…</AdminCard>
      ) : null}

      {!loading && !reports.length ? (
        <AdminEmpty
          title="No bug reports"
          body="When members report a problem from Settings, they will appear here with any photos they attached."
        />
      ) : null}

      <div className="space-y-4">
        {reports.map((report) => {
          const expanded = expandedId === report.id;
          const busy = busyId === report.id;
          return (
            <AdminCard key={report.id} className="overflow-hidden">
              <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminBadge tone={STATUS_TONES[report.status] || 'neutral'}>
                      {STATUS_LABELS[report.status] || report.status}
                    </AdminBadge>
                    <span className="text-xs text-muted-foreground">{formatAdminDate(report.createdAt)}</span>
                    {report.attachments?.length ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <ImageIcon className="h-3.5 w-3.5" />
                        {report.attachments.length} photo{report.attachments.length === 1 ? '' : 's'}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-base font-semibold text-[#1A1A1A] dark:text-foreground">
                    {labelFor(BUG_REPORT_CATEGORIES, report.category)}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Page: {labelFor(BUG_REPORT_PAGE_AREAS, report.pageArea)}
                  </p>
                  <p className={`text-sm leading-relaxed text-[#374151] dark:text-foreground/90 ${expanded ? '' : 'line-clamp-3'}`}>
                    {report.description}
                  </p>
                  <button
                    type="button"
                    className="text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3]"
                    onClick={() => setExpandedId(expanded ? '' : report.id)}
                  >
                    {expanded ? 'Show less' : 'Show full details'}
                  </button>

                  {expanded ? (
                    <div className="mt-3 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 dark:border-card dark:bg-muted/30">
                      <div className="grid gap-2 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Reporter</p>
                          <p className="font-medium">{report.reporterUser?.fullName || '—'}</p>
                          <p className="text-muted-foreground">{report.reporterEmail || report.reporterUser?.email || '—'}</p>
                          {report.reporterUser?.phone ? (
                            <p className="text-muted-foreground">+{report.reporterUser.phone}</p>
                          ) : null}
                          <p className="mt-1 text-xs text-muted-foreground">Role: {report.reporterUser?.role || '—'}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Device / path</p>
                          <p className="break-all text-muted-foreground">{report.appPath || '—'}</p>
                          <p className="mt-1 break-all text-xs text-muted-foreground">{report.userAgent || '—'}</p>
                        </div>
                      </div>

                      {report.attachments?.length ? (
                        <div>
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Screenshots
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {report.attachments.map((att) => (
                              <button
                                key={att.id}
                                type="button"
                                onClick={() => setLightboxUrl(att.url)}
                                className="h-24 w-24 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white dark:border-card"
                              >
                                <img src={att.url} alt="" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No screenshots attached.</p>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="w-full shrink-0 space-y-3 lg:w-72">
                  <AdminSelect
                    label="Assign to"
                    value={report.assignedToUser?.id || ''}
                    disabled={busy}
                    onChange={(e) => void assign(report.id, e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName || s.email || s.id}</option>
                    ))}
                  </AdminSelect>
                  <AdminSelect
                    label="Status"
                    value={report.status}
                    disabled={busy}
                    onChange={(e) => void setReportStatus(report.id, e.target.value)}
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </AdminSelect>
                  <AdminTextarea
                    label="Admin notes"
                    value={notesById[report.id] || ''}
                    onChange={(e) => setNotesById((prev) => ({ ...prev, [report.id]: e.target.value }))}
                    rows={3}
                    placeholder="Internal notes for the team…"
                  />
                  <div className="flex flex-wrap gap-2">
                    <AdminButton
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void saveNotes(report.id)}
                    >
                      Save notes
                    </AdminButton>
                    {report.status !== 'RESOLVED' && report.status !== 'CLOSED' ? (
                      <AdminButton
                        disabled={busy}
                        onClick={() =>
                          setConfirmAction({
                            id: report.id,
                            type: 'resolve',
                            status: 'RESOLVED',
                            title: 'Mark as resolved?',
                            message: 'This closes the report for the queue. You can reopen it later by changing status.',
                          })
                        }
                      >
                        Resolve
                      </AdminButton>
                    ) : null}
                  </div>
                </div>
              </div>
            </AdminCard>
          );
        })}
      </div>

      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmLabel="Confirm"
        loading={Boolean(busyId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => void runConfirm()}
      />

      <PhotoLightbox url={lightboxUrl} onClose={() => setLightboxUrl('')} />
    </div>
  );
}
