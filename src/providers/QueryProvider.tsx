import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { ReactNode } from 'react';

import { APP } from '@/constants';
import { queryClient, queryPersister } from '@/lib/queryClient';

/**
 * Provides the shared QueryClient and restores the persisted cache from
 * AsyncStorage on startup for instant, offline-friendly screens.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister: queryPersister, maxAge: APP.cacheMaxAge }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
