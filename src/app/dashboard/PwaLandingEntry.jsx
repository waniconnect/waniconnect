import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { useAuthContext } from '../../context/AuthContext';
import { isAllowedMobileAppDevice } from '../utils/deviceAccess';
import { dismissBootSplash } from '../utils/dismissBootSplash';

function shouldUsePwaLanding() {
  return isAllowedMobileAppDevice();
}

/** Googlebot smartphone (and peers) must see /welcome — never /login noindex. */
function isSearchEngineBot() {
  if (typeof navigator === 'undefined') return false;
  return /Googlebot|Google-InspectionTool|AdsBot-Google|bingbot|BingPreview|DuckDuckBot|Baiduspider|YandexBot|Applebot|Slurp|facebookexternalhit|Twitterbot|LinkedInBot/i.test(
    navigator.userAgent || '',
  );
}

/**
 * Entry route for `/`.
 * Mobile / PWA / TWA → login or home immediately (no second React splash).
 * Desktop → marketing landing at `/welcome`.
 * Crawlers always → `/welcome` (indexable), even when UA looks like a phone.
 *
 * Branding during load is handled by the app canvas background (no branded splash).
 * A second React splash was causing the double-screen flash.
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
    if (!usePwaFlow || isSearchEngineBot()) {
      dismissBootSplash();
    }
  }, [usePwaFlow]);

  if (isSearchEngineBot() || !usePwaFlow) {
    return <Navigate to="/welcome" replace />;
  }

  return <Navigate to={isAuthenticated ? '/home' : '/login'} replace />;
}
