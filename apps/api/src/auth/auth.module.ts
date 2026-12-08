import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import type { User } from '../users/user.entity.js';
import { UsersModule } from '../users/users.module.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';
import {
  TokenRefreshesController,
  TokenRevocationsController,
  TokensController,
} from './tokens.controller.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: User;
  }
}

export const JWT_ISSUER = 'code-connect-api';
export const JWT_AUDIENCE = 'code-connect-web';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
          ttl: '15m',
        },
        refreshToken: { ttl: '30d', absoluteTtl: '90d' },
      }),
    }),
    // Brute-force protection for the public token endpoints (429 past the limit).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }]),
    UsersModule,
  ],
  controllers: [
    TokensController,
    TokenRefreshesController,
    TokenRevocationsController,
  ],
  providers: [JwtAuth, DrizzleRefreshTokenStore],
})
export class AuthModule {}
