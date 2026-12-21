import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { Loader } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useAuth } from '@/features/auth';
import { useTheme } from '@/providers';

/** Entry route: resolve auth state, then redirect into the correct group. */
export default function Index() {
  const { status } = useAuth();
  const theme = useTheme();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Loader label="Loading STUDEALS…" />
      </View>
    );
  }

  return <Redirect href={status === 'authenticated' ? ROUTES.tabs.home : ROUTES.auth.welcome} />;
}
