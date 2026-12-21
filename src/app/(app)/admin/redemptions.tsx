import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge, Button, Card, Loader, Text } from '@/components/ui';
import { queryKeys } from '@/constants';
import { useTheme, useToast } from '@/providers';
import { adminService, type AdminRedemption } from '@/services/adminService';
import { getErrorMessage } from '@/utils/errors';
import { formatDate, isPast } from '@/utils/format';
import { unwrap } from '@/utils/result';

type StatusFilter = 'all' | 'active' | 'used' | 'expired';
const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'used', label: 'Used' },
  { key: 'expired', label: 'Expired' },
];

function effectiveStatus(r: AdminRedemption): StatusFilter {
  if (r.status === 'used') return 'used';
  if (r.status === 'expired' || (r.expires_at && isPast(r.expires_at))) return 'expired';
  return 'active';
}

export default function AdminRedemptionsScreen() {
  const theme = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<StatusFilter>('all');

  const list = useQuery({
    queryKey: queryKeys.admin.redemptions(),
    queryFn: async () => unwrap(await adminService.listRedemptions(300)),
  });

  const markUsed = useMutation({
    mutationFn: async (id: string) => unwrap(await adminService.markRedemptionUsed(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.redemptions() });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.stats() });
      toast.show({ message: 'Marked as used', variant: 'success' });
    },
    onError: (e) => toast.show({ message: getErrorMessage(e), variant: 'error' }),
  });

  const filtered = useMemo(() => {
    const rows = list.data ?? [];
    if (filter === 'all') return rows;
    return rows.filter((r) => effectiveStatus(r) === filter);
  }, [list.data, filter]);

  const renderItem = useCallback(
    ({ item }: { item: AdminRedemption }) => {
      const status = effectiveStatus(item);
      const tone = status === 'used' ? 'primary' : status === 'expired' ? 'danger' : 'success';
      return (
        <Card>
          <View style={styles.topRow}>
            <Text variant="body" weight="bold" style={{ letterSpacing: 1 }}>
              {item.code}
            </Text>
            <Badge label={status} tone={tone} />
          </View>
          <Text variant="caption" color="textSecondary" style={{ marginTop: 4 }}>
            {item.offer_title ?? 'Offer'} · {item.business_name ?? 'Business'}
          </Text>
          <Text variant="label" muted style={{ marginTop: 2 }}>
            {item.student_name ?? item.student_email ?? 'Student'}
            {item.student_university ? ` · ${item.student_university}` : ''}
          </Text>
          <Text variant="label" muted style={{ marginTop: 6 }}>
            {formatDate(item.redeemed_at)}
            {item.used_at ? ` · used ${formatDate(item.used_at)}` : ''}
          </Text>

          {status === 'active' ? (
            <Button
              label="Mark as used"
              size="sm"
              variant="secondary"
              fullWidth={false}
              onPress={() => markUsed.mutate(item.id)}
              loading={markUsed.isPending && markUsed.variables === item.id}
              style={{ marginTop: 12 }}
            />
          ) : null}
        </Card>
      );
    },
    [markUsed],
  );

  if (list.isLoading) return <Loader label="Loading redemptions…" />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => list.refetch()} />;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={{ paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md }}>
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
        data={filtered}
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
            icon="ticket-outline"
            title="No redemptions"
            description="Redemptions will appear here as students claim offers."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { paddingHorizontal: 16, paddingVertical: 8 },
});
