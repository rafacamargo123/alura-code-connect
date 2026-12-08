import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { comments, users } from '../database/schema.js';
import { offsetOf, type PaginationQuery } from '../common/pagination.js';
import type { Database } from '../users/users.repository.js';

export interface AuthorData {
  id: string;
  name: string;
  avatarKey: string | null;
}

/** A reply as stored; the service turns `author.avatarKey` into a public URL. */
export interface ReplyData {
  id: string;
  body: string;
  createdAt: string;
  author: AuthorData;
}

export interface CommentData extends ReplyData {
  postId: string;
  replies: ReplyData[];
}

export interface CommentRow {
  id: string;
  postId: string;
  parentId: string | null;
}

const toReply = (row: {
  id: string;
  body: string;
  createdAt: Date;
  authorId: string;
  authorName: string;
  authorAvatarKey: string | null;
}): ReplyData => ({
  id: row.id,
  body: row.body,
  createdAt: row.createdAt.toISOString(),
  author: {
    id: row.authorId,
    name: row.authorName,
    avatarKey: row.authorAvatarKey,
  },
});

/** PostgreSQL storage for comments and their replies. */
@Injectable()
export class CommentsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async create(data: {
    postId: string;
    authorId: string;
    body: string;
    parentId?: string;
  }): Promise<string> {
    const [row] = await this.db
      .insert(comments)
      .values({ ...data, parentId: data.parentId ?? null })
      .returning({ id: comments.id });
    return row!.id;
  }

  async findRow(id: string): Promise<CommentRow | undefined> {
    const [row] = await this.db
      .select({
        id: comments.id,
        postId: comments.postId,
        parentId: comments.parentId,
      })
      .from(comments)
      .where(eq(comments.id, id))
      .limit(1);
    return row;
  }

  async findById(id: string): Promise<CommentData | undefined> {
    const row = await this.selectComments().where(eq(comments.id, id)).limit(1);
    const [comment] = await this.withReplies(row);
    return comment;
  }

  /** Top-level comments, oldest first, each with its replies. */
  async listForPost(
    postId: string,
    pagination: PaginationQuery,
  ): Promise<{ rows: CommentData[]; total: number }> {
    const topLevel = and(
      eq(comments.postId, postId),
      isNull(comments.parentId),
    );
    const [{ total } = { total: 0 }] = await this.db
      .select({ total: sql<number>`count(*)::int` })
      .from(comments)
      .where(topLevel);

    const rows = await this.selectComments()
      .where(topLevel)
      .orderBy(asc(comments.createdAt), asc(comments.id))
      .limit(pagination.limit)
      .offset(offsetOf(pagination));

    return { rows: await this.withReplies(rows), total };
  }

  private selectComments() {
    return this.db
      .select({
        id: comments.id,
        postId: comments.postId,
        parentId: comments.parentId,
        body: comments.body,
        createdAt: comments.createdAt,
        authorId: users.id,
        authorName: users.name,
        authorAvatarKey: users.avatarKey,
      })
      .from(comments)
      .innerJoin(users, eq(users.id, comments.authorId));
  }

  private async withReplies(
    rows: Awaited<
      ReturnType<ReturnType<CommentsRepository['selectComments']>['limit']>
    >,
  ): Promise<CommentData[]> {
    if (rows.length === 0) return [];
    const replies = await this.selectComments()
      .where(
        inArray(
          comments.parentId,
          rows.map((r) => r.id),
        ),
      )
      .orderBy(asc(comments.createdAt), asc(comments.id));
    return rows.map((row) => ({
      ...toReply(row),
      postId: row.postId,
      replies: replies.filter((r) => r.parentId === row.id).map(toReply),
    }));
  }
}
