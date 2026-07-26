import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { CheckCircle2, LogOut, Settings, UserRoundPen } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { useAuthContext } from '../../context/AuthContext';
import { getVerificationStatus } from '../../services/verificationService';

export function ProfileVerificationScreen() {
  const navigate = useNavigate();
  const { logout } = useAuthContext();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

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
    refreshStatus();
  }, []);

  const ready = status?.verificationStatus === 'APPROVED' && status?.contactVerified;
  const approvedWaitingContacts = status?.verificationStatus === 'APPROVED' && !status?.contactVerified;
  const pendingReview = status?.verificationStatus === 'PENDING_REVIEW';

  useEffect(() => {
    if (ready) {
      navigate('/home', { replace: true });
    }
  }, [ready, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8F9FB] dark:bg-[#0f1117]">
      <div className="hidden h-full flex-shrink-0 lg:flex"><AppSidebar /></div>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppNavbar title="Profile Verification" />
        <main className="flex-1 overflow-y-auto p-4 sm:p-7">
          <div className="mx-auto max-w-3xl space-y-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A7229]">
                Account access
              </p>
              <h1 className="mt-1 text-2xl font-bold text-[#4A0D1C] dark:text-[#e8e9f3]">
                {ready
                  ? 'You are ready to start matching'
                  : approvedWaitingContacts
                    ? 'Verify your email and WhatsApp'
                    : pendingReview
                      ? 'Waiting for admin approval'
                      : 'Verify your profile to start matching'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280] dark:text-[#8b8fa8]">
                {ready
                  ? 'Your contacts and Aadhaar verification are complete.'
                  : approvedWaitingContacts
                    ? 'Admin approval is done. Finish verifying the email and WhatsApp on this account in Edit Profile, then return here.'
                    : pendingReview
                      ? 'Your masked Aadhaar was submitted. Matching unlocks after an admin approves this profile.'
                      : 'Search, profile browsing, interests, Kundali matching, and chat remain locked until both contacts on this account are verified, a masked Aadhaar is submitted, and an admin approves the profile.'}
              </p>
            </div>

            {ready ? (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <h2 className="font-semibold">Profile verified</h2>
                    <p className="mt-1 text-sm opacity-80">Opening your dashboard…</p>
                  </div>
                </div>
              </section>
            ) : (
              <ProfileVerificationCard onStatusChange={setStatus} />
            )}

            <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 dark:border-[#2d3148] dark:bg-[#1c1f2e]">
              <h2 className="font-semibold text-[#1A1A1A] dark:text-[#e8e9f3]">
                What you can do while waiting
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => navigate('/profile/me/edit')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#6B1428] px-4 py-2.5 text-sm font-semibold text-white"
                >
                  <UserRoundPen className="h-4 w-4" />
                  {approvedWaitingContacts ? 'Verify contacts in Edit Profile' : 'Complete or edit profile'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/settings')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#4A0D1C] dark:border-[#2d3148] dark:text-[#E8D5A3]"
                >
                  <Settings className="h-4 w-4" />
                  Account settings
                </button>
              </div>
              <button
                type="button"
                onClick={refreshStatus}
                disabled={loading}
                className="mt-3 min-h-[44px] w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-semibold text-[#4A0D1C] dark:border-[#2d3148] dark:text-[#E8D5A3]"
              >
                Refresh verification status
              </button>
              {ready && (
                <button
                  type="button"
                  onClick={() => navigate('/home', { replace: true })}
                  className="mt-3 min-h-[44px] w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Continue to dashboard
                </button>
              )}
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
