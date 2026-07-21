import { useEffect, useState } from 'react';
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
} from 'lucide-react';
import {
  getReferralProfile,
  requestEditPermission,
  addReferralNote,
  updateReferralCrmStatus,
  requestAdopt,
} from '../../services/communityService';
import { formatFullLocation, formatMoney, formatPersonName } from '../../config/constants';
import { useCommunityLayout } from './communityLayoutContext';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../components/ui/select';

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
    <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E8DFD4] dark:border-[#2a2e3d] shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3 bg-[#FDF8F3] dark:bg-[#141824] border-b border-[#E8DFD4] dark:border-[#2a2e3d]">
        <Icon className="w-4 h-4 text-[#6B1428] dark:text-[#E8D5A3]" />
        <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, value }) {
  if (!value && value !== 0) return null;
  return (
    <div>
      <p className="text-xs text-[#94A3B8] font-medium">{label}</p>
      <p className="text-sm text-[#0F172A] dark:text-[#E8EAED] mt-0.5">{value}</p>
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
  const { setHeaderMeta } = useCommunityLayout();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [editPermission, setEditPermission] = useState(null);
  const [notes, setNotes] = useState([]);
  const [noteBody, setNoteBody] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [crmStatus, setCrmStatus] = useState('NEW');
  const [savingStatus, setSavingStatus] = useState(false);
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

  const reload = () => {
    setLoading(true);
    return getReferralProfile(id)
      .then((data) => {
        setProfile(data.profile || data);
        setEditPermission(data.editPermission || null);
        setNotes(data.notes || []);
        setCrmStatus(data.crmStatus || 'NEW');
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
      })
      .catch(() => toast.error('Failed to load profile'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getReferralProfile(id)
      .then((data) => {
        if (cancelled) return;
        setProfile(data.profile || data);
        setEditPermission(data.editPermission || null);
        setNotes(data.notes || []);
        setCrmStatus(data.crmStatus || 'NEW');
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
      })
      .catch(() => {
        if (!cancelled) toast.error('Failed to load profile');
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  useEffect(() => {
    if (!profile) {
      setHeaderMeta(null);
      return undefined;
    }
    const name = profile.fullName || profile.name || 'Referral profile';
    setHeaderMeta({ title: name, subtitle: 'Biodata · notes · CRM status' });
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-6 h-6 text-[#6B1428] dark:text-[#E8D5A3] animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-24">
        <p className="text-[#475569] dark:text-[#94A3B8]">Profile not found or outside your network.</p>
        <button
          type="button"
          onClick={() => navigate('/community')}
          className="h-10 px-4 rounded-xl bg-[#6B1428] text-white text-sm font-semibold"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const p = profile;
  const age = p.dob || p.candidateDateOfBirth
    ? Math.floor((Date.now() - new Date(p.dob || p.candidateDateOfBirth).getTime()) / 31557600000)
    : null;

  return (
    <div className="w-full max-w-5xl mx-auto space-y-5 text-[#0F172A] dark:text-[#E8EAED]">
        <div className="flex items-center justify-end gap-2 flex-wrap">
            {meta.canRequestEdit ? (
              editPermission?.status === 'APPROVED' ? (
                <button
                  type="button"
                  onClick={() => navigate(`/community/profile/${id}/edit`)}
                  className="h-9 px-4 rounded-xl bg-[#6B1428] hover:bg-[#4A0D1C] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              ) : editPermission ? (
                <PermissionBadge status={editPermission.status} />
              ) : (
                <button
                  type="button"
                  onClick={handleRequestEdit}
                  disabled={requesting}
                  className="h-9 px-4 rounded-xl bg-[#6B1428] hover:bg-[#4A0D1C] text-white text-sm font-semibold disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors"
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
                className="h-9 px-4 rounded-xl border border-[#6B1428] text-[#6B1428] dark:border-[#E8D5A3] dark:text-[#E8D5A3] text-sm font-semibold disabled:opacity-60"
              >
                Request adopt
              </button>
            ) : (
              <span className="text-xs text-[#94A3B8] max-w-[200px] text-right">
                View + notes only — referred by another community
              </span>
            )}
        </div>

        <div className="bg-white dark:bg-[#1c1f2e] rounded-2xl border border-[#E8DFD4] dark:border-[#2a2e3d] shadow-sm p-5">
          <div className="flex items-center gap-4">
            {p.photos?.[0]?.url || p.photos?.[0] ? (
              <img
                src={p.photos[0]?.url || p.photos[0]}
                alt={p.name || p.candidateFullName}
                className="w-20 h-20 rounded-2xl object-cover border border-[#E8DFD4] dark:border-[#3d4260]"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-[#6B142812] dark:bg-[#E8D5A325] border border-[#6B142825] flex items-center justify-center">
                <User className="w-8 h-8 text-[#6B1428] dark:text-[#E8D5A3]" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-bold">{p.name || p.candidateFullName || p.fullName || '—'}</h1>
              {meta.originManager && (
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
                  <Building2 className="w-3.5 h-3.5" />
                  Brought by {meta.originManager.groupName}
                  {!meta.isOwnReferral && ' · permanent attribution'}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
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
                <p className="text-xs text-[#94A3B8] mt-1">{p.gender || p.candidateGender}</p>
              )}
            </div>
          </div>
          {p.about && (
            <p className="mt-4 text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed border-t border-[#F1F5F9] dark:border-[#2a2e3d] pt-4">
              {p.about}
            </p>
          )}
          {meta.contactHidden && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
              Phone and email are hidden. Only the originating community manager can see contact details.
            </p>
          )}
        </div>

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
              <span className="block text-xs text-[#94A3B8] mt-1 font-normal">
                Only the originating manager can change status
              </span>
            </p>
          )}
        </Section>

        <Section icon={StickyNote} title="Manager notes">
          <form onSubmit={handleAddNote} className="space-y-2 mb-4">
            <textarea
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Internal note (visible to network managers, not the candidate)"
              className="w-full rounded-xl border border-[#E8DFD4] dark:border-[#3d4260] bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#6B1428]/25"
            />
            <button
              type="submit"
              disabled={savingNote || !noteBody.trim()}
              className="h-9 px-4 rounded-xl bg-[#6B1428] text-white text-sm font-semibold disabled:opacity-60"
            >
              {savingNote ? 'Saving…' : 'Add note'}
            </button>
          </form>
          <div className="space-y-2">
            {notes.length === 0 && (
              <p className="text-sm text-[#94A3B8]">No notes yet</p>
            )}
            {notes.map((n) => (
              <div key={n.id} className="rounded-xl border border-[#E8DFD4] dark:border-[#2a2e3d] p-3">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8] mb-1">
                  <span className="font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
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
            <Field label="Native Place" value={p.nativePlace} />
            <Field label="Date of Birth" value={(p.dob || p.candidateDateOfBirth) ? new Date(p.dob || p.candidateDateOfBirth).toLocaleDateString('en-IN') : null} />
            <Field label="Religion" value={p.religion} />
            <Field label="Mother Tongue" value={p.motherTongue} />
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
            <Field label="Complexion" value={p.complexion} />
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
              <p className="text-xs text-[#94A3B8] font-medium">Education</p>
              {p.educations.map((edu, i) => (
                <div key={i} className="rounded-xl border border-[#E8DFD4] dark:border-[#2a2e3d] p-3 text-sm">
                  <div className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#6B1428] dark:text-[#E8D5A3]" />
                    <span className="font-medium">{edu.degree || edu.level}</span>
                  </div>
                  {edu.institution && <p className="text-[#475569] dark:text-[#94A3B8] mt-0.5">{edu.institution}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section icon={UsersRound} title="Family Details">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <Field label="Father's Name" value={formatPersonName(p.fatherTitle, p.fatherName, p.fatherIsDeceased)} />
            <Field label="Father's Occupation" value={p.fatherOccupation} />
            <Field label="Mother's Name" value={formatPersonName(p.motherTitle, p.motherName, p.motherIsDeceased)} />
            <Field label="Mother's Occupation" value={p.motherOccupation} />
            <Field label="Siblings" value={p.siblings} />
            <Field label="Family Type" value={p.familyType} />
            <Field label="Family Status" value={p.familyStatus} />
          </div>
        </Section>

        {p.foodPreferences && (
          <Section icon={UtensilsCrossed} title="Food Preferences">
            <p className="text-sm text-[#475569] dark:text-[#94A3B8]">{p.foodPreferences}</p>
          </Section>
        )}
    </div>
  );
}
