import { Stack } from 'expo-router';

import { useTheme } from '@/providers';

export default function OffersStackLayout() {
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
      <Stack.Screen name="[id]/index" options={{ title: 'Offer' }} />
      <Stack.Screen name="[id]/redeem" options={{ title: 'Redeem', presentation: 'modal' }} />
      {/* No back button: the user arrives here having already redeemed, and
          returning to a spent code would only confuse. */}
      <Stack.Screen
        name="[id]/rate"
        options={{ title: 'Rate your visit', headerBackVisible: false, gestureEnabled: false }}
      />
    </Stack>
  );
}
