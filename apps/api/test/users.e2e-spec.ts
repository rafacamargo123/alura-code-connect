import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { InMemoryDisk, StorageDisk } from '@nestjs/storage';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { ImageProcessor } from './../src/images/image-processor.service.js';
import { configureApp } from './../src/setup-app.js';
import { createTestDb } from './support/test-db.js';

// 1x1 transparent PNG
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('Users profiles (e2e)', () => {
  let app: INestApplication<App>;
  let closeDb: () => Promise<void>;
  let disk: InMemoryDisk;

  beforeEach(async () => {
    const testDb = await createTestDb();
    closeDb = testDb.close;
    disk = new InMemoryDisk({ publicUrl: 'http://files.test/bucket' });

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(getDrizzleToken())
      .useValue(testDb.db)
      .overrideProvider(StorageDisk)
      .useValue(disk)
      .compile();

    app = configureApp(moduleFixture.createNestApplication());
    await app.init();
  });

  afterEach(async () => {
    await app.get(ImageProcessor).idle();
    await app.close();
    await closeDb();
  });

  const http = () => request(app.getHttpServer());

  const signUp = async (name: string, email = `${name}@example.com`) => {
    const created = await http()
      .post('/v1/users')
      .send({ name, email, password: 'secret123' })
      .expect(201);
    const { body } = await http()
      .post('/v1/tokens')
      .send({ email, password: 'secret123' })
      .expect(201);
    return { id: created.body.id as string, token: body.accessToken as string };
  };

  describe('GET /v1/users/:id', () => {
    it('is public, never exposes the email and reports the counters', async () => {
      const julio = await signUp('julio');
      const ana = await signUp('ana');
      await http()
        .post('/v1/posts')
        .auth(julio.token, { type: 'bearer' })
        .send({ title: 'Botões', description: 'x' })
        .expect(201);
      await http()
        .put(`/v1/users/me/following/${julio.id}`)
        .auth(ana.token, { type: 'bearer' })
        .expect(204);

      const anonymous = await http().get(`/v1/users/${julio.id}`).expect(200);
      const asAna = await http()
        .get(`/v1/users/${julio.id}`)
        .auth(ana.token, { type: 'bearer' })
        .expect(200);

      expect(anonymous.body).toEqual({
        id: julio.id,
        name: 'julio',
        bio: null,
        avatarUrl: null,
        createdAt: expect.any(String),
        postCount: 1,
        followerCount: 1,
        followedByMe: false,
      });
      expect(asAna.body.followedByMe).toBe(true);
    });

    it('answers 404 for an unknown user and 422 for a malformed id', async () => {
      await http().get(`/v1/users/${UNKNOWN_ID}`).expect(404);
      await http().get('/v1/users/not-a-uuid').expect(422);
    });
  });

  describe('PATCH /v1/users/me', () => {
    it('updates the bio and shows it on /me and on the public profile', async () => {
      const julio = await signUp('julio');

      const res = await http()
        .patch('/v1/users/me')
        .auth(julio.token, { type: 'bearer' })
        .send({ bio: '  Dev front-end  ' })
        .expect(200);

      expect(res.body.bio).toBe('Dev front-end');
      const me = await http()
        .get('/v1/users/me')
        .auth(julio.token, { type: 'bearer' })
        .expect(200);
      expect(me.body.bio).toBe('Dev front-end');
      const profile = await http().get(`/v1/users/${julio.id}`).expect(200);
      expect(profile.body.bio).toBe('Dev front-end');
    });

    it('keeps the current bio when it is omitted (partial update)', async () => {
      const julio = await signUp('julio');
      await http()
        .patch('/v1/users/me')
        .auth(julio.token, { type: 'bearer' })
        .send({ bio: 'Dev front-end' })
        .expect(200);

      const res = await http()
        .patch('/v1/users/me')
        .auth(julio.token, { type: 'bearer' })
        .send({})
        .expect(200);

      expect(res.body.bio).toBe('Dev front-end');
    });

    it('rejects a bio over 500 characters and anonymous calls', async () => {
      const julio = await signUp('julio');

      await http()
        .patch('/v1/users/me')
        .auth(julio.token, { type: 'bearer' })
        .send({ bio: 'x'.repeat(501) })
        .expect(422);
      await http().patch('/v1/users/me').send({ bio: 'oi' }).expect(401);
    });
  });

  describe('avatar', () => {
    it('uploads, replaces and removes the avatar, cleaning the old object', async () => {
      const julio = await signUp('julio');
      const upload = () =>
        http()
          .put('/v1/users/me/avatar')
          .auth(julio.token, { type: 'bearer' })
          .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' });

      const first = await upload().expect(200);
      expect(first.body.avatarUrl).toMatch(
        /^http:\/\/files\.test\/bucket\/avatars\/[\w-]+\.webp$/,
      );
      const firstKey = disk.keys().find((k) => k.startsWith('avatars/'))!;

      const second = await upload().expect(200);
      expect(second.body.avatarUrl).not.toBe(first.body.avatarUrl);
      await app.get(ImageProcessor).idle();
      expect(disk.keys().filter((k) => k.startsWith('avatars/'))).toHaveLength(
        1,
      );
      expect(disk.keys()).not.toContain(firstKey);

      const profile = await http().get(`/v1/users/${julio.id}`).expect(200);
      expect(profile.body.avatarUrl).toBe(second.body.avatarUrl);

      await http()
        .delete('/v1/users/me/avatar')
        .auth(julio.token, { type: 'bearer' })
        .expect(204);
      await http()
        .delete('/v1/users/me/avatar')
        .auth(julio.token, { type: 'bearer' })
        .expect(204);
      expect(disk.keys().filter((k) => k.startsWith('avatars/'))).toHaveLength(
        0,
      );
      const after = await http().get(`/v1/users/${julio.id}`).expect(200);
      expect(after.body.avatarUrl).toBeNull();
    });

    it('rejects non-images and anonymous uploads', async () => {
      const julio = await signUp('julio');

      await http()
        .put('/v1/users/me/avatar')
        .auth(julio.token, { type: 'bearer' })
        .attach('file', Buffer.from('not an image'), {
          filename: 'a.png',
          contentType: 'image/png',
        })
        .expect(422);
      await http()
        .put('/v1/users/me/avatar')
        .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })
        .expect(401);
      expect(disk.keys()).toHaveLength(0);
    });

    it('shows the avatar on the author of posts and comments', async () => {
      const julio = await signUp('julio');
      const upload = await http()
        .put('/v1/users/me/avatar')
        .auth(julio.token, { type: 'bearer' })
        .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })
        .expect(200);
      const post = await http()
        .post('/v1/posts')
        .auth(julio.token, { type: 'bearer' })
        .send({ title: 'Botões', description: 'x' })
        .expect(201);
      await http()
        .post(`/v1/posts/${post.body.id}/comments`)
        .auth(julio.token, { type: 'bearer' })
        .send({ body: 'oi' })
        .expect(201);

      const detail = await http().get(`/v1/posts/${post.body.id}`).expect(200);
      const comments = await http()
        .get(`/v1/posts/${post.body.id}/comments`)
        .expect(200);

      expect(detail.body.author.avatarUrl).toBe(upload.body.avatarUrl);
      expect(comments.body.data[0].author.avatarUrl).toBe(
        upload.body.avatarUrl,
      );
    });
  });

  describe('follow', () => {
    it('is idempotent in both directions and updates followerCount', async () => {
      const julio = await signUp('julio');
      const ana = await signUp('ana');
      const follow = () =>
        http()
          .put(`/v1/users/me/following/${julio.id}`)
          .auth(ana.token, { type: 'bearer' });
      const unfollow = () =>
        http()
          .delete(`/v1/users/me/following/${julio.id}`)
          .auth(ana.token, { type: 'bearer' });

      await follow().expect(204);
      await follow().expect(204);
      const followed = await http().get(`/v1/users/${julio.id}`).expect(200);
      expect(followed.body.followerCount).toBe(1);

      await unfollow().expect(204);
      await unfollow().expect(204);
      const unfollowed = await http().get(`/v1/users/${julio.id}`).expect(200);
      expect(unfollowed.body.followerCount).toBe(0);
    });

    it('rejects following yourself, unknown users and anonymous calls', async () => {
      const julio = await signUp('julio');

      await http()
        .put(`/v1/users/me/following/${julio.id}`)
        .auth(julio.token, { type: 'bearer' })
        .expect(422);
      await http()
        .put(`/v1/users/me/following/${UNKNOWN_ID}`)
        .auth(julio.token, { type: 'bearer' })
        .expect(404);
      await http().put(`/v1/users/me/following/${julio.id}`).expect(401);
      await http().delete(`/v1/users/me/following/${julio.id}`).expect(401);
    });
  });
});
