import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  toPage,
  type Page,
  type PaginationQuery,
} from '../common/pagination.js';
import { PostsRepository } from '../posts/posts.repository.js';
import { CommentsRepository } from './comments.repository.js';
import type {
  CommentResponse,
  CreateCommentInput,
} from './comments.schemas.js';

@Injectable()
export class CommentsService {
  constructor(
    private readonly comments: CommentsRepository,
    private readonly posts: PostsRepository,
  ) {}

  async list(
    postId: string,
    pagination: PaginationQuery,
  ): Promise<Page<CommentResponse>> {
    await this.assertPostExists(postId);
    const { rows, total } = await this.comments.listForPost(postId, pagination);
    return toPage(rows, total, pagination);
  }

  async create(
    postId: string,
    authorId: string,
    input: CreateCommentInput,
  ): Promise<string> {
    await this.assertPostExists(postId);
    if (input.parentId) {
      const parent = await this.comments.findRow(input.parentId);
      if (!parent || parent.postId !== postId) {
        throw new UnprocessableEntityException(
          'parentId must be a comment of this post',
        );
      }
      if (parent.parentId) {
        throw new UnprocessableEntityException(
          'Replies to replies are not supported',
        );
      }
    }
    return this.comments.create({
      postId,
      authorId,
      body: input.body,
      parentId: input.parentId,
    });
  }

  async get(id: string): Promise<CommentResponse> {
    const comment = await this.comments.findById(id);
    if (!comment) throw new NotFoundException('Comment not found');
    return comment;
  }

  private async assertPostExists(postId: string): Promise<void> {
    if (!(await this.posts.exists(postId))) {
      throw new NotFoundException('Post not found');
    }
  }
}
