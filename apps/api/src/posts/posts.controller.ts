import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import { Authenticate, CurrentUser, Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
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
import type { Page } from '../common/pagination.js';
import type { User } from '../users/user.entity.js';
import { PostsService } from './posts.service.js';
import {
  createPostSchema,
  listPostsQuerySchema,
  postDetailSchema,
  postIdParamSchema,
  postsPageSchema,
  type CreatePostInput,
  type ListPostsQuery,
  type PostDetail,
  type PostSummary,
} from './posts.schemas.js';

@ApiTags('posts')
@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Authenticate({ optional: true })
  @Get()
  @ApiBearerAuth()
  @ApiOkResponse({
    description:
      'Posts, newest first (or by relevance when `q` is set, or by likes when `sort=popular`)',
    standardSchema: postsPageSchema,
  })
  list(
    @Query({ schema: listPostsQuerySchema }) query: ListPostsQuery,
    @CurrentUser() user: User | null,
  ): Promise<Page<PostSummary>> {
    return this.posts.list(query, user?.id);
  }

  @Authenticate({ optional: true })
  @Get(':id')
  @ApiBearerAuth()
  @ApiOkResponse({ standardSchema: postDetailSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  get(
    @Param('id', { schema: postIdParamSchema }) id: string,
    @CurrentUser() user: User | null,
  ): Promise<PostDetail> {
    return this.posts.get(id, user?.id);
  }

  @Post()
  @ApiBearerAuth()
  @ApiCreatedResponse({
    description: 'Post created. `Location` points to it.',
    standardSchema: postDetailSchema,
  })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiUnprocessableEntityResponse({ standardSchema: problemDetailsSchema })
  async create(
    @Body({ schema: createPostSchema }) input: CreatePostInput,
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PostDetail> {
    const id = await this.posts.create(user.id, input);
    res.setHeader('Location', `/v1/posts/${id}`);
    return this.posts.get(id, user.id);
  }

  @Put(':id/like')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: 'Liked (idempotent)' })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  like(
    @Param('id', { schema: postIdParamSchema }) id: string,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.posts.like(id, user.id);
  }

  @Delete(':id/like')
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiNoContentResponse({ description: 'Like removed (idempotent)' })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  unlike(
    @Param('id', { schema: postIdParamSchema }) id: string,
    @CurrentUser() user: User,
  ): Promise<void> {
    return this.posts.unlike(id, user.id);
  }

  @Public()
  @Post(':id/shares')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Share counted' })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  share(
    @Param('id', { schema: postIdParamSchema }) id: string,
  ): Promise<void> {
    return this.posts.share(id);
  }
}
