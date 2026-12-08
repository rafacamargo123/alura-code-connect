import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { User } from './user.entity.js';

export type NewUser = Pick<User, 'name' | 'email' | 'passwordHash'>;

/** In-memory storage. Data is lost on restart. */
@Injectable()
export class UsersRepository {
  private readonly users: User[] = [];

  create(data: NewUser): User {
    const user: User = {
      id: randomUUID(),
      name: data.name,
      email: normalizeEmail(data.email),
      passwordHash: data.passwordHash,
      createdAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  findById(id: string): User | undefined {
    return this.users.find((user) => user.id === id);
  }

  findByEmail(email: string): User | undefined {
    const normalized = normalizeEmail(email);
    return this.users.find((user) => user.email === normalized);
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
