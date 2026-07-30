import { useEffect } from 'react';
import { useLocation } from 'react-router';
import {
  isAppShellTab,
  isChatThreadPath,
  normalizeAppPath,
  setActiveTab,
} from './navigateAppTab';

/**
 * Observe-only shell sync for the candidate PWA.
 * Does NOT call navigate / rewrite history — only keeps wani.activeTab in sync.
 */
export function AppHistoryGuard() {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    if (
      path.startsWith('/admin')
      || path.startsWith('/staff')
      || path.startsWith('/community')
    ) {
      return;
    }

    const normalized = normalizeAppPath(path);
    if (isChatThreadPath(normalized)) {
      setActiveTab('/chat');
      return;
    }
    if (isAppShellTab(normalized)) {
      setActiveTab(normalized);
    }
  }, [location.pathname, location.key]);

  return null;
}
