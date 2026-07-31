import { Outlet } from 'react-router';

/**
 * Soft Aadhaar browse gate replaced the hard matching lockout.
 * Matching routes stay reachable; Discover / Profile View enforce the limit.
 */
export function ProfileVerificationRoute() {
  return <Outlet />;
}
