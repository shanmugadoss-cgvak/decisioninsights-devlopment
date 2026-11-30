/**
 * Authentication contract — PROVISIONAL, not confirmed by the backend (docs/06 §4.1, gap G2).
 *
 * Paths from PRD §8.5–§8.6: POST /auth/login, /auth/refresh, /auth/logout; GET /me.
 * Field names follow the PRD's snake_case DTO convention (docs/06 §2, gap G1); the mapper
 * in api/auth.ts absorbs any change. The refresh token travels only as an HttpOnly cookie.
 */
import { z } from 'zod';

export const LoginRequestSchema = z.strictObject({
  email: z.string().min(1),
  password: z.string().min(1),
});
export type LoginRequestDto = z.infer<typeof LoginRequestSchema>;

export const AdjudicatorSchema = z.object({
  id: z.string(),
  name: z.string(),
  initials: z.string(),
  email: z.string(),
  roles: z.array(z.string()),
  time_zone: z.string(),
});
export type AdjudicatorDto = z.infer<typeof AdjudicatorSchema>;

export const LoginResponseSchema = z.object({
  access_token: z.string().min(1),
  user: AdjudicatorSchema,
});
export type LoginResponseDto = z.infer<typeof LoginResponseSchema>;

export const RefreshResponseSchema = z.object({
  access_token: z.string().min(1),
});
export type RefreshResponseDto = z.infer<typeof RefreshResponseSchema>;
