import { z } from 'zod';

/**
 * Sign-in form rules (DI-FR-LG-01, LG-04; docs/07 §5): email required and well-formed,
 * password required. Messages are translation keys; their wording is new (the prototype
 * has no error design) and is flagged for review.
 */
export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'auth.errors.emailRequired')
    .pipe(z.email('auth.errors.emailInvalid')),
  password: z.string().min(1, 'auth.errors.passwordRequired'),
});

export type SignInValues = z.input<typeof signInSchema>;
