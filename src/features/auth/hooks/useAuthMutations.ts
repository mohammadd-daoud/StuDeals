import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/store/authStore';
import { unwrap } from '@/utils/result';

import type { ForgotPasswordValues, LoginValues, RegisterValues } from '../schemas';
import { authService } from '../services/authService';

/**
 * Sign in. On success the `onAuthStateChange` listener in `AuthProvider`
 * updates the store and the route gate redirects; we just surface errors.
 */
export function useSignIn() {
  return useMutation({
    mutationFn: async (values: LoginValues) =>
      unwrap(await authService.signIn({ email: values.email, password: values.password })),
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: async (values: RegisterValues) =>
      unwrap(
        await authService.signUp({
          email: values.email,
          password: values.password,
          fullName: values.fullName,
          university: values.university,
        }),
      ),
  });
}

/**
 * Verify the 6-digit signup code. On success the `onAuthStateChange` listener
 * establishes the session and the route gate redirects into the app.
 */
export function useVerifyEmail() {
  return useMutation({
    mutationFn: async ({ email, token }: { email: string; token: string }) =>
      unwrap(await authService.verifyEmailOtp(email, token)),
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: async (email: string) => unwrap(await authService.resendSignupCode(email)),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (values: ForgotPasswordValues) =>
      unwrap(await authService.sendPasswordReset(values.email)),
  });
}

/** Securely sign out: revoke the session, then purge local caches. */
export function useSignOut() {
  const queryClient = useQueryClient();
  const clear = useAuthStore((s) => s.clear);

  return useMutation({
    mutationFn: async () => unwrap(await authService.signOut()),
    onSuccess: () => {
      clear();
      queryClient.clear();
    },
  });
}
