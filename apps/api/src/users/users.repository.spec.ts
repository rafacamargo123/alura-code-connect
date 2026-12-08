import { ConflictException } from '@nestjs/common';
import { createTestDb } from '../../test/support/test-db.js';
import { UsersRepository } from './users.repository.js';

describe('UsersRepository', () => {
  let repository: UsersRepository;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const testDb = await createTestDb();
    close = testDb.close;
    repository = new UsersRepository(testDb.db);
  });

  afterEach(async () => {
    await close();
  });

  it('creates a user with an id, creation date and lowercase email', async () => {
    const user = await repository.create({
      name: 'Ana',
      email: 'Ana@Example.com',
      passwordHash: 'hash',
    });

    expect(user.id).toEqual(expect.any(String));
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.email).toBe('ana@example.com');
    await expect(repository.findById(user.id)).resolves.toEqual(user);
  });

  it('finds users by email regardless of case', async () => {
    const user = await repository.create({
      name: 'Ana',
      email: 'ana@example.com',
      passwordHash: 'hash',
    });

    await expect(repository.findByEmail('ANA@example.COM')).resolves.toEqual(
      user,
    );
    await expect(
      repository.findByEmail('other@example.com'),
    ).resolves.toBeUndefined();
  });

  it('returns undefined for an id that is not a known UUID', async () => {
    await expect(repository.findById('not-a-uuid')).resolves.toBeUndefined();
    await expect(
      repository.findById('00000000-0000-4000-8000-000000000000'),
    ).resolves.toBeUndefined();
  });

  it('rejects a duplicate email (any case) with ConflictException', async () => {
    await repository.create({
      name: 'Ana',
      email: 'ana@example.com',
      passwordHash: 'hash',
    });

    await expect(
      repository.create({
        name: 'Other',
        email: 'ANA@example.com',
        passwordHash: 'hash',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
