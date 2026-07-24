import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  FileText,
  Languages,
  Loader2,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  applyBiodataImport,
  cancelBiodataImport,
  createBiodataImport,
  getBiodataImport,
  getBiodataImportAvailability,
  getLatestBiodataImport,
  getMyProfile,
} from '../../../services/profileService';
import {
  getDefaultBiodataSelections,
  hydrateFamilyTitlesFromNames,
  toggleBiodataSelection,
} from './biodataImportUtils';
import {
  BiodataReviewSummary,
  BiodataReviewWizard,
} from './BiodataReviewWizard';

const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_BYTES = 10 * 1024 * 1024;
function errorMessage(error, fallback) {
  const message = error?.response?.data?.message || error?.message;
  if (message && typeof message === 'object') return message.message || fallback;
  return Array.isArray(message) ? message.join(', ') : message || fallback;
}

export function BiodataImportDialog({
  open,
  onOpenChange,
  profileId,
  onApplied,
}) {
  const fileInputRef = useRef(null);
  const [stage, setStage] = useState('upload');
  const [file, setFile] = useState(null);
  const [importId, setImportId] = useState('');
  const [draft, setDraft] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [values, setValues] = useState({});
  const [locations, setLocations] = useState({});
  const [reviewStep, setReviewStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadRecord = (record) => {
    if (!record) return;
    setImportId(record.id);
    setDraft(record);
    if (record.status === 'READY_FOR_REVIEW') {
      const baseValues = Object.fromEntries(record.proposals.map((proposal) => [proposal.path, proposal.value]));
      const hydrated = hydrateFamilyTitlesFromNames(
        record.proposals,
        baseValues,
        getDefaultBiodataSelections(record.proposals),
      );
      setSelected(hydrated.selected);
      setValues(hydrated.values);
      setLocations({});
      setReviewStep(1);
      setStage('review');
    } else if (record.status === 'FAILED') {
      setError(record.error?.message || 'We could not read this biodata.');
      setStage('failed');
    } else if (['UPLOADED', 'PROCESSING'].includes(record.status)) {
      setStage('processing');
    }
  };

  useEffect(() => {
    if (!open || !profileId || importId) return;
    let cancelled = false;
    getLatestBiodataImport(profileId)
      .then((record) => {
        if (!cancelled) loadRecord(record);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [open, profileId, importId]);

  useEffect(() => {
    if (!open || stage !== 'processing' || !importId) return undefined;
    let cancelled = false;
    const poll = async () => {
      try {
        const record = await getBiodataImport(importId);
        if (!cancelled) loadRecord(record);
      } catch (pollError) {
        if (!cancelled) setError(errorMessage(pollError, 'Could not check processing status.'));
      }
    };
    poll();
    const timer = window.setInterval(poll, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open, stage, importId]);

  const chooseFile = (candidate) => {
    setError('');
    if (!candidate) return;
    if (!ACCEPTED_TYPES.includes(candidate.type)) {
      setError('Choose a PDF, JPG, or PNG biodata.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError('Biodata files must be under 10 MB.');
      return;
    }
    setFile(candidate);
  };

  const upload = async () => {
    if (!file || !profileId || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await createBiodataImport(profileId, file);
      setImportId(result.id);
      setStage('processing');
    } catch (uploadError) {
      setError(errorMessage(uploadError, 'Could not upload this biodata.'));
    } finally {
      setBusy(false);
    }
  };

  const apply = async () => {
    if (!importId || selected.size === 0 || busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await applyBiodataImport(importId, [...selected], values, locations);
      let refreshedProfile = null;
      try {
        refreshedProfile = await getMyProfile();
      } catch {
        // Parent screens also reload by import result; applying must not be reported as failed.
      }
      setStage('done');
      toast.success(`${result.appliedFieldCount} biodata fields added to your profile.`);
      onApplied?.({ ...result, profile: refreshedProfile });
    } catch (applyError) {
      const invalidSection = Number(applyError?.response?.data?.section);
      if (invalidSection >= 1 && invalidSection <= 4) setReviewStep(invalidSection);
      setError(errorMessage(applyError, 'Could not apply the selected fields.'));
    } finally {
      setBusy(false);
    }
  };

  const discard = async () => {
    setBusy(true);
    try {
      if (importId) await cancelBiodataImport(importId);
      setFile(null);
      setImportId('');
      setDraft(null);
      setSelected(new Set());
      setValues({});
      setLocations({});
      setReviewStep(1);
      setError('');
      setStage('upload');
    } catch (cancelError) {
      setError(errorMessage(cancelError, 'Could not cancel this import.'));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (path) => {
    setSelected((previous) => {
      const next = toggleBiodataSelection(previous, path);
      const education = path.match(/^(educations\[\d+]\.)/);
      if (education) {
        const levelPath = `${education[1]}level`;
        if (!previous.has(path)) {
          if (draft?.proposals?.some((proposal) => proposal.path === levelPath)) next.add(levelPath);
        } else if (path === levelPath) {
          [...next].filter((item) => item.startsWith(education[1])).forEach((item) => next.delete(item));
        }
      }
      const familyPerson = path.match(/^((?:siblings|relatives)\[\d+]\.)/);
      if (familyPerson) {
        const requiredPaths = path.startsWith('siblings[')
          ? [`${familyPerson[1]}name`, `${familyPerson[1]}type`]
          : [`${familyPerson[1]}name`, `${familyPerson[1]}category`];
        if (!previous.has(path)) {
          requiredPaths.forEach((requiredPath) => {
            const proposal = draft?.proposals?.find((item) => item.path === requiredPath);
            if (proposal && !proposal.warning && String(values[requiredPath] ?? proposal.value).trim()) {
              next.add(requiredPath);
            }
          });
        } else if (requiredPaths.includes(path)) {
          [...next].filter((item) => item.startsWith(familyPerson[1])).forEach((item) => next.delete(item));
        }
      }
      return next;
    });
  };

  const changeValue = (path, value) => {
    setValues((previous) => {
      const next = { ...previous, [path]: value };
      if (path.endsWith('IsDeceased') && String(value) === 'true') {
        const prefix = path.slice(0, -'IsDeceased'.length);
        next[`${prefix}Title`] = 'Late.';
        delete next[`${prefix}Mobile`];
      }
      return next;
    });
    setSelected((previous) => {
      const next = new Set(previous);
      if (value === '' || value == null) next.delete(path);
      else next.add(path);
      if (path.endsWith('IsDeceased') && String(value) === 'true') {
        const prefix = path.slice(0, -'IsDeceased'.length);
        next.delete(`${prefix}Title`);
        next.delete(`${prefix}Mobile`);
      }
      if (path.endsWith('.isMarried') && String(value) === 'false') {
        const prefix = path.slice(0, -'isMarried'.length);
        [...next].filter((item) => item.startsWith(`${prefix}spouse`) || item.startsWith(`${prefix}fil`))
          .forEach((item) => next.delete(item));
      }
      const relativeCategory = path.match(/^(relatives\[\d+]\.)category$/);
      if (relativeCategory && value) {
        const namePath = `${relativeCategory[1]}name`;
        const nameProposal = draft?.proposals?.find((proposal) => proposal.path === namePath);
        if (String(values[namePath] ?? nameProposal?.value ?? '').trim()) next.add(namePath);
        if (value !== 'CUSTOM') next.delete(`${relativeCategory[1]}customRelation`);
      }
      return next;
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="biodata-import-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#E8DDD4] bg-white shadow-2xl dark:border-[#2d3148] dark:bg-[#1c1f2e]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EEE5DE] px-5 py-4 dark:border-[#2d3148] sm:px-6">
              <div>
                <div className="flex items-center gap-2 text-[#6B1428] dark:text-[#E8D5A3]">
                  <Sparkles className="size-5" />
                  <h2 id="biodata-import-title" className="text-lg font-bold">Import existing biodata</h2>
                </div>
                <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                  Marathi and English are supported. You approve every value before it is saved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#F8F1ED] dark:hover:bg-[#252840]"
                aria-label="Close biodata import"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {stage === 'upload' && (
                <div className="mx-auto max-w-2xl">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={(event) => {
                      event.preventDefault();
                      chooseFile(event.dataTransfer.files?.[0]);
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    className="flex min-h-64 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D7C6BA] bg-[#FFFCFA] px-6 text-center transition-colors hover:border-[#6B1428] dark:border-[#3a3d5c] dark:bg-[#181b27]"
                  >
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-[#F8ECEF] text-[#6B1428] dark:bg-[#2a1d26] dark:text-[#E8D5A3]">
                      <Upload className="size-6" />
                    </span>
                    <span className="mt-4 text-base font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">
                      {file ? file.name : 'Choose or drop your biodata'}
                    </span>
                    <span className="mt-1 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                      PDF up to 5 pages, JPG or PNG · maximum 10 MB
                    </span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="hidden"
                    onChange={(event) => chooseFile(event.target.files?.[0])}
                  />

                  <div className="mt-4 flex gap-3 rounded-2xl bg-[#F7F4FF] p-4 text-sm text-[#5B4B7A] dark:bg-[#232238] dark:text-[#c8cade]">
                    <Languages className="mt-0.5 size-5 shrink-0" />
                    <p>
                      Marathi names and places are transliterated into English. Descriptions are translated.
                      The original file is permanently deleted after processing.
                    </p>
                  </div>
                </div>
              )}

              {stage === 'processing' && (
                <div className="flex min-h-80 flex-col items-center justify-center text-center">
                  <Loader2 className="size-11 animate-spin text-[#6B1428] dark:text-[#E8D5A3]" />
                  <h3 className="mt-5 text-xl font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">Reading your biodata</h3>
                  <p className="mt-2 max-w-md text-sm leading-6 text-[#6B7280] dark:text-[#9CA3AF]">
                    Detecting Marathi or English, translating where needed, and matching understandable details to profile fields.
                  </p>
                  <p className="mt-4 text-xs text-[#9CA3AF]">You may close this window and return later.</p>
                </div>
              )}

              {stage === 'review' && (
                <div>
                  {reviewStep <= 4 ? (
                    <BiodataReviewWizard
                      proposals={draft?.proposals || []}
                      existingRows={draft?.existingRows || {}}
                      selected={selected}
                      values={values}
                      step={reviewStep}
                      onStepChange={setReviewStep}
                      onToggle={toggle}
                      onChange={changeValue}
                      onLocationChange={(path, location) => {
                        setLocations((previous) => ({ ...previous, [path]: location }));
                      }}
                    />
                  ) : (
                    <BiodataReviewSummary
                      proposals={draft?.proposals || []}
                      selected={selected}
                      values={values}
                    />
                  )}
                </div>
              )}

              {stage === 'failed' && (
                <div className="flex min-h-72 flex-col items-center justify-center text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/30">
                    <AlertTriangle className="size-7" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">We could not read this biodata</h3>
                  <p className="mt-2 max-w-md text-sm text-[#6B7280] dark:text-[#9CA3AF]">{error}</p>
                </div>
              )}

              {stage === 'done' && (
                <div className="flex min-h-72 flex-col items-center justify-center text-center">
                  <span className="flex size-14 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300">
                    <Check className="size-7" />
                  </span>
                  <h3 className="mt-4 text-xl font-bold text-[#1A1A1A] dark:text-[#e8e9f3]">Profile updated</h3>
                  <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                    Your selected English details have been applied. Please review them once in Edit Profile.
                  </p>
                </div>
              )}

              {error && !['failed'].includes(stage) && (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:bg-red-950/30 dark:text-red-300" role="alert">
                  {error}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEE5DE] bg-[#FFFCFA] px-5 py-4 dark:border-[#2d3148] dark:bg-[#181b27] sm:px-6">
              <div>
                {importId && !['done'].includes(stage) && (
                  <button
                    type="button"
                    onClick={discard}
                    disabled={busy}
                    className="min-h-11 px-3 text-sm font-semibold text-[#6B7280] hover:text-red-600 disabled:opacity-50"
                  >
                    Discard import
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="min-h-11 rounded-xl border border-[#D7C6BA] px-4 text-sm font-semibold text-[#6B7280] dark:border-[#3a3d5c]"
                >
                  {stage === 'done' ? 'Close' : 'Not now'}
                </button>
                {stage === 'upload' && (
                  <button
                    type="button"
                    onClick={upload}
                    disabled={!file || busy}
                    className="min-h-11 rounded-xl bg-[#6B1428] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? 'Uploading…' : 'Upload and read'}
                  </button>
                )}
                {stage === 'review' && (
                  <>
                    {reviewStep > 1 && (
                      <button
                        type="button"
                        onClick={() => setReviewStep((current) => current - 1)}
                        disabled={busy}
                        className="min-h-11 rounded-xl border border-[#D7C6BA] px-4 text-sm font-semibold text-[#6B7280] dark:border-[#3a3d5c]"
                      >
                        Back
                      </button>
                    )}
                    {reviewStep <= 4 ? (
                      <button
                        type="button"
                        onClick={() => setReviewStep((current) => current + 1)}
                        className="min-h-11 rounded-xl bg-[#6B1428] px-5 text-sm font-bold text-white"
                      >
                        {reviewStep === 4 ? 'Review all changes' : 'Confirm and continue'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={apply}
                        disabled={selected.size === 0 || busy}
                        className="min-h-11 rounded-xl bg-[#6B1428] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {busy ? 'Applying…' : `Apply ${selected.size} confirmed`}
                      </button>
                    )}
                  </>
                )}
                {stage === 'failed' && (
                  <button
                    type="button"
                    onClick={discard}
                    disabled={busy}
                    className="min-h-11 rounded-xl bg-[#6B1428] px-5 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Try another file
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function BiodataImportButton({
  profileId,
  onApplied,
  compact = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (!profileId) return;
    let cancelled = false;
    getBiodataImportAvailability()
      .then((result) => { if (!cancelled) setAvailable(Boolean(result.available)); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [profileId]);

  if (!profileId || !available) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-[#6B1428]/35 px-3 text-sm font-semibold text-[#6B1428] transition-colors hover:bg-[#FDF8F3] dark:border-[#E8D5A350] dark:text-[#E8D5A3] dark:hover:bg-[#252840] ${className}`}
        title="Import existing biodata"
      >
        <FileText className="size-4" />
        {!compact && <span className="hidden sm:inline">Import Biodata</span>}
      </button>
      <BiodataImportDialog
        open={open}
        onOpenChange={setOpen}
        profileId={profileId}
        onApplied={onApplied}
      />
    </>
  );
}
