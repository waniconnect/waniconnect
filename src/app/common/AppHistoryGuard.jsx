import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import {
  getActiveTab,
  isAppShellTab,
  isChatThreadPath,
  normalizeAppPath,
  setActiveTab,
} from './navigateAppTab';
import { noteHistoryEvent } from './historyDebug';

/**
 * Observe-only shell sync for the candidate PWA.
 *
 * Does NOT call navigate / navigate(-1) / replace. History must be correct by
 * construction via navigateAppTab, navigateDrillIn, and navigateBack.
 *
 * Remaining job: keep sessionStorage wani.activeTab aligned with the URL so
 * tab chrome and returnTo helpers stay accurate after browser Back.
 */
export function AppHistoryGuard() {
  const location = useLocation();
  const navigationType = useNavigationType();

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

    noteHistoryEvent('AppHistoryGuard', {
      navigationType,
      pathname: path,
      activeTab: getActiveTab(),
      locationState: location.state,
      mode: 'observe-only',
    });

    if (isChatThreadPath(normalized)) {
      setActiveTab('/chat');
      return;
    }

    if (isAppShellTab(normalized)) {
      setActiveTab(normalized);
    }
  }, [
    location.pathname,
    location.key,
    location.state,
    navigationType,
  ]);

  return null;
}
