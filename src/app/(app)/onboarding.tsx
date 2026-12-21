import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Loader, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useCategories } from '@/features/offers';
import { useCompleteOnboarding } from '@/features/onboarding';
import { useProfileSummary } from '@/features/profile';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

/** Picking fewer than this makes the feed no more personal than the default. */
const MIN_CHOICES = 2;

/**
 * First-run taste picker, shown once after sign-up.
 *
 * Modelled on the Twitter/Instagram interest step: pick a handful of
 * categories, and the app orders offers around them from then on. Accepting
 * the terms is folded into the same step so consent is captured before the
 * student ever redeems anything.
 */
export default function OnboardingScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();

  const categories = useCategories();
  const profile = useProfileSummary();
  const complete = useCompleteOnboarding();
  const [selected, setSelected] = useState<string[]>([]);

  /**
   * The same screen doubles as "My interests" from the profile, so it must open
   * with the existing choices already ticked — otherwise saving would silently
   * wipe them. Adopted once, so it never fights the user mid-edit.
   */
  const saved = profile.data?.preferredCategoryIds;
  const [adopted, setAdopted] = useState(false);
  useEffect(() => {
    if (adopted || !saved) return;
    setAdopted(true);
    if (saved.length > 0) setSelected(saved);
  }, [adopted, saved]);

  /**
   * `returning` is captured on first load and then frozen.
   *
   * Completing onboarding sets `onboardingCompletedAt`, which would otherwise
   * flip this to true mid-session and turn "Skip" into a "Cancel" that calls
   * back() on a screen reached by replace() — there is no history to pop, so it
   * throws "GO_BACK was not handled by any navigator".
   */
  const [returning] = useState(() => !!profile.data?.onboardingCompletedAt);

  /** Onboarding can be reached by replace (first run) or push (My interests). */
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace(ROUTES.tabs.home);
  };

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((c) => c !== id) : [...current, id],
    );

  /**
   * Finish the first run and land on the feed with nothing left underneath.
   *
   * `replace` alone only swaps the top entry, so any stray onboarding screen
   * still on the stack would reappear on back. Flattening first makes that
   * impossible regardless of how the user got here.
   */
  const goHome = () => {
    if (router.canGoBack()) router.dismissAll();
    router.replace(ROUTES.tabs.home);
  };

  const finish = () => {
    complete.mutate(selected, {
      onSuccess: () => (returning ? leave() : goHome()),
      onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
    });
  };

  const enough = selected.length >= MIN_CHOICES;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={theme.colors.heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text variant="title" weight="bold" color="onPlate">
            What are you into?
          </Text>
          <Text variant="body" color="onPlate" style={{ opacity: 0.75, lineHeight: 22 }}>
            Pick at least {MIN_CHOICES} categories. We&apos;ll put those deals first — you can
            change this any time from your profile.
          </Text>
        </View>

        {categories.isLoading ? (
          <Loader label="Loading categories…" />
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.grid}>
            {(categories.data ?? []).map((category) => {
              const active = selected.includes(category.id);
              return (
                <Pressable
                  key={category.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => toggle(category.id)}
                  style={[
                    styles.tile,
                    {
                      backgroundColor: active ? '#D3AA6C' : 'rgba(255,255,255,0.08)',
                      borderColor: active ? '#D3AA6C' : 'rgba(255,255,255,0.22)',
                    },
                  ]}
                >
                  <Text
                    variant="body"
                    weight="semibold"
                    style={{ color: active ? '#1A1E26' : '#FFFFFF' }}
                  >
                    {category.name}
                  </Text>
                  {active ? <Ionicons name="checkmark-circle" size={17} color="#1A1E26" /> : null}
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.footer}>
          <Text variant="label" color="onPlate" align="center" style={{ opacity: 0.5 }}>
            {selected.length} selected
          </Text>

          <Button
            label={
              enough
                ? returning
                  ? 'Save interests'
                  : 'Continue'
                : `Pick ${MIN_CHOICES - selected.length} more`
            }
            onPress={finish}
            disabled={!enough}
            loading={complete.isPending}
          />

          {/* Skipping is only offered on first run. For a returning user this
              button would clear the interests they came here to edit. */}
          {returning ? (
            <Pressable accessibilityRole="button" onPress={leave}>
              <Text variant="caption" color="onPlate" align="center" style={{ opacity: 0.6 }}>
                Cancel
              </Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                complete.mutate([], {
                  onSuccess: goHome,
                  onError: (error) =>
                    toast.show({ message: getErrorMessage(error), variant: 'error' }),
                })
              }
            >
              <Text variant="caption" color="onPlate" align="center" style={{ opacity: 0.6 }}>
                Skip for now
              </Text>
            </Pressable>
          )}

          <Text variant="label" color="onPlate" align="center" style={styles.legal}>
            By continuing you agree to our{' '}
            <Text
              variant="label"
              weight="bold"
              style={styles.link}
              onPress={() => router.push(ROUTES.legal.terms)}
            >
              Terms of Service
            </Text>{' '}
            and{' '}
            <Text
              variant="label"
              weight="bold"
              style={styles.link}
              onPress={() => router.push(ROUTES.legal.privacy)}
            >
              Privacy Policy
            </Text>
            .
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: 24, paddingBottom: 16, gap: 20 },
  header: { paddingTop: 24, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 12 },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  footer: { gap: 10 },
  legal: { opacity: 0.55, lineHeight: 16, paddingHorizontal: 8 },
  link: { color: '#D3AA6C', textDecorationLine: 'underline' },
});
