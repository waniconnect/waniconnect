import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { getVerificationStatus } from '../../services/verificationService';

export function ProfileVerificationRoute() {
  const { user } = useAuthContext();
  const location = useLocation();
  const [state, setState] = useState({ loading: true, approved: false });

  useEffect(() => {
    let active = true;
    if (!['CREATOR', 'CANDIDATE'].includes(user?.role)) {
      setState({ loading: false, approved: true });
      return () => {
        active = false;
      };
    }

    setState((previous) => ({ ...previous, loading: true }));
    getVerificationStatus()
      .then((result) => {
        if (active) {
          setState({
            loading: false,
            approved: result?.verificationStatus === 'APPROVED' && result?.contactVerified,
          });
        }
      })
      .catch(() => {
        if (active) setState({ loading: false, approved: false });
      });
    return () => {
      active = false;
    };
  }, [user?.role, location.pathname]);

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
