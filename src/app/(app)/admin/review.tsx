import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/feedback/EmptyState';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Avatar, Badge, Button, Card, Loader, Text } from '@/components/ui';
import { queryKeys } from '@/constants';
import { useTheme, useToast } from '@/providers';
import { adminService, type PendingVerification } from '@/services/adminService';
import { getErrorMessage } from '@/utils/errors';
import { formatDate } from '@/utils/format';
import { unwrap } from '@/utils/result';

export default function AdminReviewScreen() {
  const theme = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();

  const [selectedItem, setSelectedItem] = useState<PendingVerification | null>(null);
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  const pending = useQuery({
    queryKey: queryKeys.admin.pendingVerifications(),
    queryFn: async () => unwrap(await adminService.listPendingVerifications()),
  });

  const review = useMutation({
    mutationFn: async ({
      id,
      status,
      notes,
    }: {
      id: string;
      status: 'approved' | 'rejected';
      notes?: string;
    }) => {
      unwrap(await adminService.reviewVerification(id, status, notes));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.verification.all });
      setSelectedItem(null);
      setDocUrl(null);
    },
  });

  const openDocument = useCallback(async (item: PendingVerification) => {
    setSelectedItem(item);
    setDocUrl(null);
    if (item.document_url) {
      setDocLoading(true);
      try {
        const result = await adminService.getDocumentSignedUrl(item.document_url);
        if (result.ok) setDocUrl(result.value);
      } finally {
        setDocLoading(false);
      }
    }
  }, []);

  const handleReview = useCallback(
    (status: 'approved' | 'rejected') => {
      if (!selectedItem) return;
      review.mutate(
        { id: selectedItem.id, status },
        {
          onSuccess: () =>
            toast.show({
              message: status === 'approved' ? 'Student verified!' : 'Verification rejected.',
              variant: status === 'approved' ? 'success' : 'info',
            }),
          onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
        },
      );
    },
    [selectedItem, review, toast],
  );

  const renderItem = useCallback(
    ({ item }: { item: PendingVerification }) => (
      <Card onPress={() => openDocument(item)}>
        <View style={styles.row}>
          <Avatar uri={item.avatar_url} name={item.full_name} size={44} />
          <View style={styles.info}>
            <Text variant="body" weight="semibold">
              {item.full_name ?? 'Unknown'}
            </Text>
            <Text variant="caption" color="textSecondary" numberOfLines={1}>
              {item.email ?? 'No email'}
            </Text>
            <View style={styles.meta}>
              <Badge label={item.provider} tone="neutral" />
              <Text variant="label" muted>
                {formatDate(item.created_at)}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
        </View>
      </Card>
    ),
    [theme, openDocument],
  );

  if (pending.isLoading) return <Loader label="Loading pending reviews..." />;
  if (pending.isError)
    return <ErrorState error={pending.error} onRetry={() => pending.refetch()} />;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={pending.data}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          padding: theme.spacing.xl,
          paddingBottom: theme.spacing.xxxl,
          gap: theme.spacing.md,
        }}
        refreshControl={
          <RefreshControl
            refreshing={pending.isRefetching}
            onRefresh={() => void pending.refetch()}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="checkmark-done-outline"
            title="All caught up"
            description="No pending verifications to review."
          />
        }
      />

      <Modal
        visible={!!selectedItem}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={[styles.modalOverlay, { paddingBottom: insets.bottom }]}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.colors.surface,
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl,
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />

            {selectedItem ? (
              <>
                <View style={styles.modalHeader}>
                  <Avatar uri={selectedItem.avatar_url} name={selectedItem.full_name} size={56} />
                  <View style={{ flex: 1, marginLeft: theme.spacing.lg }}>
                    <Text variant="subtitle" weight="bold">
                      {selectedItem.full_name ?? 'Unknown'}
                    </Text>
                    <Text variant="caption" color="textSecondary">
                      {selectedItem.email ?? 'No email'}
                    </Text>
                    {selectedItem.university_name ? (
                      <Text variant="caption" color="primary" weight="semibold">
                        {selectedItem.university_name}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityLabel="Close"
                    onPress={() => {
                      setSelectedItem(null);
                      setDocUrl(null);
                    }}
                    hitSlop={12}
                  >
                    <Ionicons name="close" size={24} color={theme.colors.textMuted} />
                  </Pressable>
                </View>

                {selectedItem.document_url ? (
                  <View
                    style={[
                      styles.docContainer,
                      { borderRadius: theme.radius.md, backgroundColor: theme.colors.skeleton },
                    ]}
                  >
                    {docLoading ? (
                      <ActivityIndicator size="large" color={theme.colors.primary} />
                    ) : docUrl ? (
                      <Image
                        source={{ uri: docUrl }}
                        style={styles.docImage}
                        contentFit="contain"
                        transition={200}
                      />
                    ) : (
                      <Text variant="caption" muted>
                        Could not load document
                      </Text>
                    )}
                  </View>
                ) : (
                  <View
                    style={[
                      styles.docContainer,
                      { borderRadius: theme.radius.md, backgroundColor: theme.colors.skeleton },
                    ]}
                  >
                    <Text variant="caption" muted>
                      No document uploaded
                    </Text>
                  </View>
                )}

                <View style={styles.actions}>
                  <Button
                    label="Approve"
                    onPress={() => handleReview('approved')}
                    loading={review.isPending && review.variables?.status === 'approved'}
                    disabled={review.isPending}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label="Reject"
                    variant="danger"
                    onPress={() => handleReview('rejected')}
                    loading={review.isPending && review.variables?.status === 'rejected'}
                    disabled={review.isPending}
                    style={{ flex: 1 }}
                  />
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  info: { flex: 1, gap: 2 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  modalSheet: { paddingHorizontal: 24, paddingTop: 12, maxHeight: '90%' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 16 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  docContainer: {
    width: '100%',
    height: 300,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  docImage: { width: '100%', height: '100%' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20, marginBottom: 24 },
});
