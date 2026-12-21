import { forgotPasswordSchema, loginSchema, registerSchema } from '../schemas';

describe('auth schemas', () => {
  describe('loginSchema', () => {
    it('accepts a valid login and normalises the email', () => {
      const result = loginSchema.safeParse({ email: '  USER@Mail.com ', password: 'secret' });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.email).toBe('user@mail.com');
    });
    it('rejects an invalid email', () => {
      expect(loginSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false);
    });
    it('rejects an empty password', () => {
      expect(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success).toBe(false);
    });
    it('does NOT apply the sign-up password policy', () => {
      // Accounts created before the policy must still be able to sign in;
      // enforcing it here would lock people out of their own accounts.
      expect(loginSchema.safeParse({ email: 'a@b.com', password: 'short' }).success).toBe(true);
      expect(loginSchema.safeParse({ email: 'a@b.com', password: 'nodigits' }).success).toBe(true);
    });
  });

  describe('registerSchema', () => {
    const base = {
      fullName: 'Mohamed Daoud',
      email: 'me@uni.edu',
      password: 'password1',
      confirmPassword: 'password1',
    };

    it('accepts matching passwords', () => {
      expect(registerSchema.safeParse(base).success).toBe(true);
    });
    it('rejects mismatched passwords on confirmPassword', () => {
      const result = registerSchema.safeParse({ ...base, confirmPassword: 'different' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0]?.path).toContain('confirmPassword');
      }
    });
    it('rejects short passwords', () => {
      const result = registerSchema.safeParse({
        ...base,
        password: 'short',
        confirmPassword: 'short',
      });
      expect(result.success).toBe(false);
    });

    describe('password policy', () => {
      const withPassword = (value: string) =>
        registerSchema.safeParse({ ...base, password: value, confirmPassword: value });

      it('accepts 8+ characters with a letter and a number', () => {
        expect(withPassword('abcdefg1').success).toBe(true);
        expect(withPassword('1a345678').success).toBe(true);
        expect(withPassword('Str0ng Passphrase!').success).toBe(true);
      });

      it('rejects a password with no number', () => {
        const result = withPassword('abcdefghij');
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues.some((i) => /number/i.test(i.message))).toBe(true);
        }
      });

      it('rejects a password with no letter', () => {
        const result = withPassword('1234567890');
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues.some((i) => /letter/i.test(i.message))).toBe(true);
        }
      });

      it('rejects one character short of the minimum', () => {
        expect(withPassword('abcdef1').success).toBe(false);
        expect(withPassword('abcdefg1').success).toBe(true);
      });

      it('counts symbols toward length but not toward the letter or number rule', () => {
        expect(withPassword('!!!!!!!!').success).toBe(false);
        expect(withPassword('!!!!!!a1').success).toBe(true);
      });
    });
  });

  describe('forgotPasswordSchema', () => {
    it('requires a valid email', () => {
      expect(forgotPasswordSchema.safeParse({ email: 'a@b.com' }).success).toBe(true);
      expect(forgotPasswordSchema.safeParse({ email: 'bad' }).success).toBe(false);
    });
  });
});
