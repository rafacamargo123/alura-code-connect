/**
 * Fills the database with mock users (with bios and followers), posts, tags, likes and comments, and uploads the
 * sample thumbnails to S3. Safe to re-run: it replaces what a previous run created.
 *
 *   pnpm api:db:seed
 */
import { readFile } from 'node:fs/promises';
import { PasswordHasher } from '@nestjs/authentication';
import { fakerPT_BR as faker } from '@faker-js/faker';
import { S3Disk } from '@nestjs/storage';
import { like } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import {
  comments,
  follows,
  postLikes,
  postTags,
  posts,
  tags,
  users,
} from './schema.js';
import { slugify } from '../posts/posts.schemas.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed a production database.');
}

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} (see .env.example)`);
  return value;
};

const SEED_EMAIL_DOMAIN = '@seed.codeconnect.dev';
const SEED_PASSWORD = 'codeconnect123';
const POST_COUNT = 40;
const THUMBNAIL_COUNT = 6;

const AUTHORS = [
  'julio',
  'marcia',
  'gabriel_luz',
  'marcela.lins',
  'ana',
  'rafael',
];

const BIOS = [
  'Desenvolvedor front-end apaixonado por acessibilidade e design systems.',
  'Back-end com Node.js e PostgreSQL. Gosto de APIs bem desenhadas.',
  'Full stack em busca de projetos open source para contribuir.',
  'Designer que aprendeu a programar. Compartilho o que construo.',
  'Estudando React e TypeScript todos os dias. Feedbacks são bem-vindos!',
  'Tech lead, mentora e eterna aprendiz de CSS.',
];

const TAGS = [
  'React',
  'Front-end',
  'Acessibilidade',
  'TypeScript',
  'Node.js',
  'CSS',
  'Back-end',
  'UX',
];

const SUBJECTS = [
  'Painel de controle',
  'Tela de login',
  'Calendário interativo',
  'Slider de volume',
  'Botões 3D',
  'Formulário de cadastro',
  'Menu lateral',
  'Cartão de perfil',
  'Notificações',
  'Carrossel de imagens',
  'Tabela de dados',
  'Lista de tarefas',
];

const VARIATIONS = [
  'em React',
  'responsivo',
  'acessível',
  'com animações',
  'minimalista',
];

const SNIPPETS = [
  `const pluckDeep = key => obj => key.split('.').reduce((accum, key) => accum[key], obj)

const compose = (...fns) => res => fns.reduce((accum, next) => next(accum), res)

const unfold = (f, seed) => {
  const go = (f, seed, acc) => {
    const res = f(seed)
    return res ? go(f, res[1], acc.concat([res[0]])) : acc
  }
  return go(f, seed, [])
}`,
  `export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}`,
  `.card {
  display: grid;
  gap: 1rem;
  border-radius: 0.5rem;
  box-shadow: 0 16px 24px rgb(0 0 0 / 0.24);
}`,
  `app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' })
})`,
  `<button type="button" aria-pressed={liked} onClick={toggle}>
  {liked ? 'Curtido' : 'Curtir'}
