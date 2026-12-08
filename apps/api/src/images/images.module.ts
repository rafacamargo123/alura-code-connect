import { Module } from '@nestjs/common';
import { ImageProcessor } from './image-processor.service.js';
import { ImagesController } from './images.controller.js';

@Module({
  controllers: [ImagesController],
  providers: [ImageProcessor],
  exports: [ImageProcessor],
})
export class ImagesModule {}
