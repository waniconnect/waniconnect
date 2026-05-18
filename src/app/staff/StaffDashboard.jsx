import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, Trash2, SendHorizontal, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { bulkSignupByStaff } from '../../services/staffService';
import {
  PROFILE_FOR_OPTIONS,
  CREATOR_RELATION_OPTIONS,
  GENDER_OPTIONS,
} from '../../config/constants';

const MAX_ROWS = 10;

function createEmptyRow() {
  return {
    profileFor: '',
    profileForOther: '',
    password: '',

    // Candidate section
    name: '',
    phone: '',
    email: '',
    gender: '',
    dob: '',

    // Creator section
    creatorName: '',
    creatorPhone: '',
    creatorEmail: '',
    creatorGender: '',
    creatorRelation: '',
  };
}

function sanitizePhone(value) {
  return (value || '').replace(/\D/g, '').slice(0, 10);
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((value || '').trim());
}

function isValidPhone(value) {
  return sanitizePhone(value).length === 10;
}

function dobMaxForGender(gender) {
  const minAge = gender === 'Female' ? 18 : 21;
  const now = new Date();
  const d = new Date(now.getFullYear() - minAge, now.getMonth(), now.getDate());
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function rowToPayload(row) {
  const profileFor = row.profileFor;
  const isSelf = profileFor === 'Self';

  const payload = {
    creatorName: isSelf ? undefined : row.creatorName.trim(),
    creatorPhone: isSelf ? undefined : sanitizePhone(row.creatorPhone),
    creatorEmail: isSelf ? undefined : row.creatorEmail.trim().toLowerCase(),
    creatorGender: isSelf ? undefined : (row.creatorGender || undefined),
    creatorRelation: isSelf ? undefined : (row.creatorRelation || undefined),
    password: row.password,
    profileFor,
    profileForOther: profileFor === 'Other' ? row.profileForOther.trim() : undefined,
    name: row.name.trim() || undefined,
    phone: row.phone ? sanitizePhone(row.phone) : undefined,
    email: row.email ? row.email.trim().toLowerCase() : undefined,
    gender: row.gender || undefined,
    dob: row.dob || undefined,
  };

  return payload;
}

function validateRow(row) {
  const profileFor = row.profileFor;

  if (!profileFor) return 'Please select who the profile is for';

  if (!row.password || row.password.length < 8) return 'Password must be at least 8 characters';
  if (profileFor === 'Other' && !row.profileForOther.trim()) return 'Profile-for other value is required';

  if (profileFor === 'Self') {
    if (!row.name.trim()) return 'Candidate name is required for Self flow';
    if (!row.email.trim()) return 'Candidate email is required for Self flow';
    if (!isValidEmail(row.email)) return 'Candidate email is invalid';
    if (!isValidPhone(row.phone)) return 'Candidate phone must be 10 digits for Self flow';
  }

  if (profileFor !== 'Self') {
    if (!row.creatorName.trim()) return 'Creator name is required for non-self flow';
    if (!isValidPhone(row.creatorPhone)) return 'Creator phone must be 10 digits';
    if (!row.creatorEmail.trim()) return 'Creator email is required for non-self flow';
    if (!isValidEmail(row.creatorEmail)) return 'Creator email is invalid';
    if ((row.creatorEmail || '').trim().toLowerCase() === (row.email || '').trim().toLowerCase()) {
      return 'Creator and candidate email addresses must be different';
    }
    if (sanitizePhone(row.creatorPhone) === sanitizePhone(row.phone)) {
      return 'Creator and candidate phone numbers must be different';
    }
    if (!row.creatorRelation) return 'Creator relation is required for non-self flow';
  }

  return '';
}

export function StaffDashboardScreen() {
  const navigate = useNavigate();
  const { logout, user } = useAuthContext();
  const [rows, setRows] = useState([createEmptyRow()]);
  const [submitting, setSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [results, setResults] = useState(null);

  const canAddRow = rows.length < MAX_ROWS;

  const summary = useMemo(() => {
    const withErrors = rows
      .map((row, index) => ({ index, error: validateRow(row) }))
      .filter((item) => item.error);
    return {
      invalidCount: withErrors.length,
      errors: withErrors,
    };
  }, [rows]);

  const updateRow = (index, field, value) => {
    setRows((prev) => prev.map((row, i) => {
      if (i !== index) return row;
      const updated = { ...row, [field]: value };

      if (field === 'profileFor') {
        if (value !== 'Other') {
          updated.profileForOther = '';
        }
        const genderByRelation = {
          Son: 'Male',
          Brother: 'Male',
          Daughter: 'Female',
          Sister: 'Female',
        };
        if (genderByRelation[value]) {
          updated.gender = genderByRelation[value];
        }
      }

      return updated;
    }));
  };

  const addRow = () => {
    if (!canAddRow) return;
    setRows((prev) => [...prev, createEmptyRow()]);
  };

  const removeRow = (index) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  const resetRows = () => {
    setRows([createEmptyRow()]);
    setResults(null);
    setGlobalError('');
  };

  const onSubmit = async () => {
    setGlobalError('');
    setResults(null);

    if (summary.invalidCount > 0) {
      setGlobalError(`Please fix ${summary.invalidCount} row(s) before submitting.`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = rows.map(rowToPayload);
      const response = await bulkSignupByStaff(payload);
      setResults(response);
    } catch (error) {
      const message = error?.response?.data?.message || 'Bulk signup failed';
      setGlobalError(typeof message === 'string' ? message : 'Bulk signup failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/staff/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#0F172A] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-5">
        <header className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-[#2563EB] uppercase">Staff Workspace</p>
              <h1 className="text-2xl font-bold mt-1">Bulk Step-1 Signup</h1>
              <p className="text-sm text-[#475569] mt-1">
                Create Self candidates and creator-candidate pairs using exact Signup Step-1 fields. Max {MAX_ROWS} rows per batch.
              </p>
              <p className="text-xs text-[#64748B] mt-2">Signed in as: {user?.email || user?.fullName || 'Staff user'}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetRows}
                className="h-10 px-3 rounded-xl border border-[#CBD5E1] text-sm font-medium hover:bg-[#F8FAFC] inline-flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Reset
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="h-10 px-3 rounded-xl border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold">Batch Rows</h2>
              <p className="text-xs text-[#64748B]">Rows: {rows.length}/{MAX_ROWS}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!canAddRow}
                onClick={addRow}
                className="h-9 px-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Row
              </button>
            </div>
          </div>

          {globalError && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{globalError}</div>}

          <div className="space-y-4">
            {rows.map((row, index) => {
              const rowError = validateRow(row);
              const isSelf = row.profileFor === 'Self';
              return (
                <div key={index} className="rounded-2xl border border-[#E2E8F0] p-4 bg-[#FAFCFF]">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <p className="text-sm font-semibold">Row {index + 1}</p>
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      disabled={rows.length === 1}
                      className="h-8 px-2.5 rounded-lg border border-red-200 text-red-700 text-xs font-medium disabled:opacity-50 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove
                    </button>
                  </div>

                  {!row.profileFor && (
                    <div className="rounded-xl border border-[#DDD6FE] bg-[linear-gradient(135deg,#FCFBFF_0%,#F5F3FF_100%)] p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6C5CE7]">Step 1</p>
                      <p className="text-sm font-semibold text-[#1A1A1A] mt-1">Who is this profile being created for?</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
                        {PROFILE_FOR_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => updateRow(index, 'profileFor', opt)}
                            className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:border-[#6C5CE7]"
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {row.profileFor && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                        <p className="text-xs text-[#6B7280]">Selected flow</p>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-[#111827]">{row.profileFor === 'Other' ? (row.profileForOther || 'Other') : row.profileFor}</p>
                          <button
                            type="button"
                            onClick={() => updateRow(index, 'profileFor', '')}
                            className="text-xs font-semibold text-[#6C5CE7]"
                          >
                            Change
                          </button>
                        </div>
                        {row.profileFor === 'Other' && (
                          <input
                            className="mt-2 w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm"
                            placeholder="Specify relation"
                            value={row.profileForOther}
                            onChange={(e) => updateRow(index, 'profileForOther', e.target.value)}
                          />
                        )}
                      </div>

                      {!isSelf && (
                        <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3 space-y-2">
                          <p className="text-xs font-bold text-[#1D4ED8] uppercase">Creator Details (Compulsory)</p>
                          <input className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm" placeholder="Creator full name" value={row.creatorName} onChange={(e) => updateRow(index, 'creatorName', e.target.value)} />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm" placeholder="Creator phone" value={row.creatorPhone} onChange={(e) => updateRow(index, 'creatorPhone', e.target.value)} />
                            <input className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm" placeholder="Creator email" value={row.creatorEmail} onChange={(e) => updateRow(index, 'creatorEmail', e.target.value)} />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm bg-white" value={row.creatorGender} onChange={(e) => updateRow(index, 'creatorGender', e.target.value)}>
                              <option value="">Creator gender</option>
                              {GENDER_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                            <select className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm bg-white" value={row.creatorRelation} onChange={(e) => updateRow(index, 'creatorRelation', e.target.value)}>
                              <option value="">Creator relation to candidate</option>
                              {CREATOR_RELATION_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                          </div>
                        </div>
                      )}

                      <div className="rounded-xl border border-[#E9D5FF] bg-[#FAF5FF] p-3 space-y-2">
                        <p className="text-xs font-bold text-[#7E22CE] uppercase">
                          Candidate Details {isSelf ? '(Compulsory)' : '(Optional in bulk)'}
                        </p>
                        <input className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm" placeholder="Candidate full name" value={row.name} onChange={(e) => updateRow(index, 'name', e.target.value)} />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm" placeholder={`Candidate phone${isSelf ? ' (required)' : ''}`} value={row.phone} onChange={(e) => updateRow(index, 'phone', e.target.value)} />
                          <input className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm" placeholder={`Candidate email${isSelf ? ' (required)' : ''}`} value={row.email} onChange={(e) => updateRow(index, 'email', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm bg-white" value={row.gender} onChange={(e) => updateRow(index, 'gender', e.target.value)}>
                            <option value="">Candidate gender</option>
                            {GENDER_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                          </select>
                          <input
                            className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm"
                            type="date"
                            value={row.dob}
                            max={dobMaxForGender(row.gender || 'Male')}
                            onChange={(e) => updateRow(index, 'dob', e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E5E7EB] bg-white p-3">
                        <p className="text-xs text-[#6B7280]">Password</p>
                        <input
                          className="mt-2 w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm"
                          placeholder={isSelf ? 'Candidate password (required)' : 'Creator password (required)'}
                          type="password"
                          value={row.password}
                          onChange={(e) => updateRow(index, 'password', e.target.value)}
                        />
                      </div>
                    </div>
                  )}

                  {rowError && <p className="text-xs text-red-600 mt-2">Validation: {rowError}</p>}
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={submitting || rows.length === 0}
              onClick={onSubmit}
              className="h-11 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0d615b] text-white font-semibold disabled:opacity-60 inline-flex items-center gap-2"
            >
              <SendHorizontal className="w-4 h-4" />
              {submitting ? 'Submitting...' : `Submit ${rows.length} row(s)`}
            </button>
          </div>
        </section>

        {results && (
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Batch Result</h2>
            <p className="text-sm text-[#475569] mt-1">
              Created: <span className="font-semibold text-emerald-700">{results.created}</span> | Failed: <span className="font-semibold text-red-700">{results.failed}</span>
            </p>
            <div className="mt-3 space-y-2">
              {(results.results || []).map((item) => (
                <div key={`${item.index}-${item.status}`} className="rounded-xl border border-[#E2E8F0] p-3 flex items-start gap-2">
                  {item.status === 'created' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 mt-0.5" />
                  )}
                  <div className="text-sm">
                    <p className="font-medium">Row {item.index + 1}: {item.status}</p>
                    {item.status === 'created' ? (
                      <p className="text-[#475569]">
                        Creator ID: {item.creatorUserId} | Profile ID: {item.profileId}
                      </p>
                    ) : (
                      <p className="text-red-700">{item.error || 'Unknown error'}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
