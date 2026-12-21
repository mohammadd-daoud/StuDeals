import { Redirect, Stack, useRouter, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Loader } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useAuth } from '@/features/auth';
import { NotificationsBridge } from '@/features/notifications';
import { useProfileSummary } from '@/features/profile';
import { useTheme } from '@/providers';

/**
 * Which user this app session has already sent to onboarding.
 *
 * Module scope, not a ref: during the sign-up auth transition this layout
 * unmounts and remounts, which resets component state. A ref therefore fired
 * the redirect a second time and stacked two onboarding screens — dismissing
 * the first just revealed the second. Cleared on sign-out so the next account
 * still gets its own first run.
 */
let onboardingRedirectSentFor: string | null = null;

/** Protected app shell. Unauthenticated users are redirected to the welcome flow. */
export default function AppLayout() {
  const { status } = useAuth();
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const profile = useProfileSummary();

  /**
   * First-run gate. Sends new accounts to the taste picker once.
   *
   * Driven by an effect rather than by returning <Redirect> in place of the
   * <Stack> below: `onboarding` is a child of that Stack, so refusing to render
   * it leaves the target route with no navigator to mount into. The redirect
   * then half-lands, and the next navigation — including going back — fails
   * with "GO_BACK was not handled by any navigator".
   *
   * `<Redirect>` is still correct for the unauthenticated case, because
   * `(auth)` lives in the root navigator, which stays mounted.
   */
  const needsOnboarding =
    status === 'authenticated' &&
    profile.isSuccess &&
    profile.data !== undefined &&
    profile.data.onboardingCompletedAt === null &&
    !pathname.startsWith('/onboarding') &&
    !pathname.startsWith('/legal');

  const userId = profile.data?.id ?? null;

  useEffect(() => {
    if (status === 'unauthenticated') onboardingRedirectSentFor = null;
  }, [status]);

  useEffect(() => {
    if (!needsOnboarding || !userId) return;
    // Exactly one redirect per account per app session.
    if (onboardingRedirectSentFor === userId) return;
    onboardingRedirectSentFor = userId;
    router.replace(ROUTES.onboarding);
  }, [needsOnboarding, userId, status, router]);

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <Loader />
      </View>
    );
  }

  if (status === 'unauthenticated') {
    return <Redirect href={ROUTES.auth.welcome} />;
  }

  return (
    <>
      <NotificationsBridge />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}
