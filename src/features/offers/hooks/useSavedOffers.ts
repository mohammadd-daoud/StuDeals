import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { queryKeys } from '@/constants';
import { useAuthStore, selectUserId } from '@/store/authStore';
import { unwrap } from '@/utils/result';

import { offerService } from '../services/offerService';

const savedIdsKey = [...queryKeys.offers.saved(), 'ids'] as const;

/** Full saved offers (for the Saved tab). */
export function useSavedOffers() {
  return useQuery({
    queryKey: queryKeys.offers.saved(),
    queryFn: async () => unwrap(await offerService.listSavedOffers()),
  });
}

/** Set of saved offer ids for O(1) membership checks in lists. */
export function useSavedOfferIds() {
  const query = useQuery({
    queryKey: savedIdsKey,
    queryFn: async () => unwrap(await offerService.listSavedOfferIds()),
  });
  const set = useMemo(() => new Set(query.data ?? []), [query.data]);
  return { ...query, set };
}

/**
 * Toggle a saved offer with optimistic updates against the id-set cache, then
 * reconcile both saved caches on settle.
 */
export function useToggleSaveOffer() {
  const queryClient = useQueryClient();
  const userId = useAuthStore(selectUserId);

  return useMutation({
    mutationFn: async ({ offerId, isSaved }: { offerId: string; isSaved: boolean }) => {
      if (!userId) return;
      if (isSaved) {
        unwrap(await offerService.unsaveOffer(userId, offerId));
      } else {
        unwrap(await offerService.saveOffer(userId, offerId));
      }
    },
    onMutate: async ({ offerId, isSaved }) => {
      await queryClient.cancelQueries({ queryKey: savedIdsKey });
      const previous = queryClient.getQueryData<string[]>(savedIdsKey) ?? [];
      const next = isSaved ? previous.filter((id) => id !== offerId) : [...previous, offerId];
      queryClient.setQueryData<string[]>(savedIdsKey, next);
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(savedIdsKey, context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: savedIdsKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.offers.saved() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.all });
    },
  });
}
