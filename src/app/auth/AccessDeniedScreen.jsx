import { useLocation, useNavigate } from 'react-router';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { NavbarUtils } from '../common/navbar';

export function AccessDeniedScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const deniedPath = location.state?.fromPath || '/admin';

  return (
    <div className="min-h-screen bg-[#F8F9FB] dark:bg-background text-foreground p-4 sm:p-8">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-end mb-4">
          <NavbarUtils />
        </div>

        <section className="bg-card rounded-2xl border border-[#E5E7EB] dark:border-border p-6 sm:p-8 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">403 Error</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold">Access Denied</h1>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            You are signed in, but your account does not have permission to access this page.
          </p>

          <div className="mt-5 rounded-xl border border-[#E5E7EB] dark:border-border bg-[#F8F9FB] dark:bg-background px-3 py-2 text-xs sm:text-sm text-muted-foreground">
            Attempted path: {deniedPath}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              onClick={() => navigate('/home')}
              className="h-10 px-4 rounded-xl bg-[#6C5CE7] hover:bg-[#5b4bd6] text-white text-sm font-medium"
            >
              Go to Home
            </button>
            <button
              onClick={() => navigate(-1)}
              className="h-10 px-4 rounded-xl border border-[#E5E7EB] dark:border-border text-sm font-medium hover:bg-[#F8F9FB] dark:hover:bg-background inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
