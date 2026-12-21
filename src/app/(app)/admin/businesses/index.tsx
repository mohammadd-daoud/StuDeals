import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge, Card, Text } from '@/components/ui';
import { queryKeys, ROUTES } from '@/constants';
import { SearchBar } from '@/features/offers';
import { useDebouncedValue } from '@/hooks';
import { useTheme, useToast } from '@/providers';
import { businessService } from '@/services/businessService';
import type { Business } from '@/types/models';
import { getErrorMessage } from '@/utils/errors';
import { unwrap } from '@/utils/result';

export default function AdminBusinessesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search, 350);

  const filters = { search: debounced };
  const list = useQuery({
    queryKey: queryKeys.admin.businesses(filters),
    queryFn: async () => unwrap(await businessService.adminList({ search: debounced })),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.businesses.all });
  };

  const toggleActive = useMutation({
    mutationFn: async (b: Business) => unwrap(await businessService.setActive(b.id, !b.active)),
    onSuccess: invalidate,
    onError: (e) => toast.show({ message: getErrorMessage(e), variant: 'error' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await businessService.softDelete(id)),
    onSuccess: () => {
      invalidate();
      toast.show({ message: 'Business deleted', variant: 'info' });
    },
    onError: (e) => toast.show({ message: getErrorMessage(e), variant: 'error' }),
  });

  const confirmDelete = useCallback(
    (b: Business) => {
      Alert.alert('Delete business', `Delete "${b.name}"? Its offers will be unlinked.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(b.id) },
      ]);
    },
    [remove],
  );

  const renderItem = useCallback(
    ({ item }: { item: Business }) => (
      <Card onPress={() => router.push(ROUTES.admin.businessEdit(item.id))}>
        <View style={styles.row}>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.titleRow}>
              <Text variant="body" weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
                {item.name}
              </Text>
              <Badge
                label={item.active ? 'Active' : 'Inactive'}
                tone={item.active ? 'success' : 'neutral'}
              />
            </View>
            {item.address ? (
              <Text variant="caption" color="textSecondary" numberOfLines={1}>
                {item.address}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.actions}>
          <ActionBtn
            icon={item.active ? 'pause-circle-outline' : 'play-circle-outline'}
            label={item.active ? 'Deactivate' : 'Activate'}
            onPress={() => toggleActive.mutate(item)}
          />
          <ActionBtn
            icon="create-outline"
            label="Edit"
            onPress={() => router.push(ROUTES.admin.businessEdit(item.id))}
          />
          <ActionBtn
            icon="trash-outline"
            label="Delete"
            destructive
            onPress={() => confirmDelete(item)}
          />
        </View>
      </Card>
    ),
    [router, toggleActive, confirmDelete],
  );

  if (list.isLoading) return <EmptyState icon="storefront-outline" title="Loading businesses…" />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search businesses..." />
      </View>

      <FlatList
        data={list.data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          padding: theme.spacing.xl,
          paddingBottom: theme.spacing.xxxl,
          gap: theme.spacing.md,
        }}
        refreshControl={
          <RefreshControl
            refreshing={list.isRefetching}
            onRefresh={() => void list.refetch()}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="storefront-outline"
            title="No businesses yet"
            description="Add your first partner business to start creating offers."
            actionLabel="Add business"
            onAction={() => router.push(ROUTES.admin.businessNew)}
          />
        }
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add business"
        onPress={() => router.push(ROUTES.admin.businessNew)}
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
      >
        <Ionicons name="add" size={28} color={theme.colors.onPrimary} />
      </Pressable>
    </View>
  );
}

function ActionBtn({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const theme = useTheme();
  const color = destructive ? theme.colors.danger : theme.colors.primary;
  return (
    <Pressable onPress={onPress} style={styles.actionBtn} hitSlop={6}>
      <Ionicons name={icon} size={16} color={color} />
      <Text variant="label" weight="semibold" style={{ color }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  actions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(128,128,128,0.2)',
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 28,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1481E1',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
