import { Image } from 'expo-image';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge, Card, Loader, Screen, Text } from '@/components/ui';
import { useRedemptions, redemptionStatusMeta } from '@/features/redemptions';
import { useTheme } from '@/providers';
import { formatDate } from '@/utils/format';

export default function RedemptionsScreen() {
  const theme = useTheme();
  const redemptions = useRedemptions();
  const items = redemptions.data ?? [];

  if (redemptions.isLoading) return <Loader label="Loading redemptions…" />;
  if (redemptions.isError)
    return <ErrorState error={redemptions.error} onRetry={() => redemptions.refetch()} />;

  return (
    <Screen padded={false}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const meta = redemptionStatusMeta(item.status, item.expiresAt);
          return (
            <Card>
              <View style={styles.row}>
                <Image
                  source={item.offer?.imageUrl ? { uri: item.offer.imageUrl } : undefined}
                  style={[styles.thumb, { borderRadius: theme.radius.sm }]}
                  contentFit="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="semibold" numberOfLines={1}>
                    {item.offer?.title ?? 'Offer'}
                  </Text>
                  <Text variant="caption" muted numberOfLines={1}>
                    {item.offer?.merchant ?? ''} · {formatDate(item.redeemedAt)}
                  </Text>
                  <Text
                    variant="caption"
                    weight="semibold"
                    style={{ marginTop: 4, letterSpacing: 1 }}
                  >
                    {item.code}
                  </Text>
                </View>
                <Badge label={meta.label} tone={meta.tone} />
              </View>
            </Card>
          );
        }}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: theme.spacing.lg,
          paddingBottom: theme.spacing.xxl,
          gap: theme.spacing.md,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={redemptions.isRefetching}
            onRefresh={() => void redemptions.refetch()}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="ticket-outline"
            title="No redemptions yet"
            description="When you redeem an offer, your codes will appear here."
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 52, height: 52, backgroundColor: 'transparent' },
});
