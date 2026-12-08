import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Authenticate, CurrentUser, Public } from '@nestjs/authentication';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { problemDetailsSchema } from '../common/problem-details.js';
import { imageFilePipe, MAX_IMAGE_BYTES } from '../images/image-file.pipe.js';
import type { User } from './user.entity.js';
import { UsersService } from './users.service.js';
import {
  createUserSchema,
  profileResponseSchema,
  updateProfileSchema,
  userIdParamSchema,
  userResponseSchema,
  type CreateUserInput,
  type ProfileResponse,
  type UpdateProfileInput,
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
    return this.usersService.toResponse(user);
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
    return this.usersService.toResponse(user);
  }

  @Patch('me')
  @ApiBearerAuth()
  @ApiOkResponse({
    description: 'The signed-in user, updated',
    standardSchema: userResponseSchema,
  })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiUnprocessableEntityResponse({
    description: 'Invalid body (e.g. a bio over 500 characters)',
    standardSchema: problemDetailsSchema,
  })
  updateMe(
    @CurrentUser() user: User,
    @Body({ schema: updateProfileSchema }) input: UpdateProfileInput,
  ): Promise<UserResponse> {
    return this.usersService.updateProfile(user, input);
  }

  @Put('me/avatar')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOkResponse({
    description:
      'The signed-in user with the new `avatarUrl`. The URL serves the original upload at first; ' +
      'shortly after, the same URL serves a cropped 512x512 WebP.',
    standardSchema: userResponseSchema,
  })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiUnprocessableEntityResponse({
    description: 'Not a PNG, JPEG or WebP image, or larger than 5 MB',
    standardSchema: problemDetailsSchema,
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  setAvatar(
    @CurrentUser() user: User,
    @UploadedFile(imageFilePipe()) file: Express.Multer.File,
  ): Promise<UserResponse> {
    return this.usersService.setAvatar(user, file.buffer);
  }

  @Delete('me/avatar')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: 'Avatar removed (idempotent)' })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  async removeAvatar(@CurrentUser() user: User): Promise<void> {
    await this.usersService.removeAvatar(user);
  }

  @Put('me/following/:id')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: 'Now following (idempotent)' })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  @ApiUnprocessableEntityResponse({
    description: 'A user cannot follow themselves',
    standardSchema: problemDetailsSchema,
  })
  async follow(
    @CurrentUser() user: User,
    @Param('id', { schema: userIdParamSchema }) id: string,
  ): Promise<void> {
    await this.usersService.follow(user.id, id);
  }

  @Delete('me/following/:id')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: 'Not following (idempotent)' })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  async unfollow(
    @CurrentUser() user: User,
    @Param('id', { schema: userIdParamSchema }) id: string,
  ): Promise<void> {
    await this.usersService.unfollow(user.id, id);
  }

  @Authenticate({ optional: true })
  @Get(':id')
  @ApiBearerAuth()
  @ApiOkResponse({
    description:
      'Public profile. `followedByMe` is only meaningful with a valid token.',
    standardSchema: profileResponseSchema,
  })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  getProfile(
    @Param('id', { schema: userIdParamSchema }) id: string,
    @CurrentUser() viewer: User | null,
  ): Promise<ProfileResponse> {
    return this.usersService.getProfile(id, viewer?.id);
  }
}
