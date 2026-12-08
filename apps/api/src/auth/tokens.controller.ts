import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, Public, TokenService } from '@nestjs/authentication';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { problemDetailsSchema } from '../common/problem-details.js';
import { UsersRepository } from '../users/users.repository.js';
import {
  createTokenSchema,
  refreshTokenBodySchema,
  tokenResponseSchema,
  type CreateTokenInput,
  type RefreshTokenBody,
  type TokenResponse,
} from './tokens.schemas.js';

@ApiTags('tokens')
@Controller('tokens')
export class TokensController {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  /** Login: exchanges email and password for an access and a refresh token. */
  @Public()
  @Post()
  @ApiCreatedResponse({
    description: 'Access and refresh tokens issued',
    standardSchema: tokenResponseSchema,
  })
  @ApiUnauthorizedResponse({
    description: 'Invalid email or password',
    standardSchema: problemDetailsSchema,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid body',
    standardSchema: problemDetailsSchema,
  })
  async create(
    @Body({ schema: createTokenSchema }) { email, password }: CreateTokenInput,
  ): Promise<TokenResponse> {
    const user = await this.users.findByEmail(email);
    // Always verify (a dummy hash for unknown emails) so timing doesn't reveal which accounts exist.
    const valid = await this.passwordHasher.verify(
      password,
      user?.passwordHash,
    );
    if (!valid || !user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.tokenService.issue(user.id, { method: 'password' });
  }

  /** Rotates a refresh token: the old one is spent, and a new pair is issued. */
  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'New access and refresh tokens',
    standardSchema: tokenResponseSchema,
  })
  @ApiUnauthorizedResponse({
    description: 'Refresh token invalid, expired or already used',
    standardSchema: problemDetailsSchema,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid body',
    standardSchema: problemDetailsSchema,
  })
  async refresh(
    @Body({ schema: refreshTokenBodySchema })
    { refreshToken }: RefreshTokenBody,
  ): Promise<TokenResponse> {
    return this.tokenService.refresh(refreshToken);
  }

  /** Logout: revokes the session (token family) of the given refresh token. */
  @Public()
  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Session revoked' })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid body',
    standardSchema: problemDetailsSchema,
  })
  async revoke(
    @Body({ schema: refreshTokenBodySchema })
    { refreshToken }: RefreshTokenBody,
  ): Promise<void> {
    // Unknown tokens are not revealed (RFC 7009 §2.2): always 204.
    await this.tokenService.revoke(refreshToken);
  }
}
