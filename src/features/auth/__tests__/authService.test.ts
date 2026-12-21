jest.mock('expo-linking', () => ({ createURL: (path: string) => `studenthub://${path}` }));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
      resetPasswordForEmail: jest.fn(),
      getSession: jest.fn(),
    },
  },
}));

import { supabase } from '@/lib/supabase';

import { authService } from '../services/authService';

const auth = supabase.auth as unknown as {
  signInWithPassword: jest.Mock;
  signUp: jest.Mock;
  signOut: jest.Mock;
};

describe('authService', () => {
  describe('signIn', () => {
    it('returns the session on success', async () => {
      const session = { access_token: 'a', user: { id: 'u1' } };
      auth.signInWithPassword.mockResolvedValueOnce({ data: { session }, error: null });

      const result = await authService.signIn({ email: 'a@b.com', password: 'secret123' });

      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toBe(session);
    });

    it('maps invalid credentials to a friendly unauthorized error', async () => {
      auth.signInWithPassword.mockResolvedValueOnce({
        data: { session: null },
        error: { message: 'Invalid login credentials', status: 400 },
      });

      const result = await authService.signIn({ email: 'a@b.com', password: 'wrong' });

      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe('unauthorized');
        expect(result.error.message).toMatch(/incorrect/i);
      }
    });
  });

  describe('signUp', () => {
    it('maps an already-registered email to a conflict', async () => {
      auth.signUp.mockResolvedValueOnce({
        data: { session: null },
        error: { message: 'User already registered', status: 422 },
      });

      const result = await authService.signUp({
        email: 'a@b.com',
        password: 'password1',
        fullName: 'A B',
      });

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('conflict');
    });
  });

  describe('signOut', () => {
    it('resolves ok when sign-out succeeds', async () => {
      auth.signOut.mockResolvedValueOnce({ error: null });
      const result = await authService.signOut();
      expect(result.ok).toBe(true);
    });
  });
});
