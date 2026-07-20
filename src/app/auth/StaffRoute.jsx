import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';

const ALLOWED_ROLES = new Set(['STAFF']);

export function StaffRoute() {
  const { user } = useAuthContext();
  const location = useLocation();
  const role = user?.role || '';

  if (!ALLOWED_ROLES.has(role)) {
    return <Navigate to="/forbidden" replace state={{ fromPath: location.pathname }} />;
  }

  if (!location.pathname.startsWith('/staff')) {
    return <Navigate to="/staff" replace />;
  }

  return <Outlet />;
}
