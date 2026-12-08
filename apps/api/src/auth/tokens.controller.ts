import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, Public, TokenService } from '@nestjs/authentication';
import {
  ApiCreatedResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { problemDetailsSchema } from '../common/problem-details.js';
import { UsersRepository } from '../users/users.repository.js';
import {
  createTokenSchema,
  tokenResponseSchema,
  type CreateTokenInput,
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

  /** Login: exchanges email and password for an access token. */
  @Public()
  @Post()
  @ApiCreatedResponse({
    description: 'Access token issued',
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
    const valid = await this.passwordHasher.verify(password, user?.passwordHash);
    if (!valid || !user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const { accessToken, expiresIn } = await this.tokenService.issue(user.id, {
      method: 'password',
    });
    return { accessToken, expiresIn };
  }
}
