import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  getVerificationStatus,
  resolveAadhaarContentType,
  uploadMaskedAadhaar,
} from '../../services/verificationService';

const MAX_BYTES = 10 * 1024 * 1024;

function buildStatusCopy(status) {
  const browse = status?.browseAccess;
  const relation = browse?.relationLabel || 'your';
  const isSelf = String(browse?.profileFor || 'SELF').toUpperCase() === 'SELF';
  const whose = isSelf ? 'your masked Aadhaar' : `${relation} masked Aadhaar`;
  const softBody = browse?.copy?.body;

  return {
    DOCUMENT_PENDING: {
      title: browse?.copy?.title || 'Upload masked Aadhaar to see more',
      body: softBody
        || `To see more profiles and maintain privacy, upload ${whose}. It is not stored long-term — after admin approval the file is deleted. This keeps genuine profiles on WaniConnect.`,
      tone: 'amber',
      Icon: ShieldCheck,
    },
    PENDING_REVIEW: {
      title: 'Verification under review',
      body: softBody
        || `Your document was submitted securely. Browsing is unlocked while admin reviews. After approval, ${whose} is deleted.`,
      tone: 'blue',
      Icon: Clock3,
    },
    APPROVED: {
      title: 'Profile verified',
      body: 'Admin approval is complete.',
      tone: 'green',
      Icon: CheckCircle2,
    },
    REJECTED: {
      title: 'Verification needs attention',
      body: softBody
        || `Please review the reason below and re-upload ${whose}. Browsing locks again until you upload a corrected document.`,
      tone: 'red',
      Icon: AlertCircle,
    },
    ON_HOLD: {
      title: 'Upload masked Aadhaar to continue browsing',
      body: softBody
        || `Complete contact checks if needed, then upload ${whose} to unlock more profiles.`,
      tone: 'red',
      Icon: AlertCircle,
    },
  };
}

const TONES = {
  amber: 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100',
  blue: 'border-blue-200 bg-blue-50 text-blue-950 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-100',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100',
  red: 'border-red-200 bg-red-50 text-red-950 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-100',
  soft: 'border-[#E8C9A0]/80 bg-[#FFF8F0] text-[#4A0D1C] dark:border-border dark:bg-card dark:text-foreground',
};

export function ProfileVerificationCard({ onStatusChange, className = '', tone }) {
  const inputRef = useRef(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadStatus = async () => {
    try {
      const next = await getVerificationStatus();
      setStatus(next);
      onStatusChange?.(next);
      setError('');
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not load verification status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!resolveAadhaarContentType(file)) {
      setError('Upload a PDF, JPG, or PNG file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('The verification document must be under 10 MB.');
      return;
    }
    if (!status?.profileId) {
      setError('Complete your basic profile before uploading a verification document.');
      return;
    }

    setUploading(true);
    setError('');
    try {
      await uploadMaskedAadhaar(status.profileId, file);
      await loadStatus();
    } catch (uploadError) {
      setError(
        uploadError?.response?.data?.message
        || uploadError?.message
        || 'Could not upload the verification document.',
      );
    } finally {
      setUploading(false);
    }
  };

  // Approved profiles: no success banner on edit/home.
  if (!loading && status?.verificationStatus === 'APPROVED') {
    return null;
  }

  if (loading) {
    return null;
  }

  const STATUS_COPY = buildStatusCopy(status);
  const current = STATUS_COPY[status?.verificationStatus] || STATUS_COPY.DOCUMENT_PENDING;
  const Icon = current.Icon;
  const canUpload = ['DOCUMENT_PENDING', 'REJECTED', 'ON_HOLD'].includes(
    status?.verificationStatus || 'DOCUMENT_PENDING',
  );
  const toneClass = tone === 'soft' ? TONES.soft : TONES[current.tone];
  const uploadLabel = String(status?.browseAccess?.profileFor || 'SELF').toUpperCase() === 'SELF'
    ? 'Upload masked Aadhaar'
    : `Upload ${status?.browseAccess?.relationLabel || "candidate's"} Aadhaar`;

  return (
    <section className={`rounded-2xl border p-4 sm:p-5 ${toneClass} ${className}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          <div className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white/70 dark:bg-black/20">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold">{current.title}</h2>
            <p className="mt-1 text-sm opacity-80">{current.body}</p>
            {status?.verificationDecisionReason && (
              <p className="mt-2 rounded-lg bg-white/70 px-3 py-2 text-sm font-medium dark:bg-black/20">
                Reason: {status.verificationDecisionReason}
              </p>
            )}
            {canUpload && (
              <div className="mt-3 space-y-1 text-xs opacity-80">
                <p className="font-semibold">Upload only a masked Aadhaar showing the last 4 digits.</p>
                <p>PDF, JPG, or PNG · maximum 10 MB · not stored long-term · deleted after admin approval.</p>
              </div>
            )}
          </div>
        </div>

        {canUpload && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading || !status?.profileId}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[42px] flex-shrink-0 items-center justify-center gap-2 rounded-xl bg-[#6B1428] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? 'Uploading…' : uploadLabel}
            </button>
          </>
        )}
      </div>

      {status?.document?.originalFileName && (
        <div className="mt-3 flex items-center gap-2 border-t border-current/10 pt-3 text-xs opacity-75">
          <FileCheck2 className="h-4 w-4 flex-shrink-0" />
          <span className="truncate">{status.document.originalFileName}</span>
        </div>
      )}
      {error && <p className="mt-3 text-sm font-medium text-red-700 dark:text-red-300">{error}</p>}
    </section>
  );
}
