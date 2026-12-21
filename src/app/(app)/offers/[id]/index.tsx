import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge, Button, Loader, Text } from '@/components/ui';
import { queryKeys, ROUTES } from '@/constants';
import {
  dealTag,
  offerService,
  useOffer,
  useSavedOfferIds,
  useToggleSaveOffer,
} from '@/features/offers';
import { StarRating } from '@/features/ratings';
import { useLatestVerification } from '@/features/verification';
import { useTheme, useToast } from '@/providers';
import { businessService } from '@/services/businessService';
import { formatExpiry, isPast } from '@/utils/format';
import { hasCoordinates, openDirections } from '@/utils/geo';
import { unwrap } from '@/utils/result';

export default function OfferDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const offerId = id ?? '';

  const offer = useOffer(offerId);
  const { set: savedIds } = useSavedOfferIds();
  const toggleSave = useToggleSaveOffer();
  const verification = useLatestVerification();

  const businessId = offer.data?.businessId ?? null;
  const business = useQuery({
    queryKey: queryKeys.businesses.detail(businessId ?? 'none'),
    queryFn: async () => unwrap(await businessService.getById(businessId as string)),
    enabled: !!businessId,
  });

  // Best-effort analytics: record the view once the offer loads.
  useEffect(() => {
    if (offerId) void offerService.recordView(offerId);
  }, [offerId]);

  if (offer.isLoading) return <Loader label="Loading offer…" />;
  if (offer.isError) return <ErrorState error={offer.error} onRetry={() => offer.refetch()} />;
  if (!offer.data)
    return <ErrorState title="Offer not found" message="This offer is no longer available." />;

  const data = offer.data;
  // Narrowed once here so the address row's callback keeps its coordinate types.
  const pin = business.data && hasCoordinates(business.data) ? business.data : null;
  const isSaved = savedIds.has(data.id);
  const expired = data.status === 'expired' || isPast(data.expiresAt);
  const isVerified = verification.data?.status === 'approved';

  const onRedeem = () => {
    if (expired) {
      toast.show({ message: 'This offer has expired.', variant: 'error' });
      return;
    }
    if (!isVerified) {
      toast.show({ message: 'Verify your student status to redeem.', variant: 'info' });
      router.push(ROUTES.verification.index);
      return;
    }
    router.push(ROUTES.offers.redeem(data.id));
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: data.merchant,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isSaved ? 'Remove from saved' : 'Save offer'}
              hitSlop={10}
              onPress={() => toggleSave.mutate({ offerId: data.id, isSaved })}
              style={styles.headerSave}
            >
              <Ionicons
                name={isSaved ? 'bookmark' : 'bookmark-outline'}
                size={20}
                color={theme.colors.primary}
              />
            </Pressable>
          ),
        }}
      />
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: theme.spacing.xxxl }}
        >
          <View>
            <Image
              source={data.imageUrl ? { uri: data.imageUrl } : undefined}
              style={styles.hero}
              contentFit="cover"
              transition={200}
            />
            {!expired && dealTag(data.title) ? (
              <View style={[styles.heroTag, { backgroundColor: theme.colors.plate }]}>
                <Text variant="body" weight="bold" style={{ color: '#D3AA6C', letterSpacing: 0.6 }}>
                  {dealTag(data.title)}
                </Text>
              </View>
            ) : null}
          </View>
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.md }}>
            <Text variant="label" color="primary" weight="semibold">
              {data.merchant.toUpperCase()}
            </Text>
            <Text variant="title">{data.title}</Text>
            {data.subtitle ? (
              <Text variant="body" muted>
                {data.subtitle}
              </Text>
            ) : null}
            <Badge label={formatExpiry(data.expiresAt)} tone={expired ? 'danger' : 'success'} />

            {data.description ? (
              <View style={{ gap: theme.spacing.xs, marginTop: theme.spacing.sm }}>
                <Text variant="subtitle" weight="bold">
                  Details
                </Text>
                <Text variant="body" color="textSecondary">
                  {data.description}
                </Text>
              </View>
            ) : null}

            {/* How to redeem */}
            <View
              style={[
                styles.redeemInfo,
                { backgroundColor: theme.colors.tintBlue, borderRadius: theme.radius.md },
              ]}
            >
              <Ionicons name="qr-code-outline" size={20} color={theme.colors.primary} />
              <Text variant="caption" weight="semibold" color="primary" style={{ flex: 1 }}>
                Tap redeem to generate your code, then show it at the counter to claim the discount.
              </Text>
            </View>

            {/* Business info */}
            {business.data ? (
              <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
                <Text variant="subtitle" weight="bold">
                  About {business.data.name}
                </Text>
                {business.data.ratingAvg !== null && business.data.ratingCount > 0 ? (
                  <StarRating
                    value={business.data.ratingAvg}
                    size={15}
                    showValue
                    count={business.data.ratingCount}
                  />
                ) : null}
                {business.data.description ? (
                  <Text variant="body" color="textSecondary">
                    {business.data.description}
                  </Text>
                ) : null}
                {business.data.address ? (
                  <InfoRow
                    icon="location-outline"
                    text={business.data.address}
                    onPress={pin ? () => void openDirections(pin, pin.name) : undefined}
                  />
                ) : null}
                {business.data.phone ? (
                  <InfoRow
                    icon="call-outline"
                    text={business.data.phone}
                    onPress={() => Linking.openURL(`tel:${business.data?.phone}`)}
                  />
                ) : null}
                {business.data.instagram ? (
                  <InfoRow
                    icon="logo-instagram"
                    text={business.data.instagram}
                    onPress={() =>
                      Linking.openURL(
                        `https://instagram.com/${business.data?.instagram?.replace('@', '')}`,
                      )
                    }
                  />
                ) : null}
                {business.data.website ? (
                  <InfoRow
                    icon="globe-outline"
                    text={business.data.website}
                    onPress={() => Linking.openURL(business.data?.website ?? '')}
                  />
                ) : null}
              </View>
            ) : null}

            {data.terms ? (
              <View style={{ gap: theme.spacing.xs }}>
                <Text variant="subtitle" weight="bold">
                  Terms
                </Text>
                <Text variant="caption" muted>
                  {data.terms}
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.border,
              padding: theme.spacing.xl,
            },
          ]}
        >
          <Button
            label={expired ? 'Offer expired' : isVerified ? 'Redeem offer' : 'Verify to redeem'}
            onPress={onRedeem}
            disabled={expired}
            variant={isVerified && !expired ? 'accent' : 'primary'}
          />
        </View>
      </View>
    </>
  );
}

function InfoRow({
  icon,
  text,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  onPress?: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.infoRow}>
      <Ionicons name={icon} size={16} color={theme.colors.textMuted} />
      <Text variant="body" color={onPress ? 'primary' : 'textSecondary'} style={{ flex: 1 }}>
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', height: 240 },
  heroTag: {
    position: 'absolute',
    bottom: 14,
    left: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  redeemInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    marginTop: 4,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  headerSave: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
