import { useAuthStore, type AuthStatus } from '@/store/authStore';

export interface UseAuthResult {
  status: AuthStatus;
  isLoading: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
}

/** Read-only view of the current auth snapshot for components and the gate. */
export function useAuth(): UseAuthResult {
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);

  return {
    status,
    isLoading: status === 'loading',
    isAuthenticated: status === 'authenticated',
    userId: user?.id ?? null,
    email: user?.email ?? null,
  };
}
