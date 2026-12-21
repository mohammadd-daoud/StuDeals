import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants';
import { unwrap } from '@/utils/result';

import { ratingService } from '../services/ratingService';

/** The signed-in user's own rating for a business, if any. */
export function useMyRating(businessId: string | null) {
  return useQuery({
    queryKey: queryKeys.ratings.mine(businessId ?? 'none'),
    queryFn: async () => unwrap(await ratingService.getMine(businessId as string)),
    enabled: !!businessId,
  });
}

export function useRateBusiness() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { businessId: string; stars: number; comment?: string }) =>
      unwrap(await ratingService.rate(input.businessId, input.stars, input.comment)),
    onSuccess: (_data, input) => {
      // The rating changes the business's cached average, so anything showing
      // a score has to refetch: detail, lists, and the map pins.
      queryClient.invalidateQueries({ queryKey: queryKeys.ratings.mine(input.businessId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.businesses.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.offers.all });
    },
  });
}
