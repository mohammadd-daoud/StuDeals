import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import {
  BrandLogo,
  Loader,
  PlateGlow,
  Screen,
  SectionArc,
  SectionBand,
  SectionHeader,
  Text,
  useBandTint,
  Wordmark,
} from '@/components/ui';
import { ROUTES } from '@/constants';
import {
  OfferCard,
  OfferList,
  useOffersInfinite,
  useRecommendedOffers,
  useSavedOfferIds,
  useToggleSaveOffer,
} from '@/features/offers';
import { useProfileSummary } from '@/features/profile';
import { useLatestVerification, verificationStatusMeta } from '@/features/verification';
import { useTheme } from '@/providers';
import { shadows } from '@/theme';
import { greeting } from '@/utils/format';

export default function HomeScreen() {
  const theme = useTheme();
  const bandTint = useBandTint();
  const router = useRouter();

  const profile = useProfileSummary();
  const verification = useLatestVerification();
  const offers = useOffersInfinite({});
  const recommended = useRecommendedOffers(profile.data?.preferredCategoryIds ?? []);
  const { set: savedIds } = useSavedOfferIds();
  const toggleSave = useToggleSaveOffer();

  const items = offers.data?.pages.flatMap((page) => page.items) ?? [];
  const recs = recommended.data ?? [];
  const meta = verificationStatusMeta(verification.data?.status);
  const greetingName = profile.data?.fullName || 'there';
  const isVerified = meta.tone === 'success';

  const onToggleSave = useCallback(
    (offerId: string, isSaved: boolean) => toggleSave.mutate({ offerId, isSaved }),
    [toggleSave],
  );

  const handlePress = useCallback(
    (offerId: string) => router.push(ROUTES.offers.detail(offerId)),
    [router],
  );

  const onEndReached = useCallback(() => {
    if (offers.hasNextPage && !offers.isFetchingNextPage) offers.fetchNextPage();
  }, [offers]);

  return (
    <Screen padded={false} edges={['top', 'left', 'right']}>
      <OfferList
        offers={items}
        savedIds={savedIds}
        onToggleSave={onToggleSave}
        onEndReached={onEndReached}
        refreshing={offers.isRefetching && !offers.isFetchingNextPage}
        onRefresh={() => {
          offers.refetch();
          verification.refetch();
          recommended.refetch();
        }}
        ListHeaderComponent={
          <View>
            {/* ── Hero card ── The list is full-bleed now, so this pads itself. */}
            <View
              style={[
                styles.heroWrap,
                shadows.plate,
                {
                  borderRadius: theme.radius.xl,
                  marginHorizontal: theme.spacing.xl,
                  marginTop: theme.spacing.md,
                },
              ]}
            >
              <LinearGradient
                colors={theme.colors.heroGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: theme.radius.xl }]}
              />
              <PlateGlow />

              <View style={styles.heroTop}>
                <View style={styles.brandRow}>
                  <BrandLogo size={26} radius={8} />
                  <Wordmark variant="label" letterSpacing={0.8} opacity={0.85} />
                </View>
                <View
                  style={[
                    styles.statusChip,
                    {
                      backgroundColor: isVerified
                        ? 'rgba(211,170,108,0.22)'
                        : 'rgba(255,255,255,0.15)',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: isVerified ? '#D3AA6C' : 'rgba(255,255,255,0.5)',
                      },
                    ]}
                  />
                  <Text
                    variant="label"
                    weight="bold"
                    style={{
                      color: isVerified ? '#E3C489' : 'rgba(255,255,255,0.7)',
                    }}
                  >
                    {meta.label}
                  </Text>
                </View>
              </View>

              <View style={styles.heroBody}>
                <Text
                  variant="label"
                  weight="bold"
                  color="onPlate"
                  style={{ opacity: 0.5, letterSpacing: 1.5 }}
                >
                  {greeting().toUpperCase()}
                </Text>
                <Text variant="title" weight="bold" color="onPlate" style={{ marginTop: 2 }}>
                  {greetingName}
                </Text>
              </View>

              <View style={styles.heroBottom}>
                <View style={styles.chipStripe} />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push(ROUTES.verification.index)}
                  style={({ pressed }) => [styles.verifyBtn, { opacity: pressed ? 0.8 : 1 }]}
                >
                  <Ionicons name="shield-checkmark" size={14} color="rgba(255,255,255,0.7)" />
                  <Text variant="label" weight="semibold" color="onPlate" style={{ opacity: 0.7 }}>
                    Verification
                  </Text>
                  <Ionicons name="chevron-forward" size={12} color="rgba(255,255,255,0.5)" />
                </Pressable>
              </View>
            </View>

            <View style={{ marginTop: theme.spacing.xl }}>
              {/* Same wash the feed uses, so the whole page reads as one
                  system rather than a header styled separately. */}
              {recs.length > 0 ? (
                <SectionBand color={bandTint.color} tintOpacity={bandTint.opacity}>
                  <View style={{ paddingHorizontal: theme.spacing.xl }}>
                    <SectionHeader icon="sparkles" tint="gold" title="For You" />
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{
                      gap: theme.spacing.md,
                      paddingHorizontal: theme.spacing.xl,
                      paddingTop: theme.spacing.md,
                      paddingBottom: theme.spacing.xl,
                    }}
                  >
                    {recs.slice(0, 4).map((offer) => (
                      <View key={offer.id} style={{ width: 260 }}>
                        <OfferCard
                          offer={offer}
                          isSaved={savedIds.has(offer.id)}
                          onPress={handlePress}
                          onToggleSave={onToggleSave}
                          uniform
                        />
                      </View>
                    ))}
                  </ScrollView>
                </SectionBand>
              ) : null}

              {/* Disperse the haze rather than painting the page colour over
                  itself, which would show nothing at all. */}
              <SectionArc color={bandTint.color} inverted tintOpacity={bandTint.opacity} />
              <View
                style={{
                  paddingHorizontal: theme.spacing.xl,
                  paddingTop: theme.spacing.xs,
                }}
              >
                <SectionHeader
                  icon="pricetags"
                  title="Latest offers"
                  actionLabel="See all"
                  onAction={() => router.push(ROUTES.tabs.offers)}
                />
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          offers.isLoading ? (
            <Loader label="Loading offers..." />
          ) : (
            <EmptyState
              icon="pricetags-outline"
              title="No offers yet"
              description="Check back soon for new deals."
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  heroBody: { marginTop: 20, marginBottom: 16 },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chipStripe: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
});
