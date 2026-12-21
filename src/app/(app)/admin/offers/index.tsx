import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge, Card, Text } from '@/components/ui';
import { queryKeys, ROUTES } from '@/constants';
import { SearchBar } from '@/features/offers';
import { useDebouncedValue } from '@/hooks';
import { useTheme, useToast } from '@/providers';
import {
  offerAdminService,
  type AdminOfferFilter,
  type AdminOfferRow,
} from '@/services/offerAdminService';
import { getErrorMessage } from '@/utils/errors';
import { formatExpiry, isPast } from '@/utils/format';
import { unwrap } from '@/utils/result';

const FILTERS: { key: AdminOfferFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
  { key: 'expired', label: 'Expired' },
];

export default function AdminOffersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AdminOfferFilter>('all');
  const debounced = useDebouncedValue(search, 350);

  const filters = { search: debounced, filter };
  const list = useQuery({
    queryKey: queryKeys.admin.offers(filters),
    queryFn: async () => unwrap(await offerAdminService.list({ search: debounced, filter })),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.offers.all });
  };

  const setStatus = useMutation({
    mutationFn: async (o: AdminOfferRow) =>
      unwrap(await offerAdminService.setStatus(o.id, o.status === 'active' ? 'draft' : 'active')),
    onSuccess: invalidate,
    onError: (e) => toast.show({ message: getErrorMessage(e), variant: 'error' }),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => unwrap(await offerAdminService.softDelete(id)),
    onSuccess: () => {
      invalidate();
      toast.show({ message: 'Offer deleted', variant: 'info' });
    },
    onError: (e) => toast.show({ message: getErrorMessage(e), variant: 'error' }),
  });

  const confirmDelete = useCallback(
    (o: AdminOfferRow) => {
      Alert.alert('Delete offer', `Delete "${o.title}"?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => remove.mutate(o.id) },
      ]);
    },
    [remove],
  );

  const renderItem = useCallback(
    ({ item }: { item: AdminOfferRow }) => {
      const expired = item.expiresAt !== null && isPast(item.expiresAt);
      const statusLabel = item.status !== 'active' ? 'Inactive' : expired ? 'Expired' : 'Active';
      const statusTone = item.status !== 'active' ? 'neutral' : expired ? 'danger' : 'success';
      return (
        <Card onPress={() => router.push(ROUTES.admin.offerEdit(item.id))}>
          <View style={styles.titleRow}>
            <Text variant="body" weight="bold" numberOfLines={2} style={{ flex: 1 }}>
              {item.title}
            </Text>
            <Badge label={statusLabel} tone={statusTone} />
          </View>
          <Text variant="caption" color="textSecondary" style={{ marginTop: 2 }}>
            {item.businessName ?? item.merchant}
          </Text>
          {/* An offer with no business can never be rated and never appears on
              the map — surface that here instead of failing silently. */}
          {!item.businessId ? (
            <View style={styles.warnRow}>
              <Ionicons name="warning-outline" size={13} color={theme.colors.danger} />
              <Text variant="label" weight="semibold" color="danger">
                Not linked to a business — no map pin, no ratings
              </Text>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            <Meta icon="time-outline" text={formatExpiry(item.expiresAt)} />
            <Meta icon="ticket-outline" text={`${item.redemptionCount} redeemed`} />
          </View>

          <View style={styles.actions}>
            <ActionBtn
              icon={item.status === 'active' ? 'eye-off-outline' : 'eye-outline'}
              label={item.status === 'active' ? 'Deactivate' : 'Activate'}
              onPress={() => setStatus.mutate(item)}
            />
            <ActionBtn
              icon="create-outline"
              label="Edit"
              onPress={() => router.push(ROUTES.admin.offerEdit(item.id))}
            />
            <ActionBtn
              icon="trash-outline"
              label="Delete"
              destructive
              onPress={() => confirmDelete(item)}
            />
          </View>
        </Card>
      );
    },
    [router, setStatus, confirmDelete, theme.colors.danger],
  );

  if (list.isError) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View
        style={{
          paddingHorizontal: theme.spacing.xl,
          paddingTop: theme.spacing.md,
          gap: theme.spacing.sm,
        }}
      >
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search offers or business..."
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.tintBlue,
                    borderRadius: theme.radius.full,
                  },
                ]}
              >
                <Text variant="caption" weight="bold" color={active ? 'onPrimary' : 'primary'}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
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
          list.isLoading ? (
            <EmptyState icon="pricetags-outline" title="Loading offers…" />
          ) : (
            <EmptyState
              icon="pricetags-outline"
              title="No offers here"
              description="Create an offer for one of your businesses."
              actionLabel="Create offer"
              onAction={() => router.push(ROUTES.admin.offerNew)}
            />
          )
        }
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create offer"
        onPress={() => router.push(ROUTES.admin.offerNew)}
        style={[styles.fab, { backgroundColor: theme.colors.accent }]}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.meta}>
      <Ionicons name={icon} size={13} color={theme.colors.textMuted} />
      <Text variant="label" muted>
        {text}
      </Text>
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  warnRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: 10 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chip: { paddingHorizontal: 16, paddingVertical: 8 },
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
    shadowColor: '#BE9150',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
});
