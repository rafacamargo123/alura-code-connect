import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import { postLikes, postTags, posts, tags, users } from '../database/schema.js';
import { offsetOf } from '../common/pagination.js';
import type { Database } from '../users/users.repository.js';
import {
  slugify,
  type CreatePostInput,
  type ListPostsQuery,
} from './posts.schemas.js';

export interface PostRow {
  id: string;
  title: string;
  description: string;
  code: string | null;
  thumbnailKey: string | null;
  author: { id: string; name: string; avatarKey: string | null };
  tags: { name: string; slug: string }[];
  likeCount: number;
  commentCount: number;
  shareCount: number;
  likedByMe: boolean;
  createdAt: Date;
}

/** PostgreSQL storage for posts, their tags and likes. */
@Injectable()
export class PostsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async list(
    query: ListPostsQuery,
    viewerId?: string,
  ): Promise<{ rows: PostRow[]; total: number }> {
    const filters: SQL[] = [];
    if (query.q) {
      filters.push(
        sql`${posts.searchVector} @@ websearch_to_tsquery('portuguese', ${query.q})`,
      );
    }
    for (const slug of query.tags) {
      filters.push(sql`exists (
        select 1 from ${postTags}
        inner join ${tags} on ${tags.id} = ${postTags.tagId}
        where ${postTags.postId} = ${posts.id} and ${tags.slug} = ${slug}
      )`);
    }
    if (query.author) filters.push(eq(posts.authorId, query.author));
    if (query.has === 'likes') {
      filters.push(
        sql`exists (select 1 from ${postLikes} where ${postLikes.postId} = ${posts.id})`,
      );
    } else if (query.has === 'shares') {
      filters.push(sql`${posts.shareCount} > 0`);
    }
    const where = filters.length ? and(...filters) : undefined;

    const likeCount = this.likeCountSql();
    const rank = query.q
      ? sql`ts_rank(${posts.searchVector}, websearch_to_tsquery('portuguese', ${query.q}))`
      : undefined;
    const orderBy =
      query.sort === 'popular'
        ? [desc(likeCount), desc(posts.createdAt)]
        : rank
          ? [desc(rank), desc(posts.createdAt)]
          : [desc(posts.createdAt)];

    const [{ total } = { total: 0 }] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(posts)
      .where(where);

    const rows = await this.baseSelect(viewerId)
      .where(where)
      .orderBy(...orderBy, desc(posts.id))
      .limit(query.limit)
      .offset(offsetOf(query));

    return { rows: await this.withTags(rows), total };
  }

  async findById(id: string, viewerId?: string): Promise<PostRow | undefined> {
    const rows = await this.baseSelect(viewerId)
      .where(eq(posts.id, id))
      .limit(1);
    return (await this.withTags(rows))[0];
  }

  async exists(id: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.id, id))
      .limit(1);
    return rows.length > 0;
  }

  async create(authorId: string, input: CreatePostInput): Promise<string> {
    return this.db.transaction(async (tx) => {
      const [post] = await tx
        .insert(posts)
        .values({
          authorId,
          title: input.title,
          description: input.description,
          code: input.code ?? null,
          thumbnailKey: input.thumbnailKey ?? null,
        })
        .returning({ id: posts.id });

      const bySlug = new Map(input.tags.map((name) => [slugify(name), name]));
      if (bySlug.size > 0) {
        await tx
          .insert(tags)
          .values([...bySlug].map(([slug, name]) => ({ slug, name })))
          .onConflictDoNothing({ target: tags.slug });
        const tagRows = await tx
          .select({ id: tags.id })
          .from(tags)
          .where(inArray(tags.slug, [...bySlug.keys()]));
        await tx
          .insert(postTags)
          .values(tagRows.map((t) => ({ postId: post!.id, tagId: t.id })));
      }
      return post!.id;
    });
  }

  async like(postId: string, userId: string): Promise<void> {
    await this.db
      .insert(postLikes)
      .values({ postId, userId })
      .onConflictDoNothing();
  }

  async unlike(postId: string, userId: string): Promise<void> {
    await this.db
      .delete(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));
  }

  async incrementShares(postId: string): Promise<void> {
    await this.db
      .update(posts)
      .set({ shareCount: sql`${posts.shareCount} + 1` })
      .where(eq(posts.id, postId));
  }

  private likeCountSql() {
    return sql<number>`(select count(*)::int from ${postLikes} where ${postLikes.postId} = ${posts.id})`;
  }

  private baseSelect(viewerId?: string) {
    return this.db
      .select({
        id: posts.id,
        title: posts.title,
        description: posts.description,
        code: posts.code,
        thumbnailKey: posts.thumbnailKey,
        authorId: users.id,
        authorName: users.name,
        authorAvatarKey: users.avatarKey,
        likeCount: this.likeCountSql(),
        commentCount: sql<number>`(select count(*)::int from comments where comments.post_id = ${posts.id})`,
        shareCount: posts.shareCount,
        likedByMe: viewerId
          ? sql<boolean>`exists (select 1 from ${postLikes} where ${postLikes.postId} = ${posts.id} and ${postLikes.userId} = ${viewerId})`
          : sql<boolean>`false`,
        createdAt: posts.createdAt,
      })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId));
  }

  private async withTags(
    rows: Awaited<
      ReturnType<ReturnType<PostsRepository['baseSelect']>['limit']>
    >,
  ): Promise<PostRow[]> {
    if (rows.length === 0) return [];
    const tagRows = await this.db
      .select({ postId: postTags.postId, name: tags.name, slug: tags.slug })
      .from(postTags)
      .innerJoin(tags, eq(tags.id, postTags.tagId))
      .where(
        inArray(
          postTags.postId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(tags.name);

    return rows.map(({ authorId, authorName, authorAvatarKey, ...row }) => ({
      ...row,
      author: { id: authorId, name: authorName, avatarKey: authorAvatarKey },
      tags: tagRows
        .filter((t) => t.postId === row.id)
        .map(({ name, slug }) => ({ name, slug })),
    }));
  }
}
