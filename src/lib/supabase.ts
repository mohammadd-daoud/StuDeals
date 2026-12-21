import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { env } from '@/config/env';
import type { Database } from '@/types/database.types';

import { secureStorage } from './secureStore';

/**
 * Singleton, fully-typed Supabase client.
 *
 * - Auth tokens are persisted via the encrypted SecureStore adapter.
 * - `autoRefreshToken` keeps the access token fresh; the `AppState` wiring that
 *   pauses/resumes refresh lives in `AuthProvider`.
 * - `detectSessionInUrl` is disabled on native (no browser redirect handling);
 *   password-reset deep links are handled explicitly via expo-linking.
 */
export const supabase: SupabaseClient<Database> = createClient<Database>(
  env.EXPO_PUBLIC_SUPABASE_URL,
  env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      storage: secureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  },
);
