import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { queryKeys } from '@/constants';
import { offerService } from '@/features/offers';
import { businessService } from '@/services/businessService';
import { hasCoordinates } from '@/utils/geo';
import { unwrap } from '@/utils/result';

import type { PinnedBusiness } from '../types';

/**
 * Every active business that has coordinates, ready to pin.
 *
 * The service already filters on the server; the client-side `hasCoordinates`
 * pass exists to narrow the nullable model fields for TypeScript.
 */
export function useMapPins() {
  const query = useQuery({
    queryKey: queryKeys.businesses.mapPins(),
    queryFn: async () => unwrap(await businessService.listMapPins()),
    staleTime: 1000 * 60 * 10,
  });

  const pins = useMemo<PinnedBusiness[]>(
    () => (query.data ?? []).filter(hasCoordinates),
    [query.data],
  );

  return { ...query, pins };
}

/** Live offers for the business whose pin is selected. */
export function useBusinessOffers(businessId: string | null) {
  return useQuery({
    queryKey: queryKeys.offers.byBusiness(businessId ?? 'none'),
    queryFn: async () => unwrap(await offerService.listByBusiness(businessId as string)),
    enabled: !!businessId,
    staleTime: 1000 * 60 * 5,
  });
}
