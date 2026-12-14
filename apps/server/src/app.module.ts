import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module.js';
import { DbModule } from './db/db.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { TasksModule } from './tasks/tasks.module.js';

@Module({
  imports: [
    DbModule,
    CategoriesModule,
    TasksModule,
    SessionsModule,
  ],
})
export class AppModule {}
