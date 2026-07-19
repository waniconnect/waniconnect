import { createContext, useContext } from 'react';

export const CommunityLayoutContext = createContext({
  setHeaderMeta: () => {},
  groupName: '',
  refreshCommunityMeta: async () => {},
});

export function useCommunityLayout() {
  return useContext(CommunityLayoutContext);
}
