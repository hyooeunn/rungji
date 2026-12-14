import { Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { DbModule } from './db/db.module.js';
import { PhotosModule } from './photos/photos.module.js';
import { ReflectionsModule } from './reflections/reflections.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    DbModule,
    CategoriesModule,
    TasksModule,
    SessionsModule,
    PhotosModule,
    ReflectionsModule,
    AiModule,
  ],
})
export class AppModule {}
