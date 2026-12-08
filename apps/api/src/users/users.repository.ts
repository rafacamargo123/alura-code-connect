import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, sql } from 'drizzle-orm';
import type { PgAsyncDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { follows, posts, users } from '../database/schema.js';
import type { User } from './user.entity.js';

export type NewUser = Pick<User, 'name' | 'email' | 'passwordHash'>;

/** Any Postgres driver (node-postgres in production, PGlite in tests). */
export type Database = PgAsyncDatabase<PgQueryResultHKT>;

const UNIQUE_VIOLATION = '23505';

/** PostgreSQL storage for users. */
@Injectable()
export class UsersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async create(data: NewUser): Promise<User> {
    try {
      const [user] = await this.db
        .insert(users)
        .values({
          name: data.name,
          email: normalizeEmail(data.email),
          passwordHash: data.passwordHash,
        })
        .returning();
      return user!;
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Email already registered');
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | undefined> {
    // A non-UUID id (e.g. a forged `sub` claim) can't match any row.
    if (!UUID_PATTERN.test(id)) return undefined;
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, normalizeEmail(email)))
      .limit(1);
    return user;
  }

  /** The public profile of a user, with counters and whether `viewerId` follows them. */
  async findProfile(
    id: string,
    viewerId?: string,
  ): Promise<ProfileRow | undefined> {
    if (!UUID_PATTERN.test(id)) return undefined;
    const [row] = await this.db
      .select({
        id: users.id,
        name: users.name,
        bio: users.bio,
        avatarKey: users.avatarKey,
        createdAt: users.createdAt,
        postCount: sql<number>`(select count(*)::int from ${posts} where ${posts.authorId} = ${users.id})`,
        followerCount: sql<number>`(select count(*)::int from ${follows} where ${follows.followeeId} = ${users.id})`,
        followedByMe: viewerId
          ? sql<boolean>`exists (select 1 from ${follows} where ${follows.followeeId} = ${users.id} and ${follows.followerId} = ${viewerId})`
          : sql<boolean>`false`,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return row;
  }

  async updateProfile(
    id: string,
    patch: { bio?: string | null; avatarKey?: string | null },
  ): Promise<User | undefined> {
    if (Object.keys(patch).length === 0) return this.findById(id);
    const [user] = await this.db
      .update(users)
      .set(patch)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  /**
   * Sets the avatar key and returns the one it replaced, atomically: the row lock makes
   * concurrent replacements see each other's key, so every replaced object gets deleted.
   */
  async replaceAvatarKey(
    id: string,
    avatarKey: string | null,
  ): Promise<{ user: User; previousKey: string | null } | undefined> {
    return this.db.transaction(async (tx) => {
      const [current] = await tx
        .select({ avatarKey: users.avatarKey })
        .from(users)
        .where(eq(users.id, id))
        .for('update');
      if (!current) return undefined;
      const [user] = await tx
        .update(users)
        .set({ avatarKey })
        .where(eq(users.id, id))
        .returning();
      return { user: user!, previousKey: current.avatarKey };
    });
  }

  async follow(followerId: string, followeeId: string): Promise<void> {
    await this.db
      .insert(follows)
      .values({ followerId, followeeId })
      .onConflictDoNothing();
  }

  async unfollow(followerId: string, followeeId: string): Promise<void> {
    await this.db
      .delete(follows)
      .where(
        and(
          eq(follows.followerId, followerId),
          eq(follows.followeeId, followeeId),
        ),
      );
  }
}

export interface ProfileRow {
  id: string;
  name: string;
  bio: string | null;
  avatarKey: string | null;
  createdAt: Date;
  postCount: number;
  followerCount: number;
  followedByMe: boolean;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Drivers (and drizzle's wrapper) expose the SQLSTATE either on the error or its `cause`. */
function isUniqueViolation(error: unknown): boolean {
  for (let e = error as { code?: unknown; cause?: unknown } | undefined; e;) {
    if (e.code === UNIQUE_VIOLATION) return true;
    e = e.cause as typeof e;
  }
  return false;
}
