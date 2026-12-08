import {
  FileTypeValidator,
  MaxFileSizeValidator,
  ParseFilePipe,
} from '@nestjs/common';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Validates an uploaded PNG, JPEG or WebP of at most 5 MB (422 otherwise). */
export function imageFilePipe(): ParseFilePipe {
  return new ParseFilePipe({
    errorHttpStatusCode: 422,
    validators: [
      new MaxFileSizeValidator({ maxSize: MAX_IMAGE_BYTES }),
      new FileTypeValidator({ fileType: /^image\/(png|jpeg|webp)$/ }),
    ],
  });
}
