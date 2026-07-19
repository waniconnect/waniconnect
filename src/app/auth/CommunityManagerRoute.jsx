import { Navigate, useLocation } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { CommunityLayout } from '../community/CommunityLayout';

const ALLOWED_ROLES = new Set(['COMMUNITY_MANAGER']);

export function CommunityManagerRoute() {
  const { user } = useAuthContext();
  const location = useLocation();
  const role = user?.role || '';

  if (!ALLOWED_ROLES.has(role)) {
    return <Navigate to="/forbidden" replace state={{ fromPath: location.pathname }} />;
  }

  return <CommunityLayout />;
}
