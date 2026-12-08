import { Injectable, NotFoundException } from '@nestjs/common';
import { StorageDisk } from '@nestjs/storage';
import { toPage, type Page } from '../common/pagination.js';
import { PostsRepository, type PostRow } from './posts.repository.js';
import type {
  CreatePostInput,
  ListPostsQuery,
  PostDetail,
  PostSummary,
} from './posts.schemas.js';

@Injectable()
export class PostsService {
  constructor(
    private readonly posts: PostsRepository,
    private readonly disk: StorageDisk,
  ) {}

  async list(
    query: ListPostsQuery,
    viewerId?: string,
  ): Promise<Page<PostSummary>> {
    const { rows, total } = await this.posts.list(query, viewerId);
    return toPage(
      rows.map((row) => this.toSummary(row)),
      total,
      query,
    );
  }

  async get(id: string, viewerId?: string): Promise<PostDetail> {
    const row = await this.posts.findById(id, viewerId);
    if (!row) throw new NotFoundException('Post not found');
    return { ...this.toSummary(row), code: row.code };
  }

  create(authorId: string, input: CreatePostInput): Promise<string> {
    return this.posts.create(authorId, input);
  }

  async like(postId: string, userId: string): Promise<void> {
    await this.assertExists(postId);
    await this.posts.like(postId, userId);
  }

  async unlike(postId: string, userId: string): Promise<void> {
    await this.assertExists(postId);
    await this.posts.unlike(postId, userId);
  }

  async share(postId: string): Promise<void> {
    await this.assertExists(postId);
    await this.posts.incrementShares(postId);
  }

  private async assertExists(postId: string): Promise<void> {
    if (!(await this.posts.exists(postId))) {
      throw new NotFoundException('Post not found');
    }
  }

  private toSummary(row: PostRow): PostSummary {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      thumbnailUrl: row.thumbnailKey ? this.disk.url(row.thumbnailKey) : null,
      tags: row.tags,
      author: {
        id: row.author.id,
        name: row.author.name,
        avatarUrl: row.author.avatarKey
          ? this.disk.url(row.author.avatarKey)
          : null,
      },
      likeCount: row.likeCount,
      commentCount: row.commentCount,
      shareCount: row.shareCount,
      likedByMe: row.likedByMe,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
