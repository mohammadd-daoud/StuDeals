import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, Easing } from 'react-native-reanimated';

import { Avatar, Text } from '@/components/ui';
import { dealTag } from '@/features/offers';
import { StarRating } from '@/features/ratings';
import { useTheme, useToast } from '@/providers';
import { shadows } from '@/theme';
import type { Offer } from '@/types/models';
import { openDirections } from '@/utils/geo';

import type { PinnedBusiness } from '../types';

interface BusinessPreviewCardProps {
  business: PinnedBusiness;
  offers: Offer[];
  loadingOffers: boolean;
  onClose: () => void;
  onOfferPress: (offerId: string) => void;
}

/** The card that rises from the bottom when a map pin is tapped. */
export function BusinessPreviewCard({
  business,
  offers,
  loadingOffers,
  onClose,
  onOfferPress,
}: BusinessPreviewCardProps) {
  const theme = useTheme();
  const toast = useToast();

  const directions = async () => {
    const opened = await openDirections(business, business.name);
    if (!opened) toast.show({ message: 'Could not open a map app.', variant: 'error' });
  };

  return (
    <Animated.View
      // Eased, not spring: a spring overshoots and bobs, which reads playful.
      entering={FadeInDown.duration(200).easing(Easing.out(Easing.quad))}
      exiting={FadeOutDown.duration(140)}
      style={[
        styles.card,
        shadows.plate,
        {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.radius.xl,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        <Avatar uri={business.logoUrl} name={business.name} size={48} />
        <View style={styles.headerText}>
          <Text variant="subtitle" weight="bold" numberOfLines={1}>
            {business.name}
          </Text>
          {business.ratingAvg !== null && business.ratingCount > 0 ? (
            <StarRating
              value={business.ratingAvg}
              size={13}
              showValue
              count={business.ratingCount}
            />
          ) : null}
          {business.address ? (
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {business.address}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          hitSlop={10}
          style={[styles.close, { backgroundColor: theme.colors.tintSlate }]}
        >
          <Ionicons name="close" size={16} color={theme.colors.textSecondary} />
        </Pressable>
      </View>

      {loadingOffers ? (
        <Text variant="caption" color="textMuted">
          Loading offers…
        </Text>
      ) : offers.length === 0 ? (
        <Text variant="caption" color="textMuted">
          No live offers here right now.
        </Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: theme.spacing.sm }}
        >
          {offers.map((offer) => {
            const tag = dealTag(offer.title);
            return (
              <Pressable
                key={offer.id}
                accessibilityRole="button"
                onPress={() => onOfferPress(offer.id)}
                style={({ pressed }) => [
                  styles.offer,
                  {
                    backgroundColor: theme.colors.tintSlate,
                    borderRadius: theme.radius.md,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                {tag ? (
                  <View style={[styles.tag, { backgroundColor: theme.colors.plate }]}>
                    <Text variant="label" weight="bold" style={{ color: '#D3AA6C' }}>
                      {tag}
                    </Text>
                  </View>
                ) : null}
                <Text
                  variant="caption"
                  weight="semibold"
                  numberOfLines={2}
                  style={styles.offerText}
                >
                  {offer.title}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Pressable
        accessibilityRole="button"
        onPress={directions}
        style={({ pressed }) => [
          styles.directions,
          {
            backgroundColor: theme.colors.plate,
            borderRadius: theme.radius.full,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons name="navigate" size={16} color="#D3AA6C" />
        <Text variant="body" weight="bold" style={{ color: '#FFFFFF' }}>
          Directions
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    // The tab bar occupies its own layout space, so the screen's bottom edge is
    // already above it — a small gap is all this needs.
    bottom: 16,
    left: 12,
    right: 12,
    padding: 16,
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1, gap: 2 },
  close: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offer: { width: 150, padding: 10, gap: 6 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  offerText: { lineHeight: 17 },
  directions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
  },
});
