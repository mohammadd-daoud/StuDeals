/** App-wide tunables and Supabase resource names. */
export const APP = {
  /**
   * The brand name. Deliberately a literal, not an env var: the name must never
   * differ between environments, and `EXPO_PUBLIC_*` values are inlined into
   * the bundle at build time — so editing `.env` left stale copies baked into
   * Metro's cache while the app kept rendering the old name.
   */
  name: 'STUDEALS',
  /** Default number of offers fetched per infinite-scroll page. */
  pageSize: 10,
  /** TanStack Query default staleness window (ms). */
  staleTime: 1000 * 60 * 2,
  /** Max age the persisted offline cache is allowed to be restored from (ms). */
  cacheMaxAge: 1000 * 60 * 60 * 24,
  /** How long a generated redemption code stays valid (ms). */
  redemptionTtl: 1000 * 60 * 60 * 24,
} as const;

/** Supabase Storage bucket identifiers. */
export const BUCKETS = {
  avatars: 'avatars',
  verificationDocs: 'verification-docs',
  /** Public bucket for admin-uploaded business logos/covers and offer images. */
  media: 'media',
} as const;

/** Edge Function slugs. */
export const EDGE_FUNCTIONS = {
  verifyStudent: 'verify-student',
  sendPush: 'send-push',
} as const;
