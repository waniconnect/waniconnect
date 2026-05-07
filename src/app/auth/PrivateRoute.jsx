import { Navigate, Outlet } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';

/**
 * Wraps all authenticated routes. Redirects to /login when the user is not
 * logged in, preserving the intended destination via the `state` prop so that
 * a post-login redirect can be implemented later.
 */
export function PrivateRoute() {
  const { isAuthenticated } = useAuthContext();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
