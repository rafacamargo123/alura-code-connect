import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { PgAsyncDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { users } from '../database/schema.js';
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
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Drivers (and drizzle's wrapper) expose the SQLSTATE either on the error or its `cause`. */
function isUniqueViolation(error: unknown): boolean {
  for (let e = error as { code?: unknown; cause?: unknown } | undefined; e; ) {
    if (e.code === UNIQUE_VIOLATION) return true;
    e = e.cause as typeof e;
  }
  return false;
}
