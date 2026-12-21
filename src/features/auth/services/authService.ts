import type { Session } from '@supabase/supabase-js';
import { createURL } from 'expo-linking';

import { supabase } from '@/lib/supabase';
import { AppError, type AppErrorCode } from '@/utils/errors';
import { err, ok, type Result } from '@/utils/result';

interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  university?: string;
}

interface SignInInput {
  email: string;
  password: string;
}

/** Map a Supabase AuthError onto our AppError taxonomy with friendly copy. */
function mapAuthError(message: string, status?: number): AppError {
  const normalized = message.toLowerCase();
  let code: AppErrorCode = 'unknown';
  let friendly = message;

  if (normalized.includes('invalid login credentials')) {
    code = 'unauthorized';
    friendly = 'Incorrect email or password.';
  } else if (normalized.includes('already registered') || status === 422) {
    code = 'conflict';
    friendly = 'An account with this email already exists.';
  } else if (normalized.includes('email not confirmed')) {
    code = 'forbidden';
    friendly = 'Please confirm your email before signing in.';
  } else if (normalized.includes('rate') || status === 429) {
    code = 'rate_limited';
    friendly = 'Too many attempts. Please try again shortly.';
  } else if (status === 401) {
    code = 'unauthorized';
  }

  return new AppError(friendly, code);
}

export const authService = {
  async signUp({
    email,
    password,
    fullName,
    university,
  }: SignUpInput): Promise<Result<Session | null>> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, university: university || undefined } },
    });
    if (error) return err(mapAuthError(error.message, error.status));
    return ok(data.session);
  },

  /** Verify the 6-digit code emailed after signup. On success, returns the session. */
  async verifyEmailOtp(email: string, token: string): Promise<Result<Session>> {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'signup',
    });
    if (error) return err(mapAuthError(error.message, error.status));
    if (!data.session)
      return err(new AppError('Verification failed. Please try again.', 'unknown'));
    return ok(data.session);
  },

  /** Re-send the signup confirmation code to the given email. */
  async resendSignupCode(email: string): Promise<Result<void>> {
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    if (error) return err(mapAuthError(error.message, error.status));
    return ok(undefined);
  },

  async signIn({ email, password }: SignInInput): Promise<Result<Session>> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return err(mapAuthError(error.message, error.status));
    if (!data.session) return err(new AppError('Sign-in failed. Please try again.', 'unknown'));
    return ok(data.session);
  },

  async signOut(): Promise<Result<void>> {
    const { error } = await supabase.auth.signOut();
    if (error) return err(mapAuthError(error.message, error.status));
    return ok(undefined);
  },

  async sendPasswordReset(email: string): Promise<Result<void>> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: createURL('/reset-password'),
    });
    if (error) return err(mapAuthError(error.message, error.status));
    return ok(undefined);
  },

  async getSession(): Promise<Result<Session | null>> {
    const { data, error } = await supabase.auth.getSession();
    if (error) return err(mapAuthError(error.message, error.status));
    return ok(data.session);
  },
};
