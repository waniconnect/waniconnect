import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';
import { dismissBootSplash } from '../utils/dismissBootSplash';

function shouldUsePwaLanding() {
  return isAllowedMobileAppDevice();
}

/**
 * Entry route for `/`.
 * Mobile / PWA / TWA → login or home immediately (no second React splash).
 * Desktop → marketing landing at `/welcome`.
 *
 * Branding during load is handled once by the native TWA splash + `#wani-boot-splash`
 * in index.html (maroon). A second React splash was causing the double-screen flash.
 */
export function PwaLandingEntry() {
  const { isAuthenticated } = useAuthContext();
  const [usePwaFlow, setUsePwaFlow] = useState(() => shouldUsePwaLanding());

  useEffect(() => {
    const standaloneMedia = window.matchMedia('(display-mode: standalone)');
    const sync = () => setUsePwaFlow(shouldUsePwaLanding());

    sync();
    standaloneMedia.addEventListener('change', sync);
    return () => {
      standaloneMedia.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!usePwaFlow) {
      dismissBootSplash();
    }
  }, [usePwaFlow]);

  if (!usePwaFlow) {
    return <Navigate to="/welcome" replace />;
  }

  return <Navigate to={isAuthenticated ? '/home' : '/login'} replace />;
}
