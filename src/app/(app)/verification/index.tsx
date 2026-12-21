import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { Card, Loader, Screen, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import {
  DocumentUploadCard,
  VerificationStatusCard,
  useActiveVerificationProvider,
  useLatestVerification,
  useVerificationHistory,
  verificationStatusMeta,
} from '@/features/verification';
import { useTheme } from '@/providers';
import { formatDate } from '@/utils/format';

export default function VerificationScreen() {
  const theme = useTheme();
  const router = useRouter();
  const provider = useActiveVerificationProvider();
  const latest = useLatestVerification();
  const history = useVerificationHistory();

  if (latest.isLoading) return <Loader label="Loading verification…" />;
  if (latest.isError) return <ErrorState error={latest.error} onRetry={() => latest.refetch()} />;

  const status = latest.data?.status;
  const canSubmit = status !== 'approved' && status !== 'pending';
  const items = history.data ?? [];

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        <VerificationStatusCard verification={latest.data ?? null} />

        {status === 'pending' ? (
          <Card style={{ backgroundColor: theme.colors.tintGold }} elevated={false}>
            <Text variant="subtitle" weight="bold">
              Awaiting review ⏳
            </Text>
            <Text variant="caption" color="textSecondary" style={{ marginTop: theme.spacing.xs }}>
              We’re reviewing your submission. You’ll get a notification as soon as it’s decided.
            </Text>
          </Card>
        ) : null}

        {canSubmit && provider.submissionKind === 'document' ? <DocumentUploadCard /> : null}

        {canSubmit && provider.submissionKind === 'sheerid' ? (
          <Card>
            <Text variant="subtitle">Verify with SheerID</Text>
            <Text variant="caption" muted style={{ marginTop: theme.spacing.xs }}>
              You’ll be guided through instant verification using your school details.
            </Text>
          </Card>
        ) : null}

        {items.length > 1 ? (
          <View style={{ gap: theme.spacing.sm }}>
            <Text variant="label" muted weight="semibold">
              HISTORY
            </Text>
            {items.map((item) => {
              const meta = verificationStatusMeta(item.status);
              return (
                <Card
                  key={item.id}
                  onPress={() => router.push(ROUTES.verification.detail(item.id))}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View>
                      <Text variant="body" weight="semibold">
                        {meta.label}
                      </Text>
                      <Text variant="caption" muted>
                        {formatDate(item.createdAt)} · {item.provider}
                      </Text>
                    </View>
                    <Text variant="body" color="primary">
                      ›
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
