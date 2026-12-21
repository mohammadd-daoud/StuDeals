import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { Badge, Card, Loader, Screen, Text } from '@/components/ui';
import { useDocumentUrl, useVerification, verificationStatusMeta } from '@/features/verification';
import { useTheme } from '@/providers';
import { formatDate } from '@/utils/format';

export default function VerificationDetailScreen() {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useVerification(id ?? '');
  const docUrl = useDocumentUrl(query.data?.documentUrl);

  if (query.isLoading) return <Loader label="Loading…" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;
  if (!query.data)
    return <ErrorState title="Not found" message="This verification no longer exists." />;

  const v = query.data;
  const meta = verificationStatusMeta(v.status);

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        <Card>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Text variant="subtitle">{meta.label}</Text>
            <Badge label={v.provider} tone="primary" />
          </View>
          <Text variant="caption" muted style={{ marginTop: theme.spacing.sm }}>
            Submitted {formatDate(v.createdAt)}
          </Text>
          <Text variant="caption" muted>
            Last updated {formatDate(v.updatedAt)}
          </Text>
          {v.reviewNotes ? (
            <View style={{ marginTop: theme.spacing.md }}>
              <Text variant="label" muted weight="semibold">
                REVIEW NOTES
              </Text>
              <Text variant="body" style={{ marginTop: theme.spacing.xs }}>
                {v.reviewNotes}
              </Text>
            </View>
          ) : null}
        </Card>

        {v.documentUrl ? (
          <Card>
            <Text variant="label" muted weight="semibold">
              SUBMITTED DOCUMENT
            </Text>
            {docUrl.isLoading ? (
              <Loader fullscreen={false} size="small" style={{ marginTop: theme.spacing.lg }} />
            ) : docUrl.data ? (
              <Image
                source={{ uri: docUrl.data }}
                style={[styles.doc, { borderRadius: theme.radius.md, marginTop: theme.spacing.md }]}
                contentFit="contain"
                transition={150}
              />
            ) : (
              <Text variant="caption" muted style={{ marginTop: theme.spacing.sm }}>
                Document preview unavailable.
              </Text>
            )}
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  doc: { width: '100%', height: 320, backgroundColor: 'transparent' },
});
