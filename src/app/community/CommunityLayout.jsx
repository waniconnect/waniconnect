import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { CommunitySidebar } from './CommunitySidebar';
import { CommunityTopNavbar, CommunityMobileNavbar } from './CommunityNavbar';
import { CommunityLayoutContext } from './communityLayoutContext';
import { useAuthContext } from '../../context/AuthContext';
import { getCommunityDashboard, getCommunityCrmFeatures } from '../../services/communityService';
import { mergeCommunityCrmFeatures } from '../../config/communityCrmFeatures';
import { useCommunityOnline } from './useCommunityOnline';

export function CommunityLayout() {
  const navigate = useNavigate();
  const { logout } = useAuthContext();
  const [groupName, setGroupName] = useState('');
  const [headerMeta, setHeaderMeta] = useState(null);
  const [features, setFeatures] = useState(() => mergeCommunityCrmFeatures());
  const online = useCommunityOnline();

  const refreshCommunityMeta = useCallback(async () => {
    try {
      const [data, flagData] = await Promise.all([
        getCommunityDashboard(),
        getCommunityCrmFeatures().catch(() => null),
      ]);
      setGroupName(data?.groupName || '');
      const merged = mergeCommunityCrmFeatures(flagData || data?.features || {});
      setFeatures(merged);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    refreshCommunityMeta();
  }, [refreshCommunityMeta]);

  const handleLogout = () => {
    logout();
    navigate('/community/login', { replace: true });
  };

  const contextValue = useMemo(
    () => ({
      groupName,
      headerMeta,
      setHeaderMeta,
      refreshCommunityMeta,
      online,
      features,
    }),
    [groupName, headerMeta, refreshCommunityMeta, online, features],
  );

  return (
    <CommunityLayoutContext.Provider value={contextValue}>
      <div className="community-crm-shell flex h-screen bg-muted/30 dark:bg-background overflow-hidden">
        <div className="hidden lg:flex h-full flex-shrink-0">
          <CommunitySidebar groupName={groupName} features={features} />
        </div>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <CommunityTopNavbar onLogout={handleLogout} online={online} />

          <main className="flex-1 overflow-y-auto overflow-x-hidden pb-28 lg:pb-0">
            <div className="w-full min-h-full p-4 sm:p-5 lg:p-6">
              <Outlet />
            </div>
          </main>
        </div>

        <CommunityMobileNavbar features={features} />
      </div>
    </CommunityLayoutContext.Provider>
  );
}
