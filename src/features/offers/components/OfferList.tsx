import { useRouter } from 'expo-router';
import { useCallback, type ReactElement } from 'react';
import { FlatList, StyleSheet, View, type ListRenderItem } from 'react-native';

import { SectionArc, useBandTint } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useTheme } from '@/providers';
import type { Offer } from '@/types/models';

import { OfferCard } from './OfferCard';

interface OfferListProps {
  offers: Offer[];
  savedIds: Set<string>;
  onToggleSave: (offerId: string, isSaved: boolean) => void;
  ListHeaderComponent?: ReactElement | null;
  ListEmptyComponent?: ReactElement | null;
  ListFooterComponent?: ReactElement | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  onEndReached?: () => void;
  /** Cards per background band before the tone flips. */
  groupSize?: number;
}

/**
 * How many cards share a band before the tone alternates and a new arc lands.
 * One means every single card gets its own curve.
 */
const DEFAULT_GROUP_SIZE = 1;

/**
 * The gap above every card — identical whether or not the band changes there.
 *
 * The arc lives *inside* this gap rather than adding to it, which is what keeps
 * the rhythm even: grouping should be something you notice in the background,
 * never something that shunts the cards around.
 */
const CARD_GAP = 40;

/**
 * Shared, virtualised offers list.
 *
 * Beyond centralising stable handlers and FlatList tuning, this is where the
 * page's rhythm lives: cards are grouped, each group sits on an alternating
 * background band, and a soft arc marks every handover. Without it a long feed
 * flattens into one endless sheet after the first screenful.
 *
 * The list is full-bleed — horizontal padding belongs to each banded row, not
 * the content container, otherwise the bands would stop short of the edges.
 * Callers supplying a header pad it themselves.
 */
export function OfferList({
  offers,
  savedIds,
  onToggleSave,
  ListHeaderComponent = null,
  ListEmptyComponent = null,
  ListFooterComponent = null,
  refreshing,
  onRefresh,
  onEndReached,
  groupSize = DEFAULT_GROUP_SIZE,
}: OfferListProps) {
  const theme = useTheme();
  const bandTint = useBandTint();
  const router = useRouter();

  const handlePress = useCallback(
    (offerId: string) => router.push(ROUTES.offers.detail(offerId)),
    [router],
  );

  const renderItem = useCallback<ListRenderItem<Offer>>(
    ({ item, index }) => {
      const group = Math.floor(index / groupSize);
      const banded = group % 2 === 1;
      const changesBand = index > 0 && index % groupSize === 0;

      /** The tint wash, at partial strength, sitting behind whatever it fills. */
      const wash = (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: bandTint.color, opacity: bandTint.opacity },
          ]}
          pointerEvents="none"
        />
      );

      return (
        <View>
          {/*
           * Every card gets the same gap above it. Where the band changes that
           * gap holds the arc; otherwise it just carries the current tone. Both
           * are exactly CARD_GAP tall, so the spacing never varies.
           *
           * Arcs are drawn in the TINT, never the page colour — a
           * background-coloured arc sits on the page background and is
           * invisible. A rising dome is the haze gathering as a tinted group
           * opens; inverted is the same haze dispersing as it closes.
           */}
          {index === 0 ? (
            <View style={{ height: theme.spacing.md }}>{banded ? wash : null}</View>
          ) : changesBand ? (
            <SectionArc
              color={bandTint.color}
              height={CARD_GAP}
              inverted={!banded}
              tintOpacity={bandTint.opacity}
            />
          ) : (
            <View style={{ height: CARD_GAP }}>{banded ? wash : null}</View>
          )}

          <View style={{ paddingHorizontal: theme.spacing.xl }}>
            {banded ? wash : null}
            <OfferCard
              offer={item}
              isSaved={savedIds.has(item.id)}
              onPress={handlePress}
              onToggleSave={onToggleSave}
            />
          </View>
        </View>
      );
    },
    [savedIds, handlePress, onToggleSave, groupSize, theme, bandTint.color, bandTint.opacity],
  );

  // Close the run of bands so a tinted one never just stops at a hard edge.
  const lastGroup = offers.length > 0 ? Math.floor((offers.length - 1) / groupSize) : 0;
  const endsOnBand = offers.length > 0 && lastGroup % 2 === 1;

  return (
    <FlatList
      data={offers}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={ListHeaderComponent ?? undefined}
      ListEmptyComponent={
        ListEmptyComponent ? (
          <View style={{ paddingHorizontal: theme.spacing.xl }}>{ListEmptyComponent}</View>
        ) : undefined
      }
      ListFooterComponent={
        <View>
          {endsOnBand ? (
            <SectionArc
              color={bandTint.color}
              height={CARD_GAP}
              inverted
              tintOpacity={bandTint.opacity}
            />
          ) : null}
          {ListFooterComponent ? (
            <View style={{ paddingHorizontal: theme.spacing.xl }}>{ListFooterComponent}</View>
          ) : null}
        </View>
      }
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      refreshing={refreshing}
      onRefresh={onRefresh}
      showsVerticalScrollIndicator={false}
      // No top padding here — a header band has to sit flush against the top of
      // the screen. The first card supplies its own lead-in instead.
      contentContainerStyle={{ paddingBottom: theme.spacing.xxl }}
      removeClippedSubviews
      initialNumToRender={6}
      maxToRenderPerBatch={8}
      windowSize={7}
      updateCellsBatchingPeriod={50}
    />
  );
}

function keyExtractor(item: Offer): string {
  return item.id;
}
