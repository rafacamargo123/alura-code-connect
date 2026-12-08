import type { AuthenticationStorage } from '@nestjs/authentication';
import { createTestDb } from '../../test/support/test-db.js';
import { users } from '../database/schema.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';

const DAY = 24 * 60 * 60 * 1000;

describe('DrizzleRefreshTokenStore', () => {
  let store: DrizzleRefreshTokenStore;
  let userId: string;
  let close: () => Promise<void>;

  const record = (id: string, familyId: string, familyExpiresAt: Date) => ({
    id,
    familyId,
    userId,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + 30 * DAY),
    familyExpiresAt,
  });

  beforeEach(async () => {
    const testDb = await createTestDb();
    close = testDb.close;
    const [user] = await testDb.db
      .insert(users)
      .values({ name: 'Ana', email: 'ana@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
    userId = user!.id;
    const storage = {
      registerSource: vi.fn(),
    } as unknown as AuthenticationStorage;
    store = new DrizzleRefreshTokenStore(testDb.db, storage);
  });

  afterEach(async () => {
    await close();
  });

  it('saves a token and marks it used only once', async () => {
    await store.saveRefreshToken(
      record('t1', 'f1', new Date(Date.now() + DAY)),
    );

    await expect(store.getRefreshToken('t1')).resolves.not.toHaveProperty(
      'usedAt',
    );
    await expect(store.markRefreshTokenUsed('t1', new Date())).resolves.toBe(
      true,
    );
    await expect(store.markRefreshTokenUsed('t1', new Date())).resolves.toBe(
      false,
    );
    await expect(store.getRefreshToken('t1')).resolves.toHaveProperty('usedAt');
    await expect(store.getRefreshToken('missing')).resolves.toBeUndefined();
  });

  it('revokes a family, even one with no stored tokens', async () => {
    await store.saveRefreshToken(
      record('t1', 'f1', new Date(Date.now() + DAY)),
    );

    await store.revokeRefreshTokenFamily('f1');
    await store.revokeRefreshTokenFamily('ghost');

    await expect(store.isRefreshTokenFamilyRevoked('f1')).resolves.toBe(true);
    await expect(store.isRefreshTokenFamilyRevoked('ghost')).resolves.toBe(
      true,
    );
    await expect(store.isRefreshTokenFamilyRevoked('other')).resolves.toBe(
      false,
    );
  });

  it('revokes every family of a user', async () => {
    await store.saveRefreshToken(
      record('t1', 'f1', new Date(Date.now() + DAY)),
    );
    await store.saveRefreshToken(
      record('t2', 'f2', new Date(Date.now() + DAY)),
    );

    await store.revokeUserRefreshTokens(userId);

    await expect(store.isRefreshTokenFamilyRevoked('f1')).resolves.toBe(true);
    await expect(store.isRefreshTokenFamilyRevoked('f2')).resolves.toBe(true);
  });

  it('deletes tokens and revocations of expired families', async () => {
    await store.saveRefreshToken(
      record('old', 'f-old', new Date(Date.now() - DAY)),
    );
    await store.saveRefreshToken(
      record('new', 'f-new', new Date(Date.now() + DAY)),
    );
    await store.revokeRefreshTokenFamily('f-old');
    await store.revokeRefreshTokenFamily('f-new');

    await store.deleteExpiredFamilies(new Date());

    await expect(store.getRefreshToken('old')).resolves.toBeUndefined();
    await expect(store.getRefreshToken('new')).resolves.toBeDefined();
    await expect(store.isRefreshTokenFamilyRevoked('f-old')).resolves.toBe(
      false,
    );
    await expect(store.isRefreshTokenFamilyRevoked('f-new')).resolves.toBe(
      true,
    );
  });
});
