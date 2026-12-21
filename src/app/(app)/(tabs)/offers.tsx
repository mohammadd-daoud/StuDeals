import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Loader, Screen, ScreenTitle, SectionArc, useBandTint } from '@/components/ui';
import {
  CategoryChips,
  OfferList,
  SearchBar,
  useCategories,
  useOffersInfinite,
  useSavedOfferIds,
  useToggleSaveOffer,
} from '@/features/offers';
import { useDebouncedValue } from '@/hooks';
import { useTheme } from '@/providers';

export default function OffersScreen() {
  const theme = useTheme();
  const bandTint = useBandTint();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);

  const categories = useCategories();
  const offers = useOffersInfinite({ categoryId, search: debouncedSearch });
  const { set: savedIds } = useSavedOfferIds();
  const toggleSave = useToggleSaveOffer();

  const items = offers.data?.pages.flatMap((page) => page.items) ?? [];

  const onToggleSave = useCallback(
    (offerId: string, isSaved: boolean) => toggleSave.mutate({ offerId, isSaved }),
    [toggleSave],
  );

  const onEndReached = useCallback(() => {
    if (offers.hasNextPage && !offers.isFetchingNextPage) offers.fetchNextPage();
  }, [offers]);

  /**
   * Title, filters, and the arc that closes them off.
   *
   * This rides inside the list rather than sitting above it. Rendered as a
   * sibling of the list it stayed pinned while the feed moved underneath, which
   * left the curve floating over scrolling cards — the arc has to travel with
   * the band it belongs to.
   */
  const filters = (
    <>
      <View
        style={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: theme.spacing.lg,
          paddingBottom: theme.spacing.md,
          gap: theme.spacing.md,
        }}
      >
        {/* Tint on its own layer at partial strength — matches the feed's haze
            instead of a solid grey header, and leaves the controls at full
            contrast. */}
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: bandTint.color, opacity: bandTint.opacity },
          ]}
          pointerEvents="none"
        />
        <ScreenTitle title="Offers" />
        <SearchBar value={search} onChangeText={setSearch} />
        <CategoryChips
          categories={categories.data ?? []}
          selectedId={categoryId}
          onSelect={setCategoryId}
        />
      </View>
      <SectionArc color={bandTint.color} inverted tintOpacity={bandTint.opacity} />
    </>
  );

  return (
    <Screen padded={false} edges={['top', 'left', 'right']}>
      {offers.isLoading ? (
        <>
          {filters}
          <Loader label="Finding offers…" />
        </>
      ) : offers.isError ? (
        <>
          {filters}
          <ErrorState error={offers.error} onRetry={() => offers.refetch()} />
        </>
      ) : (
        <OfferList
          offers={items}
          savedIds={savedIds}
          onToggleSave={onToggleSave}
          onEndReached={onEndReached}
          refreshing={offers.isRefetching && !offers.isFetchingNextPage}
          onRefresh={() => void offers.refetch()}
          ListHeaderComponent={filters}
          ListFooterComponent={
            offers.isFetchingNextPage ? (
              <Loader fullscreen={false} size="small" style={{ paddingVertical: 16 }} />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="pricetags-outline"
              title="No offers found"
              description="Try a different search or category."
            />
          }
        />
      )}
    </Screen>
  );
}
