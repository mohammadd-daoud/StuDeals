import { z } from 'zod';

/**
 * Runtime-validated environment configuration.
 *
 * Expo statically inlines `process.env.EXPO_PUBLIC_*` references at build time,
 * so each variable MUST be accessed as a full, literal member expression (no
 * destructuring or dynamic keys) for the replacement to occur.
 *
 * Validation runs once at module load. A misconfigured environment fails fast
 * with an actionable error instead of producing confusing runtime failures
 * deep inside the Supabase client.
 */
const envSchema = z.object({
  EXPO_PUBLIC_SUPABASE_URL: z
    .string({ message: 'EXPO_PUBLIC_SUPABASE_URL is required' })
    .url('EXPO_PUBLIC_SUPABASE_URL must be a valid URL'),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z
    .string({ message: 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required' })
    .min(1, 'EXPO_PUBLIC_SUPABASE_ANON_KEY must not be empty'),
  /**
   * Active student-verification strategy. `document` (default) uploads an ID
   * document for review; `sheerid` routes through the verify-student Edge
   * Function. The SheerID secret itself never lives in the client.
   */
  EXPO_PUBLIC_VERIFICATION_PROVIDER: z.enum(['document', 'sheerid']).default('document'),
  /** SheerID program id (public). Required only when the provider is `sheerid`. */
  EXPO_PUBLIC_SHEERID_PROGRAM_ID: z.string().optional(),
  /**
   * Google Maps SDK for Android key. Baked into the manifest by
   * `app.config.js`; mirrored here only so the Map screen can show an
   * actionable message instead of a blank grey map when it is missing.
   *
   * Not a secret — it ships inside the APK regardless — but it MUST be
   * restricted to this app's package name + SHA-1 in the Google Cloud console.
   * iOS needs no key: it renders with Apple Maps.
   */
  EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

function parseEnv(): Env {
  const result = envSchema.safeParse({
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_VERIFICATION_PROVIDER: process.env.EXPO_PUBLIC_VERIFICATION_PROVIDER,
    EXPO_PUBLIC_SHEERID_PROGRAM_ID: process.env.EXPO_PUBLIC_SHEERID_PROGRAM_ID,
    EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY,
  });

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  • ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(
      `Invalid environment configuration.\n${issues}\n\n` +
        'Copy `.env.example` to `.env` and provide the values from your ' +
        'Supabase project (Project Settings -> API), then restart the dev server.',
    );
  }

  return result.data;
}

export const env: Env = parseEnv();
