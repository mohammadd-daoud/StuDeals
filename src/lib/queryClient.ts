import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';

import { APP, STORAGE_KEYS } from '@/constants';

/**
 * Shared TanStack Query client. Server state is cached here; the persister
 * mirrors the cache to AsyncStorage so previously-loaded screens render
 * instantly and remain available offline.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: APP.staleTime,
      gcTime: APP.cacheMaxAge,
      retry: 2,
      refetchOnReconnect: true,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: STORAGE_KEYS.queryCache,
  throttleTime: 1000,
});
