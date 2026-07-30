import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useNavigate } from 'react-router';
import { CommunitySidebar } from './CommunitySidebar';
import { CommunityTopNavbar, CommunityMobileNavbar } from './CommunityNavbar';
import { CommunityLayoutContext } from './communityLayoutContext';
import { useAuthContext } from '../../context/AuthContext';
import { getCommunityDashboard } from '../../services/communityService';

export function CommunityLayout() {
  const navigate = useNavigate();
  const { logout } = useAuthContext();
  const [groupName, setGroupName] = useState('');
  const [headerMeta, setHeaderMeta] = useState(null);

  const refreshCommunityMeta = useCallback(async () => {
    try {
      const data = await getCommunityDashboard();
      setGroupName(data?.groupName || '');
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
    }),
    [groupName, headerMeta, refreshCommunityMeta],
  );

  return (
    <CommunityLayoutContext.Provider value={contextValue}>
      <div className="flex h-screen bg-[#F8F9FB] dark:bg-background overflow-hidden">
        <div className="hidden lg:flex h-full flex-shrink-0">
          <CommunitySidebar groupName={groupName} />
        </div>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <CommunityTopNavbar onLogout={handleLogout} />

          <main className="flex-1 overflow-y-auto overflow-x-hidden pb-20 lg:pb-0">
            <div className="w-full min-h-full p-4 sm:p-5 lg:p-6">
              <Outlet />
            </div>
          </main>
        </div>

        <CommunityMobileNavbar />
      </div>
    </CommunityLayoutContext.Provider>
  );
}
