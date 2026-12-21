import { Stack, useRouter } from 'expo-router';

import { Button, Screen, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useTheme } from '@/providers';

export default function NotFoundScreen() {
  const theme = useTheme();
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <Screen>
        <Text variant="title" align="center" style={{ marginTop: theme.spacing.xxxl }}>
          Page not found
        </Text>
        <Text variant="body" muted align="center" style={{ marginTop: theme.spacing.sm }}>
          The screen you’re looking for doesn’t exist.
        </Text>
        <Button
          label="Go home"
          onPress={() => router.replace(ROUTES.tabs.home)}
          style={{ marginTop: theme.spacing.xl }}
        />
      </Screen>
    </>
  );
}
