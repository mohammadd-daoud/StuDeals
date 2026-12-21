/**
 * Global Jest setup for STUDEALS logic/service tests.
 *
 * Provides env vars before any module imports `@/config/env` (which validates
 * on load). Heavy native modules are mocked per-test where needed.
 */
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://test.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
process.env.EXPO_PUBLIC_VERIFICATION_PROVIDER = 'document';
