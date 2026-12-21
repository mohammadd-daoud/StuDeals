import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button, Loader, Screen, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useOffer } from '@/features/offers';
import { StarRating, useMyRating, useRateBusiness } from '@/features/ratings';
import { useTheme, useToast } from '@/providers';
import { getErrorMessage } from '@/utils/errors';

const LABELS = ['', 'Poor', 'Not great', 'Fine', 'Good', 'Excellent'];

/**
 * Post-redemption rating step.
 *
 * Reached from the redemption screen's Done button — the moment the student has
 * actually transacted, which is the only point a rating means anything. The
 * score is recorded against the *business*, so it accumulates across every
 * offer that business runs.
 */
export default function RateOfferScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const offerId = id ?? '';

  const offer = useOffer(offerId);
  const businessId = offer.data?.businessId ?? null;
  const existing = useMyRating(businessId);
  const rate = useRateBusiness();

  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');

  // Editing an existing score should start from what they gave last time.
  const previous = existing.data;
  const [adopted, setAdopted] = useState(false);
  useEffect(() => {
    if (adopted || !previous) return;
    setAdopted(true);
    setStars(previous.stars);
    setComment(previous.comment ?? '');
  }, [adopted, previous]);

  const goHome = () => {
    if (router.canGoBack()) router.dismissAll();
    router.replace(ROUTES.tabs.home);
  };

  if (offer.isLoading || existing.isLoading) return <Loader label="Loading…" />;

  // Offers that were never linked to a business have nothing to rate against.
  // Skip straight past rather than showing a form that cannot be submitted.
  if (!businessId) {
    return (
      <Screen>
        <View style={styles.fallback}>
          <Ionicons name="checkmark-circle" size={44} color={theme.colors.gold} />
          <Text variant="subtitle" weight="bold" align="center">
            You&apos;re all set
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            This offer isn&apos;t linked to a business yet, so there&apos;s nothing to rate.
          </Text>
          <Button label="Back to offers" onPress={goHome} />
        </View>
      </Screen>
    );
  }

  const submit = () => {
    if (stars < 1) return;
    rate.mutate(
      { businessId, stars, comment: comment.trim() || undefined },
      {
        onSuccess: () => {
          toast.show({ message: 'Thanks for your rating', variant: 'success' });
          goHome();
        },
        onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
      },
    );
  };

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.lg, gap: theme.spacing.xl }}>
        <View style={[styles.hero, { borderRadius: theme.radius.xl }]}>
          <LinearGradient
            colors={theme.colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: theme.radius.xl }]}
          />
          <Text
            variant="label"
            weight="bold"
            color="onPlate"
            style={{ opacity: 0.55, letterSpacing: 1.5 }}
          >
            {previous ? 'UPDATE YOUR RATING' : 'HOW DID IT GO?'}
          </Text>
          <Text variant="title" weight="bold" color="onPlate" align="center">
            {offer.data?.merchant ?? 'This business'}
          </Text>
          <Text
            variant="caption"
            color="onPlate"
            align="center"
            style={{ opacity: 0.7, maxWidth: 280 }}
          >
            Your rating helps other students decide where to go. It applies to the business, not
            just this offer.
          </Text>
        </View>

        <View style={{ alignItems: 'center', gap: theme.spacing.sm }}>
          <StarRating value={stars} onChange={setStars} size={40} />
          <Text variant="body" weight="semibold" color={stars > 0 ? 'text' : 'textMuted'}>
            {stars > 0 ? LABELS[stars] : 'Tap a star to rate'}
          </Text>
        </View>

        {stars > 0 ? (
          <View style={{ gap: theme.spacing.md }}>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Add a comment (optional)"
              placeholderTextColor={theme.colors.textMuted}
              multiline
              maxLength={280}
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.skeleton,
                  borderRadius: theme.radius.md,
                  color: theme.colors.text,
                },
              ]}
            />
            <Button
              label={previous ? 'Update rating' : 'Submit rating'}
              onPress={submit}
              loading={rate.isPending}
            />
          </View>
        ) : null}

        <Pressable accessibilityRole="button" onPress={goHome} style={{ paddingVertical: 8 }}>
          <Text variant="caption" color="textMuted" align="center">
            {previous ? 'Done' : 'Maybe later'}
          </Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden', alignItems: 'center', gap: 8, padding: 24 },
  input: { minHeight: 96, padding: 14, fontSize: 15, textAlignVertical: 'top' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
});
