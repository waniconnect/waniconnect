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
import { useAuthContext } from '../../context/AuthContext';

const MAX_BYTES = 10 * 1024 * 1024;

function buildStatusCopy(status) {
  const browse = status?.browseAccess;
  const relation = browse?.relationLabel || 'your';
  const isSelf = String(browse?.profileFor || 'SELF').toUpperCase() === 'SELF';
  const whose = isSelf ? 'your masked Aadhaar' : `${relation} masked Aadhaar`;

  return {
    DOCUMENT_PENDING: {
      eyebrow: 'Profile privacy',
      title: browse?.copy?.title || 'Upload masked Aadhaar to verify',
      detail: `Upload ${whose} · deleted after approval`,
      tone: 'amber',
      Icon: ShieldCheck,
    },
    PENDING_REVIEW: {
      eyebrow: 'Under review',
      title: 'Verification under review',
      detail: 'You will get the Verified badge and chat access after approval.',
      tone: 'blue',
      Icon: Clock3,
    },
    APPROVED: {
      eyebrow: 'Verified',
      title: 'Profile verified',
      detail: 'Admin approval is complete.',
      tone: 'green',
      Icon: CheckCircle2,
    },
    REJECTED: {
      eyebrow: 'Needs attention',
      title: 'Re-upload masked Aadhaar',
      detail: `Please upload a corrected ${whose}.`,
      tone: 'red',
      Icon: AlertCircle,
    },
    ON_HOLD: {
      eyebrow: 'Action needed',
      title: 'Upload masked Aadhaar to continue',
      detail: `Upload ${whose} to unlock more profiles.`,
      tone: 'red',
      Icon: AlertCircle,
    },
  };
}

const TONES = {
  amber: 'border-[#E8D5A3]/70 bg-[#FFF8F0] dark:border-[#C4A052]/25 dark:bg-muted',
  blue: 'border-blue-200/80 bg-blue-50/80 dark:border-blue-900/40 dark:bg-blue-950/25',
  green: 'border-emerald-200/80 bg-emerald-50/80 dark:border-emerald-900/40 dark:bg-emerald-950/25',
  red: 'border-red-200/80 bg-red-50/80 dark:border-red-900/40 dark:bg-red-950/25',
  soft: 'border-[#E8D5A3]/70 bg-[#F6EEF4] dark:border-[#C4A052]/25 dark:bg-muted',
};

export function ProfileVerificationCard({ onStatusChange, className = '', tone }) {
  const { user } = useAuthContext();
  const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';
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
    if (!isCandidate) {
      setLoading(false);
      return undefined;
    }
    loadStatus();
    return undefined;
  }, [isCandidate]);

  if (!isCandidate) {
    return null;
  }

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
    ? 'Upload'
    : 'Upload';

  return (
    <section
      className={`w-full rounded-2xl border px-4 py-3.5 relative overflow-hidden ${toneClass} ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 min-w-0">
          <Icon className="w-3.5 h-3.5 shrink-0 text-[#C45C3E] dark:text-[#E8A878]" />
          <p className="text-sm font-semibold text-[#4A0D1C] dark:text-[#E8D5A3] truncate">
            {current.eyebrow}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] leading-snug text-[#4A0D1C]/90 dark:text-muted-foreground">
            {current.title}
          </p>
          <p className="text-[15px] font-bold leading-snug text-[#4A0D1C] dark:text-foreground mt-0.5">
            {current.detail}
          </p>
          {status?.verificationDecisionReason ? (
            <p className="mt-1.5 text-[11px] leading-snug text-red-700/90 dark:text-red-300 line-clamp-2">
              Reason: {status.verificationDecisionReason}
            </p>
          ) : null}
          {status?.document?.originalFileName && !canUpload ? (
            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] opacity-70 truncate max-w-full">
              <FileCheck2 className="h-3 w-3 shrink-0" />
              <span className="truncate">{status.document.originalFileName}</span>
            </p>
          ) : null}
        </div>

        {canUpload ? (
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
              className="shrink-0 min-h-[34px] h-[34px] px-3.5 rounded-full bg-card border border-[#E8DDD4] dark:border-border text-[12px] font-semibold text-[#4A0D1C] dark:text-[#E8D5A3] inline-flex items-center gap-1.5 shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {uploading ? 'Uploading…' : uploadLabel}
            </button>
          </>
        ) : null}
      </div>

      {error ? (
        <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
      ) : null}
    </section>
  );
}
