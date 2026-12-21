import { z } from 'zod';

export const editProfileSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Please enter your full name')
    .max(80, 'Name is too long')
    .transform((value) => value.trim()),
  university: z.string().optional(),
});

export type EditProfileValues = z.infer<typeof editProfileSchema>;
