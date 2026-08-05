import { useEffect, useRef, useState } from 'react';
import {
  Check, FileText, Loader2, ShieldCheck, Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { LocationSelect } from '../../components/LocationSelect';
import { BirthPlaceAutocomplete } from '../../components/BirthPlaceAutocomplete';
import { BirthTimeInput } from '../../components/BirthTimeInput';
import { BiodataImportDialog } from '../../components/biodata-import/BiodataImportDialog';
import { getBiodataImportAvailability, getLatestBiodataImport } from '../../../services/profileService';
import { uploadMaskedAadhaar } from '../../../services/verificationService';
import { COMMUNITY_OPTIONS } from '../../../config/constants';
import {
  FlowField, FlowScreen, flowInputCls,
} from './SignupFlowShell';
import {
  getMissingSignupConfirmFields,
} from '../../profile/matchingRequiredFields';
import { trackSignupEvent } from '../../../services/signupAnalytics';
import { getSignupStageMeta } from './signupProgress';

export { getMissingSignupConfirmFields } from '../../profile/matchingRequiredFields';

const AADHAAR_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const AADHAAR_MAX_BYTES = 10 * 1024 * 1024;
const BIODATA_MAX_BYTES = 10 * 1024 * 1024;

export function hydrateSignupFormFromProfile(setFormField, profile) {
  if (!profile || typeof setFormField !== 'function') return;
  const keys = [
    'community', 'maritalStatus', 'gotra', 'gotraOther', 'kuldevi',
    'currentCountry', 'currentCountryOther', 'currentState', 'currentStateOther',
    'currentCity', 'currentCityOther', 'currentLatitude', 'currentLongitude',
    'birthName', 'birthPlace', 'birthLatitude', 'birthLongitude', 'birthTime',
    'about', 'expectations', 'expectationsOther',
  ];
  keys.forEach((key) => {
    if (profile[key] != null && profile[key] !== '') setFormField(key, profile[key]);
  });
}

/**
 * Step 2 of signup: biodata import is preferred (with manual escape hatch),
 * optional Aadhaar, then confirm for any still-missing matching fields.
 */
export function SignupBiodataGate({
  profileId,
  formData,
  setFormField,
  onComplete,
  onBack,
  onContinueLater,
  progressBase = 55,
}) {
  const [gateStage, setGateStage] = useState('biodata'); // biodata | aadhaar | confirm | whatsNext
  const [importOpen, setImportOpen] = useState(false);
  const [pendingBiodataFile, setPendingBiodataFile] = useState(null);
  const [biodataDone, setBiodataDone] = useState(false);
  const [importAvailable, setImportAvailable] = useState(true);
  const [importCheckError, setImportCheckError] = useState('');
  const [checkingImport, setCheckingImport] = useState(true);
  const [aadhaarFile, setAadhaarFile] = useState(null);
  const [aadhaarUploading, setAadhaarUploading] = useState(false);
  const [aadhaarDone, setAadhaarDone] = useState(false);
  const [aadhaarError, setAadhaarError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmError, setConfirmError] = useState('');
  const appliedProfileRef = useRef(null);
  const biodataInputRef = useRef(null);
  const aadhaarInputRef = useRef(null);

  const mergedForm = appliedProfileRef.current
    ? {
      ...formData,
      community: formData.community || appliedProfileRef.current.community || '',
      currentCountry: formData.currentCountry || appliedProfileRef.current.currentCountry || '',
      currentCountryOther: formData.currentCountryOther || appliedProfileRef.current.currentCountryOther || '',
      currentState: formData.currentState || appliedProfileRef.current.currentState || '',
      currentStateOther: formData.currentStateOther || appliedProfileRef.current.currentStateOther || '',
      currentCity: formData.currentCity || appliedProfileRef.current.currentCity || '',
      currentCityOther: formData.currentCityOther || appliedProfileRef.current.currentCityOther || '',
      currentLatitude: Number.isFinite(formData.currentLatitude)
        ? formData.currentLatitude
        : appliedProfileRef.current.currentLatitude,
      currentLongitude: Number.isFinite(formData.currentLongitude)
        ? formData.currentLongitude
        : appliedProfileRef.current.currentLongitude,
      birthName: formData.birthName || appliedProfileRef.current.birthName || '',
      birthPlace: formData.birthPlace || appliedProfileRef.current.birthPlace || '',
      birthLatitude: Number.isFinite(formData.birthLatitude)
        ? formData.birthLatitude
        : appliedProfileRef.current.birthLatitude,
      birthLongitude: Number.isFinite(formData.birthLongitude)
        ? formData.birthLongitude
        : appliedProfileRef.current.birthLongitude,
      birthTime: formData.birthTime || appliedProfileRef.current.birthTime || '',
    }
    : formData;

  const missing = getMissingSignupConfirmFields(mergedForm);

  useEffect(() => {
    if (!profileId) return undefined;
    let cancelled = false;

    const checkAvailability = async (attempt = 1) => {
      try {
        const [availability, latest] = await Promise.all([
          getBiodataImportAvailability(profileId),
          getLatestBiodataImport(profileId).catch(() => null),
        ]);
        if (cancelled) return;
        setImportAvailable(Boolean(availability?.available));
        setImportCheckError('');
        if (latest?.status === 'APPLIED') {
          setBiodataDone(true);
        }
      } catch (error) {
        if (cancelled) return;
        // Transient API failures must not permanently look like "feature off".
        if (attempt < 3) {
          await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
          if (!cancelled) return checkAvailability(attempt + 1);
          return;
        }
        setImportCheckError(
          error?.response?.data?.message
          || error?.message
          || 'Could not verify biodata import right now.',
        );
        // Keep upload UI available; the upload call itself will fail clearly if misconfigured.
        setImportAvailable(true);
      } finally {
        if (!cancelled) setCheckingImport(false);
      }
    };

    setCheckingImport(true);
    void checkAvailability();
    return () => { cancelled = true; };
  }, [profileId]);

  const progress = gateStage === 'biodata'
    ? progressBase
    : gateStage === 'aadhaar'
      ? progressBase + 12
      : gateStage === 'confirm'
        ? progressBase + 24
        : progressBase + 36;
  const stageMeta = getSignupStageMeta({
    step: 2,
    gateStage,
  });

  const handleContinueLater = () => {
    trackSignupEvent('signup_continue_later', { screen: gateStage, phase: 'essentials' });
    if (typeof onContinueLater === 'function') onContinueLater();
  };

  const afterBiodata = (profile) => {
    if (profile) appliedProfileRef.current = profile;
    hydrateSignupFormFromProfile(setFormField, profile);
    setBiodataDone(true);
    setImportOpen(false);
    setGateStage('aadhaar');
  };

  const handleBiodataApplied = (result) => {
    trackSignupEvent('signup_biodata_uploaded', { phase: 'essentials' });
    afterBiodata(result?.profile || null);
  };

  const goPastAadhaar = () => {
    const stillMissing = getMissingSignupConfirmFields(mergedForm);
    if (stillMissing.length) {
      setGateStage('confirm');
      return;
    }
    finish();
  };

  const finish = async () => {
    if (saving) return;
    setSaving(true);
    setConfirmError('');
    try {
      await onComplete(mergedForm, { deferHome: true });
      setGateStage('whatsNext');
      setSaving(false);
    } catch (error) {
      const message = error?.response?.data?.message || error?.message || 'Could not finish signup.';
      setConfirmError(Array.isArray(message) ? message.join(', ') : message);
      setSaving(false);
    }
  };

  const goHome = () => {
    if (typeof onComplete === 'function') {
      onComplete(mergedForm, { deferHome: false, alreadySaved: true });
    }
  };

  const handleAadhaarPick = (file) => {
    setAadhaarError('');
    if (!file) return;
    if (!AADHAAR_TYPES.includes(file.type) && !/\.(pdf|png|jpe?g)$/i.test(file.name || '')) {
      setAadhaarError('Upload a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > AADHAAR_MAX_BYTES) {
      setAadhaarError('The document must be under 10 MB.');
      return;
    }
    setAadhaarFile(file);
  };

  const uploadAadhaar = async () => {
    if (!aadhaarFile || !profileId || aadhaarUploading) return;
    setAadhaarUploading(true);
    setAadhaarError('');
    try {
      await uploadMaskedAadhaar(profileId, aadhaarFile);
      setAadhaarDone(true);
      trackSignupEvent('signup_aadhaar_uploaded', { phase: 'essentials' });
      toast.success('Aadhaar submitted for verification.');
      goPastAadhaar();
    } catch (error) {
      setAadhaarError(error?.response?.data?.message || error?.message || 'Upload failed.');
    } finally {
      setAadhaarUploading(false);
    }
  };

  const handleConfirmNext = async () => {
    const stillMissing = getMissingSignupConfirmFields(mergedForm);
    if (stillMissing.length) {
      setConfirmError('Please fill every field below before continuing.');
      return;
    }
    await finish();
  };

  if (gateStage === 'whatsNext') {
    return (
      <FlowScreen
        progress={progress}
        stepLabel={stageMeta.stepLabel}
        titleEyebrow={stageMeta.eyebrow}
        title="You're almost ready"
        subtitle="Matching needs a few essentials. Everything else can wait — finish anytime from Home."
        footnote={stageMeta.remainingHint}
        onNext={goHome}
        nextLabel="Go to Home"
        showBack={false}
        onSkip={onContinueLater ? handleContinueLater : undefined}
        skipLabel="Continue later"
        bodyKey="gate-whats-next"
      >
        <div className="rounded-2xl border border-[#E8DDD4] bg-white px-4 py-4 space-y-3">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#8C7A6B]">Completed</p>
          <ul className="space-y-2 text-[14px] text-[#166534]">
            <li>✓ Account created</li>
            <li>✓ Contact verified</li>
            {aadhaarDone ? <li>✓ Aadhaar submitted</li> : null}
          </ul>
        </div>
        <div className="rounded-2xl border border-[#F5D0C8] bg-[#FFF7F5] px-4 py-4 space-y-3">
          <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#9A3412]">Still useful later</p>
          <ul className="space-y-2 text-[14px] text-[#9A3412]">
            <li>• Add at least one profile photo (required before matching)</li>
            <li>• Finish matching details from Home or Edit Profile</li>
            {!aadhaarDone ? <li>• Aadhaar verification for the Verified badge</li> : null}
          </ul>
        </div>
        {confirmError && <p className="text-[13px] text-[#DC2626]">{confirmError}</p>}
      </FlowScreen>
    );
  }

  if (gateStage === 'biodata') {
    return (
      <>
        <FlowScreen
          progress={progress}
          stepLabel={stageMeta.stepLabel}
          title="Upload your biodata"
          subtitle="Preferred path — we'll read the details and let you confirm every field before saving. If you don't have a file, enter the required matching details manually. You can upload biodata anytime later to fill education, career, and family."
          footnote={`PDF, JPG or PNG · under 10 MB · Marathi and English supported. ${stageMeta.remainingHint}`}
          titleEyebrow={stageMeta.eyebrow}
          footnoteIcon={FileText}
          onNext={() => {
            if (!importAvailable && !biodataDone) {
              setGateStage('confirm');
              return;
            }
            if (!biodataDone) {
              setImportOpen(true);
              return;
            }
            setGateStage('aadhaar');
          }}
          nextDisabled={checkingImport}
          nextLoading={checkingImport}
          onBack={onBack}
          onSkip={onContinueLater ? handleContinueLater : undefined}
          skipLabel="Continue later"
          bodyKey="gate-biodata"
        >
          {checkingImport ? (
            <div className="flex items-center gap-3 text-[#6B5344] py-8 justify-center">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-[15px]">Checking biodata import…</span>
            </div>
          ) : !importAvailable && !biodataDone ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#F5D0C8] bg-[#FFF7F5] px-4 py-5 text-[14px] text-[#9A3412]">
                Biodata import is not available right now. You can retry shortly, or continue by entering the required culture and birth details yourself.
              </div>
              <button
                type="button"
                onClick={() => {
                  trackSignupEvent('signup_biodata_skipped', { phase: 'essentials' });
                  setGateStage('confirm');
                }}
                className="w-full min-h-14 rounded-2xl text-[15px] font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #6B1428, #8B2540)' }}
              >
                Enter details manually
              </button>
              <button
                type="button"
                onClick={async () => {
                  setCheckingImport(true);
                  setImportCheckError('');
                  try {
                    const availability = await getBiodataImportAvailability(profileId);
                    setImportAvailable(Boolean(availability?.available));
                    if (availability?.available) {
                      toast.success('Biodata import is available again.');
                    } else {
                      toast.error(
                        availability?.policy?.message
                        || availability?.message
                        || 'Still unavailable. Continue manually or try again later.',
                      );
                    }
                  } catch (error) {
                    setImportAvailable(true);
                    setImportCheckError(
                      error?.response?.data?.message
                      || error?.message
                      || 'Could not verify biodata import right now.',
                    );
                    toast.error('Could not verify import status. You can still try uploading.');
                  } finally {
                    setCheckingImport(false);
                  }
                }}
                className="w-full min-h-12 rounded-2xl border border-[#E8DDD4] bg-white text-[15px] font-semibold text-[#6B5344]"
              >
                Retry import check
              </button>
            </div>
          ) : biodataDone ? (
            <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-5 flex items-start gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-[#16A34A] text-white flex-shrink-0">
                <Check className="w-5 h-5" strokeWidth={3} />
              </span>
              <div>
                <p className="text-[16px] font-semibold text-[#14532D]">Biodata applied</p>
                <p className="mt-1 text-[14px] text-[#166534]">
                  Your details are on the profile. Continue to optional verification.
                </p>
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="mt-3 text-[14px] font-semibold underline underline-offset-4 text-[#6B1428]"
                >
                  Import another file
                </button>
              </div>
            </div>
          ) : (
            <>
              {importCheckError ? (
                <div className="mb-4 rounded-2xl border border-[#F5D0C8] bg-[#FFF7F5] px-4 py-3 text-[13px] text-[#9A3412]">
                  {Array.isArray(importCheckError) ? importCheckError.join(', ') : importCheckError}
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => biodataInputRef.current?.click()}
                className="flex min-h-56 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D7C6BA] bg-white px-6 text-center transition-colors hover:border-[#6B1428] active:scale-[0.99]"
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-[#F8ECEF] text-[#6B1428]">
                  <Upload className="size-6" />
                </span>
                <span className="mt-4 text-[17px] font-bold text-[#1A1A1A]">
                  Choose your biodata file
                </span>
                <span className="mt-1.5 text-[14px] text-[#6B5344]">
                  PDF, JPG or PNG · maximum 10 MB
                </span>
              </button>
              <input
                ref={biodataInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="hidden"
                onChange={(event) => {
                  const chosen = event.target.files?.[0];
                  event.target.value = '';
                  if (!chosen) return;
                  if (chosen.size > BIODATA_MAX_BYTES) {
                    toast.error('Biodata files must be under 10 MB.');
                    return;
                  }
                  setPendingBiodataFile(chosen);
                  setImportOpen(true);
                }}
              />
            </>
          )}
        </FlowScreen>

        <BiodataImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          profileId={profileId}
          onApplied={handleBiodataApplied}
          initialFile={pendingBiodataFile}
        />
      </>
    );
  }

  if (gateStage === 'aadhaar') {
    return (
      <FlowScreen
        progress={progress}
        stepLabel={stageMeta.stepLabel}
        title="Aadhaar verification"
        subtitle="Optional for now — needed later for the Verified badge and to unlock interests. Upload a masked Aadhaar, or skip and do it from Home or Settings."
        footnote={`Mask the Aadhaar number except the last 4 digits before uploading. ${stageMeta.remainingHint}`}
        titleEyebrow={stageMeta.eyebrow}
        footnoteIcon={ShieldCheck}
        onNext={() => {
          if (aadhaarFile && !aadhaarDone) {
            uploadAadhaar();
            return;
          }
          goPastAadhaar();
        }}
        nextLoading={aadhaarUploading || saving}
        onBack={() => setGateStage('biodata')}
        onSkip={goPastAadhaar}
        skipLabel="Skip for now"
        bodyKey="gate-aadhaar"
      >
        {onContinueLater ? (
          <button
            type="button"
            onClick={handleContinueLater}
            className="w-full text-center text-[14px] font-semibold text-[#6B5344] underline-offset-2 hover:underline mb-2"
          >
            Continue later from Home
          </button>
        ) : null}
        {aadhaarDone ? (
          <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-5 flex items-start gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-[#16A34A] text-white flex-shrink-0">
              <Check className="w-5 h-5" strokeWidth={3} />
            </span>
            <div>
              <p className="text-[16px] font-semibold text-[#14532D]">Document submitted</p>
              <p className="mt-1 text-[14px] text-[#166534]">We'll review it and unlock matching after approval.</p>
            </div>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => aadhaarInputRef.current?.click()}
              className="flex min-h-44 w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D7C6BA] bg-white px-6 text-center transition-colors hover:border-[#6B1428]"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F8ECEF] text-[#6B1428]">
                <ShieldCheck className="size-5" />
              </span>
              <span className="mt-3 text-[16px] font-bold text-[#1A1A1A]">
                {aadhaarFile ? aadhaarFile.name : 'Upload masked Aadhaar'}
              </span>
              <span className="mt-1 text-[13px] text-[#6B5344]">PDF, JPG or PNG · under 10 MB</span>
            </button>
            <input
              ref={aadhaarInputRef}
              type="file"
              accept=".pdf,image/jpeg,image/png"
              className="hidden"
              onChange={(e) => {
                handleAadhaarPick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {aadhaarError && <p className="text-[13px] text-[#DC2626]">{aadhaarError}</p>}
          </>
        )}
      </FlowScreen>
    );
  }

  return (
    <FlowScreen
      progress={progress}
      stepLabel={stageMeta.stepLabel}
      titleEyebrow={stageMeta.eyebrow}
      title="Confirm a few details"
      subtitle={biodataDone
        ? 'These matching fields were not found in the biodata — or need a precise location pin.'
        : 'Enter the culture and birth details needed for matching. You can upload biodata anytime later to fill education, career, and family.'}
      footnote={`Birth place must be chosen from the suggestions so kundali can use coordinates. ${stageMeta.remainingHint}`}
      onNext={handleConfirmNext}
      nextLoading={saving}
      onBack={() => setGateStage(biodataDone ? 'aadhaar' : 'biodata')}
      onSkip={onContinueLater ? handleContinueLater : undefined}
      skipLabel="Continue later"
      bodyKey="gate-confirm"
    >
      {missing.includes('community') && (
        <FlowField label="Community">
          <Select value={formData.community || undefined} onValueChange={(v) => setFormField('community', v)}>
            <SelectTrigger className="w-full h-[56px] rounded-2xl border-[#E8DDD4] bg-white text-base">
              <SelectValue placeholder="Select community" />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={6}>
              {COMMUNITY_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
        </FlowField>
      )}

      {missing.includes('currentResidence') && (
        <FlowField label="Current residence">
          <LocationSelect
            prefix="current"
            values={formData}
            onChange={(field, value) => setFormField(field, value)}
            className="mt-1"
          />
        </FlowField>
      )}

      {missing.includes('birthName') && (
        <FlowField label="Birth name (on kundali)">
          <input
            type="text"
            value={formData.birthName || ''}
            onChange={(e) => setFormField('birthName', e.target.value)}
            placeholder="Name as on kundali"
            className={flowInputCls}
          />
        </FlowField>
      )}

      {missing.includes('birthPlace') && (
        <FlowField label="Birth place">
          <BirthPlaceAutocomplete
            value={formData.birthPlace || ''}
            onChange={({ birthPlace, birthLatitude, birthLongitude }) => {
              setFormField('birthPlace', birthPlace);
              setFormField('birthLatitude', birthLatitude);
              setFormField('birthLongitude', birthLongitude);
            }}
          />
        </FlowField>
      )}

      {missing.includes('birthTime') && (
        <FlowField label="Birth time">
          <BirthTimeInput
            value={formData.birthTime || ''}
            onChange={(value) => setFormField('birthTime', value)}
          />
        </FlowField>
      )}

      {confirmError && <p className="text-[13px] text-[#DC2626]">{confirmError}</p>}
    </FlowScreen>
  );
}
