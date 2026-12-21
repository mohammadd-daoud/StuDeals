import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorState } from '@/components/feedback/ErrorState';
import { Button, Card, Loader, Screen, Text } from '@/components/ui';
import { ROUTES } from '@/constants';
import { useOffer } from '@/features/offers';
import { RedemptionCodeDisplay, useRedeemOffer } from '@/features/redemptions';
import { useTheme, useToast } from '@/providers';
import type { Redemption } from '@/types/models';
import { getErrorMessage } from '@/utils/errors';

export default function RedeemScreen() {
  const theme = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const offerId = id ?? '';

  const offer = useOffer(offerId);
  const redeem = useRedeemOffer();
  const [result, setResult] = useState<Redemption | null>(null);

  if (offer.isLoading) return <Loader label="Loading…" />;
  if (offer.isError || !offer.data) {
    return (
      <ErrorState title="Offer unavailable" error={offer.error} onRetry={() => offer.refetch()} />
    );
  }

  const data = offer.data;

  const onConfirm = () => {
    redeem.mutate(offerId, {
      onSuccess: (redemption) => setResult(redemption),
      onError: (error) => toast.show({ message: getErrorMessage(error), variant: 'error' }),
    });
  };

  if (result) {
    return (
      <Screen scroll>
        <View style={{ paddingTop: theme.spacing.xl, gap: theme.spacing.sm, alignItems: 'center' }}>
          <Text variant="title" align="center">
            You’re all set!
          </Text>
          <Text variant="body" color="textSecondary" align="center">
            {data.title}
          </Text>
        </View>

        <View style={{ marginTop: theme.spacing.xl, gap: theme.spacing.md }}>
          <RedemptionCodeDisplay redemption={result} businessName={data.merchant} />
          <Button
            label="View my redemptions"
            variant="secondary"
            onPress={() => router.replace(ROUTES.profile.redemptions)}
          />
          {/* Done leads into the rating step. `replace`, not push: going back to
              a code that has already been generated helps nobody. */}
          <Button label="Done" onPress={() => router.replace(ROUTES.offers.rate(offerId))} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={{ paddingTop: theme.spacing.xl, gap: theme.spacing.lg }}>
        <Text variant="title">Confirm redemption</Text>
        <Card>
          <Text variant="label" color="primary" weight="semibold">
            {data.merchant.toUpperCase()}
          </Text>
          <Text variant="subtitle" style={{ marginTop: theme.spacing.xs }}>
            {data.title}
          </Text>
          <Text variant="caption" muted style={{ marginTop: theme.spacing.sm }}>
            A unique code will be generated for you. Each offer can only be redeemed within its
            allowed limit, so make sure you’re ready to use it.
          </Text>
        </Card>
        <Button label="Generate my code" onPress={onConfirm} loading={redeem.isPending} />
      </View>
    </Screen>
  );
}
