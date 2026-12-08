import { ConflictException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { createTestDb } from '../../test/support/test-db.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  // Cheaper scrypt cost so the tests stay fast.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  let service: UsersService;
  let close: () => Promise<void>;

  const input = {
    name: 'Ana',
    email: 'ana@example.com',
    password: 'secret123',
  };

  beforeEach(async () => {
    const testDb = await createTestDb();
    close = testDb.close;
    service = new UsersService(new UsersRepository(testDb.db), passwordHasher);
  });

  afterEach(async () => {
    await close();
  });

  it('stores a hash of the password, never the password itself', async () => {
    const user = await service.register(input);

    expect(user.passwordHash).not.toBe(input.password);
    await expect(
      passwordHasher.verify(input.password, user.passwordHash),
    ).resolves.toBe(true);
  });

  it('rejects an email that is already registered with 409', async () => {
    await service.register(input);

    await expect(
      service.register({ ...input, email: 'ANA@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lets only one of two concurrent sign-ups with the same email through', async () => {
    const results = await Promise.allSettled([
      service.register(input),
      service.register(input),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(ConflictException);
  });
});
