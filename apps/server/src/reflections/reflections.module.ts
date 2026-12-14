import { Module } from '@nestjs/common';
import { PhotosModule } from '../photos/photos.module.js';
import { ReflectionsController } from './reflections.controller.js';
import { ReflectionsService } from './reflections.service.js';

@Module({
  imports: [PhotosModule],
  controllers: [ReflectionsController],
  providers: [ReflectionsService],
})
export class ReflectionsModule {}
