import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';

const ALLOWED_ROLES = new Set(['ADMIN']);

function getRoleFromToken(token) {
  if (!token) return '';
  try {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) return '';
    const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    return typeof payload?.role === 'string' ? payload.role : '';
  } catch {
    return '';
  }
}

/**
 * Wraps admin-only routes. Auth is already enforced by PrivateRoute,
 * this guard enforces role-level access.
 */
export function AdminRoute() {
  const { user, token } = useAuthContext();
  const location = useLocation();
  const role = user?.role || getRoleFromToken(token);

  if (!ALLOWED_ROLES.has(role)) {
    return <Navigate to="/admin/login" replace state={{ fromPath: location.pathname }} />;
  }

  if (location.pathname !== '/admin') {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}
