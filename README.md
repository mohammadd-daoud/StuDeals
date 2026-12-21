# STUDEALS

A production-quality **student verification + discounts** mobile app built with
React Native (Expo), TypeScript, and Supabase. Students create an account,
verify their student status, browse and save offers, redeem offers with a
unique code, and manage their profile — with realtime notifications throughout.

> Built with Clean Architecture and a feature-based structure. Strict
> TypeScript, Zod validation at every boundary, RLS on every table.

---

## Tech stack

**App:** React Native · Expo SDK 56 · Expo Router · TypeScript (strict) ·
Zustand · TanStack Query (+ offline persistence) · React Hook Form · Zod ·
React Native Reanimated · Expo SecureStore · Expo Image.

**Backend (Supabase):** PostgreSQL · Auth · Row Level Security · Storage ·
Realtime · Edge Functions (Deno).

---

## Prerequisites

- Node.js ≥ 20 (built/tested on Node 24)
- A [Supabase](https://supabase.com) project
- The [Supabase CLI](https://supabase.com/docs/guides/cli) (for migrations/functions)
- For push notifications & verifying on a real device: an [EAS](https://expo.dev) account + a dev build
  (push and remote notifications do **not** work in Expo Go)

---

## 1. Install

```bash
npm install
```

An `.npmrc` sets `legacy-peer-deps=true` (required for the Expo SDK 56 + React 19
peer graph), so a plain `npm install` is all you need.

## 2. Configure environment

```bash
cp .env.example .env
```

Fill in the values from **Supabase Dashboard → Project Settings → API**:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://<your-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>

# Verification: "document" (default) or "sheerid"
EXPO_PUBLIC_VERIFICATION_PROVIDER=document
EXPO_PUBLIC_SHEERID_PROGRAM_ID=        # only when using SheerID

# Google Maps, Android only (iOS uses Apple Maps and needs no key)
EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY=<your-android-maps-key>
```

`src/config/env.ts` validates these with Zod at startup and fails fast with a
clear message if anything is missing or malformed.

## 3. Set up the database

Link the CLI to your project and push the schema + seed:

```bash
supabase link --project-ref <your-ref>
supabase db push                 # applies supabase/migrations/* in order
# Seed reference data (categories + sample offers):
#   paste supabase/seed.sql into the Dashboard SQL editor, or:
psql "$SUPABASE_DB_URL" -f supabase/seed.sql
```

Migrations (idempotent, ordered):

| File | Contents |
|---|---|
| `0001_extensions_enums.sql` | `pgcrypto` + enum types |
| `0002_tables.sql` | 8 tables (UUID PKs, timestamps, soft delete, FKs, indexes) |
| `0003_functions_triggers.sql` | `get_user_profile()`, `redeem_offer()`, `create_notification()`, triggers |
| `0004_rls_policies.sql` | Row Level Security on every table (+ admin override) |
| `0005_storage_buckets.sql` | `avatars` (public) + `verification-docs` (private) buckets & policies |

Regenerate `src/types/database.types.ts` from a linked project anytime:

```bash
npm run gen:types
```

## 4. (Optional) Edge Functions

Two Deno functions live in `supabase/functions/`:

```bash
# Live SheerID verification (holds the secret server-side):
supabase secrets set SHEERID_API_KEY=<your-sheerid-key>
supabase functions deploy verify-student

# Expo push fan-out:
supabase functions deploy send-push
```

Then add a **Database Webhook** (Dashboard → Database → Webhooks) on
`INSERT` into `public.notifications` that POSTs to the `send-push` function, so
every in-app notification is also delivered as a push.

Without these, the app is fully functional: verification falls back to the
**document-upload + review** flow, and notifications still work in-app via
Realtime.

## 5. Run

```bash
npm start            # Expo dev server (press a / i / w)
npm run android
npm run ios
npm run web
```

> Push notifications require a **dev build** (`npx expo run:android` /
> `eas build`), not Expo Go.

---

## Scripts

| Command | Description |
|---|---|
| `npm start` | Start the Expo dev server |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run lint` / `lint:fix` | ESLint (flat config) |
| `npm run format` | Prettier |
| `npm test` / `test:watch` | Jest test suite |
| `npm run gen:types` | Regenerate Supabase types |

---

## Project structure

```
src/
├── app/                      # Expo Router routes (file-based)
│   ├── (auth)/               # welcome, login, register, forgot-password
│   ├── (app)/                # protected group
│   │   ├── (tabs)/           # home, offers, saved, notifications, profile
│   │   ├── offers/[id]/      # detail + redeem (modal)
│   │   ├── verification/     # status + history + detail
│   │   ├── redemptions/      # redemption history
│   │   ├── profile/          # edit profile
│   │   └── settings/         # theme, about, sign out
│   ├── _layout.tsx           # providers + status bar
│   └── index.tsx             # auth-aware entry redirect
├── components/               # shared UI: ui/ (Button, Card, Input, Modal, …),
│                             #   form/ (FormField), feedback/ (Empty/Error)
├── features/                 # feature slices (UI + hooks + services + types)
│   ├── auth/  verification/  offers/  redemptions/  profile/  notifications/
├── services/                 # cross-cutting data access (storage, mappers)
├── store/                    # Zustand slices (auth, theme)
├── providers/                # App/Theme/Query/Auth/Toast providers
├── hooks/                    # generic hooks (useDebouncedValue)
├── lib/                      # supabase client, query client, SecureStore adapter
├── theme/                    # design tokens + theme builder
├── types/                    # database.types.ts (generated) + domain models
├── utils/                    # Result, errors, formatters, guards
└── config/                   # env.ts (Zod-validated)
supabase/
├── migrations/               # ordered SQL
├── functions/                # verify-student, send-push (Deno edge functions)
└── seed.sql
```

## Architecture notes

- **Layering / dependency rule.** UI → hooks → services → `lib`. Services are
  pure async data access returning a typed `Result<T>` (`src/utils/result.ts`);
  hooks wrap them with TanStack Query; screens stay declarative.
- **Server vs client state.** TanStack Query owns all server state (offers,
  profile, redemptions, notifications) and persists to AsyncStorage for offline
  use. Zustand holds only ephemeral client state (auth snapshot, theme).
- **Auth.** Supabase Auth with a chunked **SecureStore** storage adapter (not
  AsyncStorage), `autoRefreshToken` gated by `AppState`, and a route-group gate
  that redirects between `(auth)` and `(app)`.
- **Verification.** A `VerificationProvider` adapter (`features/verification/
  providers`) makes the strategy swappable: **document** upload + review by
  default, or **SheerID** via the `verify-student` Edge Function (secret stays
  server-side). Falls back to document automatically when SheerID isn't configured.
- **Redemption.** The `redeem_offer()` Postgres function is `security definer`
  and transaction-safe: it validates active/expiry, enforces per-user limits and
  a partial-unique index (no double redemption), and mints a unique code.
- **Security.** RLS on every table (owner-scoped + `is_admin()` override),
  secrets only in Edge Functions, a private `verification-docs` bucket with
  owner-prefixed object paths and signed-URL reads, Zod at all input boundaries.

## Testing

49 tests across 9 suites — run with `npm test`:

- **Unit:** formatters, `Result`/error helpers, row→model mappers.
- **Validation:** auth Zod schemas (login/register/forgot).
- **Auth:** `authService` success + error-mapping (mocked Supabase).
- **Integration:** `offerService` list/pagination/error (mocked PostgREST builder).

Native component rendering and end-to-end flows are best covered with
React Native Testing Library / Detox against a dev build.

## Quality gates

```bash
npm run typecheck   # strict TS, 0 errors
npm run lint        # ESLint, 0 errors
npm test            # 49 passing
npx expo export --platform android   # bundles cleanly
```
