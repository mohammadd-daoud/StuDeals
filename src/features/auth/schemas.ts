import { z } from 'zod';

const email = z
  .string()
  .min(1, 'Email is required')
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.string().email('Enter a valid email address'));

/**
 * Sign-up password policy. Deliberately NOT applied to `loginSchema`: existing
 * accounts may hold passwords that predate these rules, and locking them out of
 * their own account would be the wrong trade.
 *
 * `[a-zA-Z]` rather than a Unicode property escape — Hermes support for `\p{L}`
 * is not something this app should bet a sign-up flow on.
 */
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be 72 characters or fewer')
  .regex(/[0-9]/, 'Password must include at least one number')
  .regex(/[a-zA-Z]/, 'Password must include at least one letter');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(2, 'Please enter your full name')
      .max(80, 'Name is too long')
      .transform((value) => value.trim()),
    email,
    password,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    university: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({ email });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
