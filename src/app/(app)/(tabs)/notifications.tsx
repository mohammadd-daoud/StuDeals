import { useRouter } from 'expo-router';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Loader, Screen, ScreenTitle, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import {
  NotificationItem,
  useMarkAllAsRead,
  useMarkAsRead,
  useNotifications,
} from '@/features/notifications';
import { useTheme } from '@/providers';

export default function NotificationsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const notifications = useNotifications();
  const markAsRead = useMarkAsRead();
  const markAllAsRead = useMarkAllAsRead();

  const items = notifications.data ?? [];
  const hasUnread = items.some((n) => n.readAt === null);

  const handlePress = (id: string, data: Record<string, unknown>) => {
    markAsRead.mutate(id);
    if (typeof data.offerId === 'string') {
      router.push(ROUTES.offers.detail(data.offerId));
    } else if (data.redemptionId) {
      router.push(ROUTES.profile.redemptions);
    } else if (data.verificationId) {
      router.push(ROUTES.verification.index);
    }
  };

  return (
    <Screen padded={false} edges={['top', 'left', 'right']}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.xl,
          paddingTop: theme.spacing.lg,
        }}
      >
        <ScreenTitle title="Alerts" />
        {hasUnread ? (
          <Pressable accessibilityRole="button" onPress={() => markAllAsRead.mutate()}>
            <Text variant="caption" color="primary" weight="semibold">
              Mark all read
            </Text>
          </Pressable>
        ) : null}
      </View>

      {notifications.isLoading ? (
        <Loader label="Loading notifications…" />
      ) : notifications.isError ? (
        <ErrorState error={notifications.error} onRetry={() => notifications.refetch()} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NotificationItem notification={item} onPress={() => handlePress(item.id, item.data)} />
          )}
          contentContainerStyle={{
            paddingHorizontal: theme.spacing.xl,
            paddingTop: theme.spacing.md,
            paddingBottom: theme.spacing.xxl,
            gap: theme.spacing.sm,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={notifications.isRefetching}
              onRefresh={() => void notifications.refetch()}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title="You’re all caught up"
              description="Notifications about your verification, offers, and redemptions appear here."
            />
          }
        />
      )}
    </Screen>
  );
}
