import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants';
import { unwrap } from '@/utils/result';

import { redemptionService } from '../services/redemptionService';

export function useRedemptions() {
  return useQuery({
    queryKey: queryKeys.redemptions.list(),
    queryFn: async () => unwrap(await redemptionService.list()),
  });
}

export function useRedemption(id: string) {
  return useQuery({
    queryKey: queryKeys.redemptions.detail(id),
    queryFn: async () => unwrap(await redemptionService.getById(id)),
    enabled: id.length > 0,
  });
}

/** Redeem an offer; refreshes history, the offer detail, and profile counts. */
export function useRedeemOffer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (offerId: string) => unwrap(await redemptionService.redeem(offerId)),
    onSuccess: (redemption) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.redemptions.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.offers.detail(redemption.offerId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
