import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import toast from 'react-hot-toast';
import {
  User,
  MapPin,
  Heart,
  Briefcase,
  GraduationCap,
  UsersRound,
  Ruler,
  UtensilsCrossed,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Pencil,
  StickyNote,
  Building2,
  History,
  MessageCircle,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import {
  getReferralProfile,
  requestEditPermission,
  addReferralNote,
  updateReferralCrmStatus,
  requestAdopt,
  escalateCommunityReferral,
  getProfileShareLink,
} from '../../services/communityService';
import { formatFullLocation, formatMoney, formatPersonName } from '../../config/constants';
import { useCommunityLayout } from './communityLayoutContext';
import {
  PARTNER_LIFECYCLE_ORDER,
  lifecycleLabel,
  buildWhatsAppShareText,
} from './communityPartnerLifecycle';
import { whatsappShareUrl, formatPartnerDate } from './communityPartnerUi';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';
import { CommunityProfileSkeleton } from './CommunitySkeletons';
import { CommunityEmptyState } from './CommunityEmptyState';
import { CommunityMobileStickyBar } from './CommunityMobileStickyBar';

const CRM_STATUSES = [
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'PROFILE_IN_PROGRESS', label: 'Profile in progress' },
  { value: 'READY_TO_MATCH', label: 'Ready to match' },
  { value: 'ON_HOLD', label: 'On hold' },
  { value: 'CLOSED', label: 'Closed' },
];

function Section({ icon: Icon, title, children }) {
  return (
    <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 bg-muted/40 border-b border-border">
        <Icon className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div>
      <p className="text-xs text-muted-foreground font-medium">{label}</p>
      <p className="text-sm text-foreground mt-0.5">{value}</p>
    </div>
  );
}

