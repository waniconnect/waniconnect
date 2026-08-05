import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';
import { MobileAppOnlyScreen } from './MobileAppOnlyScreen';
import { AppHistoryGuard } from '../common/AppHistoryGuard';
import { useQuietPushResubscribe } from '../components/EnablePushPrompt';

const DESKTOP_CONSOLE_ROLES = new Set(['ADMIN', 'STAFF', 'COMMUNITY_MANAGER']);

/**
 * Wraps all authenticated routes. Redirects to /login when the user is not
 * logged in, preserving the intended destination via the `state` prop so that
 * a post-login redirect can be implemented later.
 *
 * Candidate/creator app routes require Android phone or iPhone (or installed PWA).
 * Admin / staff / community consoles stay available on desktop.
 */
export function PrivateRoute() {
  const { isAuthenticated, user } = useAuthContext();
  const location = useLocation();

  // Refresh push endpoint after login when permission is already granted (no prompt).
  useQuietPushResubscribe(
    Boolean(isAuthenticated && user && !DESKTOP_CONSOLE_ROLES.has(user.role)),
  );

  if (!isAuthenticated) {
    const to = location.pathname.startsWith('/admin')
      ? '/admin/login'
      : location.pathname.startsWith('/staff')
        ? '/staff/login'
        : location.pathname.startsWith('/community')
          ? '/community/login'
          : '/login';
    return <Navigate to={to} replace />;
  }

  // Keep admins inside the admin console (including nested routes like /admin/verifications).
  if (user?.role === 'ADMIN' && !location.pathname.startsWith('/admin') && location.pathname !== '/forbidden') {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role === 'STAFF' && !location.pathname.startsWith('/staff') && location.pathname !== '/forbidden') {
    return <Navigate to="/staff" replace />;
  }

  if (user?.role === 'COMMUNITY_MANAGER' && !location.pathname.startsWith('/community') && location.pathname !== '/forbidden') {
    return <Navigate to="/community" replace />;
  }

  if (!DESKTOP_CONSOLE_ROLES.has(user?.role) && !isAllowedMobileAppDevice()) {
    return <MobileAppOnlyScreen variant="app" />;
  }

  return (
    <>
      <AppHistoryGuard />
      <Outlet />
    </>
  );
}
