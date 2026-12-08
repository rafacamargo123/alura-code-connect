import { ConflictException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  // Cheaper scrypt cost so the tests stay fast.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  let repository: UsersRepository;
  let service: UsersService;

  const input = { name: 'Ana', email: 'ana@example.com', password: 'secret123' };

  beforeEach(() => {
    repository = new UsersRepository();
    service = new UsersService(repository, passwordHasher);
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
});
