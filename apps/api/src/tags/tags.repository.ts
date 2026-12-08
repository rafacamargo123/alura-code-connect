import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, eq, sql } from 'drizzle-orm';
import { postTags, tags } from '../database/schema.js';
import type { Database } from '../users/users.repository.js';

@Injectable()
export class TagsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** The tags used by the most posts. */
  popular(limit: number): Promise<{ name: string; slug: string }[]> {
    return this.db
      .select({ name: tags.name, slug: tags.slug })
      .from(tags)
      .innerJoin(postTags, eq(postTags.tagId, tags.id))
      .groupBy(tags.id)
      .orderBy(desc(sql`count(*)`), tags.name)
      .limit(limit);
  }
}
