import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Card, ListRow, Screen, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { TERMS_VERSION } from '@/features/onboarding';
import { useProfileSummary } from '@/features/profile';
import { useTheme } from '@/providers';
import { formatDate } from '@/utils/format';

export default function LegalIndexScreen() {
  const theme = useTheme();
  const router = useRouter();
  const profile = useProfileSummary();

  const acceptedAt = profile.data?.termsAcceptedAt;
  const acceptedVersion = profile.data?.termsVersion;
  const outOfDate = !!acceptedAt && acceptedVersion !== TERMS_VERSION;

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.lg }}>
        <Text variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
          The rules that govern how STUDEALS works, what we do with your data, and what we expect
          from everyone using the app.
        </Text>

        <Card style={{ paddingHorizontal: theme.spacing.lg }}>
          <ListRow
            icon="document-text-outline"
            label="Terms of Service"
            onPress={() => router.push(ROUTES.legal.terms)}
          />
          <ListRow
            icon="lock-closed-outline"
            label="Privacy Policy"
            onPress={() => router.push(ROUTES.legal.privacy)}
          />
          <ListRow
            icon="people-outline"
            label="Community Guidelines"
            onPress={() => router.push(ROUTES.legal.conduct)}
          />
        </Card>

        {acceptedAt ? (
          <Text variant="caption" color="textMuted" style={{ lineHeight: 18 }}>
            You accepted version {acceptedVersion ?? 'unknown'} on {formatDate(acceptedAt)}.
            {outOfDate
              ? ' These documents have been updated since — please review the current version.'
              : ''}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}
