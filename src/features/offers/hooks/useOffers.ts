import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants';
import { unwrap } from '@/utils/result';

import { offerService } from '../services/offerService';
import type { OfferFilters } from '../types';

/** Active offer categories. */
export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.list(),
    queryFn: async () => unwrap(await offerService.listCategories()),
    staleTime: 1000 * 60 * 30,
  });
}

/** Infinite, paginated offers feed for the given filters. */
export function useOffersInfinite(filters: OfferFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.offers.list({
      categoryId: filters.categoryId ?? null,
      search: filters.search ?? '',
      includeExpired: filters.includeExpired ?? false,
    }),
    queryFn: async ({ pageParam }) => unwrap(await offerService.listOffers(filters, pageParam)),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNextPage ? lastPage.page + 1 : undefined),
  });
}

/**
 * Personalised offers. Keyed on the preference list so changing your interests
 * produces a fresh row instead of serving the previous user's cached picks.
 */
export function useRecommendedOffers(preferredCategoryIds: string[] = []) {
  return useQuery({
    queryKey: [...queryKeys.offers.all, 'recommended', preferredCategoryIds] as const,
    queryFn: async () => unwrap(await offerService.listRecommended(preferredCategoryIds)),
    staleTime: 1000 * 60 * 5,
  });
}

export function useOffer(id: string) {
  return useQuery({
    queryKey: queryKeys.offers.detail(id),
    queryFn: async () => unwrap(await offerService.getOffer(id)),
    enabled: id.length > 0,
  });
}
