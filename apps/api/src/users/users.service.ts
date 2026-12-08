import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { StorageDisk } from '@nestjs/storage';
import { randomUUID } from 'node:crypto';
import {
  AVATAR_SIZE,
  ImageProcessor,
} from '../images/image-processor.service.js';
import type { User } from './user.entity.js';
import { UsersRepository } from './users.repository.js';
import {
  toUserResponse,
  type AvatarUrlOf,
  type CreateUserInput,
  type ProfileResponse,
  type UpdateProfileInput,
  type UserResponse,
} from './users.schemas.js';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly disk: StorageDisk,
    private readonly images: ImageProcessor,
  ) {}

  async register({ name, email, password }: CreateUserInput): Promise<User> {
    // Fast path: skip the (slow) hash for an email that is clearly taken.
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('Email already registered');
    }
    const passwordHash = await this.passwordHasher.hash(password);
    // The UNIQUE constraint settles concurrent sign-ups: `create` throws 409.
    return this.users.create({ name, email, passwordHash });
  }

  toResponse(user: User): UserResponse {
    return toUserResponse(user, this.avatarUrlOf);
  }

  async getProfile(id: string, viewerId?: string): Promise<ProfileResponse> {
    const row = await this.users.findProfile(id, viewerId);
    if (!row) throw new NotFoundException('User not found');
    const { avatarKey, createdAt, ...rest } = row;
    return {
      ...rest,
      avatarUrl: this.avatarUrlOf(avatarKey),
      createdAt: createdAt.toISOString(),
    };
  }

  async updateProfile(
    user: User,
    input: UpdateProfileInput,
  ): Promise<UserResponse> {
    const patch = input.bio === undefined ? {} : { bio: input.bio };
    const updated = await this.users.updateProfile(user.id, patch);
    return this.toResponse(updated ?? user);
  }

  async setAvatar(user: User, file: Buffer): Promise<UserResponse> {
    // The client-declared MIME type can lie: trust only the bytes.
    const mimeType = await this.images.detectMimeType(file);
    if (!mimeType) {
      throw new UnprocessableEntityException(
        'File is not a valid PNG, JPEG or WebP image',
      );
    }
    const key = `avatars/${randomUUID()}.webp`;
    // The raw upload is served from `key` until the background job replaces it with
    // the optimized WebP (same approach as post thumbnails).
    await this.disk.put(key, file, { contentType: mimeType });
    let replaced: Awaited<ReturnType<UsersRepository['replaceAvatarKey']>>;
    try {
      replaced = await this.users.replaceAvatarKey(user.id, key);
    } catch (error) {
      await this.deleteAvatarObject(key);
      throw error;
    }
    if (!replaced) {
      await this.deleteAvatarObject(key);
      throw new NotFoundException('User not found');
    }
    this.images.enqueue(key, file, AVATAR_SIZE);
    // Delete the key the database actually held, not the one read with the request:
    // with concurrent uploads, each one deletes exactly the object it replaced.
    await this.deleteAvatarObject(replaced.previousKey);
    return this.toResponse(replaced.user);
  }

  async removeAvatar(user: User): Promise<void> {
    const replaced = await this.users.replaceAvatarKey(user.id, null);
    await this.deleteAvatarObject(replaced?.previousKey ?? null);
  }

  async follow(followerId: string, followeeId: string): Promise<void> {
    if (followerId === followeeId) {
      throw new UnprocessableEntityException('You cannot follow yourself');
    }
    await this.assertExists(followeeId);
    await this.users.follow(followerId, followeeId);
  }

  async unfollow(followerId: string, followeeId: string): Promise<void> {
    await this.assertExists(followeeId);
    await this.users.unfollow(followerId, followeeId);
  }

  private async assertExists(id: string): Promise<void> {
    if (!(await this.users.findById(id))) {
      throw new NotFoundException('User not found');
    }
  }

  private readonly avatarUrlOf: AvatarUrlOf = (key) =>
    key ? this.disk.url(key) : null;

  /** Best effort: an orphaned object is harmless, a failed request is not. */
  private async deleteAvatarObject(key: string | null): Promise<void> {
    if (!key) return;
    try {
      await this.disk.delete(key);
    } catch (error) {
      this.logger.warn(
        `Could not delete ${key}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
