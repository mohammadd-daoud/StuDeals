import { Redirect, Stack } from 'expo-router';
import { View } from 'react-native';

import { Loader } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useAuth } from '@/features/auth';
import { useTheme } from '@/providers';

/** Public auth flow. Authenticated users are bounced to the app. */
export default function AuthLayout() {
  const { status } = useAuth();
  const theme = useTheme();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Loader />
      </View>
    );
  }

  if (status === 'authenticated') {
    return <Redirect href={ROUTES.tabs.home} />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
