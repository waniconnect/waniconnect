import { Outlet } from 'react-router';

/**
 * Soft selfie browse gate replaced the hard matching lockout.
 * Matching routes stay reachable; Discover / Profile View enforce the limit.
 */
export function ProfileVerificationRoute() {
  return <Outlet />;
}
