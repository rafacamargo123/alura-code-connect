import { Injectable, Logger, OnApplicationShutdown } from '@nestjs/common';
import { StorageDisk } from '@nestjs/storage';
import sharp from 'sharp';

/** Largest size the site ever shows a thumbnail at (detail page), with room for HiDPI screens. */
export const MAX_WIDTH = 1280;
export const MAX_HEIGHT = 720;
const WEBP_QUALITY = 80;
/** Rejects decompression bombs: a tiny file can declare a gigantic canvas. */
const MAX_INPUT_PIXELS = 40_000_000;

/** Avatars are shown as circles up to ~254px; 512px covers HiDPI screens. */
export const AVATAR_SIZE = { width: 512, height: 512 } as const;

export const PROCESSED_CONTENT_TYPE = 'image/webp';

const ACCEPTED_FORMATS: Record<string, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

@Injectable()
export class ImageProcessor implements OnApplicationShutdown {
  private readonly logger = new Logger(ImageProcessor.name);
  private readonly pending = new Set<Promise<void>>();

  constructor(private readonly disk: StorageDisk) {}

  /**
   * Reads the real format from the bytes (the client-declared MIME type can lie).
   * Returns its MIME type, or null when it isn't a supported, reasonably sized image.
   */
  async detectMimeType(input: Buffer): Promise<string | null> {
    try {
      const { format, width, height } = await sharp(input, {
        limitInputPixels: MAX_INPUT_PIXELS,
      }).metadata();
      if (!format || !width || !height) return null;
      return ACCEPTED_FORMATS[format] ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Schedules the compression and returns immediately. Until it finishes, `key`
   * keeps serving the raw upload; then the object is replaced in place, so the URL
   * stored in posts never changes.
   */
  enqueue(
    key: string,
    input: Buffer,
    size: { width: number; height: number } = {
      width: MAX_WIDTH,
      height: MAX_HEIGHT,
    },
  ): void {
    const job = this.process(key, input, size)
      .catch((error: unknown) => {
        // The raw image stays in place, so the post still shows something.
        this.logger.error(
          `Failed to process ${key}`,
          error instanceof Error ? error.stack : String(error),
        );
      })
      .finally(() => this.pending.delete(job));
    this.pending.add(job);
  }

  /** Resolves when every scheduled job has finished (tests and graceful shutdown). */
  async idle(): Promise<void> {
    while (this.pending.size > 0) await Promise.all(this.pending);
  }

  async onApplicationShutdown(): Promise<void> {
    await this.idle();
  }

  private async process(
    key: string,
    input: Buffer,
    size: { width: number; height: number },
  ): Promise<void> {
    const output = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate() // applies EXIF orientation before the metadata is dropped
      .resize(size.width, size.height, {
        fit: 'cover', // the site shows thumbnails with object-cover: crop to the same ratio
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();

    // Keep the raw image if re-encoding didn't make it smaller (e.g. a tiny, already optimized file).
    if (output.length >= input.length) {
      this.logger.log(
        `Kept ${key} as uploaded (${input.length}B <= ${output.length}B)`,
      );
      return;
    }
    // The object may have been deleted while we worked (e.g. the avatar was replaced):
    // writing it back would leave an orphan nothing points to.
    if (!(await this.disk.exists(key))) {
      this.logger.log(`Skipped ${key}: deleted before processing finished`);
      return;
    }
    await this.disk.put(key, output, { contentType: PROCESSED_CONTENT_TYPE });
    this.logger.log(`Compressed ${key}: ${input.length}B -> ${output.length}B`);
  }
}