</button>`,
];

const COMMENTS = [
  'Achei muito bom seu código, parabéns!',
  'Quanto tempo você levou para finalizar esse projeto?',
  'Espero chegar um dia nesse nível! Muito bom!',
  'Ficou muito limpo, adorei a paleta de cores.',
  'Você pode compartilhar o repositório?',
  'Boa! Vou usar essa ideia no meu projeto.',
];

const REPLIES = [
  'Obrigado! Levei uns 3 dias.',
  'Claro, vou deixar o link na descrição.',
  'Fico feliz que gostou!',
  'Se precisar de ajuda é só entrar em contato!',
];

const pick = <T>(items: readonly T[]): T => faker.helpers.arrayElement(items);

async function main() {
  const db = drizzle(env('DATABASE_URL'));
  const disk = new S3Disk({
    endpoint: env('S3_ENDPOINT'),
    region: process.env.S3_REGION ?? 'us-east-1',
    bucket: env('S3_BUCKET'),
    forcePathStyle: true,
    credentials: {
      accessKeyId: env('S3_ACCESS_KEY'),
      secretAccessKey: env('S3_SECRET_KEY'),
    },
    publicUrl: env('S3_PUBLIC_URL'),
  });

  faker.seed(42);

  console.log('Clearing previous seed data…');
  await db.delete(posts); // cascades to tags links, likes and comments
  await db.delete(tags);
  await db.delete(users).where(like(users.email, `%${SEED_EMAIL_DOMAIN}`));

  console.log('Uploading thumbnails…');
  const thumbnailKeys: string[] = [];
  for (let i = 1; i <= THUMBNAIL_COUNT; i++) {
    const key = `posts/seed-thumb-${i}.png`;
    const file = await readFile(
      new URL(`./seed-assets/thumb-${i}.png`, import.meta.url),
    );
    await disk.put(key, file, { contentType: 'image/png' });
    thumbnailKeys.push(key);
  }

  console.log('Creating users…');
  const passwordHash = await new PasswordHasher().hash(SEED_PASSWORD);
  const authors = await db
    .insert(users)
    .values(
      AUTHORS.map((name, i) => ({
        name,
        bio: BIOS[i % BIOS.length],
        email: `${name}${SEED_EMAIL_DOMAIN}`,
        passwordHash,
      })),
    )
    .returning({ id: users.id });

  // Everyone follows a random subset of the others (never themselves).
  await db.insert(follows).values(
    authors.flatMap((follower) =>
      faker.helpers
        .arrayElements(
          authors.filter((a) => a.id !== follower.id),
          { min: 1, max: authors.length - 1 },
        )
        .map((followee) => ({
          followerId: follower.id,
          followeeId: followee.id,
        })),
    ),
  );

  const tagRows = await db
    .insert(tags)
    .values(TAGS.map((name) => ({ name, slug: slugify(name) })))
    .returning({ id: tags.id });

  console.log(`Creating ${POST_COUNT} posts…`);
  for (let i = 0; i < POST_COUNT; i++) {
    const createdAt = faker.date.recent({ days: 60 });
    const [post] = await db
      .insert(posts)
      .values({
        authorId: pick(authors).id,
        title: `${SUBJECTS[i % SUBJECTS.length]} ${pick(VARIATIONS)}`,
        description: faker.lorem.sentences({ min: 2, max: 3 }),
        code: pick(SNIPPETS),
        // About a third of the posts have no thumbnail, to exercise the placeholder.
        thumbnailKey: i % 3 === 2 ? null : thumbnailKeys[i % THUMBNAIL_COUNT],
        shareCount: faker.number.int({ min: 0, max: 30 }),
        createdAt,
        updatedAt: createdAt,
      })
      .returning({ id: posts.id });
    const postId = post!.id;

    const postTagIds = faker.helpers.arrayElements(tagRows, { min: 1, max: 4 });
    await db
      .insert(postTags)
      .values(postTagIds.map((t) => ({ postId, tagId: t.id })));

    const likers = faker.helpers.arrayElements(authors, {
      min: 0,
      max: authors.length,
    });
    if (likers.length > 0) {
      await db
        .insert(postLikes)
        .values(likers.map((u) => ({ postId, userId: u.id })));
    }

    const commentCount = faker.number.int({ min: 0, max: 4 });
    for (let c = 0; c < commentCount; c++) {
      const [top] = await db
        .insert(comments)
        .values({
          postId,
          authorId: pick(authors).id,
          body: pick(COMMENTS),
          createdAt: faker.date.between({ from: createdAt, to: new Date() }),
        })
        .returning({ id: comments.id });
      if (faker.datatype.boolean()) {
        await db.insert(comments).values({
          postId,
          authorId: pick(authors).id,
          parentId: top!.id,
          body: pick(REPLIES),
          createdAt: faker.date.between({ from: createdAt, to: new Date() }),
        });
      }
    }
  }

  console.log(
    `Done. Sign in with any ${AUTHORS[0]}${SEED_EMAIL_DOMAIN} account, password "${SEED_PASSWORD}".`,
  );
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
