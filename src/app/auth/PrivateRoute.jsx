import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';

/**
 * Wraps all authenticated routes. Redirects to /login when the user is not
 * logged in, preserving the intended destination via the `state` prop so that
 * a post-login redirect can be implemented later.
 */
export function PrivateRoute() {
  const { isAuthenticated, user } = useAuthContext();
  const location = useLocation();

  if (!isAuthenticated) {
    const to = location.pathname.startsWith('/admin')
      ? '/admin/login'
      : location.pathname.startsWith('/staff')
        ? '/staff/login'
        : '/login';
    return <Navigate to={to} replace />;
  }

  if (user?.role === 'ADMIN' && location.pathname !== '/admin' && location.pathname !== '/forbidden') {
    return <Navigate to="/admin" replace />;
  }

  if (user?.role === 'STAFF' && location.pathname !== '/staff' && location.pathname !== '/forbidden') {
    return <Navigate to="/staff" replace />;
  }

  return <Outlet />;
}
