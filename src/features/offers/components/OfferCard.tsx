import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { StarRating } from '@/features/ratings';
import { useTheme } from '@/providers';
import { shadows } from '@/theme';
import type { Offer } from '@/types/models';
import { formatExpiry, isPast } from '@/utils/format';

interface OfferCardProps {
  offer: Offer;
  isSaved: boolean;
  onPress: (offerId: string) => void;
  onToggleSave: (offerId: string, isSaved: boolean) => void;
  /** Reserve constant space for title/subtitle so cards in a horizontal row share one height. */
  uniform?: boolean;
}

/** Parse a bold deal tag ("20% OFF", "FREE", "2-FOR-1") out of the offer title. */
export function dealTag(title: string): string | null {
  const pct = title.match(/(\d+)\s*%/);
  if (pct?.[1]) return `${pct[1]}% OFF`;
  if (/2.for.1|two for one|buy one get one/i.test(title)) return '2-FOR-1';
  if (/\bfree\b/i.test(title)) return 'FREE';
  const money = title.match(/([£$€]\s?\d+)\s*off/i);
  if (money?.[1]) return `${money[1].replace(/\s/, '')} OFF`;
  return null;
}

function OfferCardComponent({ offer, isSaved, onPress, onToggleSave, uniform }: OfferCardProps) {
  const theme = useTheme();
  const expired = offer.status === 'expired' || isPast(offer.expiresAt);
  const expiryText = formatExpiry(offer.expiresAt);
  const tag = dealTag(offer.title);

  return (
    <Animated.View entering={FadeIn.duration(300)}>
      <Pressable
        onPress={() => onPress(offer.id)}
        accessibilityLabel={`${offer.title} from ${offer.merchant}`}
        style={({ pressed }) => [
          styles.card,
          {
            // Dark mode uses the elevated surface, not the base one: `surface`
            // is only a few values off the page colour, so a card painted with
            // it reads as part of the background rather than sitting on it.
            // Light mode has shadows to do that job and needs no lift.
            backgroundColor:
              theme.scheme === 'dark' ? theme.colors.surfaceElevated : theme.colors.surface,
            borderRadius: theme.radius.xl,
            opacity: pressed ? 0.95 : 1,
          },
          theme.scheme === 'light' ? shadows.md : null,
          theme.scheme === 'dark'
            ? { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.border }
            : null,
        ]}
      >
        {/* ── Image section ── */}
        <View style={[styles.imageWrap, { borderRadius: theme.radius.xl }]}>
          <Image
            source={offer.imageUrl ? { uri: offer.imageUrl } : undefined}
            style={styles.image}
            contentFit="cover"
            transition={200}
            placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4' }}
          />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.65)']}
            style={styles.scrim}
            pointerEvents="none"
          />
          {/* Top gradient for save button legibility */}
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'transparent']}
            style={styles.topScrim}
            pointerEvents="none"
          />

          {/* Merchant pill */}
          <View style={[styles.merchantPill, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
            <Ionicons name="storefront-outline" size={11} color="rgba(255,255,255,0.8)" />
            <Text variant="label" weight="bold" style={{ color: '#FFFFFF' }} numberOfLines={1}>
              {offer.merchant}
            </Text>
          </View>

          {/* Save button */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Remove from saved' : 'Save offer'}
            hitSlop={12}
            onPress={() => onToggleSave(offer.id, isSaved)}
            style={styles.saveButton}
          >
            <View
              style={[
                styles.saveBg,
                {
                  backgroundColor: isSaved ? theme.colors.primary : 'rgba(255,255,255,0.2)',
                  borderWidth: isSaved ? 0 : 1,
                  borderColor: 'rgba(255,255,255,0.3)',
                },
              ]}
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color="#FFFFFF"
              />
            </View>
          </Pressable>

          {/* Deal / expiry tag on image */}
          {expired ? (
            <View style={[styles.dealTag, { backgroundColor: theme.colors.danger }]}>
              <Text variant="label" weight="bold" style={{ color: '#FFFFFF', letterSpacing: 0.3 }}>
                EXPIRED
              </Text>
            </View>
          ) : tag ? (
            // Gold on the brand charcoal plate — the sparkle-on-icon motif.
            <View style={[styles.dealTag, { backgroundColor: theme.colors.plate }]}>
              <Text
                variant="caption"
                weight="bold"
                style={{ color: '#D3AA6C', letterSpacing: 0.6 }}
              >
                {tag}
              </Text>
            </View>
          ) : null}
        </View>

        {/* ── Content section ── */}
        <View style={styles.content}>
          <Text
            variant="subtitle"
            weight="bold"
            numberOfLines={2}
            style={[{ lineHeight: 22 }, uniform ? { minHeight: 44 } : null]}
          >
            {offer.title}
          </Text>

          {offer.subtitle || uniform ? (
            <Text
              variant="caption"
              color="textSecondary"
              numberOfLines={1}
              style={uniform ? { minHeight: 18 } : null}
            >
              {offer.subtitle ?? ''}
            </Text>
          ) : null}

          <View style={styles.footer}>
            <View
              style={[
                styles.expiryChip,
                {
                  backgroundColor: expired ? theme.colors.dangerSurface : theme.colors.primaryMuted,
                },
              ]}
            >
              <Ionicons
                name="time-outline"
                size={12}
                color={expired ? theme.colors.danger : theme.colors.primary}
              />
              <Text
                variant="label"
                weight="bold"
                color={expired ? 'danger' : 'primary'}
                style={{ letterSpacing: 0.2 }}
              >
                {expiryText}
              </Text>
            </View>

            <View style={styles.footerRight}>
              {/* Compact form: five stars plus a count will not fit next to the
                  expiry chip, least of all on the narrow "For You" cards. */}
              {offer.businessRatingAvg !== null && offer.businessRatingCount > 0 ? (
                <StarRating
                  value={offer.businessRatingAvg}
                  count={offer.businessRatingCount}
                  size={12}
                  compact
                />
              ) : null}
              <Ionicons name="chevron-forward" size={16} color={theme.colors.textMuted} />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  imageWrap: { overflow: 'hidden' },
  image: { width: '100%', height: 175 },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 90 },
  topScrim: { position: 'absolute', left: 0, right: 0, top: 0, height: 60 },
  merchantPill: {
    position: 'absolute',
    left: 14,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    maxWidth: '70%',
  },
  saveButton: { position: 'absolute', top: 12, right: 12 },
  saveBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  content: { padding: 16, gap: 6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  expiryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

export const OfferCard = memo(OfferCardComponent);
