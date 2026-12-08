import { ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { User } from './user.entity.js';
import { UsersRepository } from './users.repository.js';
import type { CreateUserInput } from './users.schemas.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register({ name, email, password }: CreateUserInput): Promise<User> {
    if (this.users.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await this.passwordHasher.hash(password);
    // Re-check after the (slow) hash so two concurrent sign-ups can't both pass.
    if (this.users.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    return this.users.create({ name, email, passwordHash });
  }
}
