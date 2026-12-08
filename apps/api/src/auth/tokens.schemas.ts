import { z } from 'zod';

export const createTokenSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});

export type CreateTokenInput = z.infer<typeof createTokenSchema>;

export const refreshTokenBodySchema = z.object({
  refreshToken: z.string().min(1).max(512),
});

export type RefreshTokenBody = z.infer<typeof refreshTokenBodySchema>;

export const tokenResponseSchema = z.object({
  accessToken: z.string(),
  /** Opaque and single use: exchange it at `POST /v1/token-refreshes` for a new pair. */
  refreshToken: z.string(),
  /** Seconds until the access token expires. */
  expiresIn: z.int(),
});

export type TokenResponse = z.infer<typeof tokenResponseSchema>;
