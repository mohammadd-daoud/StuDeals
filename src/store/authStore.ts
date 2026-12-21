import type { Session, User } from '@supabase/supabase-js';
import { create } from 'zustand';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  /** Replace the session snapshot; derives `user` and `status`. */
  setSession: (session: Session | null) => void;
  /** Mark auth as resolved with no session (signed out). */
  clear: () => void;
}

/**
 * Ephemeral client-side auth snapshot. The source of truth is Supabase; this
 * store is hydrated by `AuthProvider` via `onAuthStateChange` and read by the
 * route gate and feature hooks. Tokens themselves live in SecureStore, not here.
 */
export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  session: null,
  user: null,
  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      status: session ? 'authenticated' : 'unauthenticated',
    }),
  clear: () => set({ session: null, user: null, status: 'unauthenticated' }),
}));

/** Stable selector: the authenticated user id, or null. */
export const selectUserId = (state: AuthState): string | null => state.user?.id ?? null;
