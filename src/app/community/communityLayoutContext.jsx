import { createContext, useContext } from 'react';
import { DEFAULT_COMMUNITY_CRM_FEATURES } from '../../config/communityCrmFeatures';

export const CommunityLayoutContext = createContext({
  setHeaderMeta: () => {},
  headerMeta: null,
  groupName: '',
  refreshCommunityMeta: async () => {},
  online: true,
  features: DEFAULT_COMMUNITY_CRM_FEATURES,
  openMobileNav: () => {},
  closeMobileNav: () => {},
});

export function useCommunityLayout() {
  return useContext(CommunityLayoutContext);
}
