import { Stack } from 'expo-router';

import { useTheme } from '@/providers';

export default function VerificationLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: '600' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Verification' }} />
      <Stack.Screen name="[id]" options={{ title: 'Verification detail' }} />
    </Stack>
  );
}
