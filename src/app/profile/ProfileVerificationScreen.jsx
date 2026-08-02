import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, LogOut, Settings, ShieldCheck, UserRoundPen } from 'lucide-react';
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
  const { logout, user } = useAuthContext();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const isCandidate = String(user?.role || '').toUpperCase() === 'CANDIDATE';

  const refreshStatus = async () => {
    try {
      const next = await getVerificationStatus();
      setStatus(next);
    } catch {
      // Keep last known status if refresh fails.
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isCandidate) {
      navigate('/settings', { replace: true });
      return;
    }
    refreshStatus();
  }, [isCandidate, navigate]);

  const browse = status?.browseAccess;
  const unlocked = isBrowseUnlocked(status);
  const pendingReview = status?.verificationStatus === 'PENDING_REVIEW';
  const approved = status?.verificationStatus === 'APPROVED';
  const rejected = status?.verificationStatus === 'REJECTED';
  const isCreator = user?.role === 'CREATOR';
  const relation = browse?.relationLabel || (isCreator ? "your candidate's" : 'your');
  const copy = browse?.copy;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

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
                {copy?.title
                  || (approved
                    ? 'Profile verified'
                    : pendingReview
                      ? 'Verification submitted'
                      : rejected
                        ? 'Upload a corrected Aadhaar'
                        : 'Verify to browse more profiles')}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#7A5C20] dark:text-muted-foreground">
                {copy?.body
                  || (approved
                    ? 'Your Aadhaar verification is complete. You can browse freely.'
                    : pendingReview
                      ? `Thanks — ${relation} masked Aadhaar is with our team. Browsing is unlocked while we review. After approval the file is deleted.`
                      : `To see more profiles and help maintain privacy, please upload ${relation} masked Aadhaar card. It is not stored long-term — once an admin approves, the Aadhaar is deleted. This is only for verification so we can keep genuine profiles on WaniConnect.`)}
              </p>
              {browse?.enabled && !unlocked ? (
                <p className="mt-3 text-sm font-medium text-[#6B1428] dark:text-[#E8D5A3]">
                  Free previews left: {browse.remaining ?? 0} of {browse.limit ?? 7}
                </p>
              ) : null}
            </div>

            {unlocked ? (
              <section className="rounded-2xl border border-emerald-200/80 bg-emerald-50/90 p-5 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <h2 className="font-semibold">
                      {approved ? 'Verified' : 'Browsing unlocked'}
                    </h2>
                    <p className="mt-1 text-sm opacity-80">
                      {approved
                        ? 'You can keep exploring matches.'
                        : 'You can keep browsing while admin reviews your document.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/search', { replace: true })}
                      className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#6B1428] px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      Continue browsing
                    </button>
                  </div>
                </div>
              </section>
            ) : (
              <ProfileVerificationCard onStatusChange={setStatus} tone="soft" />
            )}

            <section className="rounded-2xl border border-[#E8C9A0]/60 bg-white/75 p-5 dark:border-border dark:bg-card">
              <h2 className="font-semibold text-[#4A0D1C] dark:text-foreground">
                You can still use the app
              </h2>
              <p className="mt-1 text-sm text-[#7A5C20] dark:text-muted-foreground">
                Home, edit profile, settings, and your first {browse?.limit || 7} profile previews stay available. Upload unlocks unlimited browsing.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => navigate('/profile/me/edit')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#6B1428] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <UserRoundPen className="h-4 w-4" />
                  Edit profile
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E8C9A0] px-4 py-2.5 text-sm font-semibold text-[#4A0D1C] dark:border-border dark:text-[#E8D5A3]"
                >
                  <Settings className="h-4 w-4" />
                  Account settings
                </button>
              </div>
              <button
                type="button"
                onClick={refreshStatus}
                disabled={loading}
                className="mt-3 min-h-[44px] w-full rounded-xl border border-[#E8C9A0] px-4 py-2.5 text-sm font-semibold text-[#4A0D1C] dark:border-border dark:text-[#E8D5A3]"
              >
                Refresh status
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-red-600"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
