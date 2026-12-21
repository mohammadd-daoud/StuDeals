import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';

import { AppIntro } from '@/components/brand/AppIntro';
import { AppProviders, useTheme } from '@/providers';

/**
 * Hold the native splash until the intro has mounted and can take over. Without
 * this the splash drops the moment the bundle is ready, flashing the app for a
 * frame before the reveal starts.
 */
SplashScreen.preventAutoHideAsync().catch(() => {
  // Already hidden, or called twice during fast refresh — not worth surfacing.
});

function RootStack() {
  const theme = useTheme();
  const [introDone, setIntroDone] = useState(false);

  return (
    <>
      {/* The intro sits on charcoal, so the status bar has to be light for it
          regardless of the user's theme. */}
      <StatusBar style={!introDone || theme.scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
          animation: 'slide_from_right',
        }}
      />
      {/* Overlays the app rather than gating it, so auth and the first queries
          resolve underneath while the reveal plays. */}
      {introDone ? null : <AppIntro onDone={() => setIntroDone(true)} />}
    </>
  );
}

export default function RootLayout() {
  return (
    <AppProviders>
      <RootStack />
    </AppProviders>
  );
}
