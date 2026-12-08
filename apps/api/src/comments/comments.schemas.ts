import { z } from 'zod';
import { pageMetaSchema, paginationQuerySchema } from '../common/pagination.js';

export const listCommentsQuerySchema = paginationQuerySchema.extend({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  /** A top-level comment's id, to reply to it. Replies are one level deep. */
  parentId: z.uuid().optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

const authorSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
});

const replySchema = z.object({
  id: z.uuid(),
  body: z.string(),
  createdAt: z.iso.datetime(),
  author: authorSchema,
});

export const commentSchema = replySchema.extend({
  replies: z.array(replySchema),
});

export const commentsPageSchema = z.object({
  data: z.array(commentSchema),
  meta: pageMetaSchema,
});

export type CommentResponse = z.infer<typeof commentSchema>;
export type ReplyResponse = z.infer<typeof replySchema>;
