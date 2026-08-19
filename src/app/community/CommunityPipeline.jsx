import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import toast from 'react-hot-toast';
import {
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import {
  getCommunityPipeline,
  assignCommunityReferral,
  getCommunityTeam,
  getCommunityAuditLogs,
} from '../../services/communityService';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';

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
  const [columns, setColumns] = useState({});
  const [team, setTeam] = useState(null);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assignFor, setAssignFor] = useState(null);
  const [assigneeId, setAssigneeId] = useState('');
  const [dueAt, setDueAt] = useState('');

  const load = async () => {
    setLoading(true);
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
    <div className="w-full space-y-4 text-[#1A1A1A] dark:text-foreground">
        {loading ? (
          <p className="text-center text-[#94A3B8] py-16">Loading pipeline…</p>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2 min-h-[65vh]">
            {COLUMNS.map((col) => (
              <div
                key={col.key}
                className="min-w-[220px] flex-1 max-w-sm rounded-2xl border border-[#E8DFD4] dark:border-elevated bg-card p-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#64748B]">{col.label}</p>
                  <span className="text-[10px] font-semibold text-[#94A3B8]">
                    {(columns[col.key] || []).length}
                  </span>
                </div>
                <div className="space-y-2 max-h-[70vh] overflow-y-auto">
                  {(columns[col.key] || []).map((card) => (
                    <div
                      key={card.userId}
                      className="rounded-xl border border-[#E8DFD4] dark:border-elevated p-2.5 space-y-1.5"
                    >
                      <button
                        type="button"
                        className="text-left w-full"
                        onClick={() => card.profileId && navigate(`/community/profile/${card.profileId}`)}
                      >
                        <p className="text-sm font-semibold truncate">{card.fullName}</p>
                        <p className="text-[11px] text-[#94A3B8]">
                          {card.gender || '—'} · {card.city || '—'} · {Math.round(card.completion || 0)}%
                        </p>
                      </button>
                      {card.assignment ? (
                        <p className={`text-[10px] inline-flex items-center gap-1 ${card.assignment.overdue ? 'text-red-600' : 'text-emerald-700'}`}>
                          {card.assignment.overdue ? <AlertTriangle className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          {card.assignment.assigneeName}
                          {card.assignment.dueAt
                            ? ` · due ${new Date(card.assignment.dueAt).toLocaleDateString('en-IN')}`
                            : ''}
                        </p>
                      ) : (
                        <button
                          type="button"
                          className="text-[10px] font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
                          onClick={() => {
                            setAssignFor(card);
                            setAssigneeId(teamOptions[0]?.id || '');
                          }}
                        >
                          Assign staff
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {team?.orgRole === 'ADMIN' && audit.length > 0 && (
          <section className="rounded-2xl border border-[#E8DFD4] dark:border-elevated bg-card p-5">
            <h2 className="text-sm font-semibold mb-3">Recent audit log</h2>
            <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
              {audit.map((log) => (
                <div key={log.id} className="flex justify-between gap-2 border-b border-[#F1F5F9] dark:border-elevated py-1.5">
                  <span>
                    <span className="font-semibold">{log.actor?.fullName || '—'}</span>
                    {' · '}
                    {log.action}
                    {log.entityType ? ` · ${log.entityType}` : ''}
                  </span>
                  <span className="text-[#94A3B8] shrink-0">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

      {assignFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setAssignFor(null)} role="presentation">
          <div
            className="bg-card rounded-2xl p-5 w-full max-w-sm border border-[#E8DFD4] dark:border-elevated"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
          >
            <h3 className="font-semibold mb-1">Assign follow-up</h3>
            <p className="text-xs text-[#94A3B8] mb-3">{assignFor.fullName}</p>
            <label className="text-xs font-semibold block mb-1">Staff</label>
            <Select value={assigneeId} onValueChange={setAssigneeId}>
              <SelectTrigger className="w-full mb-3">
                <SelectValue placeholder="Select assignee" />
              </SelectTrigger>
              <SelectContent>
                {teamOptions.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <label className="text-xs font-semibold block mb-1">Due date (optional)</label>
            <input
              type="date"
              className="w-full h-10 rounded-xl border border-[#E8DFD4] dark:border-border bg-transparent px-3 text-sm mb-4"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
            />
            <div className="flex gap-2">
              <button type="button" className="flex-1 h-10 rounded-xl border text-sm" onClick={() => setAssignFor(null)}>Cancel</button>
              <button type="button" className="flex-1 h-10 rounded-xl bg-[#6B1428] text-white text-sm font-semibold" onClick={saveAssign}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
