import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

/** A fresh in-process Postgres (PGlite) with the project's migrations applied. */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle({ client });
  await migrate(db, {
    migrationsFolder: `${import.meta.dirname}/../../drizzle`,
  });
  return { db, close: () => client.close() };
}
