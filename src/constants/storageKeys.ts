/**
 * Keys used with Expo SecureStore and the persisted query cache.
 * SecureStore keys must match `[A-Za-z0-9._-]+` (no slashes/spaces).
 */
export const STORAGE_KEYS = {
  /** Supabase auth session persisted by the SecureStore storage adapter. */
  authSession: 'studenthub.auth.session',
  /** Persisted TanStack Query cache for offline support. */
  queryCache: 'studenthub.query.cache',
  /** User's chosen theme preference (`light` | `dark` | `system`). */
  themePreference: 'studenthub.theme.preference',
  /** Whether the device's push token has been registered for this session. */
  pushTokenRegistered: 'studenthub.push.registered',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