function PermissionBadge({ status }) {
  const map = {
    PENDING: { bg: 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800', text: 'text-amber-700 dark:text-amber-400', icon: Clock, label: 'Permission Pending' },
    APPROVED: { bg: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-400', icon: ShieldCheck, label: 'Edit Approved' },
    DENIED: { bg: 'bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800', text: 'text-red-700 dark:text-red-400', icon: ShieldAlert, label: 'Edit Denied' },
  };
  const cfg = map[status] || map.PENDING;
  const BadgeIcon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
      <BadgeIcon className="w-3.5 h-3.5" />
      {cfg.label}
    </span>
  );
}

export function CommunityProfileViewScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { setHeaderMeta, online } = useCommunityLayout();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [editPermission, setEditPermission] = useState(null);
  const [notes, setNotes] = useState([]);
  const [noteBody, setNoteBody] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [crmStatus, setCrmStatus] = useState('NEW');
  const [savingStatus, setSavingStatus] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [attributionLineage, setAttributionLineage] = useState([]);
  const [historyTimeline, setHistoryTimeline] = useState([]);
  const [lifecycleStage, setLifecycleStage] = useState(null);
  const [waniConnectStatus, setWaniConnectStatus] = useState(null);
  const [sourceAttribution, setSourceAttribution] = useState(null);
  const [meta, setMeta] = useState({
    isOwnReferral: true,
    canRequestEdit: true,
    canUpdateCrmStatus: true,
    canRequestAdopt: false,
    contactHidden: false,
    adopted: false,
    adoptRequest: null,
    originManager: null,
  });

  const applyProfilePayload = useCallback((data) => {
    setProfile(data.profile || data);
    setEditPermission(data.editPermission || null);
    setNotes(data.notes || []);
    setCrmStatus(data.crmStatus || 'NEW');
    setAttributionLineage(data.attributionLineage || []);
    setHistoryTimeline(data.historyTimeline || []);
    setLifecycleStage(data.lifecycleStage || null);
    setWaniConnectStatus(data.waniConnectStatus || null);
    setSourceAttribution(data.sourceAttribution || null);
    setMeta({
      isOwnReferral: data.isOwnReferral !== false,
      canRequestEdit: Boolean(data.canRequestEdit),
      canUpdateCrmStatus: Boolean(data.canUpdateCrmStatus),
      canRequestAdopt: Boolean(data.canRequestAdopt),
      contactHidden: Boolean(data.contactHidden),
      adopted: Boolean(data.adopted),
      adoptRequest: data.adoptRequest || null,
      originManager: data.originManager || null,
    });
  }, []);

  const reload = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    return getReferralProfile(id)
      .then(applyProfilePayload)
      .catch(() => {
        setLoadError(true);
        toast.error('Failed to load profile');
      })
      .finally(() => setLoading(false));
  }, [id, applyProfilePayload]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getReferralProfile(id)
      .then((data) => {
        if (cancelled) return;
        applyProfilePayload(data);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
          toast.error('Failed to load profile');
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, applyProfilePayload]);

  useEffect(() => {
    if (!profile) {
      setHeaderMeta(null);
      return undefined;
    }
    const name = profile.fullName || profile.name || 'Referral profile';
    setHeaderMeta({ title: name });
    return () => setHeaderMeta(null);
  }, [profile, setHeaderMeta]);

  const handleRequestEdit = async () => {
    if (!meta.canRequestEdit) {
      toast.error('You can only request edit on profiles your community referred');
      return;
    }
    setRequesting(true);
    try {
      const result = await requestEditPermission(id);
      setEditPermission(result.permission || { status: 'PENDING' });
      toast.success('Edit permission requested');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to request permission');
    } finally {
      setRequesting(false);
    }
  };

  const handleRequestAdopt = async () => {
    setRequesting(true);
    try {
      await requestAdopt(id);
      toast.success('Adopt request sent to the candidate');
      reload();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to request adopt');
    } finally {
      setRequesting(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    setSavingNote(true);
    try {
      const note = await addReferralNote(id, noteBody.trim());
      setNotes((prev) => [note, ...prev]);
      setNoteBody('');
      toast.success('Note added');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to add note');
    } finally {
      setSavingNote(false);
    }
  };

  const handleCrmStatus = async (value) => {
    if (!meta.canUpdateCrmStatus) return;
    setSavingStatus(true);
    try {
      await updateReferralCrmStatus(id, value);
      setCrmStatus(value);
      toast.success('Status updated');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
      reload();
    } finally {
      setSavingStatus(false);
    }
  };

  const handleEscalate = async () => {
    const note = window.prompt('Escalation note for admin moderation team');
    if (note == null) return;
    setEscalating(true);
    try {
      await escalateCommunityReferral(id, { severity: 'MEDIUM', reasonCategory: 'MANUAL', note });
      toast.success('Escalation sent to admin team');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to escalate referral');
    } finally {
      setEscalating(false);
    }
  };

  const shareProfileOnWhatsApp = async () => {
    try {
      const linkData = await getProfileShareLink(id);
      const path = linkData.path?.startsWith('http')
        ? linkData.path
        : `${window.location.origin}${linkData.path || `/community/profile/${id}`}`;
      const name = profile?.candidateFullName || profile?.fullName || 'this profile';
      const text = buildWhatsAppShareText({
        type: 'profile',
        communityName: sourceAttribution?.communityName || meta.originManager?.groupName,
        candidateName: name,
        link: path,
      });
      window.open(whatsappShareUrl(text), '_blank', 'noopener,noreferrer');
    } catch {
      toast.error('Could not create share link');
    }
  };

  if (loading) {
    return <CommunityProfileSkeleton />;
  }

  if (loadError || !profile) {
    return (
      <CommunityEmptyState
        icon={User}
        title={loadError ? 'Could not load profile' : 'Profile not found'}
        description={
          loadError
            ? (online ? 'This referral may be outside your network or temporarily unavailable.' : 'You appear to be offline.')
            : 'Profile not found or outside your network.'
        }
        actionLabel={loadError ? 'Retry' : 'Back to dashboard'}
        onAction={() => (loadError ? reload() : navigate('/community'))}
        offline={!online}
      />
    );
  }

  const p = profile;
  const age = p.dob || p.candidateDateOfBirth
    ? Math.floor((Date.now() - new Date(p.dob || p.candidateDateOfBirth).getTime()) / 31557600000)
    : null;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 text-foreground">
        <div className="hidden lg:flex items-center justify-end gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleEscalate}
              disabled={escalating}
              className="h-9 px-4 rounded-xl border border-amber-300 text-amber-700 dark:text-amber-400 text-sm font-semibold disabled:opacity-60"
            >
              {escalating ? 'Escalating…' : 'Escalate'}
            </button>
            {meta.canRequestEdit ? (
              editPermission?.status === 'APPROVED' ? (
                <span className="h-9 px-4 rounded-xl bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-sm font-semibold inline-flex items-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5" />
                  Edit approved
                </span>
              ) : editPermission ? (
                <PermissionBadge status={editPermission.status} />
              ) : (
                <button
                  type="button"
                  onClick={handleRequestEdit}
                  disabled={requesting}
                  className="h-9 px-4 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors"
                >
                  {requesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  Request Edit Permission
                </button>
              )
            ) : meta.adopted ? (
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Adopted (contact unlocked)</span>
            ) : meta.adoptRequest?.status === 'PENDING' ? (
              <span className="text-xs font-semibold text-amber-700">Adopt pending candidate approval</span>
            ) : meta.canRequestAdopt ? (
              <button
                type="button"
                onClick={handleRequestAdopt}
                disabled={requesting}
                className="h-9 px-4 rounded-xl border border-primary text-primary text-sm font-semibold disabled:opacity-60"
              >
                Request adopt
              </button>
            ) : (
              <span className="text-xs text-muted-foreground max-w-[200px] text-right">
                View + notes only — referred by another community
              </span>
            )}
        </div>

        <div className="bg-card rounded-2xl border border-border shadow-sm p-5">
          <div className="flex items-center gap-4">
            {p.photos?.[0]?.url || p.photos?.[0] ? (
              <img
                src={p.photos[0]?.url || p.photos[0]}
                alt={p.name || p.candidateFullName}
                className="w-20 h-20 rounded-2xl object-cover border border-border"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <User className="w-8 h-8 text-primary" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-bold">{p.name || p.candidateFullName || p.fullName || '—'}</h1>
              {meta.originManager && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <Building2 className="w-3.5 h-3.5" />
                  Brought by {meta.originManager.groupName}
                  {!meta.isOwnReferral && ' · permanent attribution'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
                {age && <span>{age} years</span>}
                {age && (p.currentCity || p.currentCountry) && <span>·</span>}
                {(p.currentCity || p.currentCountry || p.currentState) && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {formatFullLocation({
                      city: p.currentCity, cityOther: p.currentCityOther,
                      state: p.currentState, stateOther: p.currentStateOther,
                      country: p.currentCountry, countryOther: p.currentCountryOther,
                    })}
                  </span>
                )}
              </div>
              {(p.gender || p.candidateGender) && (
                <p className="text-xs text-muted-foreground mt-1">{p.gender || p.candidateGender}</p>
              )}
            </div>
          </div>
          {p.about && (
            <p className="mt-4 text-sm text-muted-foreground leading-relaxed border-t border-border pt-4">
              {p.about}
            </p>
          )}
          {meta.contactHidden && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
              Phone and email are hidden. Only the originating community manager can see contact details.
            </p>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <Section icon={Building2} title="Source & ownership">
            <dl className="grid gap-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Source</dt>
                <dd className="font-semibold text-primary">
                  {sourceAttribution?.communityName || meta.originManager?.groupName || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Added by</dt>
                <dd>{sourceAttribution?.addedBy || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Added</dt>
                <dd>{formatPartnerDate(sourceAttribution?.addedAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Lifecycle</dt>
                <dd className="font-medium">{lifecycleLabel(lifecycleStage)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={shareProfileOnWhatsApp}
              className="mt-4 h-9 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Share on WhatsApp
            </button>
          </Section>

          <Section icon={ShieldCheck} title="Wani Connect status">
            <ul className="space-y-2 text-sm">
              {[
                { ok: waniConnectStatus?.profileCreated, label: 'Profile created' },
                { ok: waniConnectStatus?.contactVerified, label: 'Contact verified' },
                { ok: waniConnectStatus?.profileVerified, label: 'Profile verified' },
                { ok: waniConnectStatus?.availableForMatchmaking, label: 'Available for matchmaking' },
              ].map(({ ok, label }) => (
                <li key={label} className="flex items-center gap-2">
                  {ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span className={ok ? 'font-medium' : 'text-muted-foreground'}>{label}</span>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        {lifecycleStage && (
          <Section icon={History} title="Profile lifecycle">
            <div className="flex flex-wrap gap-1.5">
              {PARTNER_LIFECYCLE_ORDER.map((stage) => {
                const idx = PARTNER_LIFECYCLE_ORDER.indexOf(lifecycleStage);
                const stageIdx = PARTNER_LIFECYCLE_ORDER.indexOf(stage);
                const done = stageIdx <= idx;
                return (
                  <span
                    key={stage}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold ${
                      stage === lifecycleStage
                        ? 'bg-primary text-primary-foreground'
                        : done
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {lifecycleLabel(stage)}
                  </span>
                );
              })}
            </div>
          </Section>
        )}

        <Section icon={Clock} title="CRM status">
          {meta.canUpdateCrmStatus ? (
            <Select value={crmStatus} onValueChange={handleCrmStatus} disabled={savingStatus}>
              <SelectTrigger className="w-full sm:w-[280px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CRM_STATUSES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm font-medium">
              {CRM_STATUSES.find((s) => s.value === crmStatus)?.label || crmStatus}
              <span className="block text-xs text-muted-foreground mt-1 font-normal">
                Only the originating manager can change status
              </span>
            </p>
          )}
        </Section>

        {(historyTimeline.length > 0 || attributionLineage.length > 0) && (
          <Section icon={History} title="Referral history">
            <ul className="space-y-2">
              {(historyTimeline.length > 0 ? historyTimeline : attributionLineage.map((entry) => ({
                id: entry.id,
                kind: 'attribution',
                title: (entry.eventType || '').replace(/_/g, ' ').toLowerCase(),
                actorLabel: entry.communityManager?.groupName,
                createdAt: entry.createdAt,
                description: entry.referralSlug ? `/join/${entry.referralSlug}` : null,
                meta: { source: entry.source },
              }))).map((entry) => (
                <li key={entry.id} className="rounded-xl border border-border px-3 py-2.5 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium capitalize">{entry.title}</p>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground shrink-0">
                      {entry.kind || 'event'}
                    </span>
                  </div>
                  {entry.description ? (
                    <p className="text-xs text-muted-foreground mt-0.5 whitespace-pre-wrap">{entry.description}</p>
                  ) : null}
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {entry.actorLabel ? `${entry.actorLabel} · ` : ''}
                    {entry.createdAt
                      ? new Date(entry.createdAt).toLocaleString('en-IN')
                      : '—'}
                    {entry.meta?.source ? ` · ${String(entry.meta.source).replace(/_/g, ' ')}` : ''}
                    {entry.meta?.crmStatus ? ` · ${String(entry.meta.crmStatus).replace(/_/g, ' ')}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section icon={StickyNote} title="Manager notes">
          <form onSubmit={handleAddNote} className="space-y-2 mb-4">
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Internal note (visible to network managers, not the candidate)"
              className="w-full rounded-xl border border-border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/25"
            />
            <button
              type="submit"
              disabled={savingNote || !noteBody.trim()}
              className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60"
            >
              {savingNote ? 'Saving…' : 'Add note'}
            </button>
          </form>
          <div className="space-y-2">
            {notes.length === 0 && (
              <p className="text-sm text-muted-foreground">No notes yet</p>
            )}
            {notes.map((n) => (
              <div key={n.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground mb-1">
                  <span className="font-semibold text-primary">
                    {n.manager?.groupName || 'Manager'}
                    {n.isMine ? ' (you)' : ''}
                  </span>
                  <span>{n.createdAt ? new Date(n.createdAt).toLocaleString('en-IN') : ''}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{n.body}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section icon={Heart} title="Personal Details">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Community" value={p.community} />
            <Field label="Gotra" value={p.gotra} />
            <Field label="Marital Status" value={p.maritalStatus} />
            <Field label="Date of Birth" value={(p.dob || p.candidateDateOfBirth) ? new Date(p.dob || p.candidateDateOfBirth).toLocaleDateString('en-IN') : null} />
            <Field label="Manglik" value={p.manglik || p.manglikStatus} />
            <Field label="Blood Group" value={p.bloodGroup} />
            {!meta.contactHidden && (
              <>
                <Field label="Phone" value={p.candidatePhone || p.candidateUser?.phone} />
                <Field label="Email" value={p.candidateEmail || p.candidateUser?.email} />
              </>
            )}
          </div>
        </Section>

        <Section icon={Ruler} title="Physical & Lifestyle">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Height" value={p.height} />
            <Field label="Body Type" value={p.bodyType} />
            <Field label="Diet" value={p.diet} />
            <Field label="Disability" value={p.disability} />
          </div>
        </Section>

        <Section icon={Briefcase} title="Career & Education">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Occupation" value={p.occupation} />
            <Field label="Annual Income" value={formatMoney(p.annualIncome, p.annualIncomeCurrency)} />
            <Field label="Work Location" value={formatFullLocation({
              city: p.workCity, cityOther: p.workCityOther,
              state: p.workState, stateOther: p.workStateOther,
              country: p.workCountry, countryOther: p.workCountryOther,
            })} />
            <Field label="Company" value={p.company} />
          </div>
          {p.educations?.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-muted-foreground font-medium">Education</p>
              {p.educations.map((edu, i) => (
                <div key={i} className="rounded-xl border border-border p-3 text-sm">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-primary" />
                    <span className="font-medium">{edu.degree || edu.level}</span>
                  </div>
                  {edu.institution && <p className="text-muted-foreground mt-0.5">{edu.institution}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section icon={UsersRound} title="Family Details">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Father's Name" value={formatPersonName(p.fatherName, p.fatherIsDeceased)} />
            <Field label="Father's Occupation" value={p.fatherOccupation} />
            <Field label="Mother's Name" value={formatPersonName(p.motherName, p.motherIsDeceased)} />
            <Field label="Mother's Occupation" value={p.motherOccupation} />
            <Field label="Siblings" value={p.siblings} />
            <Field label="Family Type" value={p.familyType} />
            <Field label="Family Status" value={p.familyStatus} />
          </div>
        </Section>

        {p.foodPreferences && (
          <Section icon={UtensilsCrossed} title="Food Preferences">
            <p className="text-sm text-muted-foreground">{p.foodPreferences}</p>
          </Section>
        )}

      <CommunityMobileStickyBar>
        <button
          type="button"
          onClick={handleEscalate}
          disabled={escalating}
          className="h-11 px-3 rounded-xl border border-amber-300 text-amber-700 dark:text-amber-400 text-xs font-semibold disabled:opacity-60"
        >
          {escalating ? '…' : 'Escalate'}
        </button>
        {meta.canRequestEdit && !editPermission ? (
          <button
            type="button"
            onClick={handleRequestEdit}
            disabled={requesting}
            className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60"
          >
            {requesting ? 'Requesting…' : 'Request edit'}
          </button>
        ) : meta.canRequestAdopt ? (
          <button
            type="button"
            onClick={handleRequestAdopt}
            disabled={requesting}
            className="flex-1 h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60"
          >
            Request adopt
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/community')}
            className="flex-1 h-11 rounded-xl border border-border text-sm font-semibold"
          >
            Back to list
          </button>
        )}
      </CommunityMobileStickyBar>
    </div>
  );
}
