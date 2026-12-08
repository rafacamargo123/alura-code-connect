import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull, lt, sql } from 'drizzle-orm';
import { refreshTokens, revokedRefreshFamilies } from '../database/schema.js';
import type { Database } from '../users/users.repository.js';

/** PostgreSQL storage for the refresh tokens `TokenService` issues. */
@Injectable()
export class DrizzleRefreshTokenStore implements RefreshTokenStore {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id))
      .limit(1);
    if (!row) return undefined;
    // Optional fields come back absent, never null.
    const { usedAt, claims, ...rest } = row;
    return {
      ...rest,
      ...(usedAt ? { usedAt } : {}),
      ...(claims ? { claims } : {}),
    };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.db.insert(refreshTokens).values(record);
    // Keeps the tables bounded (families past their absolute expiry are gone for good),
    // but only now and then, without blocking the response, and a failure never fails the login.
    if (Math.random() < CLEANUP_PROBABILITY) {
      void this.deleteExpiredFamilies(record.createdAt).catch(() => undefined);
    }
  }

  /** Deletes expired families; both columns are indexed, so these aren't full scans. */
  async deleteExpiredFamilies(now: Date): Promise<void> {
    await this.db
      .delete(refreshTokens)
      .where(lt(refreshTokens.familyExpiresAt, now));
    await this.db
      .delete(revokedRefreshFamilies)
      .where(lt(revokedRefreshFamilies.familyExpiresAt, now));
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const updated = await this.db
      .update(refreshTokens)
      .set({ usedAt: at })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.usedAt)))
      .returning({ id: refreshTokens.id });
    return updated.length > 0;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    const [latest] = await this.db
      .select({ expiresAt: sql<Date>`max(${refreshTokens.familyExpiresAt})` })
      .from(refreshTokens)
      .where(eq(refreshTokens.familyId, familyId));
    await this.db
      .insert(revokedRefreshFamilies)
      .values({
        familyId,
        familyExpiresAt: latest?.expiresAt
          ? new Date(latest.expiresAt)
          : new Date(Date.now() + REVOCATION_FALLBACK_MS),
      })
      .onConflictDoNothing();
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ familyId: revokedRefreshFamilies.familyId })
      .from(revokedRefreshFamilies)
      .where(eq(revokedRefreshFamilies.familyId, familyId))
      .limit(1);
    return !!row;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.db.execute(sql`
      INSERT INTO ${revokedRefreshFamilies} (family_id, family_expires_at)
      SELECT ${refreshTokens.familyId}, max(${refreshTokens.familyExpiresAt})
      FROM ${refreshTokens}
      WHERE ${refreshTokens.userId} = ${userId}
      GROUP BY ${refreshTokens.familyId}
      ON CONFLICT DO NOTHING
    `);
  }
}

/** Share of saves that also run the expired-family cleanup. */
const CLEANUP_PROBABILITY = 0.01;

/** Longer than any family's absolute lifetime, for a family with no stored tokens. */
const REVOCATION_FALLBACK_MS = 366 * 24 * 60 * 60 * 1000;
