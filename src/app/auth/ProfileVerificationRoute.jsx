import { useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { getVerificationStatus } from '../../services/verificationService';

/**
 * Gate matching surfaces on verification. Do not re-fetch / unmount the outlet
 * on every pathname change — that flashed a spinner and felt like random
 * redirects when switching tabs or opening profiles.
 */
export function ProfileVerificationRoute() {
  const { user } = useAuthContext();
  const location = useLocation();
  const approvedRef = useRef(false);
  const [state, setState] = useState({ loading: true, approved: false });

  useEffect(() => {
    let active = true;
    if (!['CREATOR', 'CANDIDATE'].includes(user?.role)) {
      approvedRef.current = true;
      setState({ loading: false, approved: true });
      return () => {
        active = false;
      };
    }

    if (approvedRef.current) {
      setState({ loading: false, approved: true });
      return () => {
        active = false;
      };
    }

    setState({ loading: true, approved: false });
    getVerificationStatus()
      .then((result) => {
        if (!active) return;
        const approved = result?.verificationStatus === 'APPROVED' && result?.contactVerified;
        approvedRef.current = approved;
        setState({ loading: false, approved });
      })
      .catch(() => {
        if (!active) return;
        approvedRef.current = false;
        setState({ loading: false, approved: false });
      });

    return () => {
      active = false;
    };
  }, [user?.role]);

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] dark:bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#6B1428] border-t-transparent" />
      </div>
    );
  }

  if (!state.approved) {
    return (
      <Navigate
        to="/profile/verification"
        replace
        state={{ requestedPath: location.pathname }}
      />
    );
  }
  return <Outlet />;
}
