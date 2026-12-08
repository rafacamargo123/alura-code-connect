import {
  Controller,
  FileTypeValidator,
  MaxFileSizeValidator,
  ParseFilePipe,
  Post,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { StorageDisk } from '@nestjs/storage';
import { randomUUID } from 'node:crypto';
import type { Response } from 'express';
import { z } from 'zod';
import { problemDetailsSchema } from '../common/problem-details.js';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
};

const imageResponseSchema = z.object({ key: z.string(), url: z.string() });

@ApiTags('images')
@Controller('images')
export class ImagesController {
  constructor(private readonly disk: StorageDisk) {}

  @Post()
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({
    description:
      'Image stored. `Location` is its public URL; use `key` as `thumbnailKey` when creating a post.',
    standardSchema: imageResponseSchema,
  })
  @ApiUnauthorizedResponse({ standardSchema: problemDetailsSchema })
  @ApiUnprocessableEntityResponse({
    description: 'Not a PNG, JPEG or WebP image, or larger than 5 MB',
    standardSchema: problemDetailsSchema,
  })
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        errorHttpStatusCode: 422,
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_IMAGE_BYTES }),
          new FileTypeValidator({ fileType: /^image\/(png|jpeg|webp)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Res({ passthrough: true }) res: Response,
  ): Promise<z.infer<typeof imageResponseSchema>> {
    const key = `posts/${randomUUID()}.${EXTENSIONS[file.mimetype] ?? 'bin'}`;
    await this.disk.put(key, file.buffer, { contentType: file.mimetype });
    const url = this.disk.url(key);
    res.setHeader('Location', url);
    return { key, url };
  }
}
