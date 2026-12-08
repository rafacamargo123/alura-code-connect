import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { InMemoryDisk, StorageDisk } from '@nestjs/storage';
import sharp from 'sharp';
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

describe('Posts (e2e)', () => {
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
    await app.close();
    await closeDb();
  });

  const http = () => request(app.getHttpServer());

  const signUp = async (name: string, email = `${name}@example.com`) => {
    await http()
      .post('/v1/users')
      .send({ name, email, password: 'secret123' })
      .expect(201);
    const { body } = await http()
      .post('/v1/tokens')
      .send({ email, password: 'secret123' })
      .expect(201);
    return body.accessToken as string;
  };

  const createPost = async (token: string, body: object) => {
    const res = await http()
      .post('/v1/posts')
      .auth(token, { type: 'bearer' })
      .send(body)
      .expect(201);
    return res;
  };

  describe('anonymous visitors', () => {
    it('can list and read posts but not like, comment or create', async () => {
      const token = await signUp('julio');
      const created = await createPost(token, {
        title: 'Botões 3D',
        description: 'Um conjunto de botões',
        code: 'const a = 1',
        tags: ['React'],
      });
      const id = created.body.id as string;

      const list = await http().get('/v1/posts').expect(200);
      expect(list.body.data).toHaveLength(1);
      expect(list.body.data[0]).toMatchObject({
        title: 'Botões 3D',
        thumbnailUrl: null,
        likedByMe: false,
        tags: [{ name: 'React', slug: 'react' }],
        author: { name: 'julio' },
      });
      expect(list.body.data[0]).not.toHaveProperty('code');

      const detail = await http().get(`/v1/posts/${id}`).expect(200);
      expect(detail.body.code).toBe('const a = 1');

      await http().put(`/v1/posts/${id}/like`).expect(401);
      await http()
        .post(`/v1/posts/${id}/comments`)
        .send({ body: 'oi' })
        .expect(401);
      await http()
        .post('/v1/posts')
        .send({ title: 'x', description: 'y' })
        .expect(401);
      await http().get(`/v1/posts/${id}/comments`).expect(200);
    });

    it('can count a share', async () => {
      const token = await signUp('julio');
      const { body } = await createPost(token, {
        title: 'A',
        description: 'B',
      });

      await http().post(`/v1/posts/${body.id}/shares`).expect(204);
      await http().post(`/v1/posts/${body.id}/shares`).expect(204);

      const detail = await http().get(`/v1/posts/${body.id}`).expect(200);
      expect(detail.body.shareCount).toBe(2);
    });
  });

  describe('POST /v1/posts', () => {
    it('creates a post and points Location to it', async () => {
      const token = await signUp('julio');

      const res = await createPost(token, {
        title: 'Titulo',
        description: 'Descrição',
        tags: ['Front-end', 'React'],
      });

      expect(res.headers.location).toBe(`/v1/posts/${res.body.id}`);
    });

    it('rejects an invalid body with problem+json', async () => {
      const token = await signUp('julio');

      const res = await http()
        .post('/v1/posts')
        .auth(token, { type: 'bearer' })
        .send({ title: '', description: 'x' })
        .expect(422);

      expect(res.headers['content-type']).toMatch(/application\/problem\+json/);
    });
  });

  describe('GET /v1/posts', () => {
    it('searches the full text, filters by tag and sorts by popularity', async () => {
      const token = await signUp('julio');
      const other = await signUp('ana');
      const first = await createPost(token, {
        title: 'Slider',
        description: 'Controle deslizante',
        tags: ['CSS'],
      });
      await createPost(token, {
        title: 'Calendário',
        description: 'Escolha de datas',
        tags: ['React'],
      });
      await http()
        .put(`/v1/posts/${first.body.id}/like`)
        .auth(other, { type: 'bearer' })
        .expect(204);

      const search = await http()
        .get('/v1/posts')
        .query({ q: 'deslizante' })
        .expect(200);
      expect(search.body.data.map((p: { title: string }) => p.title)).toEqual([
        'Slider',
      ]);

      const byTag = await http()
        .get('/v1/posts')
        .query({ tags: 'react' })
        .expect(200);
      expect(byTag.body.data.map((p: { title: string }) => p.title)).toEqual([
        'Calendário',
      ]);

      const popular = await http()
        .get('/v1/posts')
        .query({ sort: 'popular' })
        .expect(200);
      expect(popular.body.data[0].title).toBe('Slider');
      expect(popular.body.meta).toEqual({
        page: 1,
        limit: 12,
        total: 2,
        totalPages: 1,
      });

      await http().get('/v1/posts').query({ limit: 500 }).expect(422);
    });

    it('lists popular tags', async () => {
      const token = await signUp('julio');
      await createPost(token, {
        title: 'A',
        description: 'B',
        tags: ['React'],
      });
      await createPost(token, {
        title: 'C',
        description: 'D',
        tags: ['React', 'CSS'],
      });

      const res = await http().get('/v1/tags').query({ limit: 1 }).expect(200);

      expect(res.body.data).toEqual([{ name: 'React', slug: 'react' }]);
    });
  });

  describe('likes', () => {
    it('toggles idempotently and reports likedByMe to the signed-in user', async () => {
      const token = await signUp('julio');
      const { body } = await createPost(token, {
        title: 'A',
        description: 'B',
      });
      const url = `/v1/posts/${body.id}/like`;

      await http().put(url).auth(token, { type: 'bearer' }).expect(204);
      await http().put(url).auth(token, { type: 'bearer' }).expect(204);

      const mine = await http()
        .get(`/v1/posts/${body.id}`)
        .auth(token, { type: 'bearer' })
        .expect(200);
      expect(mine.body).toMatchObject({ likeCount: 1, likedByMe: true });
      const anon = await http().get(`/v1/posts/${body.id}`).expect(200);
      expect(anon.body).toMatchObject({ likeCount: 1, likedByMe: false });

      await http().delete(url).auth(token, { type: 'bearer' }).expect(204);
      await http().delete(url).auth(token, { type: 'bearer' }).expect(204);
      const after = await http().get(`/v1/posts/${body.id}`).expect(200);
      expect(after.body.likeCount).toBe(0);
    });

    it('answers 404 for an unknown post', async () => {
      const token = await signUp('julio');

      await http()
        .put('/v1/posts/00000000-0000-4000-8000-000000000000/like')
        .auth(token, { type: 'bearer' })
        .expect(404);
    });
  });

  describe('comments', () => {
    it('creates comments and one level of replies', async () => {
      const token = await signUp('julio');
      const other = await signUp('marcia');
      const { body: post } = await createPost(token, {
        title: 'A',
        description: 'B',
      });
      const url = `/v1/posts/${post.id}/comments`;

      const top = await http()
        .post(url)
        .auth(other, { type: 'bearer' })
        .send({ body: 'Muito bom!' })
        .expect(201);
      expect(top.headers.location).toBe(`/v1/comments/${top.body.id}`);

      await http()
        .post(url)
        .auth(token, { type: 'bearer' })
        .send({ body: 'Obrigado!', parentId: top.body.id })
        .expect(201);

      const list = await http().get(url).expect(200);
      expect(list.body.data).toHaveLength(1);
      expect(list.body.data[0]).toMatchObject({
        body: 'Muito bom!',
        author: { name: 'marcia' },
        replies: [{ body: 'Obrigado!', author: { name: 'julio' } }],
      });
      const counted = await http().get(`/v1/posts/${post.id}`).expect(200);
      expect(counted.body.commentCount).toBe(2);
    });

    it('rejects replies to replies and parents from another post', async () => {
      const token = await signUp('julio');
      const { body: a } = await createPost(token, {
        title: 'A',
        description: 'B',
      });
      const { body: b } = await createPost(token, {
        title: 'C',
        description: 'D',
      });
      const top = await http()
        .post(`/v1/posts/${a.id}/comments`)
        .auth(token, { type: 'bearer' })
        .send({ body: 'top' })
        .expect(201);
      const reply = await http()
        .post(`/v1/posts/${a.id}/comments`)
        .auth(token, { type: 'bearer' })
        .send({ body: 'reply', parentId: top.body.id })
        .expect(201);

      await http()
        .post(`/v1/posts/${a.id}/comments`)
        .auth(token, { type: 'bearer' })
        .send({ body: 'nested', parentId: reply.body.id })
        .expect(422);
      await http()
        .post(`/v1/posts/${b.id}/comments`)
        .auth(token, { type: 'bearer' })
        .send({ body: 'wrong post', parentId: top.body.id })
        .expect(422);
    });
  });

  describe('POST /v1/images', () => {
    it('stores an image and returns its key and public URL', async () => {
      const token = await signUp('julio');

      const res = await http()
        .post('/v1/images')
        .auth(token, { type: 'bearer' })
        .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })
        .expect(201);

      expect(res.body.key).toMatch(/^posts\/[\w-]+\.webp$/);
      expect(res.body.url).toBe(`http://files.test/bucket/${res.body.key}`);
      expect(res.headers.location).toBe(res.body.url);
      expect(disk.keys()).toContain(res.body.key);

      const post = await createPost(token, {
        title: 'Com imagem',
        description: 'x',
        thumbnailKey: res.body.key,
      });
      expect(post.body.thumbnailUrl).toBe(res.body.url);
    });

    it('serves the raw upload first, then replaces it with a resized WebP at the same key', async () => {
      const token = await signUp('julio');
      const big = await sharp({
        create: {
          width: 3000,
          height: 2000,
          channels: 3,
          background: { r: 200, g: 30, b: 30 },
        },
      })
        .png()
        .toBuffer();

      const res = await http()
        .post('/v1/images')
        .auth(token, { type: 'bearer' })
        .attach('file', big, { filename: 'big.png', contentType: 'image/png' })
        .expect(201);

      await app.get(ImageProcessor).idle();

      const stored = await disk.getBuffer(res.body.key);
      const meta = await sharp(stored).metadata();
      expect(meta.format).toBe('webp');
      expect(meta.width).toBe(1280);
      expect(meta.height).toBe(720);
      expect(stored.length).toBeLessThan(big.length);
    });

    it('rejects files whose bytes are not an image even if the type says so', async () => {
      const token = await signUp('julio');

      await http()
        .post('/v1/images')
        .auth(token, { type: 'bearer' })
        .attach('file', Buffer.from('not an image'), {
          filename: 'a.png',
          contentType: 'image/png',
        })
        .expect(422);
      expect(disk.keys()).toHaveLength(0);
    });

    it('rejects other file types and anonymous uploads', async () => {
      const token = await signUp('julio');

      await http()
        .post('/v1/images')
        .auth(token, { type: 'bearer' })
        .attach('file', Buffer.from('hello'), {
          filename: 'a.txt',
          contentType: 'text/plain',
        })
        .expect(422);
      await http()
        .post('/v1/images')
        .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })
        .expect(401);
    });
  });

  describe('GET /v1/posts by author', () => {
    it('filters by author and by posts that have likes or shares', async () => {
      const julio = await signUp('julio');
      const ana = await signUp('ana');
      const me = await http()
        .get('/v1/users/me')
        .auth(julio, { type: 'bearer' })
        .expect(200);
      const liked = await createPost(julio, {
        title: 'Curtido',
        description: 'x',
      });
      const shared = await createPost(julio, {
        title: 'Compartilhado',
        description: 'x',
      });
      await createPost(julio, { title: 'Ignorado', description: 'x' });
      await createPost(ana, { title: 'Da Ana', description: 'x' });
      await http()
        .put(`/v1/posts/${liked.body.id}/like`)
        .auth(ana, { type: 'bearer' })
        .expect(204);
      await http().post(`/v1/posts/${shared.body.id}/shares`).expect(204);

      const titles = async (query: string) =>
        (await http().get(`/v1/posts?${query}`).expect(200)).body.data.map(
          (p: { title: string }) => p.title,
        );

      expect(await titles(`author=${me.body.id}`)).toHaveLength(3);
      expect(await titles(`author=${me.body.id}&has=likes`)).toEqual([
        'Curtido',
      ]);
      expect(await titles(`author=${me.body.id}&has=shares`)).toEqual([
        'Compartilhado',
      ]);
      await http().get('/v1/posts?author=nope').expect(422);
      await http().get('/v1/posts?has=comments').expect(422);
    });
  });
});
