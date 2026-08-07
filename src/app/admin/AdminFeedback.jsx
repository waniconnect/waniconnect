import { useCallback, useEffect, useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import {
  getAdminProductFeedback,
  listModerationStaff,
  resolveAdminProductFeedback,
  updateAdminProductFeedback,
} from '../../services/adminService';
import { FEEDBACK_CATEGORIES } from '../../services/feedbackService';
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

function RatingStars({ rating }) {
  const value = Number(rating) || 0;
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-3.5 w-3.5 ${n <= value ? 'text-[#F59E0B]' : 'text-[#D1D5DB]'}`}
          fill={n <= value ? 'currentColor' : 'none'}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      ))}
      <span className="ml-1 text-xs font-semibold tabular-nums text-muted-foreground">{value}/5</span>
    </span>
  );
}

export function AdminFeedbackScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);
  const [staff, setStaff] = useState([]);
  const [status, setStatus] = useState('OPEN');
  const [category, setCategory] = useState('ALL');
  const [ratingFilter, setRatingFilter] = useState('ALL');
  const [assignedFilter, setAssignedFilter] = useState('ALL');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [notesById, setNotesById] = useState({});
  const [confirmAction, setConfirmAction] = useState(null);
  const [expandedId, setExpandedId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, staffList] = await Promise.all([
        getAdminProductFeedback({
          status,
          category: category === 'ALL' ? undefined : category,
          rating: ratingFilter === 'ALL' ? undefined : ratingFilter,
          assignedTo: assignedFilter === 'ALL' ? undefined : assignedFilter,
          search: search || undefined,
        }),
        listModerationStaff(),
      ]);
      setItems(Array.isArray(list) ? list : []);
      setStaff(Array.isArray(staffList) ? staffList : []);
      const notes = {};
      (Array.isArray(list) ? list : []).forEach((row) => {
        notes[row.id] = row.adminNotes || '';
      });
      setNotesById(notes);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load feedback');
    } finally {
      setLoading(false);
    }
  }, [status, category, ratingFilter, assignedFilter, search]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const handle = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(handle);
  }, [query]);

  const openCount = useMemo(
    () => items.filter((r) => r.status === 'OPEN' || r.status === 'IN_PROGRESS').length,
    [items],
  );

  const avgRating = useMemo(() => {
    if (!items.length) return null;
    const sum = items.reduce((acc, row) => acc + (Number(row.rating) || 0), 0);
    return (sum / items.length).toFixed(1);
  }, [items]);

  const runConfirm = async () => {
    if (!confirmAction) return;
    setBusyId(confirmAction.id);
    try {
      if (confirmAction.type === 'resolve') {
        await resolveAdminProductFeedback(confirmAction.id, {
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

  const saveNotes = async (feedbackId) => {
    setBusyId(feedbackId);
    try {
      await updateAdminProductFeedback(feedbackId, { adminNotes: notesById[feedbackId] || '' });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Could not save notes');
    } finally {
      setBusyId('');
    }
  };

  const assign = async (feedbackId, assignedToUserId) => {
    setBusyId(feedbackId);
    try {
      await updateAdminProductFeedback(feedbackId, {
        assignedToUserId: assignedToUserId || null,
      });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Could not update assignee');
    } finally {
      setBusyId('');
    }
  };

  const setFeedbackStatus = async (feedbackId, nextStatus) => {
    setBusyId(feedbackId);
    try {
      await updateAdminProductFeedback(feedbackId, {
        status: nextStatus,
        adminNotes: notesById[feedbackId] || undefined,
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
        title="Feedback"
        description="Ratings, suggestions, and feature wishes from Settings → Feedback. Use this to prioritize product work."
        actions={<AdminRefreshButton onClick={() => void load()} loading={loading} />}
      />

      <AdminCard className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <AdminSelect label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="OPEN">Open + in progress</option>
            <option value="OPEN_ONLY">Open only</option>
            <option value="IN_PROGRESS">In progress only</option>
            <option value="RESOLVED">Resolved + closed</option>
            <option value="ALL">All statuses</option>
          </AdminSelect>
          <AdminSelect label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="ALL">All categories</option>
            {FEEDBACK_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </AdminSelect>
          <AdminSelect label="Rating" value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)}>
            <option value="ALL">All ratings</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={String(n)}>{n} star{n === 1 ? '' : 's'}</option>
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
            placeholder="Suggestions, name, email…"
          />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Showing {items.length} response{items.length === 1 ? '' : 's'}
          {status === 'OPEN' ? ` · ${openCount} still active` : ''}
          {avgRating ? ` · avg ${avgRating}/5 in this view` : ''}
        </p>
      </AdminCard>

      {error ? <AdminError message={error} /> : null}

      {loading && !items.length ? (
        <AdminCard className="p-8 text-center text-sm text-muted-foreground">Loading feedback…</AdminCard>
      ) : null}

      {!loading && !items.length ? (
        <AdminEmpty
          title="No feedback yet"
          body="When members submit feedback from Settings, ratings and suggestions will appear here."
        />
      ) : null}

      <div className="space-y-4">
        {items.map((row) => {
          const expanded = expandedId === row.id;
          const busy = busyId === row.id;
          return (
            <AdminCard key={row.id} className="overflow-hidden">
              <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminBadge tone={STATUS_TONES[row.status] || 'neutral'}>
                      {STATUS_LABELS[row.status] || row.status}
                    </AdminBadge>
                    <RatingStars rating={row.rating} />
                    <span className="text-xs text-muted-foreground">{formatAdminDate(row.createdAt)}</span>
                  </div>
                  <p className="text-base font-semibold text-[#1A1A1A] dark:text-foreground">
                    {labelFor(FEEDBACK_CATEGORIES, row.category)}
                  </p>
                  <p className={`text-sm leading-relaxed text-[#374151] dark:text-foreground/90 ${expanded ? '' : 'line-clamp-3'}`}>
                    {row.suggestions}
                  </p>
                  <button
                    type="button"
                    className="text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3]"
                    onClick={() => setExpandedId(expanded ? '' : row.id)}
                  >
                    {expanded ? 'Show less' : 'Show full details'}
                  </button>

                  {expanded ? (
                    <div className="mt-3 space-y-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 dark:border-card dark:bg-muted/30">
                      <div className="grid gap-2 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Member</p>
                          <p className="font-medium">{row.reporterUser?.fullName || '—'}</p>
                          <p className="text-muted-foreground">{row.reporterEmail || row.reporterUser?.email || '—'}</p>
                          {row.reporterUser?.phone ? (
                            <p className="text-muted-foreground">+{row.reporterUser.phone}</p>
                          ) : null}
                          <p className="mt-1 text-xs text-muted-foreground">Role: {row.reporterUser?.role || '—'}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Contact OK: {row.contactOk === false ? 'No' : 'Yes'}
                            {row.wouldRecommend == null
                              ? ''
                              : ` · Recommend: ${row.wouldRecommend ? 'Yes' : 'No'}`}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Context</p>
                          <p className="break-all text-muted-foreground">{row.appPath || '—'}</p>
                          <p className="mt-1 break-all text-xs text-muted-foreground">{row.userAgent || '—'}</p>
                        </div>
                      </div>
                      {row.whatWorksWell ? (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">What works well</p>
                          <p className="mt-1 text-sm leading-relaxed">{row.whatWorksWell}</p>
                        </div>
                      ) : null}
                      {row.featureWish ? (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Feature wish</p>
                          <p className="mt-1 text-sm leading-relaxed">{row.featureWish}</p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                <div className="w-full shrink-0 space-y-3 lg:w-72">
                  <AdminSelect
                    label="Assign to"
                    value={row.assignedToUser?.id || ''}
                    disabled={busy}
                    onChange={(e) => void assign(row.id, e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName || s.email || s.id}</option>
                    ))}
                  </AdminSelect>
                  <AdminSelect
                    label="Status"
                    value={row.status}
                    disabled={busy}
                    onChange={(e) => void setFeedbackStatus(row.id, e.target.value)}
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </AdminSelect>
                  <AdminTextarea
                    label="Admin notes"
                    value={notesById[row.id] || ''}
                    onChange={(e) => setNotesById((prev) => ({ ...prev, [row.id]: e.target.value }))}
                    rows={3}
                    placeholder="Internal notes for the team…"
                  />
                  <div className="flex flex-wrap gap-2">
                    <AdminButton
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void saveNotes(row.id)}
                    >
                      Save notes
                    </AdminButton>
                    {row.status !== 'RESOLVED' && row.status !== 'CLOSED' ? (
                      <AdminButton
                        disabled={busy}
                        onClick={() =>
                          setConfirmAction({
                            id: row.id,
                            type: 'resolve',
                            status: 'RESOLVED',
                            title: 'Mark feedback as reviewed?',
                            message: 'This closes the item in the queue. You can reopen it later by changing status.',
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
    </div>
  );
}
