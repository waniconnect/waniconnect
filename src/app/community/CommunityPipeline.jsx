import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  UserCheck,
  AlertTriangle,
  CheckSquare,
  Square,
} from 'lucide-react';
import {
  getCommunityPipeline,
  assignCommunityReferral,
  getCommunityTeam,
  getCommunityAuditLogs,
  updateBulkReferralCrmStatus,
} from '../../services/communityService';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { CommunityPipelineSkeleton } from './CommunitySkeletons';
import { CommunityEmptyState } from './CommunityEmptyState';
import { useCommunityLayout } from './communityLayoutContext';

const COLUMNS = [
  { key: 'NEW', label: 'New' },
  { key: 'CONTACTED', label: 'Contacted' },
  { key: 'PROFILE_IN_PROGRESS', label: 'In progress' },
  { key: 'READY_TO_MATCH', label: 'Ready' },
  { key: 'ON_HOLD', label: 'On hold' },
  { key: 'CLOSED', label: 'Closed' },
];

export function CommunityPipelineScreen() {
  const navigate = useNavigate();
  const { online, features } = useCommunityLayout();
  const bulkCrmEnabled = features?.bulkCrm !== false;
  const [columns, setColumns] = useState({});
  const [team, setTeam] = useState(null);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [assignFor, setAssignFor] = useState(null);
  const [assigneeId, setAssigneeId] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [bulkMode, setBulkMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkStatus, setBulkStatus] = useState('CONTACTED');
  const [bulkSaving, setBulkSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const [pipe, teamData] = await Promise.all([
        getCommunityPipeline(),
        getCommunityTeam(),
      ]);
      setColumns(pipe.columns || {});
      setTeam(teamData);
      if (teamData?.orgRole === 'ADMIN') {
        const logs = await getCommunityAuditLogs({ limit: 20 });
        setAudit(logs.items || []);
      }
    } catch {
      setLoadError(true);
      toast.error('Failed to load pipeline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!assignFor) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setAssignFor(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [assignFor]);

  const teamOptions = [
    team?.owner
      ? { id: team.owner.userId, label: `${team.owner.fullName || 'Owner'} (admin)` }
      : null,
    ...(team?.members || [])
      .filter((m) => m.isActive !== false)
      .map((m) => ({ id: m.userId, label: `${m.fullName} (${m.role})` })),
  ].filter(Boolean);

  const allCards = useMemo(
    () => COLUMNS.flatMap((col) => (columns[col.key] || []).map((c) => ({ ...c, column: col.key }))),
    [columns],
  );

  const overdueCount = useMemo(
    () => allCards.filter((c) => c.assignment?.overdue).length,
    [allCards],
  );

  const toggleSelect = (userId) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const applyBulkStatus = async () => {
    if (selectedIds.size === 0 || bulkSaving) return;
    setBulkSaving(true);
    try {
      await updateBulkReferralCrmStatus([...selectedIds], bulkStatus);
      toast.success(`Updated ${selectedIds.size} referral${selectedIds.size === 1 ? '' : 's'}`);
      setSelectedIds(new Set());
      setBulkMode(false);
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Bulk update failed');
    } finally {
      setBulkSaving(false);
    }
  };

  const saveAssign = async () => {
    if (!assignFor || !assigneeId) return;
    try {
      await assignCommunityReferral({
        referredUserId: assignFor.userId,
        assigneeUserId: assigneeId,
        dueAt: dueAt || undefined,
      });
      toast.success('Assignment saved');
      setAssignFor(null);
      setAssigneeId('');
      setDueAt('');
      await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Assign failed');
    }
  };

  return (
    <div className="w-full space-y-4 text-foreground pb-24 lg:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold">Pipeline</h1>
            <p className="text-sm text-muted-foreground">
              Drag-free CRM board · assign staff · bulk status updates
            </p>
          </div>
          <div className="flex items-center gap-2">
            {overdueCount > 0 && (
              <span className="text-xs font-semibold text-destructive inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-destructive/10">
                <AlertTriangle className="w-3.5 h-3.5" />
                {overdueCount} overdue
              </span>
            )}
            {bulkCrmEnabled && (
            <button
              type="button"
              onClick={() => {
                setBulkMode((v) => !v);
                setSelectedIds(new Set());
              }}
              className={`h-9 px-3 rounded-xl text-xs font-semibold border ${
                bulkMode
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border text-muted-foreground'
              }`}
            >
              {bulkMode ? 'Cancel bulk' : 'Bulk update'}
            </button>
            )}
          </div>
        </div>

        {loading ? (
          <CommunityPipelineSkeleton />
        ) : loadError ? (
          <CommunityEmptyState
            title="Could not load pipeline"
            description={online ? 'Tap retry to reload your CRM stages.' : 'You appear to be offline.'}
            actionLabel="Retry"
            onAction={load}
            offline={!online}
          />
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2 min-h-[65vh]">
            {COLUMNS.map((col) => (
              <div
                key={col.key}
                className="min-w-[220px] flex-1 max-w-sm rounded-2xl border border-border bg-card p-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{col.label}</p>
                  <span className="text-[10px] font-semibold text-muted-foreground">
                    {(columns[col.key] || []).length}
                  </span>
                </div>
                <div className="space-y-2 max-h-[70vh] overflow-y-auto">
                  {(columns[col.key] || []).map((card) => (
                    <div
                      key={card.userId}
                      className={`rounded-xl border p-3 space-y-2 min-h-[88px] ${
                        selectedIds.has(card.userId) ? 'border-primary bg-primary/5' : 'border-border'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {bulkMode && (
                          <button
                            type="button"
                            onClick={() => toggleSelect(card.userId)}
                            className="mt-0.5 text-primary shrink-0"
                            aria-label={selectedIds.has(card.userId) ? 'Deselect' : 'Select'}
                          >
                            {selectedIds.has(card.userId)
                              ? <CheckSquare className="w-4 h-4" />
                              : <Square className="w-4 h-4 text-muted-foreground" />}
                          </button>
                        )}
                        <button
                          type="button"
                          className="text-left flex-1 min-w-0"
                          onClick={() => card.profileId && navigate(`/community/profile/${card.profileId}`)}
                        >
                          <p className="text-sm font-semibold truncate">{card.fullName}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {card.gender || '—'} · {card.city || '—'} · {Math.round(card.completion || 0)}%
                          </p>
                        </button>
                      </div>
                      {card.assignment ? (
                        <p className={`text-[10px] inline-flex items-center gap-1 ${card.assignment.overdue ? 'text-red-600' : 'text-emerald-700'}`}>
                          {card.assignment.overdue ? <AlertTriangle className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          {card.assignment.assigneeName}
                          {card.assignment.dueAt
                            ? ` · due ${new Date(card.assignment.dueAt).toLocaleDateString('en-IN')}`
                            : ''}
                        </p>
                      ) : (
                        !bulkMode && (
                          <button
                            type="button"
                            className="text-[10px] font-semibold text-primary"
                            onClick={() => {
                              setAssignFor(card);
                              setAssigneeId(teamOptions[0]?.id || '');
                            }}
                          >
                            Assign staff
                          </button>
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {bulkCrmEnabled && bulkMode && selectedIds.size > 0 && (
          <div className="fixed inset-x-0 z-30 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] lg:bottom-6 px-3 pointer-events-none">
            <div className="pointer-events-auto mx-auto max-w-lg rounded-2xl border border-border bg-card/95 backdrop-blur-md shadow-lg px-3 py-2 flex items-center gap-2">
              <p className="text-sm font-semibold shrink-0">{selectedIds.size} selected</p>
              <Select value={bulkStatus} onValueChange={setBulkStatus}>
                <SelectTrigger className="h-11 flex-1 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COLUMNS.map((col) => (
                    <SelectItem key={col.key} value={col.key}>{col.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <button
                type="button"
                disabled={bulkSaving}
                onClick={applyBulkStatus}
                className="h-11 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60 shrink-0"
              >
                {bulkSaving ? 'Saving…' : 'Apply'}
              </button>
            </div>
          </div>
        )}

        {!loading && !loadError && team?.orgRole === 'ADMIN' && audit.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">Recent audit log</h2>
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {audit.map((log) => (
                <div key={log.id} className="flex justify-between gap-2 border-b border-border/60 pb-1">
                  <span className="text-muted-foreground truncate">
                    {log.action} · {log.entityType || '—'}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('en-IN') : ''}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {assignFor && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
            <div className="w-full sm:max-w-md rounded-t-[28px] sm:rounded-2xl border border-border bg-card p-5 shadow-xl">
              <h3 className="text-base font-semibold mb-1">Assign referral</h3>
              <p className="text-sm text-muted-foreground mb-4 truncate">{assignFor.fullName}</p>
              <div className="space-y-3">
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger className="h-11 w-full text-sm">
                    <SelectValue placeholder="Team member" />
                  </SelectTrigger>
                  <SelectContent>
                    {teamOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <input
                  type="date"
                  className="h-11 w-full rounded-xl border border-border bg-transparent px-3 text-sm"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                />
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setAssignFor(null)}
                  className="flex-1 h-11 rounded-xl border border-border text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveAssign}
                  className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}

export default CommunityPipelineScreen;
