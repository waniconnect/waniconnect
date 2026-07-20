import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getAdminFlaggedMessages,
  getAdminProfileReports,
  resolveAdminProfileReport,
  updateAdminProfileReport,
  reviewAdminFlaggedMessage,
  hideAdminFlaggedMessage,
  deleteAdminProfile,
  flagAdminUser,
  banAdminUser,
  listModerationStaff,
  getReportAnalytics,
} from '../../services/adminService';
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

export function AdminModerationScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('inbox');
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [staff, setStaff] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [reportStatus, setReportStatus] = useState('OPEN');
  const [assignedFilter, setAssignedFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [notesById, setNotesById] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [m, r, s, a] = await Promise.all([
        getAdminFlaggedMessages(),
        getAdminProfileReports({
          status: reportStatus,
          assignedTo: assignedFilter === 'ALL' ? undefined : assignedFilter,
          search: search || undefined,
        }),
        listModerationStaff(),
        getReportAnalytics(),
      ]);
      setMessages(Array.isArray(m) ? m : []);
      setReports(Array.isArray(r) ? r : []);
      setStaff(Array.isArray(s) ? s : []);
      setAnalytics(a || null);
    } catch (e) {
      setError(e?.response?.data?.message || 'Unable to load moderation queues');
    } finally {
      setLoading(false);
    }
  }, [reportStatus, assignedFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handle = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(handle);
  }, [query]);

  const inboxItems = useMemo(() => {
    const chat = messages.map((msg) => ({
      kind: 'CHAT',
      id: msg.flaggedMessage?.id || msg.messageId,
      sortAt: msg.createdAt,
      raw: msg,
    }));
    const reps = reports
      .filter((r) => !r.isResolved)
      .map((report) => ({
        kind: 'REPORT',
        id: report.id,
        sortAt: report.createdAt,
        raw: report,
      }));
    return [...chat, ...reps].sort((a, b) => new Date(b.sortAt) - new Date(a.sortAt));
  }, [messages, reports]);

  const runConfirm = async () => {
    if (!confirmAction) return;
    setBusyId(confirmAction.id);
    setError('');
    try {
      if (confirmAction.kind === 'hide-message') await hideAdminFlaggedMessage(confirmAction.id);
      if (confirmAction.kind === 'delete-profile') await deleteAdminProfile(confirmAction.id);
      if (confirmAction.kind === 'ban-user') await banAdminUser(confirmAction.id);
      if (confirmAction.kind === 'flag-user') await flagAdminUser(confirmAction.id);
      setConfirmAction(null);
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId('');
    }
  };

  const setNote = (id, value) => {
    setNotesById((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <div>
      <AdminPageHeader
        title="Moderation inbox"
        description="Unified queue for flagged chat and profile reports. Assign staff, add notes, resolve."
        actions={<AdminRefreshButton onClick={load} loading={loading} />}
      />
      <AdminError message={error} />

      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { id: 'inbox', label: `Inbox (${inboxItems.length})` },
          { id: 'chat', label: `Chat (${messages.length})` },
          { id: 'reports', label: `Reports (${reports.length})` },
          { id: 'analytics', label: 'Analytics' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-3 py-2 text-sm font-semibold ${
              tab === item.id
                ? 'bg-[#6B1428] text-white'
                : 'border border-[#E5E7EB] bg-white text-[#374151] dark:border-[#2d3148] dark:bg-[#1c1f2e]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {(tab === 'reports' || tab === 'inbox') ? (
        <AdminCard className="mb-4 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <AdminInput
              label="Search reports"
              placeholder="Reason, name, email…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <AdminSelect label="Report status" value={reportStatus} onChange={(e) => setReportStatus(e.target.value)}>
              <option value="OPEN">Open</option>
              <option value="RESOLVED">Resolved</option>
              <option value="ALL">All</option>
            </AdminSelect>
            <AdminSelect label="Assignee" value={assignedFilter} onChange={(e) => setAssignedFilter(e.target.value)}>
              <option value="ALL">Anyone</option>
              <option value="unassigned">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName || s.email}</option>
              ))}
            </AdminSelect>
          </div>
        </AdminCard>
      ) : null}

      {tab === 'analytics' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <AdminCard className="p-4">
            <h3 className="font-semibold">Most reported profiles</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {(analytics?.topReportedProfiles || []).map((row) => (
                <li key={row.profileId} className="flex justify-between gap-2">
                  <span>{row.profile?.candidateFullName || row.profileId}</span>
                  <AdminBadge tone="red">{row.reportCount}</AdminBadge>
                </li>
              ))}
              {!analytics?.topReportedProfiles?.length ? (
                <li className="text-[#6B7280]">No report data yet.</li>
              ) : null}
            </ul>
          </AdminCard>
          <AdminCard className="p-4">
            <h3 className="font-semibold">Top reporters</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {(analytics?.topReporters || []).map((row) => (
                <li key={row.userId} className="flex justify-between gap-2">
                  <span>{row.user?.fullName || row.user?.email || row.userId}</span>
                  <AdminBadge>{row.reportCount}</AdminBadge>
                </li>
              ))}
            </ul>
          </AdminCard>
          <AdminCard className="p-4">
            <h3 className="font-semibold">Recent blocks</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {(analytics?.recentBlocks || []).map((b) => (
                <li key={b.id}>
                  {b.blocker?.fullName || 'User'} blocked {b.blockedProfile?.candidateFullName || 'profile'}
                  <span className="block text-xs text-[#6B7280]">{formatAdminDate(b.createdAt)}</span>
                </li>
              ))}
            </ul>
          </AdminCard>
          <AdminCard className="p-4">
            <h3 className="font-semibold">Abuse signals</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {(analytics?.recentAbuseSignals || []).map((s) => (
                <li key={s.id}>
                  {s.user?.fullName || s.user?.email || 'User'} · {s.signalType} (score {s.score})
                  <span className="block text-xs text-[#6B7280]">{formatAdminDate(s.createdAt)}</span>
                </li>
              ))}
            </ul>
          </AdminCard>
        </div>
      ) : null}

      {tab === 'inbox' || tab === 'chat' || tab === 'reports' ? (
        <div className="space-y-3">
          {tab === 'inbox' && inboxItems.length === 0 && !loading ? (
            <AdminEmpty title="Inbox clear" body="No open chat flags or profile reports." />
          ) : null}

          {(tab === 'inbox' ? inboxItems : tab === 'chat'
            ? messages.map((msg) => ({ kind: 'CHAT', id: msg.flaggedMessage?.id, raw: msg }))
            : reports.map((report) => ({ kind: 'REPORT', id: report.id, raw: report }))
          ).map((item) => {
            if (item.kind === 'CHAT') {
              const msg = item.raw;
              const messageId = msg.flaggedMessage?.id || msg.messageId || msg.id;
              return (
                <AdminCard key={`chat-${msg.eventId || messageId}`} className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminBadge tone="amber">Chat</AdminBadge>
                    <p className="text-sm font-semibold">{msg.reasonCode || msg.eventType || 'Flagged content'}</p>
                  </div>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    {msg.sender?.name || 'Unknown sender'} · {formatAdminDate(msg.createdAt)}
                  </p>
                  <p className="mt-3 rounded-xl bg-[#F8F9FB] px-3 py-2 text-sm dark:bg-[#1c1f2e]">
                    {msg.flaggedMessage?.previewText || 'Encrypted / unavailable preview'}
                  </p>
                  {msg.surroundingContext?.length ? (
                    <details className="mt-2 text-xs text-[#6B7280]">
                      <summary className="cursor-pointer">Surrounding context</summary>
                      <ul className="mt-1 space-y-1">
                        {msg.surroundingContext.map((c) => (
                          <li key={c.id}>{c.previewText || '(no preview)'} · {formatAdminDate(c.sentAt)}</li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <AdminButton
                      variant="secondary"
                      className="h-9"
                      loading={busyId === messageId}
                      onClick={async () => {
                        setBusyId(messageId);
                        try {
                          await reviewAdminFlaggedMessage(messageId);
                          await load();
                        } catch (e) {
                          setError(e?.response?.data?.message || 'Could not resolve message');
                        } finally {
                          setBusyId('');
                        }
                      }}
                    >
                      Mark reviewed
                    </AdminButton>
                    <AdminButton
                      variant="danger"
                      className="h-9"
                      onClick={() => setConfirmAction({ kind: 'hide-message', id: messageId })}
                    >
                      Hide message
                    </AdminButton>
                  </div>
                </AdminCard>
              );
            }

            const report = item.raw;
            const profileId = report.targetProfile?.id || report.profileId;
            const targetUserId = report.moderationTargetUser?.id;
            const note = notesById[report.id] ?? report.adminNotes ?? '';
            return (
              <AdminCard key={`report-${report.id}`} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <AdminBadge tone={report.isResolved ? 'green' : 'red'}>
                    {report.isResolved ? 'Resolved report' : 'Report'}
                  </AdminBadge>
                  <p className="text-sm font-semibold">
                    {report.targetProfile?.candidateFullName || 'Profile'}
                  </p>
                </div>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Reason: {report.reason || 'Not specified'} · {formatAdminDate(report.createdAt)}
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Reporter: {report.reporterUser?.fullName || report.reporterEmail || '—'}
                  {report.assignedToUser ? ` · Assigned: ${report.assignedToUser.fullName}` : ' · Unassigned'}
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <AdminSelect
                    label="Assign to"
                    value={report.assignedToUser?.id || ''}
                    onChange={async (e) => {
                      const value = e.target.value;
                      setBusyId(report.id);
                      try {
                        await updateAdminProfileReport(report.id, {
                          assignedToUserId: value || null,
                        });
                        await load();
                      } catch (err) {
                        setError(err?.response?.data?.message || 'Assign failed');
                      } finally {
                        setBusyId('');
                      }
                    }}
                  >
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName || s.email} ({s.role})</option>
                    ))}
                  </AdminSelect>
                  <AdminTextarea
                    label="Admin notes"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(report.id, e.target.value)}
                    placeholder="Internal notes for this case"
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!report.isResolved ? (
                    <AdminButton
                      variant="secondary"
                      className="h-9"
                      loading={busyId === report.id}
                      onClick={async () => {
                        setBusyId(report.id);
                        try {
                          await updateAdminProfileReport(report.id, { adminNotes: note });
                          await resolveAdminProfileReport(report.id, { adminNotes: note });
                          await load();
                        } catch (e) {
                          setError(e?.response?.data?.message || 'Could not resolve report');
                        } finally {
                          setBusyId('');
                        }
                      }}
                    >
                      Resolve
                    </AdminButton>
                  ) : null}
                  <AdminButton
                    variant="secondary"
                    className="h-9"
                    onClick={async () => {
                      setBusyId(report.id);
                      try {
                        await updateAdminProfileReport(report.id, { adminNotes: note });
                        await load();
                      } catch (e) {
                        setError(e?.response?.data?.message || 'Could not save notes');
                      } finally {
                        setBusyId('');
                      }
                    }}
                  >
                    Save notes
                  </AdminButton>
                  {targetUserId ? (
                    <AdminButton
                      variant="secondary"
                      className="h-9"
                      onClick={() => setConfirmAction({ kind: 'flag-user', id: targetUserId })}
                    >
                      Flag user
                    </AdminButton>
                  ) : null}
                  {targetUserId ? (
                    <AdminButton
                      variant="danger"
                      className="h-9"
                      onClick={() => setConfirmAction({ kind: 'ban-user', id: targetUserId })}
                    >
                      Ban user
                    </AdminButton>
                  ) : null}
                  {profileId ? (
                    <AdminButton
                      variant="danger"
                      className="h-9"
                      onClick={() => setConfirmAction({ kind: 'delete-profile', id: profileId })}
                    >
                      Delete profile
                    </AdminButton>
                  ) : null}
                </div>
              </AdminCard>
            );
          })}

          {tab === 'chat' && messages.length === 0 && !loading ? (
            <AdminEmpty title="No open chat flags" body="Flagged messages needing review appear here." />
          ) : null}
          {tab === 'reports' && reports.length === 0 && !loading ? (
            <AdminEmpty title="No reports in this filter" body="Try another status or assignee filter." />
          ) : null}
        </div>
      ) : null}

      <ConfirmActionModal
        open={Boolean(confirmAction)}
        title="Confirm moderation action"
        message="This action affects live member content. Continue only if you have reviewed the case."
        variant="danger"
        loading={Boolean(busyId)}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runConfirm}
      />
    </div>
  );
}
