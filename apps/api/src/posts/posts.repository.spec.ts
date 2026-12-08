import { createTestDb } from '../../test/support/test-db.js';
import { UsersRepository } from '../users/users.repository.js';
import { PostsRepository } from './posts.repository.js';
import { listPostsQuerySchema } from './posts.schemas.js';

const query = (input: Record<string, string> = {}) =>
  listPostsQuerySchema.parse(input);

describe('PostsRepository', () => {
  let posts: PostsRepository;
  let authorId: string;
  let otherId: string;
  let close: () => Promise<void>;

  beforeEach(async () => {
    const testDb = await createTestDb();
    close = testDb.close;
    const users = new UsersRepository(testDb.db);
    authorId = (
      await users.create({ name: 'Julio', email: 'j@x.com', passwordHash: 'h' })
    ).id;
    otherId = (
      await users.create({ name: 'Ana', email: 'a@x.com', passwordHash: 'h' })
    ).id;
    posts = new PostsRepository(testDb.db);
  });

  afterEach(async () => {
    await close();
  });

  const create = (
    title: string,
    extra: Partial<Parameters<PostsRepository['create']>[1]> = {},
  ) =>
    posts.create(authorId, {
      title,
      description: `Descrição de ${title}`,
      tags: [],
      ...extra,
    });

  it('creates a post with deduplicated, slugified tags', async () => {
    const id = await create('Botões', {
      tags: ['Front-end', 'front end', 'React'],
    });

    const post = await posts.findById(id);

    expect(post?.author).toEqual({
      id: authorId,
      name: 'Julio',
      avatarKey: null,
    });
    expect(post?.tags.map((t) => t.slug).sort()).toEqual([
      'front-end',
      'react',
    ]);
    expect(post?.likedByMe).toBe(false);
  });

  it('full text search matches title, description and code', async () => {
    await create('Slider animado');
    await posts.create(authorId, {
      title: 'Outro',
      description: 'Sobre gradientes',
      tags: [],
    });
    await posts.create(authorId, {
      title: 'Terceiro',
      description: 'Nada',
      code: 'const pluckDeep = key => obj => obj[key]',
      tags: [],
    });

    const byTitle = await posts.list(query({ q: 'slider' }));
    const byDescription = await posts.list(query({ q: 'gradientes' }));
    const byCode = await posts.list(query({ q: 'pluckDeep' }));
    const none = await posts.list(query({ q: 'inexistente' }));

    expect(byTitle.rows.map((r) => r.title)).toEqual(['Slider animado']);
    expect(byDescription.rows.map((r) => r.title)).toEqual(['Outro']);
    expect(byCode.rows.map((r) => r.title)).toEqual(['Terceiro']);
    expect(none).toEqual({ rows: [], total: 0 });
  });

  it('ranks title matches above description matches', async () => {
    await posts.create(authorId, {
      title: 'Algo',
      description: 'usa um carrossel',
      tags: [],
    });
    await create('Carrossel');

    const { rows } = await posts.list(query({ q: 'carrossel' }));

    expect(rows.map((r) => r.title)).toEqual(['Carrossel', 'Algo']);
  });

  it('requires every tag when filtering by several', async () => {
    await create('A', { tags: ['React', 'CSS'] });
    await create('B', { tags: ['React'] });

    const one = await posts.list(query({ tags: 'react' }));
    const both = await posts.list(query({ tags: 'react,css' }));

    expect(one.total).toBe(2);
    expect(both.rows.map((r) => r.title)).toEqual(['A']);
  });

  it('orders by recency by default and by likes when popular', async () => {
    const first = await create('Primeiro');
    await create('Segundo');
    await posts.like(first, authorId);
    await posts.like(first, otherId);

    const recent = await posts.list(query());
    const popular = await posts.list(query({ sort: 'popular' }));

    expect(recent.rows.map((r) => r.title)).toEqual(['Segundo', 'Primeiro']);
    expect(popular.rows.map((r) => r.title)).toEqual(['Primeiro', 'Segundo']);
    expect(popular.rows[0]?.likeCount).toBe(2);
  });

  it('paginates and reports the total', async () => {
    for (const n of [1, 2, 3]) await create(`Post ${n}`);

    const page2 = await posts.list(query({ page: '2', limit: '2' }));

    expect(page2.total).toBe(3);
    expect(page2.rows).toHaveLength(1);
  });

  it('likes are idempotent and reflected in likedByMe', async () => {
    const id = await create('Curtido');

    await posts.like(id, otherId);
    await posts.like(id, otherId);

    expect((await posts.findById(id, otherId))?.likedByMe).toBe(true);
    expect((await posts.findById(id, authorId))?.likedByMe).toBe(false);
    expect((await posts.findById(id))?.likeCount).toBe(1);

    await posts.unlike(id, otherId);
    await posts.unlike(id, otherId);
    expect((await posts.findById(id))?.likeCount).toBe(0);
  });

  it('counts shares', async () => {
    const id = await create('Compartilhado');

    await posts.incrementShares(id);
    await posts.incrementShares(id);

    expect((await posts.findById(id))?.shareCount).toBe(2);
  });

  it('filters by author', async () => {
    await create('Do Julio');
    await posts.create(otherId, {
      title: 'Da Ana',
      description: 'Descrição',
      tags: [],
    });

    const { rows, total } = await posts.list(query({ author: otherId }));

    expect(rows.map((r) => r.title)).toEqual(['Da Ana']);
    expect(total).toBe(1);
  });

  it('keeps only liked posts with has=likes and shared posts with has=shares', async () => {
    const liked = await create('Curtido');
    const shared = await create('Compartilhado');
    await create('Ignorado');
    await posts.like(liked, otherId);
    await posts.incrementShares(shared);

    const likes = await posts.list(query({ has: 'likes' }));
    const shares = await posts.list(query({ has: 'shares' }));
    const mine = await posts.list(query({ has: 'likes', author: otherId }));

    expect(likes.rows.map((r) => r.title)).toEqual(['Curtido']);
    expect(shares.rows.map((r) => r.title)).toEqual(['Compartilhado']);
    expect(likes.total).toBe(1);
    expect(mine.rows).toEqual([]);
  });
});
