import type { ID } from '@/types/common';

/**
 * Central TanStack Query key factory. Co-locating keys keeps cache
 * invalidation correct and discoverable — never hand-write `['offers', ...]`
 * at a call site.
 */
export const queryKeys = {
  profile: {
    all: ['profile'] as const,
    me: () => [...queryKeys.profile.all, 'me'] as const,
  },
  verification: {
    all: ['verification'] as const,
    list: () => [...queryKeys.verification.all, 'list'] as const,
    detail: (id: ID) => [...queryKeys.verification.all, 'detail', id] as const,
    latest: () => [...queryKeys.verification.all, 'latest'] as const,
  },
  categories: {
    all: ['categories'] as const,
    list: () => [...queryKeys.categories.all, 'list'] as const,
  },
  offers: {
    all: ['offers'] as const,
    list: (filters: Readonly<Record<string, unknown>>) =>
      [...queryKeys.offers.all, 'list', filters] as const,
    detail: (id: ID) => [...queryKeys.offers.all, 'detail', id] as const,
    saved: () => [...queryKeys.offers.all, 'saved'] as const,
    byBusiness: (businessId: ID) => [...queryKeys.offers.all, 'byBusiness', businessId] as const,
  },
  redemptions: {
    all: ['redemptions'] as const,
    list: () => [...queryKeys.redemptions.all, 'list'] as const,
    detail: (id: ID) => [...queryKeys.redemptions.all, 'detail', id] as const,
    forOffer: (offerId: ID) => [...queryKeys.redemptions.all, 'offer', offerId] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: () => [...queryKeys.notifications.all, 'list'] as const,
    unreadCount: () => [...queryKeys.notifications.all, 'unreadCount'] as const,
  },
  admin: {
    all: ['admin'] as const,
    pendingVerifications: () => [...queryKeys.admin.all, 'pendingVerifications'] as const,
    businesses: (filters: Readonly<Record<string, unknown>>) =>
      [...queryKeys.admin.all, 'businesses', filters] as const,
    offers: (filters: Readonly<Record<string, unknown>>) =>
      [...queryKeys.admin.all, 'offers', filters] as const,
    redemptions: () => [...queryKeys.admin.all, 'redemptions'] as const,
    stats: () => [...queryKeys.admin.all, 'stats'] as const,
  },
  businesses: {
    all: ['businesses'] as const,
    list: () => [...queryKeys.businesses.all, 'list'] as const,
    detail: (id: ID) => [...queryKeys.businesses.all, 'detail', id] as const,
    mapPins: () => [...queryKeys.businesses.all, 'mapPins'] as const,
  },
  ratings: {
    all: ['ratings'] as const,
    mine: (businessId: ID) => [...queryKeys.ratings.all, 'mine', businessId] as const,
  },
  onboarding: {
    all: ['onboarding'] as const,
  },
} as const;
