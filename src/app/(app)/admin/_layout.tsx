import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { Loader } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useProfileSummary } from '@/features/profile';
import { useTheme } from '@/providers';

/**
 * Admin-only route group. Access is enforced in the backend (RLS + SECURITY
 * DEFINER RPCs check is_admin()); this guard additionally hides the UI from
 * non-admins so they never reach a screen that would just error.
 */
export default function AdminLayout() {
  const theme = useTheme();
  const profile = useProfileSummary();

  if (profile.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Loader />
      </View>
    );
  }

  if (profile.data?.role !== 'admin') {
    return <Redirect href={ROUTES.tabs.home} />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: '700' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Admin Panel' }} />
      <Stack.Screen name="review" options={{ title: 'Student Verification' }} />
      <Stack.Screen name="businesses/index" options={{ title: 'Businesses' }} />
      <Stack.Screen name="businesses/new" options={{ title: 'Add Business' }} />
      <Stack.Screen name="businesses/[id]" options={{ title: 'Edit Business' }} />
      <Stack.Screen name="offers/index" options={{ title: 'Offers' }} />
      <Stack.Screen name="offers/new" options={{ title: 'Create Offer' }} />
      <Stack.Screen name="offers/[id]" options={{ title: 'Edit Offer' }} />
      <Stack.Screen name="redemptions" options={{ title: 'Redemptions' }} />
    </Stack>
  );
}
