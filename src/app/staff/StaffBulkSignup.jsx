import { useMemo, useState } from 'react';
import { Plus, Trash2, SendHorizontal, RefreshCw, CheckCircle2, XCircle, Copy } from 'lucide-react';
import { bulkSignupByStaff } from '../../services/staffService';
import {
  PROFILE_FOR_OPTIONS,
  CREATOR_RELATION_OPTIONS,
  GENDER_OPTIONS,
} from '../../config/constants';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminError,
  AdminInput,
  AdminPageHeader,
  AdminSelect,
} from '../admin/adminUi';

const MAX_ROWS = 10;

function createEmptyRow() {
  return {
    profileFor: '',
    profileForOther: '',
    password: '',
    name: '',
    phone: '',
    email: '',
    gender: '',
    dob: '',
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

  return {
    creatorName: isSelf ? undefined : row.creatorName.trim(),
    creatorPhone: isSelf ? undefined : sanitizePhone(row.creatorPhone),
    creatorEmail: isSelf ? undefined : (row.creatorEmail.trim().toLowerCase() || undefined),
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
    if (row.creatorEmail.trim() && !isValidEmail(row.creatorEmail)) return 'Creator email is invalid';
    if ((row.creatorEmail || '').trim() && (row.email || '').trim()
      && (row.creatorEmail || '').trim().toLowerCase() === (row.email || '').trim().toLowerCase()) {
      return 'Creator and candidate email addresses must be different';
    }
    if (row.phone && sanitizePhone(row.creatorPhone) === sanitizePhone(row.phone)) {
      return 'Creator and candidate phone numbers must be different';
    }
    if (!row.creatorRelation) return 'Creator relation is required for non-self flow';
    if (row.email.trim() && !isValidEmail(row.email)) return 'Candidate email is invalid';
    if (row.phone && !isValidPhone(row.phone)) return 'Candidate phone must be 10 digits';
  }

  return '';
}

function SectionCard({ title, children }) {
  return (
    <div className="space-y-3 rounded-xl border border-[#E8DDD4] bg-[#FDF8F3] p-3 dark:border-border dark:bg-background">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#6B1428] dark:text-[#E8D5A3]">
        {title}
      </p>
      {children}
    </div>
  );
}

export function StaffBulkSignupScreen() {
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

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Bulk Step-1 Signup"
        description={`Create Self candidates and family-manager profiles. No OTP is sent at create. Phone and email stay unverified until the member logs in with OTP. Max ${MAX_ROWS} rows per batch.`}
        actions={(
          <AdminButton variant="secondary" onClick={resetRows}>
            <RefreshCw className="h-4 w-4" />
            Reset
          </AdminButton>
        )}
      />

      <AdminCard className="p-4">
        <p className="text-sm font-semibold text-[#6B1428] dark:text-[#E8D5A3]">
          Account is created, contacts stay unverified
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Staff does not send WhatsApp or email OTP, and does not mark phone or email as verified.</li>
          <li>Share the password so they can sign in. Phone+password works immediately.</li>
          <li>When they sign in with OTP the first time, that OTP marks the phone (or email) as verified.</li>
          <li>Family-manager rows create the creator login now. Candidate claim still uses the invite OTP if you add their WhatsApp.</li>
        </ul>
      </AdminCard>

      <AdminCard className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Batch rows</h2>
            <p className="text-xs text-muted-foreground">Rows: {rows.length}/{MAX_ROWS}</p>
          </div>
          <AdminButton disabled={!canAddRow} onClick={addRow}>
            <Plus className="h-4 w-4" /> Add row
          </AdminButton>
        </div>

        <AdminError message={globalError} />

        <div className="space-y-4">
          {rows.map((row, index) => {
            const rowError = validateRow(row);
            const isSelf = row.profileFor === 'Self';
            return (
              <div
                key={index}
                className="rounded-2xl border border-[#E8DDD4] bg-[#FDF8F3] p-4 dark:border-border dark:bg-background"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Row {index + 1}</p>
                  <AdminButton
                    variant="danger"
                    className="h-8 px-2.5 text-xs"
                    onClick={() => removeRow(index)}
                    disabled={rows.length === 1}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </AdminButton>
                </div>

                {!row.profileFor && (
                  <div className="rounded-xl border border-[#E8DDD4] bg-white p-4 dark:border-border dark:bg-card">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B1428] dark:text-[#E8D5A3]">
                      Step 1
                    </p>
                    <p className="mt-1 text-sm font-semibold">Who is this profile being created for?</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {PROFILE_FOR_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateRow(index, 'profileFor', opt)}
                          className="rounded-xl border border-[#E8DDD4] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:border-[#6B1428] hover:text-[#6B1428] dark:border-border dark:bg-background dark:text-foreground"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {row.profileFor && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-[#E8DDD4] bg-white p-3 dark:border-border dark:bg-card">
                      <p className="text-xs text-muted-foreground">Selected flow</p>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold">
                          {row.profileFor === 'Other' ? (row.profileForOther || 'Other') : row.profileFor}
                        </p>
                        <button
                          type="button"
                          onClick={() => updateRow(index, 'profileFor', '')}
                          className="text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
                        >
                          Change
                        </button>
                      </div>
                      {row.profileFor === 'Other' && (
                        <AdminInput
                          className="mt-2"
                          placeholder="Specify relation"
                          value={row.profileForOther}
                          onChange={(e) => updateRow(index, 'profileForOther', e.target.value)}
                        />
                      )}
                    </div>

                    {!isSelf && (
                      <SectionCard title="Creator details (required)">
                        <AdminInput
                          placeholder="Creator full name"
                          value={row.creatorName}
                          onChange={(e) => updateRow(index, 'creatorName', e.target.value)}
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <AdminInput
                            placeholder="Creator phone"
                            value={row.creatorPhone}
                            onChange={(e) => updateRow(index, 'creatorPhone', e.target.value)}
                          />
                          <AdminInput
                            placeholder="Creator email (optional)"
                            value={row.creatorEmail}
                            onChange={(e) => updateRow(index, 'creatorEmail', e.target.value)}
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <AdminSelect
                            value={row.creatorGender}
                            onChange={(e) => updateRow(index, 'creatorGender', e.target.value)}
                          >
                            <option value="">Creator gender</option>
                            {GENDER_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                          </AdminSelect>
                          <AdminSelect
                            value={row.creatorRelation}
                            onChange={(e) => updateRow(index, 'creatorRelation', e.target.value)}
                          >
                            <option value="">Creator relation to candidate</option>
                            {CREATOR_RELATION_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                          </AdminSelect>
                        </div>
                      </SectionCard>
                    )}

                    <SectionCard title={`Candidate details ${isSelf ? '(required)' : '(optional in bulk)'}`}>
                      <AdminInput
                        placeholder="Candidate full name"
                        value={row.name}
                        onChange={(e) => updateRow(index, 'name', e.target.value)}
                      />
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <AdminInput
                          placeholder={`Candidate phone${isSelf ? ' (required)' : ''}`}
                          value={row.phone}
                          onChange={(e) => updateRow(index, 'phone', e.target.value)}
                        />
                        <AdminInput
                          placeholder={`Candidate email${isSelf ? ' (required)' : ''}`}
                          value={row.email}
                          onChange={(e) => updateRow(index, 'email', e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <AdminSelect
                          value={row.gender}
                          onChange={(e) => updateRow(index, 'gender', e.target.value)}
                        >
                          <option value="">Candidate gender</option>
                          {GENDER_OPTIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                        </AdminSelect>
                        <AdminInput
                          type="date"
                          value={row.dob}
                          max={dobMaxForGender(row.gender || 'Male')}
                          onChange={(e) => updateRow(index, 'dob', e.target.value)}
                        />
                      </div>
                    </SectionCard>

                    <div className="rounded-xl border border-[#E8DDD4] bg-white p-3 dark:border-border dark:bg-card">
                      <AdminInput
                        label="Password"
                        type="password"
                        placeholder={isSelf ? 'Candidate password (min 8 characters)' : 'Creator password (min 8 characters)'}
                        value={row.password}
                        onChange={(e) => updateRow(index, 'password', e.target.value)}
                      />
                      <p className="mt-2 text-xs text-muted-foreground">
                        They can sign in with this password. Phone and email stay unverified until they complete OTP login.
                      </p>
                    </div>
                  </div>
                )}

                {rowError ? <p className="mt-2 text-xs text-red-600">Validation: {rowError}</p> : null}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex justify-end">
          <AdminButton disabled={submitting || rows.length === 0} onClick={onSubmit}>
            <SendHorizontal className="h-4 w-4" />
            {submitting ? 'Submitting...' : `Submit ${rows.length} row(s)`}
          </AdminButton>
        </div>
      </AdminCard>

      {results ? (
        <AdminCard className="p-5">
          <h2 className="text-lg font-semibold">Batch result</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Created: <span className="font-semibold text-emerald-700">{results.created}</span>
            {' '}| Failed: <span className="font-semibold text-red-700">{results.failed}</span>
          </p>
          <div className="mt-3 space-y-2">
            {(results.results || []).map((item) => (
              <div key={`${item.index}-${item.status}`} className="flex items-start gap-2 rounded-xl border border-[#E8DDD4] p-3 dark:border-border">
                {item.status === 'created' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 text-red-600" />
                )}
                <div className="text-sm">
                  <p className="font-medium">
                    Row {item.index + 1}: {item.status === 'created'
                      ? <AdminBadge tone="green">created</AdminBadge>
                      : <AdminBadge tone="red">failed</AdminBadge>}
                  </p>
                  {item.status === 'created' ? (
                    <div className="mt-1 space-y-1 text-muted-foreground">
                      <p>
                        {item.creatorUserId ? `Creator ID: ${item.creatorUserId} | ` : ''}
                        {item.candidateUserId ? `Candidate ID: ${item.candidateUserId} | ` : ''}
                        Profile ID: {item.profileId}
                      </p>
                      {item.inviteUrl ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="break-all text-xs">Invite: {item.inviteUrl}</span>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B1428] dark:text-[#E8D5A3]"
                            onClick={() => navigator.clipboard?.writeText(item.inviteUrl)}
                          >
                            <Copy className="h-3 w-3" />
                            Copy link
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs">Ready to sign in with the password. Phone/email verify on first OTP login.</p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-red-700">{item.error || 'Unknown error'}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </AdminCard>
      ) : null}
    </div>
  );
}
