import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  ChevronRight,
  FileText,
  Languages,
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
  hydrateBiodataLocations,
  hydrateFamilyTitlesFromNames,
  toggleBiodataSelection,
} from './biodataImportUtils';
import {
  BiodataReviewWizard,
} from './BiodataReviewWizard';

const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_BYTES = 10 * 1024 * 1024;
const PROCESSING_STAGES = [
  'Opening your biodata…',
  'Finding names and places…',
  'Noticing education and work…',
  'Meeting the family…',
  'Putting it into clear English for you…',
];

function MatchmakersDesk({ activeStep }) {
  const reduceMotion = useReducedMotion();
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center px-2 py-8 text-center sm:px-6">
      <div className="relative h-56 w-full max-w-sm" aria-hidden>
        <div className="absolute inset-x-4 bottom-2 h-36 rounded-[2rem] bg-[#E9D7C8] shadow-inner sm:inset-x-0" />
        <motion.div
          className="absolute left-1/2 top-2 h-48 w-36 -translate-x-1/2 rounded-xl border border-[#E8DDD4] bg-white p-4 text-left shadow-[0_18px_45px_rgba(74,14,28,0.18)]"
          animate={reduceMotion ? undefined : { y: [0, -4, 0], rotate: [-1, 0.5, -1] }}
          transition={reduceMotion ? undefined : { duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="mx-auto mb-4 flex size-9 items-center justify-center rounded-full bg-[#F8ECEF] text-[#6B1428]">
            <FileText className="size-4" />
          </div>
          {[0, 1, 2, 3, 4].map((line) => (
            <motion.span
              key={line}
              className="mb-2 block h-2 rounded-full bg-[#EADFD7]"
              style={{ width: `${92 - (line % 3) * 13}%` }}
              animate={{
                backgroundColor: line <= activeStep ? '#B96B7D' : '#EADFD7',
                opacity: line <= activeStep ? 0.85 : 0.7,
              }}
            />
          ))}
        </motion.div>
        <motion.div
          className="absolute right-[18%] top-14 size-9 rounded-full border-2 border-[#8B2540]/35"
          animate={reduceMotion ? undefined : { scale: [0.85, 1.15, 0.85], opacity: [0.35, 0.8, 0.35] }}
          transition={reduceMotion ? undefined : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <Sparkles className="absolute left-[18%] top-20 size-7 text-[#8B2540]/55" />
      </div>

      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8B2540]">
        Matchmaker&apos;s desk
      </p>
      <AnimatePresence mode="wait">
        <motion.h3
          key={activeStep}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="mt-2 min-h-8 text-xl font-bold text-[#1A1A1A] sm:text-2xl"
          aria-live="polite"
        >
          {PROCESSING_STAGES[activeStep]}
        </motion.h3>
      </AnimatePresence>
      <p className="mt-3 max-w-md text-sm leading-6 text-[#6B5344] sm:text-base">
        We are arranging the details into a profile you can review. Nothing is saved without your approval.
      </p>
      <div className="mt-6 flex items-center gap-2" aria-label={`Reading stage ${activeStep + 1} of ${PROCESSING_STAGES.length}`}>
        {PROCESSING_STAGES.map((_, index) => (
          <span
            key={index}
            className={`h-2 rounded-full transition-all duration-500 ${
              index === activeStep ? 'w-8 bg-[#6B1428]' : index < activeStep ? 'w-2 bg-[#B96B7D]' : 'w-2 bg-[#E1D3C8]'
            }`}
          />
        ))}
      </div>
      <p className="mt-5 rounded-full bg-[#F8ECEF] px-4 py-2 text-xs font-semibold text-[#6B1428]">
        Please stay here — your review will open automatically
      </p>
    </div>
  );
}

function errorMessage(error, fallback) {
  const message = error?.response?.data?.message || error?.message;
  if (message && typeof message === 'object') return message.message || fallback;
  const text = Array.isArray(message) ? message.join(', ') : message;
  if (!text) return fallback;
  if (/failed to fetch|network error|err_connection|econnrefused/i.test(String(text))) {
    return 'Could not reach the server from this phone. Use the same Wi‑Fi as your computer, open the LAN URL shown by start-lan, and make sure the backend is running on port 4000.';
  }
  return text;
}

export function BiodataImportDialog({
  open,
  onOpenChange,
  profileId,
  onApplied,
  initialFile = null,
}) {
  const fileInputRef = useRef(null);
  const [stage, setStage] = useState('upload');
  const [file, setFile] = useState(null);
  const [importId, setImportId] = useState('');
  const [draft, setDraft] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [values, setValues] = useState({});
  const [locations, setLocations] = useState({});
  const [reviewStep, setReviewStep] = useState(3);
  const [processingStep, setProcessingStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadRecord = (record) => {
    if (!record) return;
    setImportId(record.id);
    setDraft(record);
    if (record.status === 'READY_FOR_REVIEW') {
      const baseValues = Object.fromEntries(record.proposals.map((proposal) => [proposal.path, proposal.value]));
      const titled = hydrateFamilyTitlesFromNames(
        record.proposals,
        baseValues,
        getDefaultBiodataSelections(record.proposals),
      );
      void hydrateBiodataLocations(record.proposals, titled.values, titled.selected)
        .then((located) => {
          setSelected(located.selected);
          setValues(located.values);
          setLocations(located.locations);
          setReviewStep(3);
          setStage('review');
        })
        .catch(() => {
          setSelected(titled.selected);
          setValues(titled.values);
          setLocations({});
          setReviewStep(3);
          setStage('review');
        });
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
        if (!cancelled) {
          setError(errorMessage(pollError, 'Could not check processing status.'));
          setStage('failed');
        }
      }
    };
    poll();
    const timer = window.setInterval(poll, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open, stage, importId]);

  useEffect(() => {
    if (stage !== 'processing') {
      setProcessingStep(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setProcessingStep((current) => Math.min(current + 1, PROCESSING_STAGES.length - 1));
    }, 3200);
    return () => window.clearInterval(timer);
  }, [stage]);

  const requestClose = () => {
    if (stage === 'processing') {
      onOpenChange(false);
      toast('We\'ll keep reading your biodata in the background. Reopen Import biodata anytime to continue.', {
        position: 'top-center',
        icon: '📄',
      });
      return;
    }
    onOpenChange(false);
  };

  const chooseFile = (candidate) => {
    setError('');
    if (!candidate) return;
    const name = String(candidate.name || '').toLowerCase();
    const typeOk = ACCEPTED_TYPES.includes(candidate.type)
      || candidate.type === 'image/jpg'
      || /\.(pdf|png|jpe?g)$/i.test(name);
    if (!typeOk) {
      setError('Choose a PDF, JPG, or PNG biodata.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError('Biodata files must be under 10 MB.');
      return;
    }
    setFile(candidate);
  };

  useEffect(() => {
    if (open && initialFile && !importId) {
      setError('');
      setFile(initialFile);
    }
  }, [open, initialFile, importId]);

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
      setReviewStep(3);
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
      setReviewStep(3);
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
        delete next[`${prefix}Title`];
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

  const showBrandPanel = stage === 'upload' || stage === 'processing';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#FDF8F3] dark:bg-background lg:bg-black/55 dark:lg:bg-black/70 lg:p-6"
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
            className={`flex h-[100dvh] w-full flex-col overflow-hidden bg-[#FDF8F3] dark:bg-background lg:h-[min(92vh,900px)] lg:rounded-3xl lg:border lg:border-[#E8DDD4] dark:lg:border-border lg:shadow-2xl ${
              showBrandPanel ? 'lg:max-w-7xl lg:flex-row' : 'lg:max-w-5xl'
            }`}
          >
            {showBrandPanel && (
            <aside className="relative hidden w-[34%] shrink-0 overflow-hidden bg-gradient-to-br from-[#6B1428] via-[#541020] to-[#320913] p-10 text-white lg:flex lg:flex-col">
              <div className="absolute -right-24 -top-24 size-72 rounded-full bg-white/5" aria-hidden />
              <div className="relative flex items-center gap-2 text-sm font-bold">
                <Sparkles className="size-5" />
                वाणी Connect
              </div>
              <div className="relative mt-auto">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/55">Import biodata</p>
                <h2 className="mt-3 text-4xl font-bold leading-tight">
                  From biodata to profile, without the typing.
                </h2>
                <p className="mt-4 max-w-sm text-base leading-7 text-white/70">
                  We read Marathi or English and organise the details. You remain in control of every field.
                </p>
                <div className="mt-9 space-y-3">
                  {['Choose a PDF or image', 'We read and organise it', 'You review before saving'].map((label, index) => {
                    const stageIndex = stage === 'upload' ? 0 : stage === 'processing' ? 1 : 2;
                    return (
                      <div key={label} className={`flex items-center gap-3 text-sm ${index <= stageIndex ? 'text-white' : 'text-white/40'}`}>
                        <span className={`flex size-7 items-center justify-center rounded-full border ${index < stageIndex ? 'border-white bg-white text-[#6B1428]' : 'border-white/35'}`}>
                          {index < stageIndex ? <Check className="size-4" /> : index + 1}
                        </span>
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
            )}

            <div className="flex min-h-0 flex-1 flex-col bg-[#FDF8F3] dark:bg-background">
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#EEE5DE] dark:border-border px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-7 lg:pt-6">
                <div>
                  <div className="flex items-center gap-2 text-[#6B1428] dark:text-[#E8D5A3]">
                    <Sparkles className="size-5" />
                    <h2 id="biodata-import-title" className="text-lg font-bold sm:text-xl">Import existing biodata</h2>
                  </div>
                  <p className="mt-1 text-sm text-[#6B5344] dark:text-muted-foreground">
                    {stage === 'processing'
                      ? 'We are reading your file now.'
                      : stage === 'upload'
                        ? 'Upload a biodata PDF or photo of the page.'
                        : 'You approve every value before it is saved.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={requestClose}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#6B5344] dark:text-muted-foreground transition-colors hover:bg-[#F3E8E2] dark:hover:bg-muted"
                  aria-label="Close biodata import"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className={`min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 ${stage === 'upload' ? 'flex' : ''}`}>
              {stage === 'upload' && (
                <div className="m-auto flex w-full max-w-xl flex-col items-center justify-center py-6">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={(event) => {
                      event.preventDefault();
                      chooseFile(event.dataTransfer.files?.[0]);
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    className="flex min-h-64 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D7C6BA] dark:border-border bg-white dark:bg-card px-6 text-center transition-colors hover:border-[#6B1428] dark:hover:border-[#E8D5A3] active:scale-[0.995]"
                  >
                    <span className="flex size-16 items-center justify-center rounded-2xl bg-[#F8ECEF] dark:bg-[#2A181C] text-[#6B1428] dark:text-[#E8D5A3]">
                      <Upload className="size-6" />
                    </span>
                    <span className="mt-4 break-all text-lg font-bold text-[#1A1A1A] dark:text-foreground">
                      {file ? file.name : 'Choose your biodata file'}
                    </span>
                    <span className="mt-2 text-sm leading-6 text-[#6B5344] dark:text-muted-foreground">
                      Upload a PDF, JPG or PNG · maximum 10 MB
                    </span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="hidden"
                    onChange={(event) => chooseFile(event.target.files?.[0])}
                  />

                  <div className="mt-4 flex w-full gap-3 rounded-2xl bg-[#F4EDE8] dark:bg-muted p-4 text-left text-sm leading-6 text-[#6B5344] dark:text-muted-foreground">
                    <Languages className="mt-0.5 size-5 shrink-0" />
                    <p>
                      Marathi and English are supported. We read the page, then you check every detail before saving.
                    </p>
                  </div>
                </div>
              )}

              {stage === 'processing' && (
                <MatchmakersDesk activeStep={processingStep} />
              )}

              {stage === 'review' && (
                <div>
                  <BiodataReviewWizard
                    proposals={draft?.proposals || []}
                    existingRows={draft?.existingRows || {}}
                    selected={selected}
                    values={values}
                    step={3}
                    onStepChange={setReviewStep}
                    onToggle={toggle}
                    onChange={changeValue}
                    onLocationChange={(path, location) => {
                      setLocations((previous) => ({ ...previous, [path]: location }));
                    }}
                  />
                </div>
              )}

              {stage === 'failed' && (
                <div className="flex min-h-72 flex-col items-center justify-center text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/30">
                    <AlertTriangle className="size-7" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-foreground">We could not read this biodata</h3>
                  <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
                </div>
              )}

              {stage === 'done' && (
                <div className="flex min-h-72 flex-col items-center justify-center text-center">
                  <span className="flex size-14 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-300">
                    <Check className="size-7" />
                  </span>
                  <h3 className="mt-4 text-xl font-bold text-foreground">Profile updated</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Your selected English details have been applied. Please review them once in Edit Profile.
                  </p>
                </div>
              )}

              {error && !['failed'].includes(stage) && (
                <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                  {error}
                </p>
              )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#EEE5DE] dark:border-border bg-white dark:bg-card px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
              {stage === 'processing' ? (
                <div className="flex w-full justify-end">
                  <button
                    type="button"
                    onClick={requestClose}
                    className="min-h-12 rounded-xl border border-[#D7C6BA] dark:border-border px-4 text-sm font-semibold text-[#6B5344] dark:text-foreground"
                  >
                    Continue later
                  </button>
                </div>
              ) : (
              <>
              <div>
                {importId && !['done'].includes(stage) && (
                  <button
                    type="button"
                    onClick={discard}
                    disabled={busy}
                    className="min-h-11 px-3 text-sm font-semibold text-[#6B7280] dark:text-muted-foreground hover:text-red-600 disabled:opacity-50"
                  >
                    Discard import
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={requestClose}
                  className="min-h-12 rounded-xl border border-[#D7C6BA] dark:border-border bg-transparent px-4 text-sm font-semibold text-[#6B5344] dark:text-foreground"
                >
                  {stage === 'done' ? 'Close' : 'Not now'}
                </button>
                {stage === 'upload' && (
                  <button
                    type="button"
                    onClick={upload}
                    disabled={!file || busy}
                    className="min-h-12 rounded-xl bg-[#6B1428] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? 'Uploading…' : 'Read my biodata'}
                    {!busy && <ChevronRight className="ml-1 inline size-4" />}
                  </button>
                )}
                {stage === 'review' && (
                  <>
                    <button
                      type="button"
                      onClick={apply}
                      disabled={selected.size === 0 || busy}
                      className="min-h-11 rounded-xl bg-[#6B1428] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy ? 'Applying…' : `Apply ${selected.size} confirmed`}
                    </button>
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
              </>
              )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const IMPORT_BUTTON_VARIANTS = {
  outline: 'border border-[#6B1428]/35 text-[#6B1428] hover:bg-[#FDF8F3] dark:border-[#E8D5A350] dark:text-[#E8D5A3] dark:hover:bg-muted',
  primary: 'border border-transparent bg-[#6B1428] text-white hover:opacity-90 dark:bg-[#E8D5A3] dark:text-[#4A0D1C]',
};

export function BiodataImportButton({
  profileId,
  onApplied,
  compact = false,
  className = '',
  variant = 'outline',
  label = 'Import Biodata',
  fallback = null,
}) {
  const [open, setOpen] = useState(false);
  // null = still checking; object = availability payload with optional policy
  const [available, setAvailable] = useState(null);

  useEffect(() => {
    if (!profileId) return undefined;
    let cancelled = false;
    getBiodataImportAvailability(profileId)
      .then((result) => {
        if (!cancelled) setAvailable(result || { available: false });
      })
      .catch(() => {
        // Transient API failures must not hide Upload permanently (same as signup gate).
        if (!cancelled) setAvailable({ available: true });
      });
    return () => { cancelled = true; };
  }, [profileId]);

  const handleApplied = (result) => {
    // Optimistic: Apply blocks further imports immediately.
    setAvailable((prev) => ({
      ...(prev && typeof prev === 'object' ? prev : {}),
      available: false,
      policy: {
        ...(prev?.policy || {}),
        canImport: false,
        reasons: [...new Set([...(prev?.policy?.reasons || []), 'APPLY_LIMIT_REACHED'])],
      },
    }));
    onApplied?.(result);
    if (profileId) {
      getBiodataImportAvailability(profileId)
        .then((next) => setAvailable(next || { available: false }))
        .catch(() => {});
    }
  };

  if (!profileId) return fallback;

  // Hide completely once policy blocks import (already applied, or upload quota used).
  // Do NOT fall back to a "sign in again" CTA — that misleads signed-in users.
  if (available && available.available === false) {
    const reasons = available.policy?.reasons || available.reasons || [];
    const policyBlocked = reasons.includes('UPLOAD_LIMIT_REACHED')
      || reasons.includes('APPLY_LIMIT_REACHED');
    if (policyBlocked) return null;
    if (fallback) return fallback;
    return (
      <button
        type="button"
        onClick={() => toast.error('Biodata import is not available right now. Try again later.')}
        className={`min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${IMPORT_BUTTON_VARIANTS[variant] || IMPORT_BUTTON_VARIANTS.outline} ${className}`}
        title="Import existing biodata"
      >
        <FileText className="size-4" />
        {!compact && <span className={variant === 'primary' ? '' : 'hidden sm:inline'}>{label}</span>}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={available == null}
        className={`min-h-11 inline-flex items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors disabled:opacity-60 ${IMPORT_BUTTON_VARIANTS[variant] || IMPORT_BUTTON_VARIANTS.outline} ${className}`}
        title="Import existing biodata"
      >
        <FileText className="size-4" />
        {!compact && <span className={variant === 'primary' ? '' : 'hidden sm:inline'}>{label}</span>}
      </button>
      <BiodataImportDialog
        open={open}
        onOpenChange={setOpen}
        profileId={profileId}
        onApplied={handleApplied}
      />
    </>
  );
}
