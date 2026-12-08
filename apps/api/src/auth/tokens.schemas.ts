import { z } from 'zod';

export const createTokenSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});

export type CreateTokenInput = z.infer<typeof createTokenSchema>;

export const tokenResponseSchema = z.object({
  accessToken: z.string(),
  /** Seconds until the access token expires. */
  expiresIn: z.int(),
});

export type TokenResponse = z.infer<typeof tokenResponseSchema>;
