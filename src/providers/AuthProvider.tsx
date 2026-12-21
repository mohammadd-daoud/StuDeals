import { useEffect, type ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';

/**
 * Bridges Supabase auth into the app:
 *  - hydrates the initial session on mount,
 *  - keeps the Zustand auth snapshot in sync via `onAuthStateChange`,
 *  - pauses/resumes the access-token auto-refresh loop with `AppState` so it
 *    only runs while the app is foregrounded.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    let mounted = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (mounted) setSession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    const handleAppState = (state: AppStateStatus) => {
      if (state === 'active') {
        void supabase.auth.startAutoRefresh();
      } else {
        void supabase.auth.stopAutoRefresh();
      }
    };
    const appStateSub = AppState.addEventListener('change', handleAppState);
    if (AppState.currentState === 'active') {
      void supabase.auth.startAutoRefresh();
    }

    return () => {
      mounted = false;
      subscription.unsubscribe();
      appStateSub.remove();
      void supabase.auth.stopAutoRefresh();
    };
  }, [setSession]);

  return <>{children}</>;
}
