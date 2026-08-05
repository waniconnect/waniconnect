import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { useAuthContext } from '../../context/AuthContext';
import { getVerificationStatus } from '../../services/verificationService';

function isBrowseUnlocked(status) {
  const value = String(status?.verificationStatus || '').toUpperCase();
  return value === 'PENDING_REVIEW' || value === 'APPROVED';
}

export function ProfileVerificationScreen() {
  const navigate = useNavigate();
  const { user } = useAuthContext();
  const [status, setStatus] = useState(null);
  const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';

  useEffect(() => {
    if (!isCandidate) {
      navigate('/settings', { replace: true });
      return undefined;
    }
    let cancelled = false;
    getVerificationStatus()
      .then((next) => {
        if (!cancelled) setStatus(next);
      })
      .catch(() => {
        // Keep null status; card will still load its own status.
      });
    return () => { cancelled = true; };
  }, [isCandidate, navigate]);

  const browse = status?.browseAccess;
  const unlocked = isBrowseUnlocked(status);
  const pendingReview = String(status?.verificationStatus || '').toUpperCase() === 'PENDING_REVIEW';
  const approved = String(status?.verificationStatus || '').toUpperCase() === 'APPROVED';
  const rejected = String(status?.verificationStatus || '').toUpperCase() === 'REJECTED';
  const isCreator = user?.role === 'CREATOR';
  const relation = browse?.relationLabel || (isCreator ? "your candidate's" : 'your');
  // Prefer status-driven headlines so a disabled browse gate never looks like "submitted".
  const copy = browse?.copy;
  const title = approved
    ? (copy?.title || 'Profile verified')
    : pendingReview
      ? (copy?.title || 'Verification submitted')
      : rejected
        ? (copy?.title || 'Upload a corrected Aadhaar')
        : (copy?.title || 'Verify to unlock chat');
  const body = approved
    ? (copy?.body || 'Your Aadhaar verification is complete. You have the Verified badge and can chat freely.')
    : pendingReview
      ? (copy?.body || `Thanks — ${relation} masked Aadhaar is with our team. After approval the file is deleted.`)
      : rejected
        ? (copy?.body || `Please re-upload ${relation} masked Aadhaar so we can complete verification.`)
        : (copy?.body
          || `Upload ${relation} masked Aadhaar to get the Verified badge and unlock chatting. Other features stay available meanwhile.`);

  return (
    <div className="flex h-screen overflow-hidden bg-[linear-gradient(165deg,#FFF8F0_0%,#F8ECEF_42%,#F3E4D7_100%)] dark:bg-background">
      <div className="hidden h-full flex-shrink-0 lg:flex"><AppSidebar /></div>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppNavbar title="Profile verification" />
        <main className="flex-1 overflow-y-auto p-4 sm:p-7">
          <div className="mx-auto max-w-3xl space-y-5">
            <div className="rounded-[28px] border border-[#E8C9A0]/70 bg-white/80 p-5 shadow-[0_18px_40px_rgba(74,13,28,0.06)] backdrop-blur-sm dark:border-border dark:bg-card/90 sm:p-7">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#6B1428]/10 text-[#6B1428] dark:bg-[#E8D5A3]/15 dark:text-[#E8D5A3]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7229]">
                Privacy & genuineness
              </p>
              <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-[#4A0D1C] dark:text-foreground">
                {title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#7A5C20] dark:text-muted-foreground">
                {body}
              </p>
            </div>

            {unlocked ? (
              <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-5 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <h2 className="font-semibold">
                      {approved ? 'Verified' : 'Document under review'}
                    </h2>
                    <p className="mt-1 text-sm opacity-80">
                      {approved
                        ? 'You have the Verified badge and can chat with matches.'
                        : 'We are reviewing your Aadhaar. You will get the Verified badge and chat access after approval.'}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <ProfileVerificationCard onStatusChange={setStatus} tone="soft" />
            )}

            {!approved ? (
              <section className="rounded-2xl border border-[#E8C9A0]/60 bg-white/75 p-5 dark:border-border dark:bg-card">
                <h2 className="font-semibold text-[#4A0D1C] dark:text-foreground">
                  You can still use the app
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-[#7A5C20] dark:text-muted-foreground">
                  All features stay available except chatting and the Verified badge.
                  Once you upload your masked Aadhaar and it is approved, you get the badge and can continue chatting with matches.
                </p>
              </section>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
