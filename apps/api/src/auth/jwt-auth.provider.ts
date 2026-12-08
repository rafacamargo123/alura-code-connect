import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import type { User } from '../users/user.entity.js';
import { UsersRepository } from '../users/users.repository.js';

/** `Authorization: Bearer <jwt>`: verifies the tokens `TokenService` issues and loads the user. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate({ sub }: JwtClaims): Promise<User | null> {
    return (sub && (await this.users.findById(sub))) || null;
  }
}
