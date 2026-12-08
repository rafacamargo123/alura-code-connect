import { z } from 'zod';
import { pageMetaSchema, paginationQuerySchema } from '../common/pagination.js';

export const slugify = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const listPostsQuerySchema = paginationQuerySchema.extend({
  /** Full text search (Postgres `websearch_to_tsquery`). */
  q: z.string().trim().max(200).optional(),
  /** Comma-separated tag slugs; a post must have all of them. */
  tags: z
    .string()
    .optional()
    .transform((value) =>
      value
        ? [
            ...new Set(
              value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ]
        : [],
    ),
  sort: z.enum(['recent', 'popular']).default('recent'),
  /** Only posts written by this user. */
  author: z.uuid().optional(),
  /** Only posts that got at least one like, or at least one share. */
  has: z.enum(['likes', 'shares']).optional(),
});

export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

export const createPostSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(2000),
  code: z.string().max(20000).optional(),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .max(10)
    .default([])
    .refine((tags) => tags.every((t) => slugify(t) !== ''), {
      message: 'Invalid tag',
    }),
  /** Key returned by `POST /v1/images`. */
  thumbnailKey: z
    .string()
    .regex(/^posts\/[\w-]+\.(png|jpe?g|webp)$/)
    .optional(),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;

export const postIdParamSchema = z.uuid();

const tagSchema = z.object({ name: z.string(), slug: z.string() });

export const postSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  description: z.string(),
  thumbnailUrl: z.string().nullable(),
  tags: z.array(tagSchema),
  author: z.object({
    id: z.uuid(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
  }),
  likeCount: z.int(),
  commentCount: z.int(),
  shareCount: z.int(),
  likedByMe: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const postDetailSchema = postSummarySchema.extend({
  code: z.string().nullable(),
});

export const postsPageSchema = z.object({
  data: z.array(postSummarySchema),
  meta: pageMetaSchema,
});

export type PostSummary = z.infer<typeof postSummarySchema>;
export type PostDetail = z.infer<typeof postDetailSchema>;
