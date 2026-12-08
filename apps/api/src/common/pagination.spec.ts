import { offsetOf, paginationQuerySchema, toPage } from './pagination.js';

describe('pagination', () => {
  it('applies defaults and coerces query strings', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 12 });
    expect(paginationQuerySchema.parse({ page: '3', limit: '20' })).toEqual({
      page: 3,
      limit: 20,
    });
  });

  it('rejects out-of-range values', () => {
    expect(paginationQuerySchema.safeParse({ page: '0' }).success).toBe(false);
    expect(paginationQuerySchema.safeParse({ limit: '51' }).success).toBe(
      false,
    );
  });

  it('builds the page envelope and offset', () => {
    expect(toPage(['a'], 25, { page: 2, limit: 12 })).toEqual({
      data: ['a'],
      meta: { page: 2, limit: 12, total: 25, totalPages: 3 },
    });
    expect(offsetOf({ page: 3, limit: 12 })).toBe(24);
  });
});
