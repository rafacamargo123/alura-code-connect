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
import { StorageDisk } from '@nestjs/storage';
import { PostsRepository } from '../posts/posts.repository.js';
import {
  CommentsRepository,
  type AuthorData,
  type CommentData,
  type ReplyData,
} from './comments.repository.js';
import type {
  CommentResponse,
  CreateCommentInput,
  ReplyResponse,
} from './comments.schemas.js';

@Injectable()
export class CommentsService {
  constructor(
    private readonly comments: CommentsRepository,
    private readonly posts: PostsRepository,
    private readonly disk: StorageDisk,
  ) {}

  async list(
    postId: string,
    pagination: PaginationQuery,
  ): Promise<Page<CommentResponse>> {
    await this.assertPostExists(postId);
    const { rows, total } = await this.comments.listForPost(postId, pagination);
    return toPage(
      rows.map((row) => this.toComment(row)),
      total,
      pagination,
    );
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
    return this.toComment(comment);
  }

  private toAuthor({ avatarKey, ...author }: AuthorData) {
    return {
      ...author,
      avatarUrl: avatarKey ? this.disk.url(avatarKey) : null,
    };
  }

  private toReply(reply: ReplyData): ReplyResponse {
    return { ...reply, author: this.toAuthor(reply.author) };
  }

  private toComment({
    postId: _postId,
    ...comment
  }: CommentData): CommentResponse {
    return {
      ...this.toReply(comment),
      replies: comment.replies.map((reply) => this.toReply(reply)),
    };
  }

  private async assertPostExists(postId: string): Promise<void> {
    if (!(await this.posts.exists(postId))) {
      throw new NotFoundException('Post not found');
    }
  }
}
