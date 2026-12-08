import { z } from 'zod';

/** `?page=1&limit=20` — shared by every collection endpoint. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const pageMetaSchema = z.object({
  page: z.int(),
  limit: z.int(),
  total: z.int(),
  totalPages: z.int(),
});

export type PageMeta = z.infer<typeof pageMetaSchema>;

export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

export function toPage<T>(
  data: T[],
  total: number,
  { page, limit }: PaginationQuery,
): Page<T> {
  return {
    data,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export function offsetOf({ page, limit }: PaginationQuery): number {
  return (page - 1) * limit;
}
