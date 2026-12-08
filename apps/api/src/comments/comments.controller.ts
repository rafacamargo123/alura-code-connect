import { Body, Controller, Get, Param, Post, Query, Res } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { problemDetailsSchema } from '../common/problem-details.js';
import type { Page } from '../common/pagination.js';
import { postIdParamSchema } from '../posts/posts.schemas.js';
import type { User } from '../users/user.entity.js';
import { CommentsService } from './comments.service.js';
import {
  commentSchema,
  commentsPageSchema,
  createCommentSchema,
  listCommentsQuerySchema,
  type CommentResponse,
  type CreateCommentInput,
} from './comments.schemas.js';

@ApiTags('comments')
@Controller()
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Public()
  @Get('posts/:postId/comments')
  @ApiOkResponse({
    description: 'Top-level comments, oldest first, with their replies',
    standardSchema: commentsPageSchema,
  })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  list(
    @Param('postId', { schema: postIdParamSchema }) postId: string,
    @Query({ schema: listCommentsQuerySchema })
    query: ReturnType<typeof listCommentsQuerySchema.parse>,
  ): Promise<Page<CommentResponse>> {
    return this.comments.list(postId, query);
  }

  @Post('posts/:postId/comments')
  @ApiBearerAuth()
  @ApiCreatedResponse({
    description: 'Comment created. `Location` points to it.',
    standardSchema: commentSchema,
  })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  @ApiUnprocessableEntityResponse({
    description:
      'Invalid body, or parentId is not a top-level comment of this post',
    standardSchema: problemDetailsSchema,
  })
  async create(
    @Param('postId', { schema: postIdParamSchema }) postId: string,
    @Body({ schema: createCommentSchema }) input: CreateCommentInput,
    @CurrentUser() user: User,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CommentResponse> {
    const id = await this.comments.create(postId, user.id, input);
    res.setHeader('Location', `/v1/comments/${id}`);
    return this.comments.get(id);
  }

  @Public()
  @Get('comments/:id')
  @ApiOkResponse({ standardSchema: commentSchema })
  @ApiNotFoundResponse({ standardSchema: problemDetailsSchema })
  get(
    @Param('id', { schema: postIdParamSchema }) id: string,
  ): Promise<CommentResponse> {
    return this.comments.get(id);
  }
}
