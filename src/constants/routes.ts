import type { ID } from '@/types/common';

/**
 * Typed route helpers mirroring the Expo Router file tree under `src/app`.
 * Using these instead of raw strings keeps navigation refactors safe.
 */
export const ROUTES = {
  auth: {
    welcome: '/(auth)/welcome',
    login: '/(auth)/login',
    register: '/(auth)/register',
    forgotPassword: '/(auth)/forgot-password',
    verifyEmail: '/(auth)/verify-email',
  },
  tabs: {
    home: '/(app)/(tabs)/home',
    offers: '/(app)/(tabs)/offers',
    map: '/(app)/(tabs)/map',
    notifications: '/(app)/(tabs)/notifications',
    profile: '/(app)/(tabs)/profile',
  },
  offers: {
    detail: (id: ID) => `/(app)/offers/${id}` as const,
    redeem: (id: ID) => `/(app)/offers/${id}/redeem` as const,
    rate: (id: ID) => `/(app)/offers/${id}/rate` as const,
  },
  verification: {
    index: '/(app)/verification',
    detail: (id: ID) => `/(app)/verification/${id}` as const,
  },
  profile: {
    edit: '/(app)/profile/edit',
    settings: '/(app)/settings',
    redemptions: '/(app)/redemptions',
    saved: '/(app)/saved',
  },
  onboarding: '/(app)/onboarding',
  legal: {
    index: '/(app)/legal',
    terms: '/(app)/legal/terms',
    privacy: '/(app)/legal/privacy',
    conduct: '/(app)/legal/conduct',
  },
  admin: {
    index: '/(app)/admin',
    review: '/(app)/admin/review',
    businesses: '/(app)/admin/businesses',
    businessEdit: (id: ID) => `/(app)/admin/businesses/${id}` as const,
    businessNew: '/(app)/admin/businesses/new',
    offers: '/(app)/admin/offers',
    offerEdit: (id: ID) => `/(app)/admin/offers/${id}` as const,
    offerNew: '/(app)/admin/offers/new',
    redemptions: '/(app)/admin/redemptions',
  },
} as const;
