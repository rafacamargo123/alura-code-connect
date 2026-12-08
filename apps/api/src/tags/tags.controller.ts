import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { TagsRepository } from './tags.repository.js';

const listTagsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const tagListSchema = z.object({
  data: z.array(z.object({ name: z.string(), slug: z.string() })),
});

@ApiTags('tags')
@Controller('tags')
export class TagsController {
  constructor(private readonly tags: TagsRepository) {}

  @Public()
  @Get()
  @ApiOkResponse({
    description: 'The tags used by the most posts',
    standardSchema: tagListSchema,
  })
  async list(
    @Query({ schema: listTagsQuerySchema }) query: { limit: number },
  ): Promise<z.infer<typeof tagListSchema>> {
    return { data: await this.tags.popular(query.limit) };
  }
}
