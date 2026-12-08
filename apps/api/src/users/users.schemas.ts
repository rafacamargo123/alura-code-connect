import { z } from 'zod';
import type { User } from './user.entity.js';

export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const userIdParamSchema = z.uuid();

/** Partial update: omitted fields keep their current value. */
export const updateProfileSchema = z.object({
  /** An empty bio is stored as `null`. */
  bio: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .transform((bio) => bio || null)
    .optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const userResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  bio: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
});

export type UserResponse = z.infer<typeof userResponseSchema>;

/** Public view of a user (no email): what anyone may see on a profile page. */
export const profileResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  bio: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  createdAt: z.iso.datetime(),
  postCount: z.int(),
  followerCount: z.int(),
  followedByMe: z.boolean(),
});

export type ProfileResponse = z.infer<typeof profileResponseSchema>;

export type AvatarUrlOf = (key: string | null) => string | null;

/** Account view of a user for themselves: never includes the password hash. */
export function toUserResponse(
  user: User,
  avatarUrlOf: AvatarUrlOf,
): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    avatarUrl: avatarUrlOf(user.avatarKey),
    createdAt: user.createdAt.toISOString(),
  };
}
