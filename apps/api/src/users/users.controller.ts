import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { problemDetailsSchema } from '../common/problem-details.js';
import type { User } from './user.entity.js';
import { UsersService } from './users.service.js';
import {
  createUserSchema,
  toUserResponse,
  userResponseSchema,
  type CreateUserInput,
  type UserResponse,
} from './users.schemas.js';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Public()
  @Post()
  @ApiCreatedResponse({
    description: 'User created. `Location` points to the new user.',
    standardSchema: userResponseSchema,
  })
  @ApiConflictResponse({
    description: 'Email already registered',
    standardSchema: problemDetailsSchema,
  })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid body',
    standardSchema: problemDetailsSchema,
  })
  async create(
    @Body({ schema: createUserSchema }) input: CreateUserInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<UserResponse> {
    const user = await this.usersService.register(input);
    res.setHeader('Location', `/v1/users/${user.id}`);
    return toUserResponse(user);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'The signed-in user',
    standardSchema: userResponseSchema,
  })
  @ApiUnauthorizedResponse({
    description: 'Missing or invalid access token',
    standardSchema: problemDetailsSchema,
  })
  me(@CurrentUser() user: User): UserResponse {
    return toUserResponse(user);
  }
}
