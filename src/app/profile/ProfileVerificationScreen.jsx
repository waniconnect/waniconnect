import { useState } from 'react';
import { useNavigate } from 'react-router';
import { LogOut, Settings, UserRoundPen } from 'lucide-react';
import { AppSidebar } from '../common/sidebar';
import { AppNavbar } from '../common/navbar';
import { ProfileVerificationCard } from '../components/ProfileVerificationCard';
import { useAuthContext } from '../../context/AuthContext';

export function ProfileVerificationScreen() {
  const navigate = useNavigate();
  const { logout } = useAuthContext();
  const [status, setStatus] = useState(null);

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
                Verify your profile to start matching
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#6B7280] dark:text-[#8b8fa8]">
                Search, profile browsing, interests, Kundali matching, and chat remain locked
                until both contacts are verified, a masked Aadhaar is submitted, and an admin
                approves the candidate profile.
              </p>
            </div>

            <ProfileVerificationCard onStatusChange={setStatus} />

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
                  Complete or edit profile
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
              {status?.verificationStatus === 'APPROVED' && status?.contactVerified && (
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
