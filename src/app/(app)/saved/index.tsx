import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Loader, Screen } from '@/components/ui';
import { ROUTES } from '@/constants';
import { OfferList, useSavedOffers, useToggleSaveOffer } from '@/features/offers';

export default function SavedScreen() {
  const router = useRouter();
  const saved = useSavedOffers();
  const toggleSave = useToggleSaveOffer();

  const items = saved.data ?? [];
  const savedIds = new Set(items.map((offer) => offer.id));

  const onToggleSave = useCallback(
    (offerId: string, isSaved: boolean) => toggleSave.mutate({ offerId, isSaved }),
    [toggleSave],
  );

  return (
    // The stack header supplies the title and back button now that this lives
    // under Profile rather than in the tab bar.
    <Screen padded={false} edges={['left', 'right']}>
      {saved.isLoading ? (
        <Loader label="Loading saved offers…" />
      ) : saved.isError ? (
        <ErrorState error={saved.error} onRetry={() => saved.refetch()} />
      ) : (
        <OfferList
          offers={items}
          savedIds={savedIds}
          onToggleSave={onToggleSave}
          refreshing={saved.isRefetching}
          onRefresh={() => void saved.refetch()}
          ListEmptyComponent={
            <EmptyState
              icon="bookmark-outline"
              title="Nothing saved yet"
              description="Tap the bookmark on any offer to save it for later."
              actionLabel="Browse offers"
              onAction={() => router.push(ROUTES.tabs.offers)}
            />
          }
        />
      )}
    </Screen>
  );
}
