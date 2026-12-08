import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryDisk } from '@nestjs/storage';
import sharp from 'sharp';
import { ImageProcessor } from '../images/image-processor.service.js';
import { createTestDb } from '../../test/support/test-db.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  // Cheaper scrypt cost so the tests stay fast.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  let service: UsersService;
  let disk: InMemoryDisk;
  let images: ImageProcessor;
  let close: () => Promise<void>;

  const input = {
    name: 'Ana',
    email: 'ana@example.com',
    password: 'secret123',
  };

  beforeEach(async () => {
    const testDb = await createTestDb();
    close = testDb.close;
    disk = new InMemoryDisk({ publicUrl: 'http://files.test/bucket' });
    images = new ImageProcessor(disk);
    service = new UsersService(
      new UsersRepository(testDb.db),
      passwordHasher,
      disk,
      images,
    );
  });

  afterEach(async () => {
    await images.idle();
    await close();
  });

  it('stores a hash of the password, never the password itself', async () => {
    const user = await service.register(input);

    expect(user.passwordHash).not.toBe(input.password);
    await expect(
      passwordHasher.verify(input.password, user.passwordHash),
    ).resolves.toBe(true);
  });

  it('rejects an email that is already registered with 409', async () => {
    await service.register(input);

    await expect(
      service.register({ ...input, email: 'ANA@example.com' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('lets only one of two concurrent sign-ups with the same email through', async () => {
    const results = await Promise.allSettled([
      service.register(input),
      service.register(input),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((r) => r.status === 'rejected');
    expect(rejected?.reason).toBeInstanceOf(ConflictException);
  });

  describe('follows', () => {
    const second = { ...input, name: 'Bia', email: 'bia@example.com' };

    it('counts followers and reports followedByMe, idempotently', async () => {
      const ana = await service.register(input);
      const bia = await service.register(second);

      await service.follow(ana.id, bia.id);
      await service.follow(ana.id, bia.id);

      await expect(service.getProfile(bia.id, ana.id)).resolves.toMatchObject({
        followerCount: 1,
        followedByMe: true,
      });
      await expect(service.getProfile(bia.id)).resolves.toMatchObject({
        followerCount: 1,
        followedByMe: false,
      });

      await service.unfollow(ana.id, bia.id);
      await service.unfollow(ana.id, bia.id);
      await expect(service.getProfile(bia.id, ana.id)).resolves.toMatchObject({
        followerCount: 0,
        followedByMe: false,
      });
    });

    it('rejects following yourself with 422', async () => {
      const ana = await service.register(input);

      await expect(service.follow(ana.id, ana.id)).rejects.toBeInstanceOf(
        UnprocessableEntityException,
      );
    });

    it('rejects an unknown user with 404', async () => {
      const ana = await service.register(input);
      const unknown = '00000000-0000-4000-8000-000000000000';

      await expect(service.follow(ana.id, unknown)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.getProfile(unknown)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('profile', () => {
    it('stores the bio, turning an empty one into null', async () => {
      const ana = await service.register(input);

      await expect(
        service.updateProfile(ana, { bio: 'Dev front-end' }),
      ).resolves.toMatchObject({ bio: 'Dev front-end' });
      await expect(
        service.updateProfile(ana, { bio: null }),
      ).resolves.toMatchObject({ bio: null });
    });

    it('sets an avatar, replacing and then removing the stored object', async () => {
      const ana = await service.register(input);
      const png = await sharp({
        create: { width: 8, height: 8, channels: 3, background: '#fff' },
      })
        .png()
        .toBuffer();

      const first = await service.setAvatar(ana, png);
      expect(first.avatarUrl).toMatch(
        /^http:\/\/files\.test\/bucket\/avatars\/[\w-]+\.webp$/,
      );
      await images.idle();

      const withAvatar = await service.getProfile(ana.id);
      expect(withAvatar.avatarUrl).toBe(first.avatarUrl);
      const firstKey = first.avatarUrl!.split('/bucket/')[1]!;
      await expect(disk.exists(firstKey)).resolves.toBe(true);

      const reloaded = { ...ana, avatarKey: firstKey };
      const second = await service.setAvatar(reloaded, png);
      await images.idle();
      expect(second.avatarUrl).not.toBe(first.avatarUrl);
      await expect(disk.exists(firstKey)).resolves.toBe(false);

      const secondKey = second.avatarUrl!.split('/bucket/')[1]!;
      await service.removeAvatar({ ...ana, avatarKey: secondKey });
      await expect(disk.exists(secondKey)).resolves.toBe(false);
      await expect(service.getProfile(ana.id)).resolves.toMatchObject({
        avatarUrl: null,
      });
    });

    it('keeps exactly one avatar object when uploads race', async () => {
      const ana = await service.register(input);
      const png = await sharp({
        create: { width: 8, height: 8, channels: 3, background: '#fff' },
      })
        .png()
        .toBuffer();
      const initial = await service.setAvatar(ana, png);
      await images.idle();
      // Both requests start from the same (stale) user, as concurrent requests would.
      const stale = {
        ...ana,
        avatarKey: initial.avatarUrl!.split('/bucket/')[1]!,
      };

      await Promise.all([
        service.setAvatar(stale, png),
        service.setAvatar(stale, png),
      ]);
      await images.idle();

      const keys: string[] = [];
      for await (const entry of disk.listAll({ prefix: 'avatars/' })) {
        keys.push(entry.key);
      }
      const profile = await service.getProfile(ana.id);
      expect(keys).toHaveLength(1);
      expect(profile.avatarUrl).toBe(`http://files.test/bucket/${keys[0]}`);
    });

    it('does not write back an avatar deleted while it was being processed', async () => {
      const ana = await service.register(input);
      const png = await sharp({
        create: { width: 64, height: 64, channels: 3, background: '#fff' },
      })
        .png()
        .toBuffer();

      const first = await service.setAvatar(ana, png);
      // Removed before the background job finishes.
      await service.removeAvatar(ana);
      await images.idle();

      const firstKey = first.avatarUrl!.split('/bucket/')[1]!;
      await expect(disk.exists(firstKey)).resolves.toBe(false);
    });

    it('rejects bytes that are not an image with 422', async () => {
      const ana = await service.register(input);

      await expect(
        service.setAvatar(ana, Buffer.from('not an image')),
      ).rejects.toBeInstanceOf(UnprocessableEntityException);
    });
  });
});
