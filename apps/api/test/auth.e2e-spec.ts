import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/setup-app.js';
import { createTestDb } from './support/test-db.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  const newUser = {
    name: 'Ana',
    email: 'ana@example.com',
    password: 'secret123',
  };

  let closeDb: () => Promise<void>;

  beforeEach(async () => {
    // A fresh in-process Postgres per test instead of the real database.
    const testDb = await createTestDb();
    closeDb = testDb.close;

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      // Cheaper scrypt cost so the tests stay fast.
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(getDrizzleToken())
      .useValue(testDb.db)
      .compile();

    app = configureApp(moduleFixture.createNestApplication());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    await closeDb();
  });

  const register = (body: object = newUser) =>
    request(app.getHttpServer()).post('/v1/users').send(body);

  const login = (body: object) =>
    request(app.getHttpServer()).post('/v1/tokens').send(body);

  describe('CORS preflight', () => {
    it('answers OPTIONS /v1/users with 204 and the allow headers', async () => {
      const res = await request(app.getHttpServer())
        .options('/v1/users')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type')
        .expect(204);

      expect(res.headers['access-control-allow-origin']).toBe(
        'http://localhost:5173',
      );
      expect(res.headers['access-control-allow-methods']).toContain('POST');
    });
  });

  describe('POST /v1/users', () => {
    it('creates the user and answers 201 with Location and no password', async () => {
      const res = await register().expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        name: newUser.name,
        email: newUser.email,
        bio: null,
        avatarUrl: null,
        createdAt: expect.any(String),
      });
      expect(res.headers.location).toBe(`/v1/users/${res.body.id}`);
      expect(JSON.stringify(res.body)).not.toContain(newUser.password);
    });

    it('answers 409 for an email that is already registered', async () => {
      await register().expect(201);

      const res = await register({ ...newUser, email: 'ANA@example.com' })
        .expect(409)
        .expect('Content-Type', /application\/problem\+json/);
      expect(res.body).toMatchObject({ status: 409, title: 'Conflict' });
    });

    it('answers 422 problem+json for an invalid body', async () => {
      const res = await register({ name: '', email: 'nope', password: '123' })
        .expect(422)
        .expect('Content-Type', /application\/problem\+json/);

      expect(res.body).toMatchObject({
        type: 'about:blank',
        status: 422,
        instance: '/v1/users',
      });
      expect(res.body.errors).toHaveLength(3);
    });
  });

  describe('POST /v1/tokens', () => {
    beforeEach(async () => {
      await register().expect(201);
    });

    it('issues an access token for valid credentials', async () => {
      const res = await login({
        email: newUser.email,
        password: newUser.password,
      }).expect(201);

      expect(res.body).toEqual({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        expiresIn: 900,
      });
    });

    it('answers 401 for a wrong password', async () => {
      const res = await login({ email: newUser.email, password: 'wrong-pass' })
        .expect(401)
        .expect('Content-Type', /application\/problem\+json/);
      expect(res.body.detail).toBe('Invalid email or password');
    });

    it('answers 401 with the same message for an unknown email', async () => {
      const res = await login({
        email: 'nobody@example.com',
        password: newUser.password,
      }).expect(401);
      expect(res.body.detail).toBe('Invalid email or password');
    });
  });

  describe('GET /v1/users/me', () => {
    it('answers 401 without a token', async () => {
      await request(app.getHttpServer())
        .get('/v1/users/me')
        .expect(401)
        .expect('Content-Type', /application\/problem\+json/);
    });

    it('answers 401 with an invalid token', async () => {
      await request(app.getHttpServer())
        .get('/v1/users/me')
        .auth('not-a-jwt', { type: 'bearer' })
        .expect(401);
    });

    it('returns the signed-in user with a valid token', async () => {
      const { body: created } = await register().expect(201);
      const {
        body: { accessToken },
      } = await login({
        email: newUser.email,
        password: newUser.password,
      }).expect(201);

      const res = await request(app.getHttpServer())
        .get('/v1/users/me')
        .auth(accessToken, { type: 'bearer' })
        .expect(200);

      expect(res.body).toEqual(created);
    });
  });

  describe('refresh tokens', () => {
    const refresh = (refreshToken: string) =>
      request(app.getHttpServer()).post('/v1/token-refreshes').send({
        refreshToken,
      });

    const signIn = async () => {
      await register().expect(201);
      const { body } = await login({
        email: newUser.email,
        password: newUser.password,
      }).expect(201);
      return body as { accessToken: string; refreshToken: string };
    };

    it('rotates the pair and the new access token works', async () => {
      const first = await signIn();

      const res = await refresh(first.refreshToken).expect(200);
      expect(res.body.refreshToken).not.toBe(first.refreshToken);

      await request(app.getHttpServer())
        .get('/v1/users/me')
        .auth(res.body.accessToken, { type: 'bearer' })
        .expect(200);
    });

    it('revokes the whole family when a spent token is reused', async () => {
      const first = await signIn();
      const second = await refresh(first.refreshToken).expect(200);

      await refresh(first.refreshToken).expect(401);
      await refresh(second.body.refreshToken).expect(401);
    });

    it('answers 401 for an unknown token and 422 for a missing one', async () => {
      await refresh('nope').expect(401);
      await request(app.getHttpServer())
        .post('/v1/token-refreshes')
        .send({})
        .expect(422);
    });

    it('POST /v1/token-revocations revokes the session', async () => {
      const first = await signIn();

      await request(app.getHttpServer())
        .post('/v1/token-revocations')
        .send({ refreshToken: first.refreshToken })
        .expect(204);
      await refresh(first.refreshToken).expect(401);
      await request(app.getHttpServer())
        .post('/v1/token-revocations')
        .send({ refreshToken: 'unknown' })
        .expect(204);
    });
  });
});
